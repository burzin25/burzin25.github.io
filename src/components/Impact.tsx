import { useEffect, useRef, useState } from "react";
import { impact, impactDomains, type ImpactChart, type ImpactDomain, type ImpactItem } from "../data/content";

const base = import.meta.env.BASE_URL;

function Chart({ c }: { c: ImpactChart }) {
  if (c.kind === "bars") {
    const label = `${c.axis}: ` + c.rows.map((r) => `${r.label} ${r.text}`).join(", ");
    return (
      <div className="ib" role="img" aria-label={label}>
        {c.rows.map((r, i) => (
          <div className={"ib-row" + (i === c.rows.length - 1 ? " after" : "")} key={r.label} aria-hidden="true">
            <span className="ib-l">{r.label}</span>
            <span className="ib-track"><i style={{ ["--w" as string]: `${r.v}%` }} /></span>
            <b className="ib-v mono">{r.text}</b>
          </div>
        ))}
        {c.delta ? <div className="ib-delta" aria-hidden="true">{c.delta}</div> : null}
        <div className="ib-axis" aria-hidden="true">{c.axis}</div>
      </div>
    );
  }
  if (c.kind === "hits") {
    return (
      <div className="ih" role="img" aria-label={c.groups.map((g) => `${g.label}: ${g.caption}`).join(". ")}>
        {c.groups.map((g) => (
          <div className="ih-group" key={g.label} aria-hidden="true">
            <div className="ih-head"><span>{g.label}</span><b className="mono">{g.caption}</b></div>
            <div className="ih-dots">
              {Array.from({ length: g.total }, (_, i) => <i key={i} className={i < g.on ? "on" : ""} style={{ ["--d" as string]: `${Math.min(i, 60) * 9}ms` }} />)}
            </div>
          </div>
        ))}
        <div className="ib-axis" aria-hidden="true">{c.legend}</div>
      </div>
    );
  }
  return (
    <div className="ih" role="img" aria-label={`${c.n} dots, one for each weekly reader`}>
      <div className="ih-dots big" aria-hidden="true">{Array.from({ length: c.n }, (_, i) => <i key={i} className="on" style={{ ["--d" as string]: `${i * 14}ms` }} />)}</div>
      {c.chips ? <div className="ih-chips" aria-hidden="true">{c.chips.map((t) => <span key={t}>{t}</span>)}</div> : null}
      <div className="ib-axis" aria-hidden="true">{c.caption}</div>
    </div>
  );
}

function Detail({ list, index, onIndex, onClose }: { list: ImpactItem[]; index: number; onIndex: (i: number) => void; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const t = list[index];
  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
  }, []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight" && index < list.length - 1) onIndex(index + 1);
      if (e.key === "ArrowLeft" && index > 0) onIndex(index - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [index, list.length, onIndex]);
  return (
    <dialog
      ref={ref}
      className="qv im-dlg"
      aria-labelledby="im-dlg-title"
      onClose={onClose}
      onClick={(e) => { if (e.target === ref.current) ref.current?.close(); }}
    >
      <div className="qv-panel" key={index}>
        <button type="button" className="qv-x" aria-label="Close" onClick={() => ref.current?.close()}>×</button>
        <div className="qv-meta mono">{t.domain} · {t.source}</div>
        <div className="id-top">
          <b className="id-kpi" id="im-dlg-title">{t.kpi}</b>
          <p className="id-plain">{t.plain}</p>
        </div>
        <Chart c={t.chart} />
        <div className="id-cols">
          <section>
            <h4>The problem</h4>
            <p>{t.problem}</p>
          </section>
          <section>
            <h4>What I did</h4>
            <ul>{t.did.map((d) => <li key={d}>{d}</li>)}</ul>
          </section>
        </div>
        {t.tools ? <ul className="id-tools" aria-label="Tools">{t.tools.map((x) => <li key={x}>{x}</li>)}</ul> : null}
        <div className="id-foot">
          <span className="mono">{t.period}</span>
          {t.note ? <span className="id-note">{t.note}</span> : null}
        </div>
        <div className="id-nav">
          <button type="button" className="id-step" disabled={index === 0} onClick={() => onIndex(index - 1)} aria-label="Previous result">←</button>
          <span className="mono" aria-live="polite">{index + 1} of {list.length}</span>
          <button type="button" className="id-step" disabled={index === list.length - 1} onClick={() => onIndex(index + 1)} aria-label="Next result">→</button>
          {t.link ? <a className="lnk id-link" href={`${base}${t.link.href}`}>{t.link.label} →</a> : null}
        </div>
      </div>
    </dialog>
  );
}

export default function Impact() {
  const [domain, setDomain] = useState<ImpactDomain | "All">("All");
  const [all, setAll] = useState(false);
  const [open, setOpen] = useState<number | null>(null);
  const shown = impact.filter((t) => domain === "All" || t.domain === domain);
  return (
    <section id="impact" className="wrap im-section" aria-labelledby="impact-h">
      <h2 id="impact-h">Impact by domain</h2>
      <p className="lede">Results from my work and projects. Click any card for the story behind the number.</p>
      <div className="im-canvas">
        <div className="im-slicer" role="group" aria-label="Filter by domain">
          {(["All", ...impactDomains] as const).map((d) => (
            <button type="button" key={d} className={"im-chip" + (domain === d ? " on" : "")} aria-pressed={domain === d} onClick={() => setDomain(d)}>{d}</button>
          ))}
        </div>
        <p className="vh" role="status">Showing {shown.length} {shown.length === 1 ? "result" : "results"}{domain === "All" ? "" : ` for ${domain}`}</p>
        <div className={"im-grid" + (all ? "" : " collapsed")} id="im-grid">
          {shown.map((t, i) => (
            <button type="button" className="im-tile" key={t.domain + t.kpi + t.source} aria-haspopup="dialog" onClick={() => setOpen(i)}>
              <span className="d">{t.domain}</span>
              <b className="kpi">{t.kpi}</b>
              <span className="ln">{t.line}</span>
              <span className="ft"><span className="s mono">{t.source}</span><span className="go" aria-hidden="true">Details →</span></span>
            </button>
          ))}
        </div>
        {shown.length > 4 ? (
          <button type="button" className="im-all" aria-expanded={all} aria-controls="im-grid" onClick={() => setAll(!all)}>
            {all ? "Show fewer" : `Show all ${shown.length}`}
          </button>
        ) : null}
      </div>
      {open !== null && shown[open] ? <Detail list={shown} index={open} onIndex={setOpen} onClose={() => setOpen(null)} /> : null}
    </section>
  );
}
