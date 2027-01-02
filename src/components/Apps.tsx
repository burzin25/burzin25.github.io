import { useEffect, useId, useRef, useState } from "react";
import { apps, type AppCase, type Flow, type FNode } from "../data/apps";

const base = import.meta.env.BASE_URL;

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

function Panel({ a }: { a: AppCase }) {
  return (
    <article className="ap-panel" aria-labelledby="ap-dlg-title">
      <header className="ap-head">
        <div className="ap-id">
          <span className="ap-logo"><img src={`${base}${a.logo}`} alt="" width="56" height="56" /></span>
          <div>
            <h4 id="ap-dlg-title">{a.name}</h4>
            <p className="ap-line">{a.line}</p>
          </div>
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

function Detail({ index, onIndex, onClose }: { index: number; onIndex: (i: number) => void; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const a = apps[index];
  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
  }, []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight" && index < apps.length - 1) onIndex(index + 1);
      if (e.key === "ArrowLeft" && index > 0) onIndex(index - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [index, onIndex]);
  return (
    <dialog
      ref={ref}
      className="qv ap-dlg"
      aria-labelledby="ap-dlg-title"
      onClose={onClose}
      onClick={(e) => { if (e.target === ref.current) ref.current?.close(); }}
    >
      <div className="qv-panel" key={a.id}>
        <button type="button" className="qv-x" aria-label="Close" onClick={() => ref.current?.close()}>×</button>
        <Panel a={a} />
        <div className="id-nav">
          <button type="button" className="id-step" disabled={index === 0} onClick={() => onIndex(index - 1)} aria-label="Previous app">←</button>
          <span className="mono" aria-live="polite">{index + 1} of {apps.length}</span>
          <button type="button" className="id-step" disabled={index === apps.length - 1} onClick={() => onIndex(index + 1)} aria-label="Next app">→</button>
        </div>
      </div>
    </dialog>
  );
}

export default function Apps() {
  const [open, setOpen] = useState<number | null>(null);
  return (
    <div className="apps" id="apps" aria-labelledby="apps-h">
      <h3 id="apps-h" className="apps-h sec-h">Apps I built for myself</h3>
      <p className="lede">Small tools I built with AI coding tools for my own daily problems. Click one for the gap, my fix and the numbers.</p>
      <ul className="aw">
        {apps.map((a, i) => (
          <li key={a.id}>
            <button
              type="button"
              className="aw-tile"
              style={{ background: a.brand.bg, ["--edge" as string]: a.brand.edge } as React.CSSProperties}
              aria-haspopup="dialog"
              onClick={() => setOpen(i)}
            >
              <span className="aw-logo"><img src={`${base}${a.logo}`} alt="" width="56" height="56" /></span>
              <span className="aw-name">{a.name}</span>
              <span className="aw-line">{a.line}</span>
              <span className="aw-go" aria-hidden="true">See how it works →</span>
            </button>
          </li>
        ))}
      </ul>
      {open !== null ? <Detail index={open} onIndex={setOpen} onClose={() => setOpen(null)} /> : null}
    </div>
  );
}
