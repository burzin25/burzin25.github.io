import { StrictMode, useState } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource-variable/geist";
import "@fontsource-variable/geist-mono";
import "./styles.css";
import data from "./data/ops.json";

const base = import.meta.env.BASE_URL;
const REPO = "https://github.com/burzin25/Autonomous-Manufacturing-Intelligence-Platform";

/* ---------- data ---------- */
type Top = { ts: string; usage: number; z: number; load: string; day: string; pct: number; z_in_type: number | null };
type Run = {
  question: string;
  plan: {
    intent: string;
    top_n: number;
    baseline_scope: string;
    filters: { start_ts: string | null; end_ts: string | null; load_type: string | null; week_status: string | null; day_of_week: string | null };
    comparison: { mode: string; start_ts: string | null; end_ts: string | null };
    explain: string[];
  };
  rows_total: number;
  rows_window: number;
  windows: { a: string[]; b: string[]; rows_b: number };
  local: Record<string, number | null>;
  global: Record<string, number | null>;
  by_load: Record<string, number>;
  by_week: Record<string, number>;
  compare: Record<string, number | string | null>;
  deltas: Record<string, number | null>;
  top: Top[];
  corr: [string, number][];
  spike_section: string;
  daily_a: number[];
  daily_b: number[];
};
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const RUNS = data.runs as unknown as Record<string, Run>;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const G = Object.fromEntries((data.guards as any[]).map((g) => [g.id, g])) as Record<string, any>;
const X = data.extra;

const RUN_LIST: { id: string; label: string }[] = [
  { id: "nov", label: "November vs October" },
  { id: "jul", label: "July vs June" },
  { id: "feb", label: "February vs January" },
  { id: "readme", label: "Max-load Tuesdays (saved run)" },
];

const nf = (x: number | null | undefined, d = 1) =>
  x == null ? "n/a" : x.toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d });
const sgn = (x: number | null | undefined, d = 1) => (x == null ? "n/a" : `${x > 0 ? "+" : x < 0 ? "−" : ""}${nf(Math.abs(x), d)}`);
const day = (s: string) => s.slice(0, 10);
const DRIVER: Record<string, string> = {
  co2_tco2: "CO2 (tCO2)",
  lagging_reactive_kvarh: "Lagging reactive power",
  leading_reactive_kvarh: "Leading reactive power",
  lagging_pf: "Lagging power factor",
  leading_pf: "Leading power factor",
  nsm: "Time of day (NSM)",
};

/* ---------- small pieces ---------- */
function Lines({ a, b }: { a: number[]; b: number[] }) {
  const W = 640, H = 190, L = 38, R = 10, T = 10, B = 22;
  const max = Math.max(1, ...a, ...b) * 1.08;
  const n = Math.max(a.length, b.length, 2);
  const x = (i: number) => L + (i / (n - 1)) * (W - L - R);
  const y = (v: number) => T + (1 - v / max) * (H - T - B);
  const path = (s: number[]) => s.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join("");
  const ticks = [0, max / 2, max];
  return (
    <svg className="chart op-ch" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Daily mean usage in the window and in the comparison window">
      {ticks.map((t) => (
        <g key={t}>
          <line className="grid-l" x1={L} x2={W - R} y1={y(t)} y2={y(t)} />
          <text className="ax" x={L - 6} y={y(t) + 4} textAnchor="end">{Math.round(t)}</text>
        </g>
      ))}
      {b.length > 0 && <path className="ln" d={path(b)} style={{ stroke: "var(--accent)" }} />}
      <path className="ln" d={path(a)} style={{ stroke: "var(--ink)" }} />
      <text className="ax" x={L} y={H - 6}>day 1</text>
      <text className="ax" x={W - R} y={H - 6} textAnchor="end">day {n}</text>
    </svg>
  );
}

function Hist() {
  const W = 640, H = 210, L = 44, R = 8, T = 8, B = 28;
  const bins = X.bins;
  const nb = X.hist.length;
  const max = Math.max(...X.hist);
  const bw = (W - L - R) / nb;
  const y = (v: number) => T + (1 - v / max) * (H - T - B);
  const order: [string, string][] = [["Maximum_Load", "#0B1B33"], ["Medium_Load", "#7a8591"], ["Light_Load", "#c9cfd2"]];
  const bt = X.bytype as Record<string, number[]>;
  return (
    <svg className="chart op-ch" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Histogram of 15-minute usage readings across the year, split by load type">
      {[0, 0.5, 1].map((t) => (
        <g key={t}>
          <line className="grid-l" x1={L} x2={W - R} y1={y(max * t)} y2={y(max * t)} />
          <text className="ax" x={L - 6} y={y(max * t) + 4} textAnchor="end">{Math.round((max * t) / 1000)}k</text>
        </g>
      ))}
      {Array.from({ length: nb }).map((_, i) => {
        let acc = 0;
        return (
          <g key={i}>
            {order.map(([k, c]) => {
              const v = bt[k][i];
              const top = y(acc + v), bottom = y(acc);
              acc += v;
              return <rect key={k} x={L + i * bw + 1} width={bw - 2} y={top} height={Math.max(0, bottom - top)} fill={c} />;
            })}
            {i % 2 === 0 && <text className="ax" x={L + i * bw} y={H - 8}>{bins[i]}</text>}
          </g>
        );
      })}
    </svg>
  );
}

function Who({ kind, children }: { kind: "p" | "py" | "llm"; children: string }) {
  return <i className={`op-who ${kind}`}>{children}</i>;
}

/* ---------- Tab 1: ask a question ---------- */
const STAGES: { label: string; who: string; kind: "p" | "py" | "llm" }[] = [
  { label: "Question", who: "Person", kind: "p" },
  { label: "Plan", who: "LLM planner", kind: "llm" },
  { label: "Slice", who: "Python", kind: "py" },
  { label: "Compute", who: "Python", kind: "py" },
  { label: "Evidence", who: "Python", kind: "py" },
  { label: "Report", who: "LLM writer", kind: "llm" },
];

function StageBody({ id, step }: { id: string; step: number }) {
  const r = RUNS[id];
  const f = r.plan.filters;
  const cmpOk = r.windows.rows_b > 0;
  if (step === 0)
    return (
      <div className="panel">
        <h3 className="sp-t">1 · A person asks</h3>
        <p className="lead op-q">“{r.question}”</p>
        <p className="note">
          In the app this goes into a text box, next to optional filters (dates, load type, weekday or weekend, day of week), a comparison mode and a “top anomalies” slider.
        </p>
      </div>
    );
  if (step === 1)
    return (
      <div className="sp-grid">
        <div className="panel">
          <h3 className="sp-t">2 · The plan, as a structured object</h3>
          <table className="sp-tbl">
            <tbody>
              <tr><td>Intent</td><td>{r.plan.intent.replace("_", " ")}</td></tr>
              <tr><td>Window</td><td>{day(f.start_ts ?? "")} to {day(f.end_ts ?? "")}</td></tr>
              <tr><td>Load type</td><td>{f.load_type ?? "any"}</td></tr>
              <tr><td>Weekday or weekend</td><td>{f.week_status ?? "any"}</td></tr>
              <tr><td>Day of week</td><td>{f.day_of_week ?? "any"}</td></tr>
              <tr><td>Compare with</td><td>{r.plan.comparison.start_ts ? `${day(r.plan.comparison.start_ts)} to ${day(r.plan.comparison.end_ts ?? "")}` : "the window before"}</td></tr>
              <tr><td>Anomalies to list</td><td>{r.plan.top_n}</td></tr>
              <tr><td>Sections to explain</td><td>{r.plan.explain.length} (anomalies, baselines, comparison, load types, weekday vs weekend, correlations)</td></tr>
            </tbody>
          </table>
        </div>
        <div className="panel">
          <h3 className="sp-t">What is real here</h3>
          <p className="sp-result bad" style={{ margin: 0 }}>
            <b>The planner is not replayed.</b> In the app, gpt-4o-mini fills in this plan. Here I wrote the plan by hand, then ran it through the project's own plan schema and clamping code, so it is valid but it is not the model's output.
          </p>
          <p className="note" style={{ margin: 0 }}>
            The plan is a typed object, not free text. That is what lets plain Python, not the model, decide which rows to read and what to calculate.
          </p>
        </div>
      </div>
    );
  if (step === 2)
    return (
      <div className="panel">
        <h3 className="sp-t">3 · Python slices the data</h3>
        <div className="facts op-facts3">
          <div><b>{r.rows_total.toLocaleString("en-US")}</b><span>readings in the file (one year, every 15 minutes)</span></div>
          <div><b>{r.rows_window.toLocaleString("en-US")}</b><span>readings in the window</span></div>
          <div><b>{r.windows.rows_b.toLocaleString("en-US")}</b><span>readings in the comparison window</span></div>
        </div>
        <table className="sp-tbl">
          <thead><tr><th>Window</th><th>From</th><th>To</th></tr></thead>
          <tbody>
            <tr><td>This window</td><td>{r.windows.a[0]}</td><td>{r.windows.a[1]}</td></tr>
            <tr className={cmpOk ? "" : "drop"}><td>Comparison</td><td>{r.windows.b[0]}</td><td>{r.windows.b[1]}</td></tr>
          </tbody>
        </table>
        {cmpOk ? (
          <p className="note" style={{ margin: 0 }}>The comparison window is worked out in code: the same length as the window, ending one minute before the window starts, with the same filters.</p>
        ) : (
          <p className="sp-result bad">
            The planner chose a comparison window in December 2022, but the data only covers 2018. Zero rows match, so the comparison is skipped and the report says “Insufficient data for comparison.” This run was recorded before the planner's instructions were fixed. See Guardrails.
          </p>
        )}
      </div>
    );
  if (step === 3) {
    const rows: [string, string][] = [["Mean", "usage_mean"], ["Median", "usage_median"], ["95th percentile", "usage_p95"], ["99th percentile", "usage_p99"]];
    return (
      <div className="sp-grid">
        <div className="panel">
          <h3 className="sp-t">4 · Python computes, in kWh per 15 minutes</h3>
          <table className="sp-tbl">
            <thead><tr><th></th><th>This window</th><th>Whole year</th></tr></thead>
            <tbody>
              {rows.map(([l, k]) => (
                <tr key={k}><td>{l}</td><td>{nf(r.local[k], 2)}</td><td>{nf(r.global[k], 2)}</td></tr>
              ))}
            </tbody>
          </table>
          {cmpOk && r.compare.mean_delta_pct != null && (
            <p className="sp-result good" style={{ margin: 0 }}>
              Mean usage is <b>{sgn(r.compare.mean_delta_pct as number)}%</b> against the comparison window ({nf(r.compare.window_b_usage_mean as number, 2)} to {nf(r.compare.window_a_usage_mean as number, 2)} kWh).
            </p>
          )}
          <h4 className="mini" style={{ margin: "6px 0 0" }}>Mean usage by load type</h4>
          <table className="sp-tbl">
            <tbody>
              {Object.entries(r.by_load).map(([k, v]) => (
                <tr key={k}><td>{k.replace("_", " ")}</td><td>{nf(v, 2)}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="panel">
          <h3 className="sp-t">Daily mean usage</h3>
          <Lines a={r.daily_a} b={cmpOk ? r.daily_b : []} />
          <p className="op-leg">
            <span><i className="op-sw" style={{ background: "var(--ink)" }} />This window</span>
            {cmpOk && <span><i className="op-sw" style={{ background: "var(--accent)" }} />Comparison window</span>}
          </p>
          <p className="note" style={{ margin: 0 }}>All of these come from pandas and numpy. The model never sees the raw rows and never does arithmetic.</p>
        </div>
      </div>
    );
  }
  if (step === 4)
    return (
      <div className="sp-grid">
        <div className="panel">
          <h3 className="sp-t">5 · The biggest spikes</h3>
          <table className="sp-tbl">
            <thead><tr><th>When</th><th>kWh</th><th>Score</th><th>Rarity</th></tr></thead>
            <tbody>
              {r.top.map((t) => (
                <tr key={t.ts}>
                  <td>{t.ts.slice(5, 10)} {t.ts.slice(11)}<br /><small className="sp-dim">{t.day}, {t.load.replace("_", " ").toLowerCase()}</small></td>
                  <td>{nf(t.usage, 2)}</td>
                  <td>{nf(t.z, 1)}</td>
                  <td>{t.pct >= 99.995 ? "highest seen" : `${nf(t.pct, 2)}th`}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="note" style={{ margin: 0 }}>
            Score is a robust z-score using the median and MAD. Rarity is where the reading ranks among all 35,040 readings in the year.
          </p>
        </div>
        <div className="panel">
          <h3 className="sp-t">What moves with usage</h3>
          <div className="op-bars">
            {r.corr.map(([k, v]) => (
              <div key={k} className="op-bar">
                <span>{DRIVER[k] ?? k}</span>
                <i><b className={v < 0 ? "neg" : ""} style={{ width: `${Math.abs(v) * 100}%` }} /></i>
                <em>{v < 0 ? "−" : ""}{nf(Math.abs(v), 2)}</em>
              </div>
            ))}
          </div>
          <p className="note" style={{ margin: 0 }}>
            Association, not cause. And CO2 is close to a rescaled copy of usage, so its high score tells you little. The “What the data shows” tab has the details.
          </p>
        </div>
      </div>
    );
  const body = r.spike_section.split("\n").slice(1).join("\n").replace(/\*\*/g, "").trim();
  return (
    <div className="sp-body">
      <div className="panel">
        <h3 className="sp-t">6a · The section Python guarantees</h3>
        <p className="note" style={{ margin: 0 }}>
          The report must include “What was elevated during the top spikes”. If the model leaves it out, the code adds this version itself, built only from the computed numbers. A driver is listed when it was above its own 95th percentile in the window.
        </p>
        <div className="sp-log" style={{ whiteSpace: "pre-wrap" }}>{body}</div>
      </div>
      <div className="panel">
        <h3 className="sp-t">6b · The written report</h3>
        {id === "readme" ? (
          <>
            <img className="op-shot" src={`${base}ops/real-report.png`} alt="Part of a report from the app: window summary, global context, top anomalies and drivers" loading="lazy" />
            <p className="note" style={{ margin: 0 }}>
              A real report from the app, taken from the screenshots in the project README. I checked every figure in this excerpt against the numbers on this page, and they match.
            </p>
          </>
        ) : (
          <p className="sp-result bad" style={{ margin: 0 }}>
            <b>Not replayed.</b> In the app, gpt-4o-mini turns the evidence into a written report. I can't run the model from this site, and an invented paragraph would defeat the point. Pick “Max-load Tuesdays (saved run)” to see a real report.
          </p>
        )}
      </div>
    </div>
  );
}

function Ask() {
  const [id, setId] = useState("nov");
  const [step, setStep] = useState(0);
  const r = RUNS[id];
  return (
    <>
      <div className="panel">
        <h2 className="mini" style={{ margin: 0 }}>Pick a question</h2>
        <div className="seg" role="group" aria-label="Question">
          {RUN_LIST.map((x) => (
            <button key={x.id} type="button" aria-pressed={id === x.id} onClick={() => { setId(x.id); setStep(0); }}>{x.label}</button>
          ))}
        </div>
        <p className="note" style={{ margin: 0 }}>“{r.question}”</p>
      </div>

      <div className="sp-rail" role="tablist" aria-label="Stages">
        {STAGES.map((s, i) => (
          <button key={s.label} type="button" role="tab" aria-selected={i === step} className={`sp-stage ${i < step ? "ok" : i === step ? "now" : "wait"}`} onClick={() => setStep(i)}>
            <span>{i + 1}</span>
            <b>{s.label}</b>
            <Who kind={s.kind}>{s.who}</Who>
          </button>
        ))}
      </div>

      <StageBody id={id} step={step} />

      <div className="sp-ctl">
        <button type="button" className="act" disabled={step === 0} onClick={() => setStep(step - 1)}>← Back</button>
        <button type="button" className="act primary" disabled={step === STAGES.length - 1} onClick={() => setStep(step + 1)}>Next →</button>
        <span className="sp-pos">Step {step + 1} of {STAGES.length}</span>
      </div>
    </>
  );
}

/* ---------- Tab 2: guardrails ---------- */
function KV({ rows }: { rows: [string, string][] }) {
  return (
    <dl className="op-kv">
      {rows.map(([k, v], i) => (
        <div key={`${k}-${i}`}><dt>{k}</dt><dd>{v}</dd></div>
      ))}
    </dl>
  );
}

function Guard({ title, q, from, to, why, gap, fixed, fix }: { title: string; q?: string; from: [string, string][]; to: [string, string][]; why: string; gap?: boolean; fixed?: string; fix?: string }) {
  return (
    <div className={`panel op-guard ${gap ? "gap" : ""} ${fixed ? "fixed" : ""}`}>
      <h3 className="sp-t">{fixed ?? (gap ? "Still open" : "Works")} · {title}</h3>
      {q && <p className="note" style={{ margin: 0 }}>Question: “{q}”</p>}
      <div className="op-io">
        <div><h4 className="mini">Goes in</h4><KV rows={from} /></div>
        <span aria-hidden="true">→</span>
        <div><h4 className="mini">Comes out</h4><KV rows={to} /></div>
      </div>
      <p className="note" style={{ margin: 0 }}>{why}</p>
      {fix && <p className="sp-result bad" style={{ margin: 0 }}><b>What's still open:</b> {fix}</p>}
    </div>
  );
}

function Guards() {
  const inv = G.invented, asked = G.asked, tn = G.topn, sc = G.schema, gap = G.gap, hy = G.hyphen, un = G.unlike, em = G.empty;
  return (
    <>
      <div className="panel">
        <h3 className="mini" style={{ margin: 0 }}>Why guardrails</h3>
        <p className="lead" style={{ margin: 0 }}>
          The model plans, so its plan can be wrong. The project puts plain code between the plan and the data. Everything below is the project's own code, run on the inputs shown. Nothing is mocked except the model itself.
        </p>
      </div>

      <h2 className="sp-h">What works</h2>
      <Guard
        title="invented filters are dropped" q={inv.question}
        from={[["Load type", inv.before.load_type], ["Week status", inv.before.week_status], ["Baseline", inv.before.baseline_scope], ["Dates", `${inv.before.start} to ${inv.before.end}`]]}
        to={[["Load type", "any"], ["Week status", "any"], ["Baseline", inv.after.baseline_scope], ["Dates", `${inv.after.start} to ${inv.after.end}`]]}
        why="A filter is kept only if the question mentions it, so a model can't quietly narrow the data. The baseline is always read both locally and globally, and bare dates get explicit start and end times."
      />
      <Guard
        title="a filter the question asks for is kept" q={asked.question}
        from={[["Week status", asked.before.week_status]]} to={[["Week status", asked.after.week_status]]}
        why="The same check, the other way round."
      />
      <Guard
        title="plan size is clamped"
        from={tn.tn.map((t: { asked: number }) => ["Planner asks for", `top ${t.asked}`] as [string, string])}
        to={tn.tn.map((t: { kept: number }) => ["Report lists", `top ${t.kept}`] as [string, string])}
        why="The number of anomalies is held between 10 and 20 so reports stay readable and a bad plan can't make an oversized one."
      />
      <Guard
        title="a made-up value fails the schema"
        from={[["Load type", "Ultra_Load"]]} to={[["Result", "rejected"], ["Why", sc.error]]}
        why="The plan is a typed object. Load type can only be light, medium or maximum, so an invented category never reaches the data."
      />
      <Guard
        title="no rows, no report" q="Investigate August 2019."
        from={[["Rows in the window", `${em.rows}`]]} to={[["Result", "stops"], ["Message", em.message]]}
        why="The file only covers 2018. With zero rows the run stops with a message. It doesn't ask the model to write a report about nothing."
      />

      <h2 className="sp-h">Gaps I found, and what happened to them</h2>
      <p className="note" style={{ margin: 0 }}>I found these by running the project's code on real inputs. I then fixed them in the repo and added tests that fail on the old code. The numbers below are from the fixed code.</p>
      <Guard
        fixed="Fixed" title="a filter the question did ask for was dropped" q={hy.question}
        from={[["Planner returned", "load type: Maximum_Load"]]} to={[["Load type after the check", hy.after.load_type ?? "any"]]}
        why="The check looked for “maximum load” or “maximum_load” in the question, so a hyphen threw a correct filter away. The answer then covered the wrong rows. Hyphens, underscores and spaces are now treated alike, and a test covers each spelling."
      />
      <Guard
        gap fixed="Partly fixed" title="a comparison window outside the data"
        from={[["Planner returned", "compare with 2022-12-01 to 2022-12-31"], ["Data covers", `${X.span[0]} to ${X.span[1]}`]]}
        to={[["Rows in that window", `${gap.rows_b}`], ["Report says", gap.result.note]]}
        why="This happened in the saved run on the Ask tab, which was recorded before the fix. The cause was that the planner's instruction text in the repo was a copy of the report prompt, so nothing told it what dates the data covers. It now has its own instructions that state the date range, and a test checks them. I could not re-run the live planner here, so there is no new recording."
        fix="If a window does come back empty, the code skips the comparison instead of falling back to the computed one."
      />
      <Guard
        fixed="Fixed" title="the comparison wasn't like for like"
        from={[["Window", "February, weekends only"], ["Comparison", "the 28 days before, weekends only"]]}
        to={[["Mean usage", `${nf(un.a, 2)} vs ${nf(un.b_like, 2)} kWh`], ["Change reported", `${sgn(un.pct_like)}%`]]}
        why={`The filters used to apply to the window but not to the comparison, so weekends were compared with every day: ${nf(un.b_all, 2)} kWh and a change of ${sgn(un.pct_all)}%. The comparison window now gets the same load type, week status and day-of-week filters. A test checks the row counts.`}
      />

      <div className="panel">
        <h3 className="sp-t">One more guarantee</h3>
        <p className="note" style={{ margin: 0 }}>
          The report must contain a section called “What was elevated during the top spikes”. If the model leaves it out, the code appends it, built from the computed numbers (you saw it on the Report stage). That makes one section of every report independent of what the model chooses to write.
        </p>
      </div>
    </>
  );
}

/* ---------- Tab 3: what the data shows ---------- */
function DataTab() {
  const nov = RUNS.nov.top.slice(0, 3);
  const under10 = (X.hist[0] / X.rows) * 100;
  return (
    <>
      <div className="panel">
        <h3 className="mini" style={{ margin: 0 }}>My own checks on the same data</h3>
        <p className="lead" style={{ margin: 0 }}>
          These are not part of the project's code. I ran them while checking the numbers, because they change how you should read what the tool says.
        </p>
      </div>

      <div className="panel">
        <h3 className="sp-t">1 · Usage has two modes</h3>
        <Hist />
        <p className="op-leg">
          <span><i className="op-sw" style={{ background: "#0B1B33" }} />Maximum load</span>
          <span><i className="op-sw" style={{ background: "#7a8591" }} />Medium load</span>
          <span><i className="op-sw" style={{ background: "#c9cfd2" }} />Light load</span>
        </p>
        <p className="note" style={{ margin: 0 }}>
          Horizontal axis: kWh per 15-minute reading. About {Math.round(under10)}% of the {X.rows.toLocaleString("en-US")} readings are under 10 kWh, which is the plant idling. The rest spread out from about 10 to 160 kWh while it runs. A baseline built on both modes at once is a blur of the two.
        </p>
      </div>

      <div className="panel">
        <h3 className="sp-t">2 · Why the top spikes look so extreme</h3>
        <table className="sp-tbl">
          <thead><tr><th>Top spikes, November</th><th>kWh</th><th>Score vs the whole month</th><th>Score vs its own load type</th></tr></thead>
          <tbody>
            {nov.map((t) => (
              <tr key={t.ts}><td>{t.ts.slice(5, 10)} {t.ts.slice(11)} · {t.load.replace("_", " ").toLowerCase()}</td><td>{nf(t.usage, 2)}</td><td>{nf(t.z, 1)}</td><td>{nf(t.z_in_type, 1)}</td></tr>
            ))}
          </tbody>
        </table>
        <p className="note" style={{ margin: 0 }}>
          Against the whole month a 150 kWh reading scores about 45, because most readings are idle. Against other readings with the same load type it scores about 3: a high reading, not a freak one. In November, {X.top20_types.Maximum_Load} of the top 20 “anomalies” were maximum-load readings and {X.top20_types.Medium_Load} were medium-load. So the list is largely “the plant ran hard”.
        </p>
        <p className="sp-result bad" style={{ margin: 0 }}><b>What I'd change:</b> score each reading against its own load type, and keep the whole-window score as a second column.</p>
      </div>

      <div className="panel">
        <h3 className="sp-t">3 · The CO2 “driver” is mostly usage again</h3>
        <div className="facts op-facts3">
          <div><b>{nf(X.corr_co2_full, 2)}</b><span>correlation of tCO2 with kWh over the year</span></div>
          <div><b>{X.co2_zero_rows.toLocaleString("en-US")}</b><span>of {X.rows.toLocaleString("en-US")} readings show 0.00 tCO2</span></div>
          <div><b>≈{X.co2_slope}</b><span>tCO2 per kWh on readings above 50 kWh</span></div>
        </div>
        <p className="note" style={{ margin: 0 }}>
          tCO2 behaves like kWh times a fixed factor, rounded to two decimals. That is why CO2 tops every correlation list at about 0.99. It restates usage, so it isn't telling you what pushed usage up. Lagging reactive power and time of day are more useful to look at.
        </p>
        <p className="sp-result bad" style={{ margin: 0 }}><b>What I'd change:</b> leave derived columns out of the driver ranking, and say so in the report.</p>
      </div>
    </>
  );
}

/* ---------- Tab 4: how it is built ---------- */
type Part = { id: string; name: string; sub: string; what: string; why: string; facts: string[] };
const PARTS: Part[] = [
  { id: "ui", name: "Interface", sub: "ui.py · 375 lines · Gradio", what: "A web form. Upload a CSV or use the default file, type a question, set optional filters, a comparison mode and how many anomalies to list.", why: "Streaming progress means the person sees each stage as it happens, not a spinner.", facts: ["Shows the report, a top-anomalies table and a correlations table", "Shows run metadata, and offers report.md, findings.json and anomalies.csv to download", "Filters set in the form win over what the planner chose"] },
  { id: "orch", name: "Orchestrator", sub: "orchestrator.py · 582 lines", what: "Runs the whole pipeline as a generator that emits events: status, meta, plan, findings, report, error.", why: "One generator feeds both the command line and the web form, and the form can stream it.", facts: ["Loads the data, calls the planner, slices rows, computes, calls the report agent", "Stops with an error if no rows match", "Attaches a trace id so the run can be opened in the OpenAI trace viewer"] },
  { id: "plan", name: "Planner agent", sub: "planner_agent.py · schemas.py · gpt-4o-mini", what: "Turns the question into an AnalysisPlan: intent, filters, comparison, how many anomalies, which sections to explain.", why: "Returning a typed object, not prose, is what keeps the model away from the data.", facts: ["Output type is a pydantic model, so a made-up value fails validation", "Never sees raw rows", "Its instructions used to be a copy of the report prompt; now its own, with the data's date range"] },
  { id: "guard", name: "Plan guardrails", sub: "inside orchestrator.py", what: "Plain Python between the plan and the data: clamps the plan size, forces the baseline, drops filters the question didn't ask for, normalises dates.", why: "Don't trust model output blindly. Check it in code.", facts: ["Top anomalies held between 10 and 20", "Baseline always local and global", "If the report lacks the spike section, appends one"] },
  { id: "metrics", name: "Metrics engine", sub: "metrics.py · data_tools.py · 307 lines · pandas, numpy", what: "Every number in a report comes from here: robust z-scores, percentile baselines, group means, correlations, window comparison, and driver values at each spike.", why: "Statistics belong in plain, checkable code, not in a language model's head.", facts: ["Score is 0.6745 × (value − median) ÷ MAD", "Rarity is the reading's rank among all readings in the year", "For each spike, finds the nearest row and lists drivers above their window p95"] },
  { id: "report", name: "Report agent", sub: "report_agent.py · gpt-4o-mini", what: "Gets the question, the plan and the computed evidence, and writes an executive summary, a markdown report and follow-up questions.", why: "The model does what it is good at: explaining. Its instructions say to stay grounded and not invent numbers.", facts: ["Output type holds the summary, the report and follow-ups", "Told to phrase correlations as associations", "Nothing checks its numbers against the evidence yet (see next steps)"] },
];

function Build() {
  const [sel, setSel] = useState("orch");
  const p = PARTS.find((x) => x.id === sel)!;
  return (
    <>
      <div className="panel">
        <h3 className="sp-t">Pick a part</h3>
        <div className="sp-arch">
          <div className="sp-flow">
            {PARTS.map((x, i) => (
              <div key={x.id} style={{ display: "contents" }}>
                <button type="button" className={`sp-box ${sel === x.id ? "on" : ""}`} onClick={() => setSel(x.id)}>
                  <b>{x.name}</b>
                  <small>{x.sub}</small>
                </button>
                {i < PARTS.length - 1 && <div className="sp-arrow" aria-hidden="true">↓</div>}
              </div>
            ))}
          </div>
          <div className="sp-detail">
            <h3>{p.name}</h3>
            <p>{p.what}</p>
            <dl>
              <dt>Why it's built this way</dt>
              <dd>{p.why}</dd>
              <dt>Worth knowing</dt>
              <dd>
                <ul className="sp-ul" style={{ marginTop: 4 }}>
                  {p.facts.map((f) => <li key={f}>{f}</li>)}
                </ul>
              </dd>
            </dl>
          </div>
        </div>
      </div>

      <div className="sp-two">
        <div className="panel">
          <h3 className="sp-t">What this project shows</h3>
          <ul className="sp-ul">
            <li><b>Agents with typed outputs.</b> Planner and writer return pydantic objects, not text.</li>
            <li><b>Reasoning apart from calculation.</b> The model plans and writes. Pandas and numpy compute.</li>
            <li><b>Robust statistics.</b> Median and MAD scores, percentiles, and rarity against the full year.</li>
            <li><b>Defensive design.</b> Plan clamping, schema checks, a guaranteed report section.</li>
            <li><b>Traceability.</b> Streaming events, a trace id, and JSON and CSV artifacts per run.</li>
            <li><b>Tests.</b> 40 offline tests, including the full pipeline with the model stubbed, run in CI on Python 3.10 to 3.12.</li>
          </ul>
        </div>
        <div className="panel">
          <h3 className="sp-t">What I'd add next</h3>
          <ul className="sp-ul">
            <li><b>Fallback for empty windows.</b> If the planner picks a window with no data, use the computed one instead of skipping the comparison.</li>
            <li><b>A number check.</b> Confirm every figure in a report appears in the computed evidence.</li>
            <li><b>Per-load-type scores</b>, so a spike is judged against its own load band.</li>
            </ul>
          <p className="note" style={{ margin: 0 }}>These are plans, not shipped work.</p>
        </div>
      </div>
    </>
  );
}

/* ---------- App ---------- */
type Tab = "ask" | "guard" | "data" | "build";
const TABS: { id: Tab; label: string }[] = [
  { id: "ask", label: "Ask a question" },
  { id: "guard", label: "Guardrails" },
  { id: "data", label: "What the data shows" },
  { id: "build", label: "How it is built" },
];

function App() {
  const [tab, setTab] = useState<Tab>("ask");
  return (
    <div className="wrap tpl" role="main">
      <div className="rs-top">
        <a href={base} className="lnk">← Back to site</a>
        <a className="lnk" href={REPO} target="_blank" rel="noreferrer">GitHub ↗</a>
      </div>

      <div className="tpl-head">
        <div className="eyebrow mono">Personal project · agentic analytics · a year of steel-plant data</div>
        <h1>Ask a plant question in plain English. Python does the math.</h1>
        <p>
          Autonomous Energy and Ops Investigator: an AI plans the analysis and writes the report, and plain Python does every calculation. This page replays real results from the project's own code on {X.rows.toLocaleString("en-US")} readings from one steel plant in 2018. The two AI steps are marked wherever they are not replayed.
        </p>
      </div>

      <div className="seg sp-tabs" role="tablist" aria-label="Sections">
        {TABS.map((t) => (
          <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} onClick={() => setTab(t.id)}>{t.label}</button>
        ))}
      </div>

      <div className="sp-body">
        {tab === "ask" && <Ask />}
        {tab === "guard" && <Guards />}
        {tab === "data" && <DataTab />}
        {tab === "build" && <Build />}
      </div>

      <section className="honest" aria-labelledby="honest-h">
        <h2 id="honest-h">What this does and does not show</h2>
        <ul>
          <li><b>The numbers are real.</b> I ran the project's own metrics and guardrail code on the public dataset and saved the results. They reproduce the figures in the README screenshots exactly.</li>
          <li><b>No model runs on this page.</b> The planner and the report writer are not replayed. The plans here were written by hand and checked against the project's schema. The one written report you can see is a real screenshot from the README.</li>
          <li><b>This is not a live demo.</b> It can't take your own question. To do that, run the app with your own OpenAI key.</li>
          <li><b>The gaps were real.</b> I found them by recomputing and listed them. Two are fixed in the repo, with tests, and one is partly fixed. The saved runs on the Ask tab were recorded before the planner fix.</li>
          <li><b>One plant, one year.</b> Nothing here says how the method behaves on other data.</li>
        </ul>
        <p className="note" style={{ marginTop: 16 }}>
          Data: Steel Industry Energy Consumption, V E Sathishkumar, Changsun Shin and Yongyun Cho (2021), UCI Machine Learning Repository, CC BY 4.0, doi 10.24432/C52G8C.
        </p>
        <div className="pager" style={{ marginTop: 16 }}>
          <span />
          <a className="act primary" href={base}>Back to all projects →</a>
        </div>
      </section>
    </div>
  );
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
