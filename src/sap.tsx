import { Fragment, StrictMode, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource-variable/geist";
import "@fontsource-variable/geist-mono";
import "./styles.css";

const base = import.meta.env.BASE_URL;

type Tab = "workflow" | "run" | "build" | "lessons" | "skills";
const TABS: { id: Tab; label: string }[] = [
  { id: "workflow", label: "Before and after" },
  { id: "run", label: "Watch a run" },
  { id: "build", label: "How it is built" },
  { id: "lessons", label: "Decisions and lessons" },
  { id: "skills", label: "Skills and limits" },
];

/* ---------- Workflow ---------- */
type WStep = { text: string; who: string; tag?: "automated" | "new" | "remaining"; note?: string };
const BEFORE: WStep[] = [
  { text: "Log in to the ERP system", who: "Person", note: "small effort" },
  { text: "Open each report and load its saved variant", who: "Person", note: "medium effort" },
  { text: "Type the date ranges, applying the weekend and shift rules", who: "Person", note: "medium effort, most mistakes" },
  { text: "Run the report and wait", who: "ERP system", note: "medium" },
  { text: "Copy, transpose or paste the values into the right cells of the dashboard workbook", who: "Person", note: "largest share of the work" },
  { text: "Fix formulas and clear out stale ones", who: "Person", note: "small to medium effort" },
  { text: "On Mondays, repeat it for each weekend day", who: "Person", note: "about 3× the work" },
  { text: "Spot-check for mistakes", who: "Person", note: "small effort" },
];
const AFTER: WStep[] = [
  { text: "Operator opens the app and signs in. Their role decides what they see.", who: "Person", tag: "new" },
  { text: "Pre-checks: is the backend reachable, is the output file free?", who: "Script", tag: "new" },
  { text: "Attach to an open ERP session, or open one through single sign-on", who: "Script", tag: "automated", note: "was step 1" },
  { text: "For each chosen report, work out the dates from the rules and fill any gaps", who: "Script", tag: "automated", note: "was steps 3 and 7" },
  { text: "Run the report and read the data", who: "ERP system + script", tag: "automated", note: "was steps 2, 4 and 5" },
  { text: "Clean and reshape the rows", who: "Script", tag: "automated", note: "was steps 5 and 6" },
  { text: "Merge by date into the output workbook, with a backup and an atomic save", who: "Script", tag: "automated", note: "was steps 5 and 6" },
  { text: "Check each report's status and rerun anything that failed", who: "Person", tag: "remaining", note: "replaces step 8" },
];
const TAG_LABEL = { automated: "Automated", new: "New", remaining: "Still a person" } as const;

function Workflow() {
  const [mode, setMode] = useState<"before" | "after">("before");
  const steps = mode === "before" ? BEFORE : AFTER;
  return (
    <>
      <div className="panel">
        <h3 className="mini" style={{ margin: 0 }}>The problem</h3>
        <p className="lead" style={{ margin: 0 }}>
          Every working day, one analyst rebuilt a management dashboard workbook by hand. It was fed by about ten reports from the ERP system. For each one they opened a saved variant, typed date ranges, copied values across, and dragged or removed formulas. Weekends and shift ends had special rules, so the job was slow, easy to get wrong, and depended on one person.
        </p>
      </div>

      <div className="panel">
        <div className="seg" role="group" aria-label="Show the workflow">
          <button type="button" aria-pressed={mode === "before"} onClick={() => setMode("before")}>Before: by hand</button>
          <button type="button" aria-pressed={mode === "after"} onClick={() => setMode("after")}>After: the app</button>
        </div>
        <ol className="sp-steps">
          {steps.map((s, i) => (
            <li key={mode + i} className={s.tag ?? ""}>
              <span className="mono sp-n">{i + 1}</span>
              <span className="sp-tx">{s.text}</span>
              <span className="sp-meta mono">
                <em className={"sp-who " + (s.who.startsWith("Person") ? "p" : "s")}>{s.who}</em>
                {s.tag && <em className={"sp-tag " + s.tag}>{TAG_LABEL[s.tag]}</em>}
                {s.note && <small>{s.note}</small>}
              </span>
            </li>
          ))}
        </ol>
        <p className="note" style={{ margin: 0 }}>
          {mode === "before"
            ? "Effort labels are qualitative. The slow, error-prone part was the copying and pasting, and it repeated every day."
            : "The person's job changes from doing the data entry to checking the result. Dates come from rules, so a Monday is no harder than any other day."}
        </p>
      </div>
    </>
  );
}

/* ---------- Simulated run ---------- */
type Stage = "checks" | "session" | "plan" | "read" | "transform" | "save";
const STAGES: { id: Stage; label: string }[] = [
  { id: "checks", label: "Pre-checks" },
  { id: "session", label: "ERP session" },
  { id: "plan", label: "Plan dates" },
  { id: "read", label: "Read report" },
  { id: "transform", label: "Clean" },
  { id: "save", label: "Merge and save" },
];
type Ev = { at: string; kind: string; text: string; stage: Stage; fail?: boolean; table?: "raw" | "clean" | "merge" | "empty" };
type Scenario = { id: string; label: string; blurb: string; events: Ev[]; result: string; callout?: string };

const RAW: { item: string; qty: string; date: string; status: string; drop?: string }[] = [
  { item: "A-100", qty: "1,200", date: "03/01/2026", status: "OK" },
  { item: "A-100", qty: "300", date: "03/01/2026", status: "Late" },
  { item: "(subtotal)", qty: "1,500", date: "03/01/2026", status: "", drop: "subtotal row" },
  { item: "B-200", qty: "450", date: "03/01/2026", status: "OK" },
  { item: "B-200", qty: "60", date: "03/02/2026", status: "Late" },
  { item: "C-300", qty: "", date: "03/02/2026", status: "OK", drop: "blank quantity" },
  { item: "C-300", qty: "700", date: "03/02/2026", status: "OK" },
  { item: "(subtotal)", qty: "760", date: "03/02/2026", status: "", drop: "subtotal row" },
];
const CLEAN = [
  { item: "A-100", qty: 1200, date: "03/01/2026", status: "on_time" },
  { item: "A-100", qty: 300, date: "03/01/2026", status: "late" },
  { item: "B-200", qty: 450, date: "03/01/2026", status: "on_time" },
  { item: "B-200", qty: 60, date: "03/02/2026", status: "late" },
  { item: "C-300", qty: 700, date: "03/02/2026", status: "on_time" },
];

const OK_HEAD: Ev[] = [
  { at: "+0.0s", kind: "START", text: "report=output_by_item", stage: "checks" },
  { at: "+0.1s", kind: "CHECK", text: "backend reachable: yes", stage: "checks" },
  { at: "+0.1s", kind: "CHECK", text: "output file unlocked: yes", stage: "checks" },
  { at: "+0.4s", kind: "SESSION", text: "attached to the open ERP session", stage: "session" },
  { at: "+0.5s", kind: "PLAN", text: "dates 03/01/2026 to 03/02/2026", stage: "plan" },
];
const SCENARIOS: Scenario[] = [
  {
    id: "ok",
    label: "A normal run",
    blurb: "One report, two days of data.",
    result: "Done. 2 dates merged; every other row in the workbook untouched.",
    events: [
      ...OK_HEAD,
      { at: "+37s", kind: "READ", text: "8 rows", stage: "read", table: "raw" },
      { at: "+37s", kind: "TRANSFORM", text: "8 -> 5 rows (2 subtotals and 1 blank quantity dropped)", stage: "transform", table: "clean" },
      { at: "+39s", kind: "WRITE", text: "backup saved; merged 2 dates, kept 40 other rows", stage: "save", table: "merge" },
      { at: "+39s", kind: "DONE", text: "status=ok", stage: "save", table: "merge" },
    ],
  },
  {
    id: "vpn",
    label: "VPN is off",
    blurb: "The backend cannot be reached.",
    result: "Failed in about a second, with a reason an operator can act on.",
    callout: "Without this pre-check the run sat waiting for minutes before giving up. Checking the right backend first cut that wait by about 97% in one observed comparison.",
    events: [
      { at: "+0.0s", kind: "START", text: "report=output_by_item", stage: "checks" },
      { at: "+0.1s", kind: "CHECK", text: "backend reachable: NO", stage: "checks", fail: true },
      { at: "+0.1s", kind: "FAIL", text: 'status=failed reason="backend unreachable (VPN?)"', stage: "checks", fail: true },
    ],
  },
  {
    id: "lock",
    label: "Output file is open",
    blurb: "Someone has the workbook open.",
    result: "Stopped before any slow ERP work, so nothing is half-written.",
    events: [
      { at: "+0.0s", kind: "START", text: "report=output_by_item", stage: "checks" },
      { at: "+0.1s", kind: "CHECK", text: "backend reachable: yes", stage: "checks" },
      { at: "+0.1s", kind: "CHECK", text: "output file unlocked: NO", stage: "checks", fail: true },
      { at: "+0.1s", kind: "FAIL", text: 'status=failed reason="output file locked"', stage: "checks", fail: true },
    ],
  },
  {
    id: "empty",
    label: "Report returns nothing",
    blurb: "No data for the chosen day.",
    result: '"No data" is its own status, not an error, and nothing is written.',
    callout: "An early refresh once wrote empty data over a shared file. Since then the writer has four guards: a backup, a wait for the file to settle, a minimum-row floor, and a refusal to write empty data.",
    events: [
      ...OK_HEAD,
      { at: "+22s", kind: "READ", text: "0 rows", stage: "read", table: "empty" },
      { at: "+22s", kind: "TRANSFORM", text: "skipped, nothing to clean", stage: "transform" },
      { at: "+22s", kind: "WRITE", text: "skipped: refusing to write empty data over existing rows", stage: "save" },
      { at: "+22s", kind: "DONE", text: "status=no_data", stage: "save" },
    ],
  },
];

function RunTables({ ev, step }: { ev: Ev | undefined; step: number }) {
  const t = ev?.table;
  if (!ev || step < 0) return <p className="note" style={{ margin: 0 }}>Press Next to start the run. The data below is invented.</p>;
  if (t === "raw") {
    return (
      <>
        <h4 className="sp-t">What the report returned (invented data)</h4>
        <table className="sp-tbl">
          <thead><tr><th>item</th><th>quantity</th><th>date</th><th>status</th></tr></thead>
          <tbody>{RAW.map((r, i) => <tr key={i}><td>{r.item}</td><td>{r.qty || "–"}</td><td>{r.date}</td><td>{r.status || "–"}</td></tr>)}</tbody>
        </table>
      </>
    );
  }
  if (t === "clean") {
    return (
      <>
        <h4 className="sp-t">Cleaned: 8 rows in, 5 rows out</h4>
        <table className="sp-tbl">
          <thead><tr><th>item</th><th>quantity</th><th>date</th><th>status</th><th /></tr></thead>
          <tbody>
            {RAW.map((r, i) => {
              const kept = !r.drop;
              const clean = kept ? CLEAN[RAW.slice(0, i).filter((x) => !x.drop).length] : null;
              return (
                <tr key={i} className={kept ? "" : "drop"}>
                  <td>{r.item}</td>
                  <td>{kept ? clean!.qty : r.qty || "–"}</td>
                  <td>{r.date}</td>
                  <td>{kept ? clean!.status : r.status || "–"}</td>
                  <td>{!kept && <em className="mono">dropped: {r.drop}</em>}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <p className="note" style={{ margin: "8px 0 0" }}>Text numbers become numbers, statuses are mapped to a fixed set, and rows that are not data are removed.</p>
      </>
    );
  }
  if (t === "merge") {
    const rows = [
      { d: "…", n: "40 earlier rows", kept: true },
      { d: "03/01/2026", n: "replaced with 3 new rows", kept: false },
      { d: "03/02/2026", n: "replaced with 2 new rows", kept: false },
    ];
    return (
      <>
        <h4 className="sp-t">Output workbook, merged by date (invented)</h4>
        <table className="sp-tbl">
          <thead><tr><th>date</th><th>what happened</th></tr></thead>
          <tbody>{rows.map((r) => <tr key={r.d} className={r.kept ? "keep" : "new"}><td>{r.d}</td><td>{r.n}</td></tr>)}</tbody>
        </table>
        <p className="note" style={{ margin: "8px 0 0" }}>Only the dates just read are replaced, so a rerun is safe. A backup is taken first and the file is saved in one step.</p>
      </>
    );
  }
  if (t === "empty") {
    return <p className="note" style={{ margin: 0 }}>The report returned 0 rows. That is reported as "no data", and the existing rows are left alone.</p>;
  }
  if (ev.fail) {
    return <p className="note" style={{ margin: 0 }}>The run stopped here. No report was read and nothing was written to the workbook.</p>;
  }
  return <p className="note" style={{ margin: 0 }}>No data yet. The report has not been read.</p>;
}

function Run() {
  const [sid, setSid] = useState("ok");
  const [step, setStep] = useState(-1);
  const [play, setPlay] = useState(false);
  const sc = SCENARIOS.find((s) => s.id === sid)!;
  const last = sc.events.length - 1;
  const shown = sc.events.slice(0, step + 1);
  const cur = step >= 0 ? sc.events[step] : undefined;
  // the most recent event that shows a table
  const tableEv = [...shown].reverse().find((e) => e.table) ?? (cur ? { ...cur, table: undefined } : undefined);

  useEffect(() => {
    if (!play) return;
    if (step >= last) { setPlay(false); return; }
    const t = setTimeout(() => setStep((x) => x + 1), 1100);
    return () => clearTimeout(t);
  }, [play, step, last]);

  const stageState = (id: Stage) => {
    const idx = STAGES.findIndex((s) => s.id === id);
    const evs = shown.filter((e) => STAGES.findIndex((s) => s.id === e.stage) === idx);
    if (evs.some((e) => e.fail)) return "fail";
    if (cur && STAGES.findIndex((s) => s.id === cur.stage) > idx) return "ok";
    if (cur && cur.stage === id) return step === last && !cur.fail ? "ok" : "now";
    return "wait";
  };
  const pick = (id: string) => { setSid(id); setStep(-1); setPlay(false); };
  const done = step === last;

  return (
    <>
      <div className="panel">
        <p className="note" style={{ margin: 0 }}>
          <b>An illustrative recreation.</b> This is a simulation with invented data and generic names. It shows how a run behaves, not the real system, its screens or its data.
        </p>
        <div className="seg" role="group" aria-label="Choose a scenario">
          {SCENARIOS.map((s) => <button key={s.id} type="button" aria-pressed={sid === s.id} onClick={() => pick(s.id)} title={s.blurb}>{s.label}</button>)}
        </div>
        <div className="sp-rail" role="list" aria-label="Run stages">
          {STAGES.map((s, i) => (
            <Fragment key={s.id}>
              <div role="listitem" className={"sp-stage " + stageState(s.id)}>
                <span className="mono">{String(i + 1).padStart(2, "0")}</span>
                <b>{s.label}</b>
                <small className="mono">{{ wait: "waiting", now: "running", ok: "done", fail: "failed" }[stageState(s.id)]}</small>
              </div>
            </Fragment>
          ))}
        </div>
        <div className="sp-ctl">
          <button type="button" className="act primary" onClick={() => setStep(Math.min(last, step + 1))} disabled={done}>Next →</button>
          <button type="button" className="act" onClick={() => { if (done) setStep(-1); setPlay(!play || done); }}>{play ? "Pause" : done ? "Replay" : "Play"}</button>
          <button type="button" className="act" onClick={() => { setStep(-1); setPlay(false); }} disabled={step < 0}>Reset</button>
          <span className="mono sp-pos">{Math.max(step + 1, 0)} / {sc.events.length}</span>
        </div>
      </div>

      <div className="sp-grid">
        <div className="panel">
          <h3 className="mini" style={{ margin: 0 }}>Run log (invented)</h3>
          <div className="sp-log" role="log" aria-live="polite">
            {shown.length === 0 && <span className="sp-dim">nothing yet</span>}
            {shown.map((e, i) => (
              <div key={i} className={"sp-row" + (e.fail ? " fail" : "") + (i === step ? " cur" : "")}>
                <span className="sp-dim">{e.at}</span> <b>{e.kind}</b> {e.text}
              </div>
            ))}
          </div>
          {done && <p className={"sp-result " + (cur?.fail ? "bad" : "good")}>{sc.result}</p>}
        </div>
        <div className="panel">
          <RunTables ev={tableEv} step={step} />
        </div>
      </div>
      {done && sc.callout && <p className="note sp-callout">{sc.callout}</p>}
    </>
  );
}

/* ---------- Architecture ---------- */
type Part = { id: string; label: string; sub: string; what: string; built: string; why: string };
const PARTS: Part[] = [
  { id: "ui", label: "Operator window", sub: "sign-in, choose reports, progress", built: "Python, Qt, a background worker thread", what: "Operators sign in, pick which reports to run and watch per-report status. The work runs on a background thread, so the window never freezes.", why: "The people who used to do the job can run it themselves, with no command line. Admin and user roles, hashed passwords and an approved-PC list control who can run it." },
  { id: "ctrl", label: "Run controller and pre-checks", sub: "fail fast, before slow work", built: "Python", what: "Checks that the backend is reachable and the output file is free before anything slow starts, and records one status per report.", why: "A run that is going to fail should fail in seconds, with a reason a person can act on." },
  { id: "engine", label: "Report engine", sub: "one spec per report", built: "Python, YAML specs, a small transform function per report", what: "Each report is a folder: a spec (what to run, which dates, which columns) and a small function that reshapes the result. The engine plans the dates and runs every report the same way.", why: "A new report is a new folder, not new plumbing. Specs are validated when they load, so a typo fails immediately with a clear message." },
  { id: "gui", label: "ERP GUI-scripting layer", sub: "drives the screens people already use", built: "Python, pywin32 (COM)", what: "Opens the saved report, fills in the dates and reads the result, either from the grid on screen or from an exported file.", why: "It reuses the reports and permissions people already had, so no IT project was needed. Menus and columns are found by name rather than position, and it stops when a name is ambiguous." },
  { id: "transform", label: "Clean and transform", sub: "drop junk rows, fix types", built: "Python, pandas", what: "Removes subtotal and blank rows, converts text to numbers and dates, maps statuses to a fixed set, and aggregates where a report needs it.", why: "Each report's rules live next to its spec, so they are easy to read and to test." },
  { id: "writer", label: "Workbook writer", sub: "merge by date, backup, atomic save", built: "Python, openpyxl", what: "Replaces only the dates just read and keeps every other row. It takes a backup, waits for the file to settle, refuses to write empty data, and saves in one step.", why: "Reruns are safe, and a failed run cannot leave a half-written dashboard file." },
  { id: "out", label: "Output workbook", sub: "read by the BI dashboard", built: "Excel file, Power BI", what: "The dashboard reads the workbook, so the analysts' existing dashboard needs no change.", why: "It works with the tools already in use. A database was designed but not built, because there was nowhere to host it." },
];

function Build() {
  const [sel, setSel] = useState("engine");
  const p = PARTS.find((x) => x.id === sel)!;
  return (
    <>
      <div className="panel">
        <p className="lead" style={{ margin: 0 }}>The app is a short chain of small parts. Click a part to see what it does, what it is built with and why.</p>
        <div className="sp-arch">
          <div className="sp-flow">
            {PARTS.map((x, i) => (
              <Fragment key={x.id}>
                <button type="button" className={"sp-box" + (sel === x.id ? " on" : "")} aria-pressed={sel === x.id} onClick={() => setSel(x.id)}>
                  <b>{x.label}</b>
                  <small className="mono">{x.sub}</small>
                </button>
                {i < PARTS.length - 1 && <span className="sp-arrow" aria-hidden="true">↓</span>}
              </Fragment>
            ))}
            <div className="sp-logbar mono">Timestamped logging at every stage</div>
          </div>
          <div className="sp-detail" aria-live="polite">
            <h3>{p.label}</h3>
            <p>{p.what}</p>
            <dl>
              <dt className="mono">Built with</dt><dd>{p.built}</dd>
              <dt className="mono">Why</dt><dd>{p.why}</dd>
            </dl>
          </div>
        </div>
      </div>

      <div className="sp-two">
        <div className="panel">
          <h3 className="mini" style={{ margin: 0 }}>How it is tested</h3>
          <ul className="sp-ul">
            <li>A large pytest suite and Ruff linting run without a live ERP system.</li>
            <li>The ERP session and extraction layer are replaced by fakes that return canned tables, or raise errors on demand. The clock is faked and workbook tests use temporary files.</li>
            <li>The tests cover date planning, gap filling, the merge-by-date rules, the batch save and its failure paths, spec and settings validation, and the export-versus-grid comparison.</li>
            <li>The real screens are checked by hand in real runs. Tests cannot cover them.</li>
          </ul>
        </div>
        <div className="panel">
          <h3 className="mini" style={{ margin: 0 }}>What an operator sees</h3>
          <ul className="sp-ul">
            <li>A sign-in window. The role decides what is visible.</li>
            <li>A list of reports to choose from, and a start button.</li>
            <li>Progress with one status per report, shown in colour and in words.</li>
            <li>On success: "done" or "no data" for each report.</li>
            <li>On failure: "failed" with a plain-language reason such as "backend unreachable" or "output file locked", and the option to rerun just that report.</li>
          </ul>
          <p className="note" style={{ margin: 0, fontSize: 13.5 }}>Described in words. The real screens are not shown.</p>
        </div>
      </div>
    </>
  );
}

/* ---------- Decisions and lessons ---------- */
const DECISIONS: { t: string; why: string; cost: string }[] = [
  { t: "GUI scripting instead of a service interface", why: "It reuses the exact reports and permissions people already had, and needed no IT project.", cost: "Slower runs, and sensitivity to screen layout. Reduced by finding menus and columns by name instead of position, and stopping when a name is ambiguous." },
  { t: "One spec-driven engine instead of one script per report", why: "A new report is a folder with a spec, not new plumbing.", cost: "More design work up front." },
  { t: "No stored ERP secrets", why: "The app attaches to an existing session or opens one through single sign-on. It never types or stores ERP passwords. App users have hashed passwords and only approved PCs can run it.", cost: "It depends on the user's own session being available." },
  { t: "Wait on state, with ceilings", why: "It waits for the session to be ready instead of sleeping a fixed time. That is faster when the ERP is quick, and each wait has a timeout so a hang fails clearly.", cost: "More code than a fixed pause." },
  { t: "Fail fast before expensive work", why: "It checks that the backend is reachable and the output file is free first. A dead-network check dropped from a multi-minute timeout to a few seconds, about 97% less in one observed comparison.", cost: "One more step to maintain, and the check must point at the right backend." },
  { t: "Merge by date instead of rebuilding", why: "A rerun replaces only that day's rows and keeps the rest, so reruns are safe. Writes use a backup and an atomic save.", cost: "The writer has to know the workbook's layout." },
  { t: "Hybrid reads: file export for big ranges, grid reads for short ones", why: "Export was about 85% faster in one observed block. A compare command checks that both methods give the same data, and a failed export falls back to the grid.", cost: "Two code paths to keep in agreement." },
  { t: "Excel output instead of a database", why: "It works with the BI dashboard today. A database was designed but not built, because there was no hosting.", cost: "No audit log, and Excel is a weak system of record." },
];
const LESSONS: { t: string; symptom: string; fix: string }[] = [
  { t: "A network check pointed at the wrong place", symptom: "With the VPN off, the app waited for minutes.", fix: "Compared which host each step really used, then added a fast pre-check against the right backend and a clear \"VPN or backend unreachable\" status." },
  { t: "A refresh wrote empty data into a shared workbook", symptom: "The file was overwritten with nothing.", fix: "Restored it from version history, then added four guards: a backup, a wait for the file to settle, a minimum-row floor, and a refusal to write empty data." },
  { t: "Export columns with identical titles", symptom: "The export failed and quietly fell back to the slow path.", fix: "The log showed the ambiguous titles. Added explicit column picks that stop on ambiguity, and a compare tool to verify the result." },
  { t: "A run that took forever", symptom: "The log showed the ERP finishing fast, then a long gap before the next step.", fix: "The workbook was being loaded and saved once per report. Loading once and saving once per attempt cut a synthetic five-report benchmark by about 69%. That gain is not yet confirmed on the real machine." },
  { t: "Shifts that run past midnight", symptom: "The last shift ran into the next morning, so a query for one calendar day missed part of it.", fix: "Extended the query by a day and filtered back to the selected days." },
  { t: "Fields cleared before the screen was ready", symptom: "Input fields were cleared before the screen was ready to take them.", fix: "Added a wait-for-ready step." },
];

function Lessons() {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <>
      <h2 className="sp-h">Design decisions</h2>
      <div className="panel sp-acc">
        {DECISIONS.map((d, i) => (
          <div key={d.t} className={"item" + (open === i ? " open" : "")}>
            <button type="button" aria-expanded={open === i} onClick={() => setOpen(open === i ? null : i)}>
              <span className="mono">{String(i + 1).padStart(2, "0")}</span>
              <b>{d.t}</b>
              <span aria-hidden="true">{open === i ? "−" : "+"}</span>
            </button>
            {open === i && (
              <div className="body">
                <p><b>Why.</b> {d.why}</p>
                <p><b>Trade-off.</b> {d.cost}</p>
              </div>
            )}
          </div>
        ))}
      </div>

      <h2 className="sp-h">Things that went wrong</h2>
      <div className="sp-cards">
        {LESSONS.map((l) => (
          <div className="panel" key={l.t}>
            <h3>{l.t}</h3>
            <p><b>What happened.</b> {l.symptom}</p>
            <p><b>What I did.</b> {l.fix}</p>
          </div>
        ))}
      </div>
      <p className="note">
        <b>How I debug:</b> read the timestamped logs, find the gap, reproduce it with a synthetic benchmark, fix it, then add a test so it stays fixed.
      </p>
    </>
  );
}

/* ---------- Skills and limits ---------- */
const SKILLS: { t: string; ev: string }[] = [
  { t: "Data engineering", ev: "A spec-driven pipeline with date and gap logic, and merge-by-date upserts." },
  { t: "Reliability", ev: "Pre-checks, retries, backups, atomic saves, and a compare tool to validate a new read path." },
  { t: "Performance", ev: "Two slowdowns diagnosed from logs and a synthetic benchmark, rather than by guessing." },
  { t: "Security awareness", ev: "No stored ERP secrets, hashed app passwords and role-based access, with runs limited to approved PCs." },
  { t: "Testing", ev: "A large pytest suite against fakes, because the real system can't be called in tests." },
  { t: "Working with users", ev: "Built from the analyst's real step-by-step procedure, and improved from real run logs." },
];

function Skills() {
  return (
    <>
      <div className="sp-cards three">
        {SKILLS.map((s) => (
          <div className="panel" key={s.t}>
            <h3>{s.t}</h3>
            <p>{s.ev}</p>
          </div>
        ))}
      </div>
      <div className="sp-two">
        <div className="panel">
          <h3 className="mini" style={{ margin: 0 }}>What this project is, and is not</h3>
          <p className="lead" style={{ margin: 0 }}>
            It is data engineering and automation: getting messy operational data out of a legacy system, reliably, into a form people can use. It is not machine learning, and I don't present it as that.
          </p>
        </div>
        <div className="panel">
          <h3 className="mini" style={{ margin: 0 }}>Limits and next steps</h3>
          <ul className="sp-ul">
            <li>It depends on screen layouts, so it is slower and more fragile than a supported data interface.</li>
            <li>It runs on a single PC, only while a user is logged on.</li>
            <li>Excel is the store, with no database or audit log.</li>
            <li>No watchdog for a hung step, and no monitoring dashboard.</li>
            <li><b>Next:</b> a supported data interface, a database with an audit log, structured logs with alerts, a watchdog, and centrally managed configuration.</li>
          </ul>
        </div>
      </div>
    </>
  );
}

/* ---------- Page ---------- */
function App() {
  const [tab, setTab] = useState<Tab>("workflow");
  return (
    <div className="wrap tpl">
      <header className="rs-top">
        <a href={base} className="lnk">← Back to site</a>
        <span className="mono">Interactive walkthrough</span>
      </header>

      <div className="tpl-head">
        <div className="eyebrow mono">Work project · industrial data automation · code not public</div>
        <h1>From a daily copy-and-paste job to a guided run</h1>
        <p>
          A Python app that updates a daily production dashboard from about ten SAP reports. Operators run it themselves. It cut the daily data update by about 88%. The code belongs to my employer, so this page explains the workflow, design and lessons, with a simulated run on invented data.
        </p>
      </div>

      <div className="seg sp-tabs" role="tablist" aria-label="Sections">
        {TABS.map((t) => (
          <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} aria-pressed={tab === t.id} onClick={() => setTab(t.id)}>{t.label}</button>
        ))}
      </div>

      <div className="sp-body">
        {tab === "workflow" && <Workflow />}
        {tab === "run" && <Run />}
        {tab === "build" && <Build />}
        {tab === "lessons" && <Lessons />}
        {tab === "skills" && <Skills />}
      </div>

      <section className="honest" aria-labelledby="honest-h">
        <h2 id="honest-h">What this does and does not show</h2>
        <ul>
          <li><b>Code is not public.</b> This was built for my employer, so I can't share the code, screens or data. Everything on this page is described in generic terms.</li>
          <li><b>The run is a simulation.</b> The data, names and log lines are invented to show how it behaves. They are not output from the real system.</li>
          <li><b>Percentages only.</b> Results are given as percentages. Where one comes from a single observation or a synthetic benchmark, the page says so.</li>
          <li><b>The 88% is the figure from my résumé.</b> I don't publish a timing study with it, so read it as my result for the daily update, not as a benchmark.</li>
          <li><b>The tests don't touch the real screens.</b> They run against fakes, so the live ERP screens were checked by hand.</li>
        </ul>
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
