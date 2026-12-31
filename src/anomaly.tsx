import { StrictMode, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource-variable/geist";
import "@fontsource-variable/geist-mono";
import "./styles.css";
import HeatCanvas from "./components/HeatCanvas";
import demo from "./data/anomaly.json";

const base = import.meta.env.BASE_URL;
const REPO = "https://github.com/burzin25/metal_nut_defect_detection";
const TYPES = ["good", "bent", "color", "flip", "scratch"] as const;
type T = (typeof TYPES)[number];
const NAME: Record<T, string> = { good: "Good", bent: "Bent", color: "Color", flip: "Flipped", scratch: "Scratch" };

const steps = [
  { id: "train", label: "Learn normal" },
  { id: "score", label: "Score a part" },
  { id: "thr", label: "Set the threshold" },
  { id: "res", label: "Results" },
] as const;
type StepId = (typeof steps)[number]["id"];

const samples = demo.samples as { id: string; type: T; score: number; image: string; heat: string; mask?: string }[];
const all = demo.all_scores as { type: T; score: number }[];
const m = demo.metrics;
// The clearest example of a type (highest score) is the default; the near-misses are one click away.
const top = (t: T) => samples.filter((x) => x.type === t).reduce((a, b) => (b.score > a.score ? b : a));
const imgUrl = (p: string) => `${base}anomaly/${p}`;

/* 1. Learn normal -------------------------------------------------- */
function TrainStep() {
  const good = samples.filter((s) => s.type === "good");
  return (
    <div className="panel">
      <p className="lead">
        Factories have plenty of good parts and very few examples of every way a part can fail. This detector never sees a defect. It looks at {demo.bank_images} good nuts and remembers what small pieces of them look like. Anything that does not match that memory is suspicious.
      </p>
      <div className="samples">
        {good.map((s) => (
          <img key={s.id} src={imgUrl(s.image)} alt="A good metal nut from the test set" width={96} height={96} loading="lazy" />
        ))}
      </div>
      <ol className="flow">
        <li><b>Embed.</b> Each 224 × 224 image goes through a pretrained Wide-ResNet50. Features from two layers are joined into a {demo.patch_grid[0]} × {demo.patch_grid[1]} grid, so each cell is a 1,536-number description of one small patch.</li>
        <li><b>Remember.</b> The patches from the good images go into a memory bank. A random {demo.bank_patches.toLocaleString()} of them are kept.</li>
        <li><b>Hold some back.</b> {demo.calibration_images} good images are kept out of the bank. They are used in step 3 to set the threshold.</li>
      </ol>
      <div className="facts">
        <div><b>{demo.bank_images}</b><span>good images in the bank</span></div>
        <div><b>{demo.bank_patches.toLocaleString()}</b><span>patches remembered</span></div>
        <div><b>1,536</b><span>numbers per patch</span></div>
        <div><b>0</b><span>defect examples used</span></div>
      </div>
    </div>
  );
}

/* 2. Score a part -------------------------------------------------- */
function ScoreStep() {
  const [type, setType] = useState<T>("scratch");
  const list = useMemo(() => samples.filter((s) => s.type === type), [type]);
  const [id, setId] = useState(() => top("scratch").id);
  const [heat, setHeat] = useState(true);
  const [truth, setTruth] = useState(false);
  const s = samples.find((x) => x.id === id) ?? list[0];
  const flagged = s.score >= demo.threshold;
  const pick = (t: T) => { setType(t); setId(top(t).id); };

  return (
    <div className="panel">
      <p className="lead">
        For a new image, every patch is compared with its closest match in the memory bank. The distances form a map, and the largest one is the image's anomaly score. Pick a test image.
      </p>
      <div className="seg" role="group" aria-label="Part type">
        {TYPES.map((t) => (
          <button key={t} type="button" aria-pressed={type === t} onClick={() => pick(t)}>{NAME[t]}</button>
        ))}
      </div>
      <div className="samples">
        {list.map((x, i) => (
          <button key={x.id} type="button" className={"thumb-btn" + (x.id === s.id ? " on" : "")} onClick={() => setId(x.id)} aria-label={`${NAME[type]} example ${i + 1}`} aria-pressed={x.id === s.id}>
            <img src={imgUrl(x.image)} alt="" width={96} height={96} loading="lazy" />
          </button>
        ))}
      </div>
      <div className="plate-wrap">
        <div className="nut">
          <img src={imgUrl(s.image)} alt={`Test image: ${NAME[s.type]} metal nut`} width={448} height={448} />
          {heat && <HeatCanvas src={imgUrl(s.heat)} kind="heat" />}
          {truth && s.mask && <HeatCanvas src={imgUrl(s.mask)} kind="mask" />}
        </div>
        <aside className="readout">
          <div className="sum">
            <b className="score">{s.score.toFixed(1)}</b>
            <span>anomaly score, threshold {demo.threshold.toFixed(1)}</span>
          </div>
          <div><span className={"pill-t " + (flagged ? "bad" : "ok")}>{flagged ? "NG: flagged" : "OK: passes"}</span></div>
          <p className="note" style={{ margin: 0 }}>
            {s.type === "good"
              ? flagged ? "A good part scoring over the threshold would be a false alarm." : "A good part that stays under the threshold, as it should."
              : flagged ? `A ${NAME[s.type].toLowerCase()} defect, caught.` : `A ${NAME[s.type].toLowerCase()} defect that scores under the threshold, so it would slip through.`}
          </p>
          <label className="switch"><input type="checkbox" checked={heat} onChange={(e) => setHeat(e.target.checked)} /> Show anomaly heatmap</label>
          <label className="switch"><input type="checkbox" checked={truth} onChange={(e) => setTruth(e.target.checked)} disabled={!s.mask} /> Show true defect area (blue){!s.mask && " · none for good parts"}</label>
          <p className="note" style={{ margin: 0, fontSize: 13.5 }}>Heatmap colour is on a fixed scale: red means a patch is at or above the threshold, so a good part stays mostly clear.</p>
        </aside>
      </div>
    </div>
  );
}

/* 3. Threshold ----------------------------------------------------- */
function ThresholdStep() {
  const [t, setT] = useState(+demo.threshold.toFixed(1));
  const lo = 60, hi = 120;
  const W = 720, L = 78, R = 14, rowH = 42, H = TYPES.length * rowH + 44;
  const x = (v: number) => L + ((v - lo) * (W - L - R)) / (hi - lo);

  const goods = all.filter((a) => a.type === "good");
  const defects = all.filter((a) => a.type !== "good");
  const falseRejects = goods.filter((a) => a.score >= t).length;
  const escapes = defects.filter((a) => a.score < t).length;
  const caught = defects.length - escapes;
  const atCal = Math.abs(t - demo.threshold) < 0.06;

  return (
    <div className="panel">
      <p className="lead">
        A score only becomes a decision with a threshold. Here it is set from the {demo.calibration_images} held-out good images: the highest of their scores. Drag the slider to see the trade-off on all {all.length} test images.
      </p>
      <svg className="chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Anomaly scores for ${all.length} test images by type, with a threshold line at ${t}`}>
        {[60, 70, 80, 90, 100, 110, 120].map((g) => (
          <g key={g}>
            <line x1={x(g)} x2={x(g)} y1={6} y2={H - 30} className="grid-l" />
            <text x={x(g)} y={H - 12} textAnchor="middle" className="ax">{g}</text>
          </g>
        ))}
        {TYPES.map((ty, r) => {
          const pts = all.filter((a) => a.type === ty);
          return (
            <g key={ty}>
              <text x={L - 10} y={r * rowH + rowH / 2 + 8} textAnchor="end" className="ax">{NAME[ty]}</text>
              {pts.map((p, i) => {
                const wrong = ty === "good" ? p.score >= t : p.score < t;
                return <circle key={i} cx={x(p.score)} cy={r * rowH + 10 + ((i * 7) % 5) * 5} r={4} className={"dp " + (ty === "good" ? "g" : "d") + (wrong ? " wrong" : "")} />;
              })}
            </g>
          );
        })}
        <line x1={x(t)} x2={x(t)} y1={2} y2={H - 30} className="thr-l" />
        <text x={x(t)} y={H - 1} textAnchor="middle" className="ax">score →</text>
      </svg>
      <div className="legend mono"><span className="k tr" />Correct <span className="k wr" />Wrong at this threshold</div>
      <div className="slide">
        <label htmlFor="thr">Threshold <b className="mono">{t.toFixed(1)}</b></label>
        <input id="thr" type="range" min={lo} max={hi} step={0.1} value={t} onChange={(e) => setT(+e.target.value)} />
        <button type="button" className="act" onClick={() => setT(+demo.threshold.toFixed(1))} disabled={atCal}>Reset to calibrated {demo.threshold.toFixed(1)}</button>
      </div>
      <div className="facts">
        <div><b>{falseRejects}</b><span>of {goods.length} good parts wrongly flagged</span></div>
        <div><b>{escapes}</b><span>of {defects.length} defects missed</span></div>
        <div><b>{caught}</b><span>defects caught</span></div>
        <div><b>{(((goods.length - falseRejects) / goods.length) * 100).toFixed(0)}%</b><span>of good parts pass</span></div>
      </div>
      <p className="note">
        Below the calibrated value, good parts start to fail. Above it, subtle scratches and colour changes start to pass. Where to sit depends on what a missed defect costs compared with a false alarm. The calibrated value is a starting point, and it comes from only {demo.calibration_images} images.
      </p>
    </div>
  );
}

/* 4. Results ------------------------------------------------------- */
function ResultsStep() {
  const types = ["bent", "color", "flip", "scratch"] as const;
  const a = m.at_threshold;
  return (
    <div className="panel">
      <p className="lead">The full MVTec <span className="mono">metal_nut</span> test split: {a.good_total} good and {a.defect_total} defective images, none of them used in training.</p>
      <div className="facts">
        <div><b>{m.image_auroc.toFixed(3)}</b><span>image AUROC</span></div>
        <div><b>{m.pixel_auroc.toFixed(3)}</b><span>pixel AUROC, against ground-truth masks</span></div>
        <div><b>{a.false_rejects} of {a.good_total}</b><span>good parts wrongly flagged</span></div>
        <div><b>{a.detected} of {a.defect_total}</b><span>defects caught</span></div>
      </div>
      <table className="rt">
        <thead><tr><th>Defect type</th><th>Image AUROC</th><th>Caught at threshold</th></tr></thead>
        <tbody>
          {types.map((ty) => (
            <tr key={ty}>
              <td>{NAME[ty]}</td>
              <td className="mono">{(m.image_auroc_by_type as Record<string, number>)[ty].toFixed(3)}</td>
              <td className="mono">{(m.detected_by_type as Record<string, { detected: number; total: number }>)[ty].detected} / {(m.detected_by_type as Record<string, { detected: number; total: number }>)[ty].total}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="note">
        AUROC measures how well scores separate good from defective parts across every possible threshold, so it does not depend on the threshold chosen in step 3. The two defects missed at the calibrated threshold are one colour change and one scratch.
      </p>
    </div>
  );
}

/* Page ------------------------------------------------------------ */
function App() {
  const [step, setStep] = useState<StepId>(() => steps.find((s) => "#" + s.id === window.location.hash)?.id ?? "train");
  const i = steps.findIndex((s) => s.id === step);
  return (
    <div className="wrap tpl" role="main">
      <div className="rs-top">
        <a href={base} className="lnk">← Back to site</a>
        <span className="mono">Interactive walkthrough</span>
      </div>

      <div className="tpl-head">
        <div className="eyebrow mono">Personal project · 2026</div>
        <h1>Finding defects in metal nuts from good parts only</h1>
        <p>
          A PatchCore-style detector learns what normal looks like, then flags and outlines anything that does not match, including defect types it was never shown. Step through it with real test images from the MVTec AD dataset.
        </p>
      </div>

      <nav className="stepper" aria-label="Steps">
        {steps.map((s, n) => (
          <button key={s.id} type="button" className="stp" aria-current={step === s.id ? "step" : undefined} onClick={() => setStep(s.id)}>
            <span className="mono">{n + 1}</span>{s.label}
          </button>
        ))}
      </nav>

      {step === "train" && <TrainStep />}
      {step === "score" && <ScoreStep />}
      {step === "thr" && <ThresholdStep />}
      {step === "res" && <ResultsStep />}

      <div className="pager">
        <button type="button" className="act" disabled={i === 0} onClick={() => setStep(steps[i - 1].id)}>← Back</button>
        {i < steps.length - 1 ? (
          <button type="button" className="act primary" onClick={() => setStep(steps[i + 1].id)}>Next: {steps[i + 1].label} →</button>
        ) : (
          <a className="act primary" href={REPO} target="_blank" rel="noopener noreferrer">View the code on GitHub →</a>
        )}
      </div>

      <section className="honest" aria-labelledby="honest-h">
        <h2 id="honest-h">What this does and does not show</h2>
        <ul>
          <li><b>Compact PatchCore.</b> It uses a random subsample of the memory bank where the paper uses a greedy coreset, and exact nearest-neighbour search. The score is the largest patch distance.</li>
          <li><b>Replay, not live.</b> The model does not run in your browser. These are 16 saved test images with their real scores and heatmaps. The threshold chart uses the scores of all {all.length} test images.</li>
          <li><b>One category, one small calibration set.</b> It is trained and tested on metal nuts only. The threshold comes from {demo.calibration_images} good images, and 0 false alarms on {m.at_threshold.good_total} good test images is a small sample.</li>
          <li><b>Data.</b> Images are from the MVTec Anomaly Detection dataset, © MVTec Software GmbH, licensed CC BY-NC-SA 4.0.</li>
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
