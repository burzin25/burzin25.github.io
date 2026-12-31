import { Fragment, StrictMode, useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource-variable/geist";
import "@fontsource-variable/geist-mono";
import "./styles.css";

const base = import.meta.env.BASE_URL;
const REPO = "https://github.com/burzin25/docmind";
const DATA = `${base}docmind/demo.json`;

type Row = { id: number; score?: number; rrf?: number; dense_rank?: number | null; sparse_rank?: number | null };
type Setup = {
  hits: number;
  total: number;
  hit_rate: number | null;
  mrr: number | null;
  by_type: Record<string, { hits: number; total: number; hit_rate: number | null }>;
};
type Question = {
  id: string;
  type: string;
  question: string;
  gold_phrase: string;
  gold_chunks: number[];
  gold_rank: { dense: number | null; sparse: number | null; fused: number | null; reranked: number | null };
  dense: Row[];
  sparse: Row[];
  fused: Row[];
  reranked: Row[];
  final: number[];
  answer: string | null;
};
type Demo = {
  meta: {
    generated: string;
    n_chunks: number;
    docs: { source: string; title: string; chunks: number }[];
    embed_model: string;
    cross_encoder: string;
    chunk_size: number;
    chunk_overlap: number;
    dense_k: number;
    sparse_k: number;
    rrf_k: number;
    fused_candidates: number;
    final_top_k: number;
    llm_model: string | null;
  };
  chunks: Record<string, { source: string; page: number; text: string }>;
  questions: Question[];
  benchmark: { k: number; n_questions: number; setups: Record<string, Setup> };
};

const SHORT: Record<string, string> = {
  "2005.11401": "RAG paper",
  "2004.04906": "DPR paper",
  "2112.09118": "Contriever paper",
  "2310.11511": "Self-RAG paper",
  "1910.13461": "BART paper",
};
const short = (src: string) => SHORT[src.replace(".pdf", "")] ?? src.replace(".pdf", "");
const TYPE_LABEL: Record<string, string> = { keyword: "Keyword", semantic: "Semantic", mixed: "Mixed" };
const TYPE_HELP: Record<string, string> = {
  keyword: "Hinges on an exact term, number or name",
  semantic: "A paraphrase with little word overlap",
  mixed: "A bit of both",
};
const SETUP_LABEL: Record<string, string> = {
  sparse: "Keywords (BM25)",
  dense: "Meaning (embeddings)",
  fusion: "Merged (RRF)",
  hybrid: "Merged + re-read",
};
const SETUP_ORDER = ["sparse", "dense", "fusion", "hybrid"];
const STOP = new Set("a an the and or but if is are was were be been of in on at to for with as by that this these those it its from into than then so such not no do does did we you they their our can will would should could may might about over under between".split(" "));

const pct = (v: number | null | undefined) => (v == null ? "n/a" : Math.round(v * 100) + "%");

function tokens(q: string) {
  return Array.from(new Set((q.toLowerCase().match(/[a-z0-9]+/g) ?? []).filter((w) => !STOP.has(w))));
}

/* Wrap the answer phrase and (optionally) query words in <mark>. */
function Passage({ text, phrase, terms }: { text: string; phrase: string; terms: string[] }) {
  const lower = text.toLowerCase();
  const spans: { s: number; e: number; kind: "gold" | "term" }[] = [];
  const gi = phrase ? lower.indexOf(phrase.toLowerCase()) : -1;
  if (gi >= 0) spans.push({ s: gi, e: gi + phrase.length, kind: "gold" });
  if (terms.length) {
    const re = new RegExp("\\b(" + terms.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|") + ")\\b", "gi");
    for (const m of text.matchAll(re)) {
      const s = m.index!, e = s + m[0].length;
      if (!spans.some((x) => s < x.e && e > x.s)) spans.push({ s, e, kind: "term" });
    }
  }
  spans.sort((a, b) => a.s - b.s);
  const out: React.ReactNode[] = [];
  let at = 0;
  spans.forEach((sp, i) => {
    if (sp.s > at) out.push(text.slice(at, sp.s));
    out.push(<mark key={i} className={sp.kind}>{text.slice(sp.s, sp.e)}</mark>);
    at = sp.e;
  });
  out.push(text.slice(at));
  return <>{out}</>;
}

function Trail({ q }: { q: Question }) {
  const k = 5;
  const cards: { key: string; label: string; sub: string; rank: number | null; miss: string }[] = [
    { key: "sparse", label: "Keywords", sub: "BM25 over words", rank: q.gold_rank.sparse, miss: "not in top 20" },
    { key: "dense", label: "Meaning", sub: "embeddings", rank: q.gold_rank.dense, miss: "not in top 20" },
    { key: "fused", label: "Merged", sub: "reciprocal rank fusion", rank: q.gold_rank.fused, miss: "not a candidate" },
    { key: "reranked", label: "Re-read", sub: "cross-encoder", rank: q.gold_rank.reranked, miss: "never reached" },
  ];
  return (
    <div className="dm-trail" role="list" aria-label="Rank of the answer passage at each stage">
      {cards.map((c) => {
        const tone = c.rank == null ? "miss" : c.rank <= k ? "ok" : "low";
        return (
          <div key={c.key} role="listitem" className={"dm-stage " + tone}>
            <span className="mono dm-sub">{c.sub}</span>
            <b>{c.label}</b>
            <span className="dm-rank mono">{c.rank == null ? "n/a" : "#" + c.rank}</span>
            <span className="dm-note">{c.rank == null ? c.miss : c.rank <= k ? "inside the top " + k : "found, but low"}</span>
          </div>
        );
      })}
    </div>
  );
}

type Tab = "sparse" | "dense" | "fused" | "reranked";
const TABS: { id: Tab; label: string }[] = [
  { id: "sparse", label: "Keywords" },
  { id: "dense", label: "Meaning" },
  { id: "fused", label: "Merged" },
  { id: "reranked", label: "Re-read" },
];

function Lists({ d, q }: { d: Demo; q: Question }) {
  const [tab, setTab] = useState<Tab>("sparse");
  const [open, setOpen] = useState<number | null>(null);
  const gold = useMemo(() => new Set(q.gold_chunks), [q]);
  const terms = useMemo(() => tokens(q.question), [q]);
  const rows: Row[] = (tab === "fused" ? q.fused : q[tab]).slice(0, 10);
  const mergedRank = useMemo(() => new Map(q.fused.map((r, i) => [r.id, i + 1])), [q]);
  useEffect(() => setOpen(null), [q.id, tab]);
  const help: Record<Tab, string> = {
    sparse: "Ranks passages by how well their words match the question (BM25). Matched words are highlighted.",
    dense: "Ranks passages by closeness in meaning, using sentence embeddings. It can match paraphrases that share no words.",
    fused: `Combines the two lists with Reciprocal Rank Fusion (k=${d.meta.rrf_k}). A passage ranked high by both rises. The best ${d.meta.fused_candidates} go to the next step.`,
    reranked: "A cross-encoder reads the question and each candidate together and re-scores them. The top 5 go to the answer.",
  };
  return (
    <>
      <div className="seg" role="group" aria-label="Pipeline stage">
        {TABS.map((t) => (
          <button key={t.id} type="button" aria-pressed={tab === t.id} onClick={() => setTab(t.id)}>{t.label}</button>
        ))}
      </div>
      <p className="note" style={{ margin: 0 }}>{help[tab]}</p>
      <ol className="dm-rows">
        {rows.map((r, i) => {
          const c = d.chunks[String(r.id)];
          if (!c) return null;
          const isGold = gold.has(r.id);
          const mr = mergedRank.get(r.id);
          const move = tab === "reranked" && mr ? mr - (i + 1) : 0;
          return (
            <li key={r.id} className={isGold ? "gold" : ""}>
              <button type="button" className="dm-row" aria-expanded={open === r.id} onClick={() => setOpen(open === r.id ? null : r.id)}>
                <span className="mono dm-n">{i + 1}</span>
                <span className="dm-src">
                  <b>{short(c.source)}</b>
                  <span className="mono">page {c.page}</span>
                </span>
                <span className="dm-snip">{c.text.slice(0, 120)}…</span>
                <span className="dm-meta mono">
                  {isGold && <em className="dm-flag">holds the answer</em>}
                  {tab === "fused" && (
                    <span>kw {r.sparse_rank ? "#" + r.sparse_rank : "–"} · mean {r.dense_rank ? "#" + r.dense_rank : "–"}</span>
                  )}
                  {tab === "reranked" && move !== 0 && <span className={move > 0 ? "up" : "down"}>{move > 0 ? "▲" : "▼"}{Math.abs(move)}</span>}
                  {tab === "reranked" && r.score != null && <span>{r.score.toFixed(2)}</span>}
                </span>
              </button>
              {open === r.id && (
                <div className="dm-open">
                  <Passage text={c.text} phrase={isGold ? q.gold_phrase : ""} terms={tab === "sparse" ? terms : []} />
                </div>
              )}
            </li>
          );
        })}
      </ol>
      {rows.length < 10 && <p className="note">Only {rows.length} rows in this stage.</p>}
      {(q.gold_rank.reranked == null || q.gold_rank.reranked > d.meta.final_top_k) && (
        <details className="dm-reveal">
          <summary>The answer passage did not make the final top {d.meta.final_top_k}. See where it was.</summary>
          {q.gold_chunks.slice(0, 2).map((g) => {
            const c = d.chunks[String(g)];
            return c ? (
              <div className="dm-open" key={g}>
                <b>{short(c.source)}, page {c.page}</b>
                <p style={{ margin: "6px 0 0" }}><Passage text={c.text} phrase={q.gold_phrase} terms={[]} /></p>
              </div>
            ) : null;
          })}
        </details>
      )}
    </>
  );
}

/* The recorded answers are markdown-ish: **bold**, "* " bullets, [n] or 【n】 citations and a trailing "**Sources**" block. */
function cleanAnswer(raw: string) {
  const body = raw.split(/\*\*Sources\*\*/)[0];
  return body.replace(/[\u202f\u00a0]/g, " ").replace(/\u2011/g, "-").trim();
}

function Answer({ d, q }: { d: Demo; q: Question }) {
  const [cite, setCite] = useState<number | null>(null);
  useEffect(() => setCite(null), [q.id]);
  if (!q.answer) return null;
  const id = cite != null ? q.final[cite - 1] : null;
  const c = id != null ? d.chunks[String(id)] : null;

  const inline = (text: string, key: string) =>
    text.split(/(\*\*[^*]+\*\*|\[\d+\]|\u3010\d+\u3011)/g).filter(Boolean).map((p, i) => {
      const bold = p.match(/^\*\*([^*]+)\*\*$/);
      if (bold) return <b key={key + i}>{bold[1]}</b>;
      const m = p.match(/^(?:\[(\d+)\]|\u3010(\d+)\u3011)$/);
      if (!m) return <Fragment key={key + i}>{p}</Fragment>;
      const n = +(m[1] ?? m[2]);
      if (n < 1 || n > q.final.length) return <Fragment key={key + i}>{p}</Fragment>;
      return (
        <button key={key + i} type="button" className="dm-cite mono" aria-label={`Show cited passage ${n}`} aria-pressed={cite === n} onClick={() => setCite(cite === n ? null : n)}>{n}</button>
      );
    });

  const blocks = cleanAnswer(q.answer).split(/\n\s*\n/).filter(Boolean);
  return (
    <div className="panel" style={{ marginTop: 24 }}>
      <h3 className="mini" style={{ margin: 0 }}>Recorded answer</h3>
      <div className="dm-answer">
        {blocks.map((blk, bi) => {
          const lines = blk.split("\n").map((l) => l.trim()).filter(Boolean);
          const bullets = lines.filter((l) => /^[*-] /.test(l));
          if (bullets.length === lines.length) {
            return <ul key={bi}>{lines.map((l, li) => <li key={li}>{inline(l.replace(/^[*-] /, ""), `${bi}-${li}-`)}</li>)}</ul>;
          }
          return <p key={bi}>{inline(lines.join(" "), `${bi}-`)}</p>;
        })}
      </div>
      {c && (
        <div className="dm-open" aria-live="polite">
          <b>{short(c.source)}, page {c.page}</b>
          <p style={{ margin: "6px 0 0" }}><Passage text={c.text} phrase={q.gold_chunks.includes(id!) ? q.gold_phrase : ""} terms={[]} /></p>
        </div>
      )}
      <p className="note" style={{ fontSize: 13.5 }}>
        Written by {d.meta.llm_model ?? "an LLM"} from the five re-read passages and recorded once. Click a number to see the passage it cites.
      </p>
    </div>
  );
}

function Bench({ d }: { d: Demo }) {
  const b = d.benchmark;
  const types = ["keyword", "semantic", "mixed"].filter((t) => SETUP_ORDER.some((s) => b.setups[s]?.by_type[t]));
  const bestOverall = Math.max(...SETUP_ORDER.map((s) => b.setups[s].hit_rate ?? 0));
  return (
    <div className="panel">
      <p className="lead">
        All {b.n_questions} questions, each scored the same way: did one of the top {b.k} passages contain the answer? This is the number to trust, more than any single example above.
      </p>
      <div className="dm-bars" role="table" aria-label={`Hit-rate at ${b.k} by setup`}>
        {SETUP_ORDER.map((s) => {
          const r = b.setups[s];
          return (
            <div key={s} role="row" className={"dm-bar" + ((r.hit_rate ?? 0) === bestOverall ? " best" : "")}>
              <span role="rowheader">{SETUP_LABEL[s]}</span>
              <span className="track"><i style={{ width: `${(r.hit_rate ?? 0) * 100}%` }} /></span>
              <b className="mono">{pct(r.hit_rate)}</b>
              <span className="mono sm">{r.hits}/{r.total} · MRR {r.mrr == null ? "n/a" : r.mrr.toFixed(2)}</span>
            </div>
          );
        })}
      </div>
      <h3 className="mini">Hit-rate by question type</h3>
      <div className="dm-tbl" role="table" tabIndex={0} aria-label="Hit-rate by question type">
        <div className="r h" role="row"><span role="columnheader">Type</span>{SETUP_ORDER.map((s) => <span key={s} role="columnheader">{SETUP_LABEL[s]}</span>)}</div>
        {types.map((t) => (
          <div className="r" role="row" key={t}>
            <span role="cell">{TYPE_LABEL[t]} <small className="mono">{b.setups.sparse.by_type[t]?.total ?? ""}</small></span>
            {SETUP_ORDER.map((s) => {
              const v = b.setups[s].by_type[t];
              return <span role="cell" className="mono" key={s}>{v ? `${pct(v.hit_rate)} (${v.hits}/${v.total})` : "n/a"}</span>;
            })}
          </div>
        ))}
      </div>
      <p className="note">
        With {b.n_questions} questions, one question moves a score by about {(100 / b.n_questions).toFixed(0)} points, so small gaps between setups are within noise. MRR rewards putting the answer passage nearer the top.
      </p>
    </div>
  );
}

function App() {
  const [d, setD] = useState<Demo | null>(null);
  const [err, setErr] = useState(false);
  const [type, setType] = useState("all");
  const [qid, setQid] = useState<string | null>(null);

  useEffect(() => {
    fetch(DATA).then((r) => (r.ok ? r.json() : Promise.reject())).then((j: Demo) => { setD(j); setQid(j.questions[0].id); }).catch(() => setErr(true));
  }, []);

  const types = useMemo(() => (d ? Array.from(new Set(d.questions.map((q) => q.type))) : []), [d]);
  const list = useMemo(() => (d ? d.questions.filter((q) => type === "all" || q.type === type) : []), [d, type]);
  const q = d?.questions.find((x) => x.id === qid) ?? null;

  if (err) return <div className="wrap tpl" role="main"><p className="note">The demo data could not be loaded. <a className="lnk" href={base}>Back to site</a></p></div>;
  if (!d || !q) return <div className="wrap tpl" role="main"><p className="note">Loading…</p></div>;
  const m = d.meta;
  const missAll = d.questions.filter((x) => Object.values(x.gold_rank).every((r) => r == null)).length;

  return (
    <div className="wrap tpl" role="main">
      <div className="rs-top">
        <a href={base} className="lnk">← Back to site</a>
        <span className="mono">Interactive demo</span>
      </div>

      <div className="tpl-head">
        <div className="eyebrow mono">Personal project · hybrid RAG · {m.docs.length} arXiv papers</div>
        <h1>Watch a question find its answer</h1>
        <p>
          DocMind searches two ways at once, by keywords and by meaning, merges the lists, then re-reads the best candidates before an LLM writes a cited answer. Pick a question and follow the one passage that holds the answer.
        </p>
      </div>

      <div className="panel">
        <div className="seg" role="group" aria-label="Filter questions by type">
          <button type="button" aria-pressed={type === "all"} onClick={() => setType("all")}>All {d.questions.length}</button>
          {types.map((t) => (
            <button key={t} type="button" aria-pressed={type === t} onClick={() => setType(t)} title={TYPE_HELP[t]}>{TYPE_LABEL[t] ?? t} {d.questions.filter((x) => x.type === t).length}</button>
          ))}
        </div>
        <ul className="dm-qs" aria-label="Questions">
          {list.map((x) => (
            <li key={x.id}>
              <button type="button" aria-pressed={x.id === q.id} onClick={() => setQid(x.id)}>
                <span>{x.question}</span>
                <small className="mono">{TYPE_LABEL[x.type] ?? x.type}</small>
              </button>
            </li>
          ))}
        </ul>
      </div>

      <h2 className="dm-h">Where the answer passage ends up</h2>
      <div className="panel">
        <p className="lead">
          For <b>“{q.question}”</b> the answer sits in a passage containing <span className="mono dm-phrase">{q.gold_phrase}</span>. Here is its rank at each stage.
        </p>
        <Trail q={q} />
        <Lists d={d} q={q} />
      </div>

      <Answer d={d} q={q} />

      <h2 className="dm-h">How well it works</h2>
      <Bench d={d} />

      <h2 className="dm-h">How it works</h2>
      <div className="panel">
        <ol className="dm-steps">
          <li><b>Ingest.</b> PDFs are split into about {m.chunk_size}-character passages with {m.chunk_overlap} characters of overlap. {m.n_chunks} passages from {m.docs.length} papers.</li>
          <li><b>Two indexes.</b> One for words (BM25), one for meaning ({m.embed_model} embeddings in FAISS).</li>
          <li><b>Search both.</b> Each returns its top {m.dense_k}. The question is embedded once, so a query stays fast.</li>
          <li><b>Merge.</b> Reciprocal Rank Fusion combines the ranks, with no need to tune weights between two different score scales.</li>
          <li><b>Re-read.</b> A cross-encoder ({m.cross_encoder.replace("cross-encoder/", "")}) scores the question and each of the best {m.fused_candidates} together. The top {m.final_top_k} go on.</li>
          <li><b>Answer.</b> An LLM answers using only those passages and cites them as [1], [2]…</li>
        </ol>
        <div className="pager" style={{ marginTop: 4 }}>
          <span />
          <a className="act primary" href={REPO} target="_blank" rel="noopener noreferrer">View the code on GitHub →</a>
        </div>
      </div>

      <section className="honest" aria-labelledby="honest-h">
        <h2 id="honest-h">What this does and does not show</h2>
        <ul>
          <li><b>Recorded, not live.</b> The search runs offline in the repository's own code. This page replays what it returned on {m.generated}.</li>
          <li><b>A small test.</b> {d.benchmark.n_questions} questions I wrote, over {m.docs.length} related papers. It compares the setups on this corpus; it is not a general claim about hybrid search.</li>
          <li><b>Some questions are missed by every method.</b> {missAll} of {d.benchmark.n_questions} answer passages never reached the top 20 in any stage. Most are paraphrases with little word overlap, which is hard for both keyword and small embedding models.</li>
          <li><b>What counts as a hit.</b> A passage is a hit if it contains the answer phrase for that question. A different passage could also answer it, so the score can be conservative.</li>
          <li><b>Answers vary.</b> LLM answers were generated once at temperature 0.1. Running it again may word things differently, and a cited number is only as good as the passage it cites.</li>
          <li><b>Sources.</b> {m.docs.map((x, i) => (
            <Fragment key={x.source}>
              {i > 0 && "; "}
              <a className="lnk" href={`https://arxiv.org/abs/${x.source.replace(".pdf", "")}`} target="_blank" rel="noopener noreferrer">{x.title}</a>
            </Fragment>
          ))}. Passages are shown as short excerpts, with credit to the authors.</li>
        </ul>
      </section>
    </div>
  );
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
