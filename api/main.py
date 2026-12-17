import time
import os
import secrets
from typing import Literal, Annotated
from fastapi import FastAPI, Header, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field, ConfigDict, model_validator
from mangum import Mangum

if __package__:
    from .optimizer import solve
    from .storage import repository
else:
    from optimizer import solve
    from storage import repository

app = FastAPI()
app.add_middleware(
    CORSMiddleware,
    allow_origins=[os.getenv("ORIGIN", "http://localhost:5173")],
    allow_headers=["Authorization", "Content-Type"],
    allow_methods=["GET", "POST"],
)
handler = Mangum(app, lifespan="off")
Positive = Annotated[int, Field(gt=0, le=1000000000)]
Label = Annotated[str, Field(min_length=1, max_length=60)]
Risk = Literal["low", "medium", "high"]


class Model(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True, strict=True)


class Bed(Model):
    id: Annotated[str, Field(pattern="^[A-L]$")]
    name: Label
    crop: Label
    stage: Label
    risk: Risk
    priority: int = Field(1, ge=1, le=3)
    sheets: Positive
    minutes: Positive
    value: Positive
    threshold: float | None = Field(None, ge=-100, le=70)


class Plan(Model):
    demo: bool
    now: int = Field(ge=0, le=4102444800)
    deadline: int = Field(ge=0, le=4102444800)
    start: int = Field(default=0, ge=0, le=4102444800)
    crew: Positive
    buffer: int = Field(ge=0)
    sheets: int = Field(ge=0, le=1000000)
    weights: dict[Risk, Annotated[int, Field(ge=1, le=100)]]
    beds: list[Bed] = Field(min_length=1, max_length=12)
    done: list[str] = []

    @model_validator(mode="after")
    def check(self):
        ids = {b.id for b in self.beds}
        if (
            len(ids) != len(self.beds)
            or not set(self.done) <= ids
            or len(set(self.done)) != len(self.done)
            or len(self.weights) != 3
        ):
            raise ValueError("Invalid beds or weights")
        return self


def clock(p):
    return p.now if p.demo else int(time.time())


@app.post("/preview")
def preview(p: Plan):
    return solve(p.model_dump(), clock(p))


def reply(row):
    p = Plan(**row["plan"])
    p.now = clock(p)
    return dict(plan=p, version=row["version"], result=preview(p))


def require(ok):
    if not ok:
        raise HTTPException(409, "Plan changed or action unavailable. Reload latest.")


@app.post("/plans")
def create(p: Plan):
    require(not p.done)
    token = secrets.token_urlsafe(32)
    row = dict(plan=p.model_dump(), version=1, events=[])
    repo.save(token, row, 0)
    return dict(token=token, **reply(row))


def fetch(auth):
    if not auth.startswith("Bearer "):
        raise HTTPException(401)
    token = auth[7:]
    row = repo.get(token)
    if not row:
        raise HTTPException(404, "Session unavailable")
    return token, row


@app.get("/plan")
def read(authorization: str = Header()):
    return reply(fetch(authorization)[1])


class Event(Model):
    id: str = Field(min_length=36, max_length=36)
    version: Positive
    kind: Literal["done", "tear", "add", "advance", "apply"]
    plan: Plan | None = None
    bed: str | None = None


@app.post("/events")
def change(e: Event, authorization: str = Header()):
    token, row = fetch(authorization)
    if e.id in row["events"]:
        return reply(row)
    require(row["version"] == e.version)
    p = Plan(**row["plan"])
    p.now = clock(p)
    if e.kind == "done":
        b = next((b for b in p.beds if b.id == e.bed), None)
        require(b and b.id not in p.done and b.sheets <= p.sheets)
        if p.demo:
            r = preview(p)["schedule"]
            require(r and r[0]["id"] == e.bed)
            p.now = r[0]["end"]
        else:
            require(p.start <= p.now)
        p.sheets -= b.sheets
        p.done.append(b.id)
    elif e.kind == "advance":
        require(p.demo)
        p.now += 60
    elif e.kind == "apply":
        q = e.plan
        require(
            q
            and q.demo == p.demo
            and q.done == p.done
            and (not p.demo or q.now == p.now)
        )
        for b in p.beds:
            if b.id in p.done:
                require(b in q.beds)
        require(not q.start or q.start >= p.now)
        require(preview(q)["ids"])
        p = q
    else:
        p.sheets += 1 if e.kind == "add" else -1
        require(0 <= p.sheets <= 1000000)
    row.update(
        plan=Plan(**p.model_dump()).model_dump(),
        version=e.version + 1,
        events=(row["events"] + [e.id])[-256:],
    )
    repo.save(token, row, e.version)
    print("plan version", row["version"], e.kind)
    return reply(row)


repo = repository()
