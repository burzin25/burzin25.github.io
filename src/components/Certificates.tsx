import { useEffect, useRef, useState } from "react";
import { certs, type Cert } from "../data/content";

const base = import.meta.env.BASE_URL;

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
  return { background: c.brand.bg, color: c.brand.fg, ["--edge" as string]: c.brand.edge };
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
  const [open, setOpen] = useState<Cert | null>(null);
  return (
    <div className="certs">
      <div className="certs-head">
        <h3>Certifications</h3>
        <p>Click a certification to see the certificate.</p>
      </div>
      <ul className="cw">
        {certs.map((c) => (
          <li key={c.id}>
            <button
              type="button"
              className={`cw-tile ${c.brand ? "branded" : `tone-${c.tone}`}`}
              style={brandStyle(c)}
              aria-haspopup="dialog"
              onClick={() => setOpen(c)}
            >
              <span className="cw-mark">{c.brand ? <Logo src={c.brand.logo} size={34} /> : <Mark />}</span>
              <span className="cw-text">
                <span className="cw-issuer mono">{c.eyebrow ?? c.issuer}</span>
                <span className="cw-title">{c.title}</span>
              </span>
              <span className="cw-foot mono">
                <span>{c.date}</span>
                <span className="cw-view">View certificate →</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
      {open && <CertDialog c={open} onClose={() => setOpen(null)} />}
    </div>
  );
}
