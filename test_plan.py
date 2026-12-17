import json
from api.optimizer import solve


def drill():
    return json.load(open("drill.json"))


def test_drill():
    p = drill()
    for s, early, ids, points, value in [
        (4, 0, "BC", 140, 55000),
        (5, 0, "BC", 140, 55000),
        (4, 600, "BC", 140, 55000),
        (5, 600, "AB", 210, 70000),
    ]:
        r = solve(dict(p, sheets=s), p["now"] - early)
        assert (r["ids"], r["points"], r["value"]) == (list(ids), points, value)
        if not early and s == 4:
            assert r["baseline"] == dict(ids=["A"], points=120, value=40000)
    for s, elapsed, i in [(1, 900, "D"), (2, 900, "C"), (2, 960, "D")]:
        assert solve(dict(p, done=["B"], sheets=s), p["now"] + elapsed)["ids"] == [i]


def test_limits():
    p = drill()
    assert not solve(p, p["deadline"])["ids"]
    assert not solve(dict(p, sheets=0), p["now"])["ids"]
    a = p["beds"][0]
    b = dict(a, id="B")
    p["beds"] = [b, a]
    for key, i in [("value", "A"), ("sheets", "B"), ("minutes", "B")]:
        b.update(a, id="B")
        if i == "B":
            b[key] -= 1
        assert solve(p, p["now"])["ids"] == [i]


def test_events(tmp_path, monkeypatch):
    from fastapi.testclient import TestClient
    from api.main import app, handler
    import uuid

    monkeypatch.setenv("DB", str(tmp_path / "test.db"))
    c = TestClient(app)
    assert (
        json.loads(handler(json.load(open("event.json")), None)["body"])["points"]
        == 140
    )
    assert not list(tmp_path.iterdir())
    token = c.post("/plans", json=drill()).json()["token"]
    h = {"Authorization": "Bearer " + token}

    def post(kind, v, id=None):
        return c.post(
            "/events",
            headers=h,
            json=dict(kind=kind, version=v, id=id or str(uuid.uuid4()), bed="B"),
        )

    key = str(uuid.uuid4())
    assert post("done", 1, key).json()["plan"]["sheets"] == 2
    assert post("done", 1, key).json()["version"] == 2
    assert post("tear", 1).status_code == 409
    assert post("tear", 2).json()["result"]["ids"] == ["D"]
    assert post("add", 3).json()["result"]["ids"] == ["C"]
    assert post("advance", 4).json()["result"]["ids"] == ["D"]
    assert c.get("/plan", headers=h).json()["plan"]["done"] == ["B"]


def test_apply_and_isolation(tmp_path, monkeypatch):
    from fastapi.testclient import TestClient
    from api.main import app
    from uuid import uuid4

    monkeypatch.setenv("DB", str(tmp_path / "isolated.db"))
    c = TestClient(app)

    def create():
        return {
            "Authorization": "Bearer " + c.post("/plans", json=drill()).json()["token"]
        }

    a, b = create(), create()

    def read(h):
        return c.get("/plan", headers=h).json()

    def update(p):
        return c.post(
            "/events",
            headers=a,
            json=dict(kind="apply", version=1, id=str(uuid4()), plan=p),
        )

    p = drill()
    p["sheets"] = 5
    p["now"] -= 600
    assert c.post("/preview", json=p).json()["points"] == 210
    assert read(a)["plan"]["sheets"] == 4
    assert update(p).status_code == 409
    p["now"] += 600
    p["beds"][0]["minutes"] = 15
    assert update(p).json()["result"]["points"] == 210
    assert read(b)["result"]["points"] == 140
    p["beds"] *= 4
    assert c.post("/preview", json=p).status_code == 422


def test_live_time(monkeypatch):
    from api.main import Plan, preview
    import time

    p = drill()
    p["demo"] = False
    p["deadline"] = int(time.time()) - 10
    p["now"] = 0
    assert preview(Plan(**p))["minutes"] == 0


def test_twelve_beds_and_fractional_points():
    p = drill()
    p["beds"] = [
        dict(p["beds"][0], id=i, value=1001, sheets=1, minutes=2)
        for i in "LKJIHGFEDCBA"
    ]
    p.update(sheets=12, buffer=6)
    result = solve(p, p["now"])
    assert result["points"] == 36.036
    assert result["ids"] == list("ABCDEFGHIJKL")
    assert result["spare"] == 0
    assert solve(p, p["now"] + 1)["ids"] == list("ABCDEFGHIJK")
