import { StrictMode, useState } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource-variable/geist";
import "@fontsource-variable/geist-mono";
import "./styles.css";
import { tabs, works, results, steps, jobs, learn, skills, links, type Category } from "./data/content";
import Thumb from "./components/Thumb";
import { plates } from "./data/tpl";
import HeatCanvas from "./components/HeatCanvas";

const base = import.meta.env.BASE_URL;
const ROLE_MAILS = ["Data Scientist", "AI Engineer", "Forward Deployed Engineer"];

function Header() {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  return (
    <header className="wrap top">
      <a href="#top" className="brand">Burzin Wadia</a>
      <button type="button" className="menu-btn" aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open} aria-controls="site-nav" onClick={() => setOpen(!open)}>
        <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true">
          <path className="s" d={open ? "M5 5L17 17M17 5L5 17" : "M3 7H19M3 15H19"} />
        </svg>
      </button>
      <nav id="site-nav" className={"nav" + (open ? " open" : "")} aria-label="Main">
        <a href="#work" onClick={close}>Work</a>
        <a href="#how" onClick={close}>How I work</a>
        <a href="#experience" onClick={close}>Experience</a>
        <a href="#skills" onClick={close}>Skills</a>
        <a href="#contact" onClick={close}>Contact</a>
        <a href={`${base}resume/`} className="pill">Résumé</a>
      </nav>
    </header>
  );
}

const TONE: Record<string, string> = { g: "ok", m: "warn", d: "bad", u: "idle" };

// Real test plate with the model's tile labels drawn on top, used as this project's thumbnail.
function PlatePreview() {
  return (
    <div className="thumb photo fill">
      <span className="badge mono">Interactive demo</span>
      <div className="specimen">
        <img src={`${base}tpl/plates/13.jpg`} alt="Microscope image of a printed plate with each tile coloured by the model's prediction" width={420} height={420} loading="lazy" />
        <div className="ov" aria-hidden="true">
          {Array.from(plates["13"]).map((ch, i) => (
            <i key={i} className={TONE[ch]} />
          ))}
        </div>
      </div>
    </div>
  );
}

// A real test image with the model's heatmap on top, filling the whole panel.
function NutPreview() {
  return (
    <div className="thumb photo fill">
      <span className="badge mono">Interactive demo</span>
      <i className="br tl" /><i className="br tr" /><i className="br bl" /><i className="br brr" />
      <div className="specimen nutcard">
        <img src={`${base}anomaly/img/scratch-013.jpg`} alt="A metal nut with the detector's heatmap marking the scratch" width={420} height={420} loading="lazy" />
        <HeatCanvas src={`${base}anomaly/img/scratch-013-heat.png`} kind="heat" />
      </div>
      <span className="fill-cap mono"><i aria-hidden="true" />Orange: where it sees a flaw</span>
    </div>
  );
}

// Real ranks for one question of the DocMind test set (q03 in public/docmind/demo.json): where the passage with the answer ended up at each stage.
const DM_STEPS: { label: string; rank: number | null }[] = [
  { label: "Keywords", rank: 4 },
  { label: "Meaning", rank: null },
  { label: "Merged", rank: 14 },
  { label: "Re-read", rank: 2 },
];
function DocMindPreview() {
  return (
    <div className="thumb photo dmprev">
      <span className="badge mono">Interactive demo</span>
      <div className="dmp">
        <p className="dmp-q">By how much does DPR beat Lucene-BM25 in top-20 passage retrieval accuracy?</p>
        <div className="dmp-steps" role="group" aria-label="Rank of the answer passage at each stage: keywords 4, meaning not found, merged 14, re-read 2">
          {DM_STEPS.map((x) => (
            <span key={x.label} className={"dmp-s " + (x.rank == null ? "miss" : x.rank <= 5 ? "ok" : "low")} aria-hidden="true">
              <small className="mono">{x.label}</small>
              <b className="mono">{x.rank == null ? "n/a" : "#" + x.rank}</b>
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

// Real numbers from run r1 of public/loop/traces.json: what each model call did, and how many prompt tokens it was sent.
const LP_ROWS: { n: number; label: string; tok: number }[] = [
  { n: 1, label: "record_fact ×3", tok: 112 },
  { n: 2, label: "get_research_summary", tok: 305 },
  { n: 3, label: "final answer", tok: 430 },
];
function LoopPreview() {
  return (
    <div className="thumb photo dmprev">
      <span className="badge mono">Interactive demo</span>
      <div className="dmp">
        <p className="dmp-q">Research: the impact of coffee on cognitive productivity</p>
        <div className="lpv" role="group" aria-label="Model calls 1 to 3: record facts, read the summary, write the answer. Prompt tokens grow from 112 to 430.">
          {LP_ROWS.map((r) => (
            <div key={r.n} className="lpv-r" aria-hidden="true">
              <small className="mono">{r.n}</small>
              <span className="mono">{r.label}</span>
              <i style={{ width: `${(r.tok / 430) * 100}%` }} />
              <small className="mono">{r.tok}</small>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// Real numbers from the November 2018 run on the ops page (public steel-plant data, project's own metrics code).
const OP_TILES: { label: string; value: string }[] = [
  { label: "Readings", value: "2,880" },
  { label: "Mean kWh", value: "29.9" },
  { label: "Top spike", value: "157.2" },
];
function OpsPreview() {
  return (
    <div className="thumb photo dmprev">
      <span className="badge mono">Interactive demo</span>
      <div className="dmp">
        <p className="dmp-q">Investigate November 2018 and compare it with October</p>
        <div className="dmp-steps three" role="group" aria-label="Computed by Python for November 2018: 2,880 readings, mean 29.9 kWh, top spike 157.2 kWh">
          {OP_TILES.map((x) => (
            <span key={x.label} className="dmp-s ok" aria-hidden="true">
              <small className="mono">{x.label}</small>
              <b className="mono">{x.value}</b>
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

const SP_STAGES = ["Pre-checks", "ERP session", "Plan dates", "Read", "Clean", "Merge"];
function SapPreview() {
  return (
    <div className="thumb photo dmprev">
      <span className="badge mono">Interactive demo</span>
      <div className="dmp">
        <p className="dmp-q">From a daily copy-and-paste job to a guided run</p>
        <div className="spv" role="group" aria-label="Six stages of a run: pre-checks, ERP session, plan dates, read, clean, merge">
          {SP_STAGES.map((x, i) => (
            <span key={x} aria-hidden="true">
              <small className="mono">{String(i + 1).padStart(2, "0")}</small>
              <b>{x}</b>
            </span>
          ))}
        </div>
        <p className="spv-n mono">Simulated run on invented data</p>
      </div>
    </div>
  );
}

function Work() {
  const [tab, setTab] = useState<Category>("featured");
  const shown = works.filter((w) => w.cats.includes(tab));
  return (
    <section id="work" className="wrap section" aria-labelledby="work-h">
      <h2 id="work-h">Selected work</h2>
      <p className="lede">Start with Featured, or filter by kind of work.</p>
      <div className="tabs" role="group" aria-label="Filter projects by kind of work">
        {tabs.map((t) => (
          <button key={t.id} type="button" className="tab" aria-pressed={tab === t.id} onClick={() => setTab(t.id)}>
            {t.label}
            <small className="mono">{works.filter((w) => w.cats.includes(t.id)).length}</small>
          </button>
        ))}
      </div>
      <div className="grid">
        {shown.map((w) => {
          const inner = (
            <>
              {w.preview === "plate" ? <PlatePreview /> : w.preview === "nut" ? <NutPreview /> : w.preview === "docmind" ? <DocMindPreview /> : w.preview === "loop" ? <LoopPreview /> : w.preview === "sap" ? <SapPreview /> : w.preview === "ops" ? <OpsPreview /> : <Thumb kind={w.thumb} />}
              {w.stat && (
                <div className="stat-band">
                  <b className="mono">{w.stat.n}</b>
                  <span>{w.stat.t}</span>
                </div>
              )}
              <div className="card-body">
                <div className="meta mono">{w.meta}</div>
                <h3>{w.title}</h3>
                {w.role && <p className="role">{w.role}</p>}
                <p className="blurb">{w.blurb ?? w.outcome}</p>
                <div className="tags">
                  {w.tags.map((t) => (
                    <span key={t} className="tag mono">{t}</span>
                  ))}
                </div>
                {w.demo ? (
                  <div className="repo mono links">
                    <a href={`${base}${w.demo}`} className="demo-btn">Try the interactive demo →</a>
                    {w.href && <a href={w.href} className="lnk muted" target="_blank" rel="noopener noreferrer">GitHub ↗</a>}
                  </div>
                ) : (
                  w.hasRepo && <div className="repo mono">View on GitHub →</div>
                )}
              </div>
            </>
          );
          if (w.demo) return <article key={w.title} className="card">{inner}</article>;
          return w.href ? (
            <a key={w.title} href={w.href} className="card" target="_blank" rel="noopener noreferrer" aria-label={`${w.title}, opens GitHub`}>
              {inner}
            </a>
          ) : (
            <article key={w.title} className="card">{inner}</article>
          );
        })}
      </div>
      <p className="more">
        <a href={links.github} className="lnk" target="_blank" rel="noopener noreferrer">More projects on GitHub →</a>
      </p>
    </section>
  );
}

function App() {
  return (
    <>
      <a href="#work" className="skip">Skip to work</a>
      <Header />
      <main>
        <section id="top" className="wrap hero">
          <div className="hero-copy">
            <div className="who">
              <img className="avatar" src={`${base}burzin.jpg`} width={72} height={72} alt="Burzin Wadia" />
              <div className="who-text">
                <div className="who-name">Burzin Wadia</div>
                <div className="who-role mono">Data scientist · AI engineer · Mechanical engineer</div>
              </div>
            </div>
            <div className="avail"><i aria-hidden="true" />Open to Data Scientist and AI Engineer roles</div>
            <h1>I build the whole system: hardware, model, software and dashboard.</h1>
            <p>Mechanical engineer turned ML engineer. At Wieland I built a machine vision inspection station, the SAP automation behind daily plant reporting, and the Power BI layer that leadership reads.</p>
            <div className="cta">
              <a href="#work" className="btn">See selected work</a>
              <a href={links.booking} className="btn alt" target="_blank" rel="noopener noreferrer">Book a 30-minute call</a>
            </div>
          </div>
          <aside className="proof" aria-label="Results from the work">
            <div className="proof-head"><span>Results from the work</span><span className="mono">Measured, not estimated</span></div>
            <a className="proof-main" href={`${base}anomaly/`}>
              <span className="k mono">Defect detection · personal project</span>
              <b>91 of 93</b>
              <span className="t">defective metal nuts caught, with 0 of 22 good parts flagged</span>
            </a>
            <a className="proof-bars" href={`${base}docmind/`}>
              <span className="k mono">DocMind · right passage in the top 5</span>
              <span className="pb"><em>Before</em><span className="track"><i style={{ width: "47%" }} /></span><b className="mono">47%</b></span>
              <span className="pb after"><em>After re-read</em><span className="track"><i style={{ width: "70%" }} /></span><b className="mono">70%</b></span>
            </a>
            <div className="proof-row">
              <b>0.997</b>
              <span>image AUROC on the MVTec metal-nut benchmark</span>
            </div>
          </aside>
        </section>

        <section className="results" aria-label="Results">
          <div className="wrap">
            {results.map((r) => (
              <div key={r.n} className="result">
                <b>{r.n}</b>
                <span>{r.t}</span>
              </div>
            ))}
          </div>
        </section>

        <Work />

        <section id="how" className="wrap section" aria-labelledby="how-h">
          <h2 id="how-h">How I work</h2>
          <p className="lede" style={{ marginBottom: 48 }}>The loop I run when a team brings me a problem.</p>
          <div className="steps">
            {steps.map((s) => (
              <div key={s.n} className="step">
                <div className="n mono">{s.n}</div>
                <h3>{s.t}</h3>
                <p>{s.d}</p>
              </div>
            ))}
          </div>
        </section>

        <section id="experience" className="wrap section" aria-labelledby="exp-h">
          <h2 id="exp-h" style={{ marginBottom: 40 }}>Experience</h2>
          <div>
            {jobs.map((j) => (
              <div key={j.role + j.dates} className="job">
                <div className="dates mono">{j.dates}</div>
                <div>
                  <h3>{j.role}</h3>
                  <div className="org">{j.org}</div>
                  <ul>
                    {j.points.map((p) => (
                      <li key={p}>{p}</li>
                    ))}
                  </ul>
                </div>
              </div>
            ))}
            <div className="learn">
              <div className="k mono">Background</div>
              {learn.map((e) => (
                <div key={e.t}>
                  <b>{e.t}</b>
                  {'href' in e && e.href ? <a className="lnk" href={e.href} target="_blank" rel="noopener noreferrer">{e.d} →</a> : <span>{e.d}</span>}
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="skills" className="wrap section" aria-labelledby="skills-h">
          <h2 id="skills-h" style={{ marginBottom: 40 }}>Skills</h2>
          <div className="skills">
            {skills.map((g) => (
              <div key={g.title} className="skill">
                <h3>{g.title}</h3>
                <p>{g.line}</p>
              </div>
            ))}
          </div>
        </section>
      </main>

      <footer id="contact" className="contact">
        <div className="wrap">
          <h2>Building AI or data systems for industry? Let's talk.</h2>
          <div className="row">
            <a href={`mailto:${links.email}`} className="btn">{links.email}</a>
            <a href={links.booking} className="btn alt" target="_blank" rel="noopener noreferrer">Book a 30-minute call</a>
            <a href={links.linkedin} className="lnk" target="_blank" rel="noopener noreferrer">LinkedIn</a>
            <a href={links.github} className="lnk" target="_blank" rel="noopener noreferrer">GitHub</a>
            <a href={`${base}resume/`} className="lnk">Résumé</a>
          </div>
          <div className="roles">
            <span className="mono">Hiring for a role? Start an email</span>
            {ROLE_MAILS.map((r) => (
              <a key={r} className="lnk" href={`mailto:${links.email}?subject=${encodeURIComponent(r + " role: Burzin Wadia")}&body=${encodeURIComponent("Hi Burzin,\n\nCompany:\nRole and location:\nLink to the job description:\n")}`}>{r}</a>
            ))}
          </div>
          <div className="foot mono">Burzin Wadia · Chicago area</div>
        </div>
      </footer>
    </>
  );
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
