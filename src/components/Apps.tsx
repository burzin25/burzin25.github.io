import { useId, useState } from "react";
import { apps, type AppCase, type Flow, type FNode } from "../data/apps";

type Box = FNode & { x: number; y: number; w: number; h: number; lines: string[] };
const LH = 16;

function size(n: FNode, tall: boolean, crowded: boolean) {
  const lines = n.t.split("\n");
  if (n.k === "ask") return { w: tall ? 104 : 124, h: tall ? 80 : 92, lines };
  const h = Math.max(46, 20 + lines.length * LH);
  return { w: tall ? (crowded ? 82 : 104) : 138, h, lines };
}

function layout(flow: Flow, tall: boolean) {
  const PAD = 6;
  const stages = flow.stages.map((s) => s.map((n) => ({ ...n, ...size(n, tall, s.length >= 4) })));
  const boxes = new Map<string, Box>();
  let W = 0, H = 0;
  if (!tall) {
    const GAP = 54, RG = 14;
    const heights = stages.map((s) => s.reduce((a, n) => a + n.h, 0) + (s.length - 1) * RG);
    const maxH = Math.max(...heights);
    let x = PAD;
    stages.forEach((s, i) => {
      const colW = Math.max(...s.map((n) => n.w));
      let y = PAD + (maxH - heights[i]) / 2;
      s.forEach((n) => {
        boxes.set(n.id, { ...n, x: x + (colW - n.w) / 2, y, w: n.w, h: n.h, lines: n.lines });
        y += n.h + RG;
      });
      x += colW + GAP;
    });
    W = x - GAP + PAD; H = maxH + PAD * 2;
  } else {
    const GAP = 8, RG = 40;
    const widths = stages.map((s) => s.reduce((a, n) => a + n.w, 0) + (s.length - 1) * GAP);
    const maxW = Math.max(...widths);
    let y = PAD;
    stages.forEach((s, i) => {
      const rowH = Math.max(...s.map((n) => n.h));
      let x = PAD + (maxW - widths[i]) / 2;
      s.forEach((n) => {
        boxes.set(n.id, { ...n, x, y: y + (rowH - n.h) / 2, w: n.w, h: n.h, lines: n.lines });
        x += n.w + GAP;
      });
      y += rowH + RG;
    });
    W = maxW + PAD * 2; H = y - RG + PAD;
  }
  return { boxes, W, H };
}

function FlowSvg({ flow, tall }: { flow: Flow; tall: boolean }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const { boxes, W, H } = layout(flow, tall);
  const mid = `${uid}m`;
  return (
    <svg className={"fl " + (tall ? "fl-tall" : "fl-wide")} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={flow.label} width="100%" preserveAspectRatio="xMidYMid meet">
      <defs>
        <marker id={mid} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto">
          <path d="M0 0L10 5L0 10z" fill="#6f8a9c" />
        </marker>
      </defs>
      <g aria-hidden="true">
        {flow.edges.map(([a, b, label], i) => {
          const A = boxes.get(a)!, B = boxes.get(b)!;
          let d: string, lx: number, ly: number, anchor: "middle" | "start" = "middle";
          if (!tall) {
            const x1 = A.x + A.w, y1 = A.y + A.h / 2, x2 = B.x, y2 = B.y + B.h / 2, xm = (x1 + x2) / 2;
            d = `M${x1} ${y1}H${xm}V${y2}H${x2}`;
            lx = x2 - 14; ly = y2 - 7;
          } else {
            const x1 = A.x + A.w / 2, y1 = A.y + A.h, x2 = B.x + B.w / 2, y2 = B.y, ym = (y1 + y2) / 2;
            d = `M${x1} ${y1}V${ym}H${x2}V${y2}`;
            lx = x2 + 7; ly = y2 - 9; anchor = "start";
          }
          return (
            <g key={i}>
              <path d={d} className="fl-edge" markerEnd={`url(#${mid})`} />
              {label && <text x={lx} y={ly} textAnchor={anchor} className="fl-lab">{label}</text>}
            </g>
          );
        })}
        {[...boxes.values()].map((n) => {
          const cx = n.x + n.w / 2, cy = n.y + n.h / 2, y0 = cy - ((n.lines.length - 1) * LH) / 2 + 4.5;
          return (
            <g key={n.id} className={"fl-n fl-" + n.k}>
              {n.k === "ask" ? (
                <polygon points={`${cx},${n.y} ${n.x + n.w},${cy} ${cx},${n.y + n.h} ${n.x},${cy}`} />
              ) : (
                <rect x={n.x} y={n.y} width={n.w} height={n.h} rx={n.k === "step" ? 7 : 12} />
              )}
              <text x={cx} y={y0} textAnchor="middle">
                {n.lines.map((l, i) => (
                  <tspan key={i} x={cx} dy={i ? LH : 0}>{l}</tspan>
                ))}
              </text>
            </g>
          );
        })}
      </g>
    </svg>
  );
}

function Icon({ id }: { id: string }) {
  const p = { width: 20, height: 20, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true };
  if (id === "fuelwell") return <svg {...p}><path d="M5 19c0-8 5-13 14-14 0 9-5 14-14 14z" /><path d="M5 19c3-4 6-6 9-8" /></svg>;
  if (id === "burzineats") return <svg {...p}><path d="M3 12h18a9 9 0 0 1-18 0z" /><path d="M8 8c0-1.5 1-2 1-3.5M13 8c0-1.5 1-2 1-3.5" /></svg>;
  if (id === "spend") return <svg {...p}><circle cx="12" cy="12" r="9" /><path d="M12 7v10M9.5 9.5c.5-1 4.5-1.3 4.5 1 0 2.2-4.5 1.2-4.5 3.5 0 1.9 4 1.7 4.7.5" /></svg>;
  return <svg {...p}><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" /></svg>;
}

function Panel({ a }: { a: AppCase }) {
  return (
    <article className="ap-panel" aria-labelledby={`ap-${a.id}`}>
      <header className="ap-head">
        <div>
          <h4 id={`ap-${a.id}`}>{a.name}</h4>
          <p className="ap-line">{a.line}</p>
        </div>
        <div className="ap-meta">
          <div className="tags">{a.stack.map((s) => <span key={s} className="tag mono">{s}</span>)}</div>
          <a href={a.href} className="lnk" target="_blank" rel="noopener noreferrer">GitHub ↗<span className="vh"> ({a.name})</span></a>
        </div>
      </header>
      <div className="ap-grid">
        <div className="ap-side">
          <div>
            <h5 className="ap-k mono">The gap</h5>
            <ul className="ap-list ap-bad">{a.gaps.map((g) => <li key={g}>{g}</li>)}</ul>
          </div>
          <div>
            <h5 className="ap-k mono">My fix</h5>
            <ul className="ap-list ap-good">{a.fixes.map((g) => <li key={g}>{g}</li>)}</ul>
          </div>
        </div>
        <div className="ap-flow">
          <h5 className="ap-k mono">How I thought about it</h5>
          <FlowSvg flow={a.flow} tall={false} />
          <FlowSvg flow={a.flow} tall />
        </div>
      </div>
      <h5 className="ap-k mono ap-numh">By the numbers</h5>
      <ul className="ap-nums">
        {a.nums.map((n) => (
          <li key={n.t}><b>{n.n}</b><span>{n.t}</span></li>
        ))}
      </ul>
    </article>
  );
}

export default function Apps() {
  const [id, setId] = useState(apps[0].id);
  const a = apps.find((x) => x.id === id)!;
  return (
    <div className="apps" id="apps" aria-labelledby="apps-h">
      <h3 id="apps-h" className="apps-h">Apps I built for myself</h3>
      <p className="lede">Small tools for my own daily problems, built with AI coding tools. Each one starts with a gap I felt in the apps I already used.</p>
      <div className="ap-tabs" role="group" aria-label="Choose an app">
        {apps.map((x) => (
          <button key={x.id} type="button" className="ap-tab" aria-pressed={x.id === id} onClick={() => setId(x.id)}>
            <Icon id={x.id} />{x.name}
          </button>
        ))}
      </div>
      <Panel key={a.id} a={a} />
    </div>
  );
}
