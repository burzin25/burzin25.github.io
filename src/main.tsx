import { StrictMode, useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource-variable/geist";
import "@fontsource-variable/geist-mono";
import "./styles.css";
import Impact from "./components/Impact";
import Apps from "./components/Apps";
import { tabs, works, steps, jobs, learn, skills, links, type Category } from "./data/content";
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

// Real screenshots of each demo page's own results, taken from the demos themselves.
const SHOTS: Record<string, { src: string; alt: string }> = {
  docmind: { src: "previews/docmind.jpg", alt: "DocMind results: hit rate on 30 test questions for keywords, meaning, merged and re-read retrieval, with the full breakdown by question type" },
  ops: { src: "previews/ops.jpg", alt: "Ops Investigator evidence step: the five biggest energy spikes computed by Python, and which readings move with usage" },
  sap: { src: "previews/sap.jpg", alt: "SAP automation, after: the steps the app now runs for the operator, each marked automated" },
};
function ShotPreview({ id }: { id: string }) {
  const s = SHOTS[id];
  return (
    <div className="thumb photo shot">
      <span className="badge mono">Interactive demo</span>
      <img src={`${base}${s.src}`} alt={s.alt} width={960} height={558} loading="lazy" />
    </div>
  );
}

function QuickView({ w, onClose }: { w: (typeof works)[number]; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
  }, []);
  const media =
    w.preview === "plate" ? <PlatePreview /> : w.preview === "nut" ? <NutPreview /> : w.preview && w.preview in SHOTS ? <ShotPreview id={w.preview} /> : null;
  return (
    <dialog
      ref={ref}
      className="qv"
      aria-labelledby="qv-title"
      onClose={onClose}
      onClick={(e) => { if (e.target === ref.current) ref.current?.close(); }}
    >
      <div className="qv-panel">
        <button type="button" className="qv-x" aria-label="Close quick view" onClick={() => ref.current?.close()}>×</button>
        <div className="qv-meta mono">{w.meta}</div>
        <h3 id="qv-title">{w.name}</h3>
        <p className="qv-lead">{w.blurb ?? w.outcome}</p>
        {w.role && <p className="qv-role">{w.role}</p>}
        {media && <div className="qv-media">{media}</div>}
        <h4 className="qv-h">Highlights</h4>
        <ul className="qv-list">
          {w.highlights.map((h) => <li key={h}>{h}</li>)}
        </ul>
        <div className="tags">{w.tags.map((t) => <span key={t} className="tag mono">{t}</span>)}</div>
        {w.note && <p className="qv-note">{w.note}</p>}
        {(w.demo || w.href) && (
          <div className="qv-actions">
            {w.demo && <a href={`${base}${w.demo}`} className="demo-btn">Open the interactive demo →</a>}
            {w.href && <a href={w.href} className="lnk" target="_blank" rel="noopener noreferrer">View on GitHub ↗</a>}
          </div>
        )}
      </div>
    </dialog>
  );
}

function Work() {
  const [tab, setTab] = useState<Category>("featured");
  const [open, setOpen] = useState<(typeof works)[number] | null>(null);
  const shown = works.filter((w) => w.cats.includes(tab));
  return (
    <section id="work" className="wrap section" aria-labelledby="work-h">
      <h2 id="work-h">Selected work</h2>
      <p className="lede">Start with Featured, or filter by kind of work.</p>
      <div className="tabs" role="group" aria-label="Filter projects by kind of work">
        {tabs.map((t) => (
          <button key={t.id} type="button" className="tab" data-cat={t.id} aria-pressed={tab === t.id} onClick={() => setTab(t.id)}>
            {t.label}
            <small className="mono">{works.filter((w) => w.cats.includes(t.id)).length}</small>
          </button>
        ))}
      </div>
      <div className="pgrid">
        {shown.map((w) => (
          <article key={w.title} className="pc" data-cat={w.cats.find((x) => x !== "featured") ?? "featured"}>
            <span className="pc-cat mono">{tabs.find((t) => t.id === (w.cats.find((x) => x !== "featured") ?? "featured"))?.label}</span>
            <h3>{w.name}</h3>
            <div className="pc-meta mono">{w.meta}</div>
            <p className="pc-desc">{w.blurb ?? w.outcome}</p>
            <div className="tags">{w.tags.map((t) => <span key={t} className="tag mono">{t}</span>)}</div>
            <div className="pc-foot">
              <button type="button" className="pc-btn" onClick={() => setOpen(w)} aria-haspopup="dialog">
                Quick view<span aria-hidden="true">→</span><span className="vh">: {w.name}</span>
              </button>
              {w.demo && <span className="pc-demo mono">Live demo</span>}
            </div>
          </article>
        ))}
      </div>
      {open && <QuickView w={open} onClose={() => setOpen(null)} />}
      <Apps />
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
        <section id="top" className="hero-band" aria-label="Introduction">
          <div className="wrap hero">
            <img className="avatar" src={`${base}burzin.jpg`} width={88} height={88} alt="Burzin Wadia" />
            <div className="avail"><i aria-hidden="true" />Open to Data Scientist and AI Engineer roles</div>
            <h1>I build the whole system: hardware, model, software and dashboard.</h1>
            <p>Mechanical engineer turned ML engineer. I build AI and data systems for industry, from the shop floor to the dashboard.</p>
            <div className="cta">
              <a href="#work" className="btn">See selected work</a>
              <a href={links.booking} className="btn alt" target="_blank" rel="noopener noreferrer">Book a 30-minute call</a>
            </div>
          </div>
        </section>

        <Impact />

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
