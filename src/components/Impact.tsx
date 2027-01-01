import { useState } from "react";
import { impact, impactDomains, type ImpactDomain, type ImpactVisual } from "../data/content";

const base = import.meta.env.BASE_URL;

function Visual({ v }: { v: ImpactVisual }) {
  if (v.kind === "bars") {
    const label = `${v.axis}: ` + v.rows.map((r) => `${r.label} ${r.text}`).join(", ");
    return (
      <div className="im-vis" role="img" aria-label={label}>
        {v.rows.map((r, i) => (
          <div className={"im-bar" + (i === v.rows.length - 1 ? " after" : "")} key={r.label} aria-hidden="true">
            <span className="l">{r.label}</span>
            <span className="track"><i style={{ width: `${r.v}%` }} /></span>
            <b className="mono">{r.text}</b>
          </div>
        ))}
        <div className="im-axis" aria-hidden="true">{v.axis}</div>
      </div>
    );
  }
  if (v.kind === "donut") {
    const r = 34;
    const c = 2 * Math.PI * r;
    const pct = ((v.value / v.total) * 100).toFixed(1);
    return (
      <div className="im-vis im-donut" role="img" aria-label={`${v.value} of ${v.total}, ${pct} percent ${v.caption}`}>
        <svg viewBox="0 0 88 88" width="96" height="96" aria-hidden="true">
          <circle cx="44" cy="44" r={r} fill="none" stroke="#dbe7ee" strokeWidth="10" />
          <circle cx="44" cy="44" r={r} fill="none" stroke="#0e7490" strokeWidth="10" strokeLinecap="round" strokeDasharray={`${(v.value / v.total) * c} ${c}`} transform="rotate(-90 44 44)" />
        </svg>
        <div aria-hidden="true"><b className="mono">{pct}%</b><span>{v.caption}</span></div>
      </div>
    );
  }
  return (
    <div className="im-vis" role="img" aria-label={`${v.n} dots, one for each weekly reader`}>
      <div className="im-dots" aria-hidden="true">{Array.from({ length: v.n }, (_, i) => <i key={i} />)}</div>
      <div className="im-axis" aria-hidden="true">{v.caption}</div>
    </div>
  );
}

export default function Impact() {
  const [domain, setDomain] = useState<ImpactDomain | "All">("All");
  const [all, setAll] = useState(false);
  const shown = impact.filter((t) => domain === "All" || t.domain === domain);
  return (
    <section id="impact" className="wrap im-section" aria-labelledby="impact-h">
      <h2 id="impact-h">Impact by domain</h2>
      <p className="lede">Measured results from my work at Wieland, my earlier roles and my own projects. Bars use an index, where before = 100.</p>
      <div className="im-canvas">
        <div className="im-slicer" role="group" aria-label="Filter by domain">
          {(["All", ...impactDomains] as const).map((d) => (
            <button type="button" key={d} className={"im-chip" + (domain === d ? " on" : "")} aria-pressed={domain === d} onClick={() => setDomain(d)}>{d}</button>
          ))}
        </div>
        <p className="vh" role="status">Showing {shown.length} {shown.length === 1 ? "result" : "results"}{domain === "All" ? "" : ` for ${domain}`}</p>
        <div className={"im-grid" + (all ? "" : " collapsed")} id="im-grid">
          {shown.map((t) => (
            <article className="im-tile" key={t.domain + t.kpi}>
              <header><span className="d">{t.domain}</span><span className="s mono">{t.source}</span></header>
              <b className="kpi">{t.kpi}</b>
              <p>{t.caption}</p>
              <Visual v={t.visual} />
              {t.demo ? <a className="lnk im-more" href={`${base}${t.demo}`}>See the walkthrough →</a> : null}
            </article>
          ))}
        </div>
        {shown.length > 4 ? (
          <button type="button" className="im-all" aria-expanded={all} aria-controls="im-grid" onClick={() => setAll(!all)}>
            {all ? "Show fewer" : `Show all ${shown.length}`}
          </button>
        ) : null}
      </div>
    </section>
  );
}
