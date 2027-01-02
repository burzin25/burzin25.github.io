import { useCallback, useEffect, useRef, useState } from "react";
import { certs, type Cert } from "../data/content";

const base = import.meta.env.BASE_URL;
const STEP = 268; // tile width + gap, used by the arrow buttons

function Mark() {
  return (
    <svg viewBox="0 0 48 48" width="34" height="34" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="24" cy="20" r="11" />
      <path d="m19 20 3.6 3.6L29.5 16.5" />
      <path d="M17.5 29.5 15 42l9-4.5 9 4.5-2.5-12.5" />
    </svg>
  );
}

// Four-square mark, drawn from the published geometry: four equal squares with a small gap.
function MicrosoftLogo({ size }: { size: number }) {
  return (
    <svg viewBox="0 0 23 23" width={size} height={size} aria-hidden="true" focusable="false">
      <rect x="1" y="1" width="10" height="10" fill="#F25022" />
      <rect x="12" y="1" width="10" height="10" fill="#7FBA00" />
      <rect x="1" y="12" width="10" height="10" fill="#00A4EF" />
      <rect x="12" y="12" width="10" height="10" fill="#FFB900" />
    </svg>
  );
}

function Logo({ src, size }: { src: string; size: number }) {
  if (src === "microsoft") return <MicrosoftLogo size={size} />;
  return <img src={`${base}${src}`} alt="" width={size} height={size} style={{ objectFit: "contain" }} />;
}

function brandStyle(c: Cert): React.CSSProperties | undefined {
  if (!c.brand) return undefined;
  return { background: c.brand.bg, color: c.brand.fg, ["--edge" as string]: c.brand.edge, ["--edge2" as string]: c.brand.edge2 };
}

function CertDialog({ c, onClose }: { c: Cert; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
  }, []);
  return (
    <dialog
      ref={ref}
      className="qv cert-dlg"
      aria-labelledby="cert-title"
      onClose={onClose}
      onClick={(e) => { if (e.target === ref.current) ref.current?.close(); }}
    >
      <div className="qv-panel">
        <button type="button" className="qv-x" aria-label="Close certificate" onClick={() => ref.current?.close()}>×</button>
        <div className="qv-meta mono cert-meta">
          {c.brand && <span className="cert-meta-logo"><Logo src={c.brand.logo} size={18} /></span>}
          <span>{c.eyebrow ?? c.issuer} · {c.date}</span>
        </div>
        <h3 id="cert-title">{c.title}</h3>
        {c.image ? (
          <img className="cert-img" src={`${base}${c.image}`} alt={c.alt ?? `${c.title} certificate from ${c.issuer}`} />
        ) : (
          <p className="qv-lead">Issued by {c.issuer}, {c.date}.</p>
        )}
        {c.href && (
          <div className="qv-actions">
            <a className="lnk" href={c.href} target="_blank" rel="noopener noreferrer">Verify this credential →</a>
          </div>
        )}
      </div>
    </dialog>
  );
}

export default function Certificates() {
  const track = useRef<HTMLDivElement>(null);
  const tiles = useRef<(HTMLButtonElement | null)[]>([]);
  const drag = useRef({ on: false, x: 0, left: 0, moved: false });
  const [active, setActive] = useState(0);
  const [open, setOpen] = useState<Cert | null>(null);
  const [dragging, setDragging] = useState(false);

  // Sets each tile's tilt, size and depth from its distance to the centre of the strip.
  const update = useCallback(() => {
    const tr = track.current;
    if (!tr) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const mid = tr.scrollLeft + tr.clientWidth / 2;
    let best = 0;
    let bestA = Infinity;
    tiles.current.forEach((el, i) => {
      if (!el) return;
      const d = (el.offsetLeft + el.offsetWidth / 2 - mid) / STEP;
      const a = Math.abs(d);
      if (a < bestA) { bestA = a; best = i; }
      const k = Math.min(a, 1.5);
      el.style.setProperty("--rot", `${reduce ? 0 : -Math.max(-1.2, Math.min(1.2, d)) * 32}deg`);
      el.style.setProperty("--sc", String(1 - 0.15 * k));
      el.style.setProperty("--tz", `${-k * 70}px`);
      el.style.setProperty("--op", String(1 - 0.32 * k));
      el.style.setProperty("--sheen", `${50 - Math.max(-1, Math.min(1, d)) * 60}%`);
      el.style.zIndex = String(Math.round(100 - a * 20));
    });
    setActive(best);
  }, []);

  useEffect(() => {
    const tr = track.current;
    if (!tr) return;
    let raf = 0;
    const onScroll = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(update); };
    tr.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    update();
    document.fonts?.ready.then(update);
    return () => { cancelAnimationFrame(raf); tr.removeEventListener("scroll", onScroll); window.removeEventListener("resize", onScroll); };
  }, [update]);

  const go = (dir: number) => track.current?.scrollBy({ left: dir * STEP, behavior: "smooth" });
  const center = (i: number) => tiles.current[i]?.scrollIntoView({ inline: "center", block: "nearest", behavior: "smooth" });

  // Mouse drag to slide (touch and trackpad already scroll natively).
  const down = (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse" || !track.current) return;
    drag.current = { on: true, x: e.clientX, left: track.current.scrollLeft, moved: false };
  };
  const move = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d.on || !track.current) return;
    const dx = e.clientX - d.x;
    if (!d.moved && Math.abs(dx) > 6) { d.moved = true; setDragging(true); }
    if (d.moved) track.current.scrollLeft = d.left - dx;
  };
  const up = () => {
    const d = drag.current;
    if (!d.on) return;
    d.on = false;
    if (d.moved) { setDragging(false); setTimeout(() => { drag.current.moved = false; }, 0); }
  };

  const many = certs.length > 1;
  return (
    <div className="certs">
      <div className="certs-head">
        <h3>Certifications</h3>
        <p>{many ? "Slide to browse. Click a badge to see the certificate." : "Click the badge to see the certificate."}</p>
      </div>
      <div className="cf">
        <div
          ref={track}
          className={"cf-track" + (dragging ? " drag" : "")}
          role="list"
          aria-label="Certifications"
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={up}
          onPointerLeave={up}
        >
          {certs.map((c, i) => (
            <div role="listitem" key={c.id} className="cf-item">
              <button
                type="button"
                ref={(el) => { tiles.current[i] = el; }}
                className={`cf-tile ${c.brand ? "branded" : `tone-${c.tone}`}`}
                style={brandStyle(c)}
                aria-haspopup="dialog"
                aria-current={active === i ? "true" : undefined}
                onFocus={() => center(i)}
                onClick={() => { if (drag.current.moved) return; center(i); setOpen(c); }}
              >
                <span className="cf-mark">{c.brand ? <Logo src={c.brand.logo} size={36} /> : <Mark />}</span>
                <span className="cf-issuer mono">{c.eyebrow ?? c.issuer}</span>
                <span className="cf-title">{c.title}</span>
                <span className="cf-date mono">{c.date}</span>
              </button>
            </div>
          ))}
        </div>
        {many && (
          <>
            <button type="button" className="cf-nav prev" aria-label="Previous certificate" onClick={() => go(-1)}>‹</button>
            <button type="button" className="cf-nav next" aria-label="Next certificate" onClick={() => go(1)}>›</button>
          </>
        )}
      </div>
      {many && (
        <div className="cf-dots" role="group" aria-label="Choose certificate">
          {certs.map((c, i) => (
            <button key={c.id} type="button" className={active === i ? "on" : ""} aria-label={`Show ${c.title}`} aria-pressed={active === i} onClick={() => center(i)} />
          ))}
        </div>
      )}
      {open && <CertDialog c={open} onClose={() => setOpen(null)} />}
    </div>
  );
}
