import { StrictMode, useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource-variable/geist";
import "@fontsource-variable/geist-mono";
import "./styles.css";
import { jobs, learn, skills, resumeProjects, links } from "./data/content";

const base = import.meta.env.BASE_URL;
const SUBJECT = "Burzin Wadia résumé";
const ROLES = [
  { label: "Data Scientist", file: "Burzin_Wadia_Resume_Data_Scientist.pdf" },
  { label: "AI Engineer", file: "Burzin_Wadia_Resume_AI_Engineer.pdf" },
  { label: "Forward Deployed Engineer", file: "Burzin_Wadia_Resume_Forward_Deployed_Engineer.pdf" },
];

function copyText(text: string): Promise<void> {
  if (navigator.clipboard?.writeText) return navigator.clipboard.writeText(text);
  return new Promise((resolve, reject) => {
    const el = document.createElement("textarea");
    el.value = text;
    el.setAttribute("readonly", "");
    el.style.position = "fixed";
    el.style.opacity = "0";
    document.body.appendChild(el);
    el.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(el);
    ok ? resolve() : reject(new Error("copy failed"));
  });
}

function Share() {
  const [status, setStatus] = useState("");
  const timer = useRef<number | undefined>(undefined);
  const url = window.location.href.split("#")[0];
  const canShare = typeof navigator.share === "function";
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const flash = (msg: string) => {
    setStatus(msg);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setStatus(""), 3000);
  };
  const mail =
    "mailto:?subject=" + encodeURIComponent(SUBJECT) +
    "&body=" + encodeURIComponent(`Here is the résumé of Burzin Wadia, a data scientist and AI engineer:\n${url}`);

  return (
    <section className="share" aria-label="Share this résumé">
      <div className="row">
        <a className="act primary" href={`${base}Burzin_Wadia_Resume.pdf`} download="Burzin_Wadia_Resume.pdf">Download PDF</a>
        <button type="button" className="act" onClick={() => copyText(url).then(() => flash("Link copied"), () => flash("Could not copy. Select the address below."))}>Copy link</button>
        <a className="act" href={mail}>Email it</a>
        {canShare && (
          <button type="button" className="act" onClick={() => navigator.share({ title: SUBJECT, url }).catch(() => {})}>Share</button>
        )}
      </div>
      <div className="roles">
        <span className="mono">Versions for a role</span>
        {ROLES.map((r) => (
          <a key={r.file} className="lnk" href={`${base}${r.file}`} download={r.file}>{r.label}</a>
        ))}
      </div>
      <div className="addr">
        <span className="mono">{url}</span>
        <span className="status" role="status" aria-live="polite">{status}</span>
      </div>
    </section>
  );
}

function App() {
  return (
    <div className="rs-wrap">
      <header className="rs-top">
        <a href={base} className="lnk">← Back to site</a>
        <span className="mono">Résumé</span>
      </header>
      <Share />
      <main>
        <article className="paper">
          <header>
            <h1>Burzin Wadia</h1>
            <div className="eyebrow mono">Data scientist · AI engineer · Mechanical engineer</div>
            <div className="contacts">
              <a href={`mailto:${links.email}`} className="lnk">{links.email}</a>
              <a href={links.linkedin} className="lnk">linkedin.com/in/burzinwadia</a>
              <a href={links.github} className="lnk">github.com/burzin25</a>
              <span>Chicago area</span>
            </div>
          </header>
          <p className="summary">Mechanical engineer turned ML engineer who takes the initiative to build whole systems for plant operations, from optics and models to software and dashboards, and leads them through to the people who run them.</p>

          <h2 className="mono">Experience</h2>
          {jobs.map((j) => (
            <div key={j.role + j.dates} className="rjob">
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

          <h2 className="mono">Personal projects</h2>
          {resumeProjects.map((p) => (
            <div key={p.title} className="ritem">
              <a href={p.href} className="lnk"><b>{p.title} →</b></a>
              <span>{p.line}</span>
            </div>
          ))}

          <h2 className="mono">Education and certifications</h2>
          {learn.map((e) => (
            <div key={e.t} className="ritem">
              <b>{e.t}</b>
              {'href' in e && e.href ? <a className="lnk" href={e.href} target="_blank" rel="noopener noreferrer">{e.d} →</a> : <span>{e.d}</span>}
            </div>
          ))}

          <h2 className="mono">Skills</h2>
          <div className="rskills">
            {skills.map((g) => (
              <div key={g.title}>
                <b>{g.title}</b>
                <span>{g.line}</span>
              </div>
            ))}
          </div>
        </article>
      </main>
    </div>
  );
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
