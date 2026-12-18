import React, { useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import drill from "../drill.json";
import "./style.css";
type Bed = (typeof drill.beds)[number] & { threshold?: number | null };
type Plan = Omit<typeof drill, "beds" | "done"> & {
  beds: Bed[];
  done: string[];
  start?: number;
};
type Summary = { ids: string[]; points: number; value: number };
type Result = Summary & {
  baseline: Summary;
  schedule: (Bed & {
    start: number;
    end: number;
    latest: number;
    points: number;
  })[];
  excluded: Record<string, string>;
  minutes: number;
  spare: number;
  left: number;
};
type Session = { plan: Plan; result: Result; version: number; token?: string };
const money = (x: number) => "₹" + x.toLocaleString("en-IN");
const stamp = (t: number) =>
  new Date((t + 19800) * 1000).toISOString().slice(0, 16);
const time = (t: number) =>
  new Date(t * 1000).toLocaleTimeString("en-IN", {
    hour: "numeric",
    minute: "2-digit",
    timeZone: "Asia/Kolkata",
  });
async function call<T>(path: string, data?: unknown): Promise<T> {
  const response = await fetch(
    (import.meta.env.VITE_API_URL || "/api") + path,
    {
      method: data ? "POST" : "GET",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + sessionStorage.token,
      },
      body: JSON.stringify(data),
      signal: AbortSignal.timeout(10000),
    },
  );
  if (!response.ok)
    throw Error(
      response.status === 409
        ? "Plan changed or action unavailable. Reload latest."
        : "Check inputs and session. Request failed (" + response.status + ")",
    );
  return response.json();
}
function Schedule({ r, p }: { r: Result; p: Plan }) {
  return (
    <section>
      <h2>Coverage · {r.points} pts</h2>
      {money(r.value)} estimated crop value
      {r.schedule.map((b) => (
        <article key={b.id}>
          <strong>
            {b.id} · {b.crop}
          </strong>{" "}
          · {b.points} pts
          <br />
          {time(b.start)} – {time(b.end)}
          <br />
          Start by {time(b.latest)} · {b.sheets}{" "}
          {b.sheets === 1 ? "sheet" : "sheets"}
        </article>
      ))}
      <p>
        {r.spare} min spare · {r.left} {r.left === 1 ? "sheet" : "sheets"} left
      </p>
      {Object.entries(r.excluded).map(([id, why]) => (
        <p key={id}>
          {id} · {p.beds.find((b) => b.id === id)?.crop} — {why}
        </p>
      ))}
      <details>
        <summary>Highest value first · {r.baseline.points} pts</summary>
        {r.baseline.ids
          .map((id) => p.beds.find((b) => b.id === id)?.crop)
          .join(" → ") || "None"}{" "}
        · {money(r.baseline.value)}. Takes each fitting bed in value order.
        Ignores vulnerability, priority and better combinations.
      </details>
    </section>
  );
}
function App() {
  const [s, set] = useState<Session>(),
    [draft, edit] = useState<Plan>(),
    [preview, show] = useState<Result>(),
    [error, warn] = useState(""),
    [busy, wait] = useState(false);
  async function run(path: string, data?: unknown) {
    wait(true);
    warn("");
    try {
      const next = await call<Session>(path, data);
      if (next.token) sessionStorage.token = next.token;
      show(undefined);
      set(next);
      edit(undefined);
    } catch (e) {
      warn(
        e instanceof TypeError
          ? "Offline or server unavailable. Retry when connected."
          : String(e),
      );
    } finally {
      wait(false);
    }
  }
  useEffect(() => {
    if (sessionStorage.token) void run("/plan");
  }, []);
  useEffect(() => {
    if (s && !s.plan.demo && !draft && !busy && !error) {
      const id = setInterval(() => run("/plan"), 30000);
      return () => clearInterval(id);
    }
  }, [s, draft, busy, error]);
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [!!draft, error, s?.version]);
  useEffect(() => {
    if (preview) document.getElementById("comparison")?.scrollIntoView();
  }, [preview]);
  const p = s?.plan,
    r = s?.result,
    b = r?.schedule[0];
  const lastTap = React.useRef({ kind: "", at: 0 });
  function event(kind: string, plan?: Plan, bed = b?.id) {
    const at = performance.now();
    if (
      kind !== "apply" &&
      lastTap.current.kind === kind &&
      at - lastTap.current.at < 500
    )
      return;
    lastTap.current = { kind, at };
    void run("/events", {
      kind,
      version: s?.version,
      id: crypto.randomUUID(),
      bed,
      plan,
    });
  }
  function reset() {
    sessionStorage.removeItem("token");
    set(undefined);
    edit(undefined);
    show(undefined);
    warn("");
  }
  return (
    <main>
      <header>
        <strong>❄ FrostGuard</strong>
        {(s || draft || error) && (
          <button disabled={busy} onClick={reset}>
            Reset
          </button>
        )}
      </header>
      {error && (
        <aside role="alert">
          {error}{" "}
          {sessionStorage.token && (
            <button onClick={() => run("/plan")}>Reload latest</button>
          )}
        </aside>
      )}
      {busy && <p role="status">Updating plan…</p>}
      <fieldset disabled={busy}>
        {draft ? (
          <Editor
            {...{ draft, s, preview, show }}
            update={(d) => {
              edit(d);
              show(undefined);
              warn("");
            }}
            cancel={() => {
              edit(undefined);
              show(undefined);
              warn("");
            }}
            submit={async () => {
              wait(true);
              try {
                show(await call<Result>("/preview", draft));
              } catch {
                warn("Preview unavailable. Check inputs and connection.");
              } finally {
                wait(false);
              }
            }}
            apply={() => (s ? event("apply", draft) : run("/plans", draft))}
          />
        ) : p && r ? (
          <>
            <div className="tag">
              {p.demo ? "Simulated frost drill" : "Live · server time"} ·{" "}
              {time(p.now)} IST · v{s.version}
            </div>
            <section className="hero" aria-live="polite">
              <h1>
                {b
                  ? "Cover " + b.crop + " next"
                  : p.done.length === p.beds.length
                    ? "All beds covered"
                    : "No bed fits"}
              </h1>
              {!b && p.done.length < p.beds.length && (
                <p>
                  {!p.sheets
                    ? "No usable sheets remain. Add a sheet to recalculate."
                    : !r.minutes
                      ? "No work time remains. Check the deadline and buffer."
                      : "Each remaining bed needs more sheets or time. See the reasons below."}
                </p>
              )}
              {b && (
                <>
                  <p>
                    {b.name} · {b.minutes} min · {b.sheets}{" "}
                    {b.sheets === 1 ? "sheet" : "sheets"}
                  </p>
                  <div className="timing">
                    <div>
                      <small>Start by</small>
                      <strong>{time(b.latest)}</strong>
                    </div>
                    <div>
                      <small>Planned finish</small>
                      <strong>{time(b.end)}</strong>
                    </div>
                  </div>
                  {b.start > p.now && (
                    <p>Scheduled start · {stamp(b.start).replace("T", " ")}</p>
                  )}
                  {r.spare === 0 && (
                    <div className="urgent">
                      No spare minutes. Any delay changes this plan.
                    </div>
                  )}
                  <details>
                    <summary>Why?</summary>
                    {money(b.value)} ÷ 1,000 ×{" "}
                    {p.weights[b.risk as keyof Plan["weights"]]} ({b.risk}) ×{" "}
                    {b.priority} = {b.points} points. First by points in the
                    highest-scoring combination that fits both limits. Ties
                    favor fewer minutes, fewer sheets, then IDs.
                  </details>
                  <button
                    className="primary"
                    disabled={!p.demo && b.start > p.now}
                    onClick={() => event("done")}
                  >
                    Bed done
                  </button>
                </>
              )}
              <p>
                {p.sheets} unused {p.sheets === 1 ? "sheet" : "sheets"} ·{" "}
                {r.minutes} min available
                <br />
                {p.crew} workers · Due {stamp(p.deadline).slice(5, 10)}{" "}
                {time(p.deadline)} · {p.buffer} min buffer
              </p>
              <div className="grid grid-cols-2 gap-2">
                <button disabled={!p.sheets} onClick={() => event("tear")}>
                  Sheet torn
                </button>
                <button onClick={() => event("add")}>Sheet added</button>
              </div>
            </section>
            {p.done.length > 0 &&
              Object.entries(r.excluded)
                .filter(([id]) =>
                  p.beds.some(
                    (x) =>
                      x.id === id &&
                      x.sheets <= p.sheets &&
                      x.minutes > r.minutes,
                  ),
                )
                .map(([id, reason]) => (
                  <aside key={id}>
                    {p.beds.find((x) => x.id === id)?.crop} {reason}.
                  </aside>
                ))}
            {p.done.length > 0 && (
              <p>
                ✓ Covered ·{" "}
                {p.done
                  .map((id) => p.beds.find((x) => x.id === id)?.crop)
                  .join(", ")}
              </p>
            )}
            {!p.demo &&
              (p.start || 0) <= p.now &&
              p.beds.some(
                (x) =>
                  !p.done.includes(x.id) &&
                  x.id !== b?.id &&
                  x.sheets <= p.sheets,
              ) && (
                <details>
                  <summary>Finished a different bed?</summary>
                  <p>
                    If the recommendation changed while you worked, record the
                    bed you actually covered. This consumes its sheets.
                  </p>
                  {p.beds
                    .filter(
                      (x) =>
                        !p.done.includes(x.id) &&
                        x.id !== b?.id &&
                        x.sheets <= p.sheets,
                    )
                    .map((x) => (
                      <button
                        key={x.id}
                        onClick={() => event("done", undefined, x.id)}
                      >
                        Mark {x.name} · {x.crop} done ({x.sheets} sheets)
                      </button>
                    ))}
                </details>
              )}
            <button onClick={() => edit(structuredClone(p))}>
              What if? · Edit inputs
            </button>
            {p.demo && (
              <button onClick={() => event("advance")}>Advance 1 min</button>
            )}
            <Schedule r={r} p={p} />
            {!p.demo && <Weather p={p} />}
          </>
        ) : (
          !busy && (
            <>
              <section className="welcome">
                <div className="tag">Koding Hub · Nursery planner</div>
                <h1>Which bed gets the next cover?</h1>
                <svg viewBox="0 0 320 146" aria-hidden="true">
                  <rect width="320" height="146" rx="20" fill="#cfe7ef" />
                  {[0, 1, 2].map((i) => (
                    <g key={i} transform={`translate(${i * 91} 0)`}>
                      <path d="M12 130L46 50H112L93 130Z" fill="#936548" />
                      {[0, 1, 2].map((j) => (
                        <path
                          key={j}
                          transform={`translate(${76 - j * 10} ${64 + j * 26})`}
                          d="M0 0Q-20 0 -19 -17Q-2 -17 0 -3Q3 -20 20 -19Q19 0 0 0"
                          fill="#24664b"
                        />
                      ))}
                      {i === 1 && (
                        <path
                          d="M12 130Q18 75 93 130L112 50Q78 9 46 50Z"
                          fill="#fffdf4"
                        />
                      )}
                    </g>
                  ))}
                  <text x="15" y="32" fontSize="26" fill="#276184">
                    ❄
                  </text>
                </svg>
                <p>
                  Fit the most planning points into the sheets and crew time you
                  have.
                </p>
                <button
                  className="primary"
                  onClick={() => run("/plans", drill)}
                >
                  Try a frost drill
                </button>
                <small>Simulated · 4 beds, 4 sheets, 30 minutes</small>
                <button
                  onClick={() =>
                    edit({
                      ...drill,
                      demo: false,
                      now: 0,
                      deadline: Math.floor(Date.now() / 60000) * 60 + 3600,
                      beds: [blank("A")],
                    })
                  }
                >
                  Plan my nursery
                </button>
              </section>
            </>
          )
        )}
      </fieldset>
      <footer>
        Points reflect your preferences. They don’t predict damage, survival or
        savings. All times IST.
      </footer>
    </main>
  );
}
function blank(id: string): Bed {
  return {
    id,
    name: "Bed " + id,
    crop: "",
    stage: "",
    risk: "medium",
    value: 0,
    sheets: 1,
    minutes: 0,
    priority: 1,
  };
}
function Editor({
  draft: d,
  s,
  update,
  submit,
  apply,
  cancel,
  preview,
}: {
  draft: Plan;
  s?: Session;
  update: (p: Plan) => void;
  submit: () => void;
  apply: () => void;
  cancel: () => void;
  preview?: Result;
}) {
  const patch = (v: Partial<Plan>) => update({ ...d, ...v });
  function num(
    label: string,
    v: number,
    on: (v: number) => void,
    min = 1,
    max = 1e9,
  ) {
    return (
      <label>
        {label}
        <input
          required
          type="number"
          min={min}
          max={max}
          value={Number.isNaN(v) ? "" : v}
          onChange={(e) => on(e.target.valueAsNumber)}
        />
      </label>
    );
  }
  function date(label: string, v: number, on: (v: number) => void) {
    return (
      <label>
        {label}
        <input
          type="datetime-local"
          required
          value={v ? stamp(v) : ""}
          onChange={(e) =>
            on(
              e.target.value ? Date.parse(e.target.value + "+05:30") / 1000 : 0,
            )
          }
        />
      </label>
    );
  }
  return (
    <form
      onInvalidCapture={(e) => {
        const bed = (e.target as HTMLElement).closest("details");
        if (bed) bed.open = true;
      }}
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
    >
      <div className="tag">
        {d.demo ? "Simulated inputs" : "Nursery inputs"} · IST
      </div>
      <h1>{s ? "What if?" : "Plan my nursery"}</h1>
      <button type="button" onClick={cancel}>
        Discard changes
      </button>
      <section>
        {date("Deadline", d.deadline, (deadline) => patch({ deadline }))}
        {s && (
          <>
            {date(
              "Test start · earlier replay before first drill task only",
              d.start || d.now,
              (t) =>
                patch(
                  d.demo && !d.done.length && t < s.plan.now
                    ? { now: t, start: 0 }
                    : { now: s.plan.now, start: t },
                ),
            )}
            <button
              type="button"
              onClick={() => patch({ now: s.plan.now, start: 0 })}
            >
              Start now
            </button>
          </>
        )}
        <div className="fields">
          {num(
            "Unused sheets",
            d.sheets,
            (sheets) => patch({ sheets }),
            0,
            1000000,
          )}
          {num("Buffer min", d.buffer, (buffer) => patch({ buffer }), 0)}
          {num("Crew size", d.crew, (crew) =>
            patch({
              crew,
              beds: d.beds.map((b) =>
                d.done.includes(b.id) ? b : { ...b, minutes: 0 },
              ),
            }),
          )}
        </div>
        <p>
          Changing crew size clears unfinished durations. Estimate each again
          for the whole team.
        </p>
        {s && <button className="primary">Preview plan</button>}
        <h2>Vulnerability weights</h2>
        <p>
          Points = value in ₹ ÷ 1,000 × weight × priority. Higher points give a
          bed more importance.
        </p>
        <div className="fields weights">
          {Object.entries(d.weights).map(([k, v]) => (
            <React.Fragment key={k}>
              {num(
                k,
                v,
                (n) => patch({ weights: { ...d.weights, [k]: n } }),
                1,
                100,
              )}
            </React.Fragment>
          ))}
        </div>
      </section>
      Split partly coverable beds into separate sections.
      {d.beds.map((b) => {
        const change = (x: Partial<Bed>) =>
          patch({ beds: d.beds.map((a) => (a === b ? { ...b, ...x } : a)) });
        return (
          <details
            key={b.id}
            className="bed"
            open={
              (s?.plan.crew !== d.crew && !d.done.includes(b.id)) ||
              !s?.plan.beds.some((previous) => previous.id === b.id)
            }
          >
            <summary>
              {b.name || "Bed " + b.id} · {b.crop || "New crop"}
              <span>
                {d.done.includes(b.id)
                  ? "Covered"
                  : b.minutes > 0
                    ? b.minutes +
                      " min · " +
                      b.sheets +
                      (b.sheets === 1 ? " sheet" : " sheets")
                    : "Enter crew minutes"}
              </span>
            </summary>
            <fieldset disabled={d.done.includes(b.id)} className="fields">
              {(["name", "crop", "stage"] as const).map((k) => (
                <label key={k}>
                  {k}
                  <input
                    required
                    pattern=".*\S.*"
                    maxLength={60}
                    value={b[k]}
                    onChange={(e) => change({ [k]: e.target.value })}
                  />
                </label>
              ))}
              {num("Value ₹", b.value, (value) => change({ value }))}
              <label>
                Vulnerability
                <select
                  value={b.risk}
                  onChange={(e) => change({ risk: e.target.value })}
                >
                  {Object.keys(d.weights).map((k) => (
                    <option key={k}>{k}</option>
                  ))}
                </select>
              </label>
              {num(
                "Priority",
                b.priority,
                (priority) => change({ priority }),
                1,
                3,
              )}
              {num("Sheets", b.sheets, (sheets) => change({ sheets }))}
              {num("Crew min", b.minutes, (minutes) => change({ minutes }))}
              {!d.demo && (
                <label>
                  Alert °C (optional)
                  <input
                    type="number"
                    step="any"
                    min="-100"
                    max="70"
                    value={b.threshold ?? ""}
                    onChange={(e) =>
                      change({
                        threshold: e.target.value ? +e.target.value : null,
                      })
                    }
                  />
                </label>
              )}
              <button
                disabled={d.beds.length === 1}
                type="button"
                onClick={() => patch({ beds: d.beds.filter((a) => a !== b) })}
              >
                Remove {b.id}
              </button>
            </fieldset>
          </details>
        );
      })}
      <button
        type="button"
        disabled={d.beds.length >= 12}
        onClick={() =>
          patch({
            beds: [
              ...d.beds,
              blank(
                [..."ABCDEFGHIJKL"].find(
                  (id) => !d.beds.some((b) => b.id === id),
                )!,
              ),
            ],
          })
        }
      >
        + Add bed
      </button>
      <button className="primary">Preview plan</button>
      {preview && (
        <>
          <div id="comparison" className="md:grid md:grid-cols-2 gap-3">
            {s && (
              <div>
                <h2>Original</h2>
                <Schedule p={s.plan} r={s.result} />
              </div>
            )}
            <div>
              <h2>Simulation</h2>
              <p>
                {d.sheets} unused {d.sheets === 1 ? "sheet" : "sheets"} ·{" "}
                {preview.minutes} min available
              </p>
              <Schedule p={d} r={preview} />
            </div>
          </div>
          {s &&
          (d.now !== s.plan.now ||
            (!!d.start && d.start < s.plan.now) ||
            !preview.ids.length) ? (
            <aside>
              Preview only. Choose a feasible start at or after now.
            </aside>
          ) : (
            <button type="button" className="primary" onClick={apply}>
              {s ? "Apply changes" : "Confirm nursery plan"}
            </button>
          )}
          <button type="button" onClick={cancel}>
            Discard
          </button>
        </>
      )}
    </form>
  );
}
function Weather({ p }: { p: Plan }) {
  const [data, set] = useState<{
      time: number[];
      temperature_2m: number[];
      location: string;
      at: number;
    }>(),
    [status, msg] = useState("");
  async function load(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    set(undefined);
    msg("Checking forecast…");
    const f = new FormData(e.currentTarget),
      location = f.get("latitude") + ", " + f.get("longitude");
    try {
      const res = await fetch(
        "https://api.open-meteo.com/v1/forecast?" +
          new URLSearchParams({
            latitude: String(f.get("latitude")),
            longitude: String(f.get("longitude")),
            hourly: "temperature_2m",
            forecast_hours: "25",
            timeformat: "unixtime",
          }),
        { signal: AbortSignal.timeout(5000) },
      );
      const { hourly } = await res.json();
      if (
        !res.ok ||
        !hourly.time?.length ||
        hourly.time.length !== hourly.temperature_2m.length ||
        !hourly.temperature_2m.every(Number.isFinite)
      )
        throw Error();
      set({ ...hourly, location, at: Date.now() / 1000 });
      msg("");
    } catch {
      msg(
        "Forecast unavailable. Use your local warning and edit the plan manually.",
      );
    }
  }
  const hours =
    data?.time
      .map((t, i) => ({ t, c: data.temperature_2m[i] }))
      .filter((h) => h.t >= p.now) || [];
  const first = hours.find((h) =>
    p.beds.some((b) => b.threshold != null && h.c <= b.threshold),
  );
  return (
    <section className="weather">
      <h2>Hourly forecast</h2>
      <p>
        Use a local warning manually or share coordinates with Open-Meteo.
        Regional estimate only.
      </p>
      <form onSubmit={load}>
        <div className="fields">
          {["latitude", "longitude"].map((k, i) => (
            <label key={k}>
              {k}
              <input
                required
                name={k}
                type="number"
                step="any"
                min={i ? -180 : -90}
                max={i ? 180 : 90}
              />
            </label>
          ))}
        </div>
        <button disabled={status === "Checking forecast…"}>
          Check forecast
        </button>
      </form>
      <div role="status">{status}</div>
      {data && !hours.length && (
        <aside>No upcoming readings. Refresh or use a local warning.</aside>
      )}
      {data && hours.length > 0 && (
        <>
          <p>
            {data.location} · retrieved {stamp(data.at)} IST
            <br />
            {stamp(hours[0].t)} to {stamp(hours.at(-1)!.t)} · minimum{" "}
            {Math.min(...hours.map((h) => h.c))}°C
          </p>
          {first ? (
            <aside>
              Forecast alert · {stamp(first.t)} · {first.c}°C ·{" "}
              {p.beds
                .filter((b) => b.threshold != null && first.c <= b.threshold)
                .map((b) => b.crop + " " + b.stage)
                .join(", ")}
            </aside>
          ) : (
            "No configured threshold crossed."
          )}
        </>
      )}
      <p>
        <a href="https://open-meteo.com/">Weather data by Open-Meteo</a> ·{" "}
        <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a> ·
        minimum and alerts calculated here.
      </p>
    </section>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
