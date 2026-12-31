import { Fragment, StrictMode, useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource-variable/geist";
import "@fontsource-variable/geist-mono";
import "./styles.css";

const base = import.meta.env.BASE_URL;
const REPO = "https://github.com/burzin25/insight-loop";
const DATA = `${base}loop/traces.json`;

type Fact = { fact: string; source: string };
type Call = { id: string; name: string; arguments: string; result: string };
type Step = {
  n: number;
  messages_sent: number;
  latency_s: number;
  usage: { prompt_tokens: number; completion_tokens: number };
  finish_reason: string;
  content: string | null;
  tool_calls: Call[];
  facts_after: Fact[];
};
type Run = {
  id: string;
  topic: string;
  model: string;
  steps: Step[];
  final_answer: string | null;
  stopped_because: string;
  facts: Fact[];
  totals: { model_calls: number; prompt_tokens: number; completion_tokens: number; seconds: number };
};
type Data = {
  meta: { generated: string; model: string; max_steps: number; system_prompt: string; loop_code: { text: string; phase: string | null }[] };
  runs: Run[];
};
type Msg = { role: "system" | "user" | "assistant" | "tool"; title: string; body: string };
type Micro = { kind: "start" | "think" | "act" | "observe" | "exit"; step: number };

const PHASE: Record<Micro["kind"], string | null> = { start: null, think: "THINK", act: "ACT", observe: "OBSERVE", exit: "EXIT" };
const NODES: { id: Micro["kind"]; label: string; sub: string }[] = [
  { id: "think", label: "Think", sub: "call the model" },
  { id: "act", label: "Act", sub: "run its tool calls" },
  { id: "observe", label: "Observe", sub: "add the results" },
  { id: "exit", label: "Exit", sub: "model answers in text" },
];

function pretty(raw: string) {
  try { return JSON.stringify(JSON.parse(raw || "{}"), null, 2); } catch { return raw; }
}
const n0 = (v: number) => v.toLocaleString("en-US");

function Rich({ text }: { text: string }) {
  return <>{text.split(/(\*\*[^*]+\*\*)/g).map((p, i) => (/^\*\*[^*]+\*\*$/.test(p) ? <b key={i}>{p.slice(2, -2)}</b> : <Fragment key={i}>{p}</Fragment>))}</>;
}

function microsOf(run: Run): Micro[] {
  const out: Micro[] = [{ kind: "start", step: -1 }];
  run.steps.forEach((s, i) => {
    out.push({ kind: "think", step: i });
    if (s.tool_calls.length) { out.push({ kind: "act", step: i }); out.push({ kind: "observe", step: i }); }
    else out.push({ kind: "exit", step: i });
  });
  return out;
}

/* The conversation exactly as the model would see it at a given point. */
function conversation(run: Run, d: Data, upToStep: number, includeLast: boolean): Msg[] {
  const msgs: Msg[] = [
    { role: "system", title: "system", body: d.meta.system_prompt },
    { role: "user", title: "user", body: `Research the following: ${run.topic}` },
  ];
  const last = includeLast ? upToStep : upToStep - 1;
  for (let i = 0; i <= last && i < run.steps.length; i++) {
    const s = run.steps[i];
    if (!s.tool_calls.length) continue;
    msgs.push({
      role: "assistant",
      title: "assistant",
      body: s.tool_calls.map((c) => `${c.name}(${c.arguments})`).join("\n"),
    });
    s.tool_calls.forEach((c) => msgs.push({ role: "tool", title: "tool result", body: c.result }));
  }
  return msgs;
}

function Chips({ msgs, sel, setSel }: { msgs: Msg[]; sel: number; setSel: (i: number) => void }) {
  return (
    <>
      <div className="lp-chips" role="group" aria-label="Messages in the conversation">
        {msgs.map((m, i) => (
          <button key={i} type="button" className={"lp-chip " + m.role} aria-pressed={sel === i} title={m.title} onClick={() => setSel(i)}>
            <span className="mono">{m.role === "tool" ? "T" : m.role[0].toUpperCase()}</span>
          </button>
        ))}
      </div>
      <div className="lp-msg">
        <small className="mono">{msgs[sel]?.title} · message {sel + 1} of {msgs.length}</small>
        <pre>{msgs[sel]?.body}</pre>
      </div>
      <p className="note lp-legend">
        <span><i className="lp-chip system sm" /> system</span><span><i className="lp-chip user sm" /> user</span>
        <span><i className="lp-chip assistant sm" /> assistant</span><span><i className="lp-chip tool sm" /> tool result</span>
      </p>
    </>
  );
}

function loopOnly(d: Data) {
  const lines = d.meta.loop_code;
  const start = Math.max(0, lines.findIndex((l) => /for n in range/.test(l.text)));
  const end = lines.findIndex((l, i) => i > start && /^\s{4}return /.test(l.text));
  return lines.slice(start, end < 0 ? undefined : end).filter((l) => l.text.trim() !== "");
}

function Code({ d, phase }: { d: Data; phase: string | null }) {
  const shown = loopOnly(d);
  const indent = Math.min(...shown.map((l) => l.text.length - l.text.trimStart().length));
  return (
    <pre className="lp-code" tabIndex={0} aria-label="The agent loop source code, with the running line highlighted">
      {shown.map((l, i) => (
        <span key={i} className={"ln" + (phase && l.phase === phase ? " on" : "") + (l.phase ? " tagged" : "")}>
          {l.text.slice(indent).replace(/\s*#\s*(THINK|ACT|OBSERVE|EXIT|STATE)\s*$/, "")}
          {l.phase && phase && l.phase === phase && <em className="mono">{l.phase.toLowerCase()}</em>}
          {"\n"}
        </span>
      ))}
    </pre>
  );
}

function Memory({ facts, before }: { facts: Fact[]; before: number }) {
  return (
    <div className="panel lp-mem">
      <h3 className="mini" style={{ margin: 0 }}>Memory: the knowledge base ({facts.length} {facts.length === 1 ? "fact" : "facts"})</h3>
      {facts.length === 0 ? (
        <p className="note" style={{ margin: 0 }}>Empty. The agent remembers nothing yet.</p>
      ) : (
        <ol>
          {facts.map((f, i) => (
            <li key={i} className={i >= before ? "new" : ""}>
              <span>{f.fact}</span>
              <small className="mono">source named by the model, not checked: {f.source}</small>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

function Tokens({ run, at }: { run: Run; at: number }) {
  const max = Math.max(...run.steps.map((s) => s.usage.prompt_tokens), 1);
  return (
    <div className="panel">
      <h3 className="mini" style={{ margin: 0 }}>Why each call costs more than the last</h3>
      <div className="lp-bars" role="img" aria-label={`Prompt tokens per model call: ${run.steps.map((s) => s.usage.prompt_tokens).join(", ")}`}>
        {run.steps.map((s, i) => (
          <div key={i} className={"b" + (i === at ? " on" : "") + (i > at ? " later" : "")}>
            <span className="mono">{n0(s.usage.prompt_tokens)}</span>
            <i style={{ height: `${Math.max(6, (s.usage.prompt_tokens / max) * 100)}%` }} />
            <small className="mono">call {s.n}</small>
          </div>
        ))}
      </div>
      <p className="note" style={{ margin: 0 }}>
        Prompt tokens per call. The model has no memory between calls, so the whole conversation is sent again every time and the input grows with each step.
      </p>
    </div>
  );
}

function Now({ d, run, m, sel, setSel }: { d: Data; run: Run; m: Micro; sel: number; setSel: (i: number) => void }) {
  const s = m.step >= 0 ? run.steps[m.step] : null;
  if (m.kind === "start") {
    const msgs = conversation(run, d, -1, false);
    return (
      <>
        <h2 className="lp-h">Start</h2>
        <p className="lead">The agent begins with two messages: the instructions, and the topic to research. The tools are described to the model, but nothing has run yet.</p>
        <Chips msgs={msgs} sel={Math.min(sel, msgs.length - 1)} setSel={setSel} />
      </>
    );
  }
  if (!s) return null;
  if (m.kind === "think") {
    const msgs = conversation(run, d, m.step, false);
    return (
      <>
        <h3 className="lp-h">Think <small className="mono">call {s.n}</small></h3>
        <p className="lead">
          The code sends <b>{s.messages_sent} messages</b> ({n0(s.usage.prompt_tokens)} tokens) to the model and waits. It answered in {s.latency_s}s.
        </p>
        <Chips msgs={msgs} sel={Math.min(sel, msgs.length - 1)} setSel={setSel} />
      </>
    );
  }
  if (m.kind === "act") {
    return (
      <>
        <h3 className="lp-h">Act <small className="mono">call {s.n}</small></h3>
        <p className="lead">
          The model replied with {s.tool_calls.length === 1 ? "a tool call" : `${s.tool_calls.length} tool calls`}, finish reason <span className="mono">{s.finish_reason}</span>. It does not run anything itself. It names a tool and fills in the arguments, and our code does the rest.{s.tool_calls.length > 1 && " It can ask for several tools in one reply, and here it did."}
        </p>
        {s.tool_calls.map((c) => (
          <div className="lp-call" key={c.id}>
            <b className="mono">{c.name}</b>
            <pre>{pretty(c.arguments)}</pre>
          </div>
        ))}
      </>
    );
  }
  if (m.kind === "observe") {
    return (
      <>
        <h3 className="lp-h">Observe <small className="mono">call {s.n}</small></h3>
        <p className="lead">
          Our code ran {s.tool_calls.length === 1 ? "the tool" : "the tools"} and appended {s.tool_calls.length === 1 ? "its result" : "their results"} to the conversation. The next call will include {s.tool_calls.length === 1 ? "it" : "them"}.
        </p>
        {s.tool_calls.map((c) => (
          <div className="lp-call result" key={c.id}>
            <b className="mono">{c.name} returned</b>
            <pre>{c.result}</pre>
          </div>
        ))}
      </>
    );
  }
  const ended = run.stopped_because === "model_finished";
  return (
    <>
      <h3 className="lp-h">Exit <small className="mono">call {s.n}</small></h3>
      <p className="lead">
        {ended
          ? <>This time the model replied with plain text and no tool call (finish reason <span className="mono">{s.finish_reason}</span>). That is the signal to stop looping.</>
          : <>The loop stopped here: <span className="mono">{run.stopped_because}</span>.</>}
      </p>
      <div className="lp-call result">
        <b className="mono">final answer</b>
        <pre className="wrap"><Rich text={run.final_answer ?? "(none)"} /></pre>
      </div>
    </>
  );
}

function App() {
  const [d, setD] = useState<Data | null>(null);
  const [err, setErr] = useState(false);
  const [ri, setRi] = useState(0);
  const [mi, setMi] = useState(0);
  const [sel, setSel] = useState(1000);
  const [play, setPlay] = useState(false);

  useEffect(() => {
    fetch(DATA).then((r) => (r.ok ? r.json() : Promise.reject())).then(setD).catch(() => setErr(true));
  }, []);

  const run = d?.runs[ri] ?? null;
  const micros = useMemo(() => (run ? microsOf(run) : []), [run]);
  const last = micros.length - 1;

  useEffect(() => { setSel(1000); }, [mi, ri]);
  useEffect(() => {
    if (!play) return;
    if (mi >= last) { setPlay(false); return; }
    const t = setTimeout(() => setMi((x) => Math.min(x + 1, last)), 2200);
    return () => clearTimeout(t);
  }, [play, mi, last]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.closest("input,textarea,select")) return;
      if (e.key === "ArrowRight") setMi((x) => Math.min(x + 1, last));
      if (e.key === "ArrowLeft") setMi((x) => Math.max(x - 1, 0));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [last]);

  if (err) return <div className="wrap tpl"><p className="note">The demo data could not be loaded. <a className="lnk" href={base}>Back to site</a></p></div>;
  if (!d || !run) return <div className="wrap tpl"><p className="note">Loading…</p></div>;

  const m = micros[mi];
  // Memory: unchanged until the tool results are observed; new facts are highlighted at that moment.
  const prevFacts = m.step > 0 ? run.steps[m.step - 1].facts_after : [];
  const facts = m.kind === "start" ? [] : m.kind === "observe" || m.kind === "exit" ? run.steps[m.step].facts_after : prevFacts;
  const newFrom = m.kind === "observe" ? prevFacts.length : facts.length;
  const phase = PHASE[m.kind];
  const active = m.kind === "start" ? null : m.kind;
  const t = run.totals;
  const loopLines = loopOnly(d).length;
  const pick = (i: number) => { setRi(i); setMi(0); setPlay(false); };

  return (
    <div className="wrap tpl" role="main">
      <div className="rs-top">
        <a href={base} className="lnk">← Back to site</a>
        <span className="mono">Interactive demo</span>
      </div>

      <div className="tpl-head">
        <div className="eyebrow mono">Personal project · agent loop from scratch · no framework</div>
        <h1>What an AI agent actually does</h1>
        <p>
          An agent is a loop: ask the model, run the tools it picks, show it the results, ask again. Step through real recorded runs of InsightLoop, a small research agent written in plain Python with no framework, and watch what the model sees at every step.
        </p>
      </div>

      <div className="panel">
        <div className="seg" role="group" aria-label="Choose a recorded run">
          {d.runs.map((r, i) => (
            <button key={r.id} type="button" aria-pressed={ri === i} onClick={() => pick(i)} title={r.topic}>
              {r.topic.length > 46 ? r.topic.slice(0, 44) + "…" : r.topic}
            </button>
          ))}
        </div>
        <p className="note" style={{ margin: 0 }}>
          This run: <b>{t.model_calls} model calls</b>, {run.facts.length} facts recorded, {n0(t.prompt_tokens)} tokens in, {n0(t.completion_tokens)} out, {t.seconds}s of model time.
        </p>
      </div>

      <div className="lp-flow" role="group" aria-label="Loop phase">
        {NODES.map((nd, i) => (
          <Fragment key={nd.id}>
            <div className={"lp-node" + (active === nd.id ? " on" : "") + (nd.id === "exit" ? " exit" : "")}>
              <b>{nd.label}</b>
              <small className="mono">{nd.sub}</small>
            </div>
            {i < NODES.length - 1 && <span className="lp-arrow" aria-hidden="true">{i === 2 ? "↺" : "→"}</span>}
          </Fragment>
        ))}
      </div>

      <div className="lp-ctl">
        <button type="button" className="act" onClick={() => setMi(Math.max(0, mi - 1))} disabled={mi === 0}>← Back</button>
        <button type="button" className="act primary" onClick={() => setMi(Math.min(last, mi + 1))} disabled={mi === last}>Next →</button>
        <button type="button" className="act" onClick={() => { if (mi >= last) setMi(0); setPlay(!play); }}>{play ? "Pause" : mi >= last ? "Replay" : "Play"}</button>
        <span className="mono lp-pos" aria-live="polite">{mi + 1} / {micros.length}</span>
        <div className="lp-dots" role="group" aria-label="Jump to a point in the run">
          {micros.map((x, i) => (
            <button key={i} type="button" className={"d k-" + x.kind + (i === mi ? " on" : "")} aria-label={`${x.kind} ${x.step >= 0 ? "call " + (x.step + 1) : ""}`} aria-current={i === mi} onClick={() => { setMi(i); setPlay(false); }} />
          ))}
        </div>
      </div>

      <div className="lp-grid">
        <div className="panel lp-now">
          <Now d={d} run={run} m={m} sel={sel} setSel={setSel} />
        </div>
        <div className="lp-side">
          <div className="panel lp-codep">
            <h3 className="mini" style={{ margin: 0 }}>The loop, from the repository</h3>
            <Code d={d} phase={phase} />
          </div>
          <Memory facts={facts} before={newFrom} />
        </div>
      </div>

      <Tokens run={run} at={m.step} />

      <section className="honest" aria-labelledby="honest-h">
        <h2 id="honest-h">What this does and does not show</h2>
        <ul>
          <li><b>Recorded, not live.</b> These are real runs of the repository's code against {d.meta.model}, recorded on {d.meta.generated}. Replaying them costs nothing and makes no API calls.</li>
          <li><b>No search tool.</b> The agent has two tools: record a fact, and read the facts back. Its "research" is the model writing down what it already knows, so facts can be wrong and the sources it names are written by the model and not checked. Adding a real retrieval tool is the obvious next step.</li>
          <li><b>One run each, all the same shape.</b> In these runs the model recorded three facts in a single reply, read them back, then wrote its answer. Models are not deterministic, and a harder topic could take more steps.</li>
          <li><b>Built to teach.</b> The loop itself is {loopLines} lines. Around it: a hard step limit of {d.meta.max_steps}, tool errors returned to the model instead of crashing, and tests that use a scripted fake model.</li>
        </ul>
        <div className="pager" style={{ marginTop: 16 }}>
          <span />
          <a className="act primary" href={REPO} target="_blank" rel="noopener noreferrer">View the code on GitHub →</a>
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
