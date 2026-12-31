import { StrictMode, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource-variable/geist";
import "@fontsource-variable/geist-mono";
import "./styles.css";
import { classes, plates, runs, type ClassId } from "./data/tpl";

const base = import.meta.env.BASE_URL;
const REPO = "https://github.com/ME-453-Data-Science-in-Manufacturing-QC/ME453-Final-Project";

const steps = [
  { id: "data", label: "Data" },
  { id: "model", label: "Model" },
  { id: "train", label: "Training" },
  { id: "plate", label: "Inspect a plate" },
] as const;
type StepId = (typeof steps)[number]["id"];

const LABEL: Record<string, string> = { g: "Good", m: "Partially damaged", d: "Severely damaged", u: "Uncured" };
const TONE: Record<string, string> = { g: "ok", m: "warn", d: "bad", u: "idle" };

/* 1. Data ---------------------------------------------------------- */
function DataStep() {
  const [cls, setCls] = useState<ClassId>("good");
  const total = classes.reduce((s, c) => s + c.count, 0);
  const active = classes.find((c) => c.id === cls)!;
  return (
    <div className="panel">
      <p className="lead">
        Two-photon lithography prints tiny 3D structures with a laser. Change the laser power or scan speed and the result changes, so every print has to be checked.
        The dataset is {total.toLocaleString()} microscope crops, each labelled with one of four outcomes.
      </p>
      <div className="seg" role="group" aria-label="Pick a class">
        {classes.map((c) => (
          <button key={c.id} type="button" aria-pressed={cls === c.id} onClick={() => setCls(c.id)}>
            {c.label}
          </button>
        ))}
      </div>
      <div className="samples">
        {Array.from({ length: active.n }, (_, i) => (
          <img key={active.id + i} src={`${base}tpl/samples/${active.id}-${i + 1}.jpg`} alt={`${active.label} example ${i + 1}`} width={90} height={90} loading="lazy" />
        ))}
      </div>
      <p className="note">{active.note} {active.count.toLocaleString()} labelled images in this class.</p>

      <h2 className="mini">Class balance</h2>
      <div className="bal" role="group" aria-label={classes.map((c) => `${c.label} ${c.count}`).join(", ")}>
        {classes.map((c) => (
          <button key={c.id} type="button" className={"seg-bar " + (cls === c.id ? "on" : "")} style={{ flexGrow: c.count }} onClick={() => setCls(c.id)} aria-label={`${c.label}: ${c.count} images`} />
        ))}
      </div>
      <div className="bal-key mono">
        {classes.map((c) => (
          <span key={c.id}>{c.label} {c.count}</span>
        ))}
      </div>
      <p className="note">
        The classes are uneven. Uncured is only about 2% of the data, so a model could ignore it and still look accurate. That is why a single accuracy number is not enough here.
      </p>
    </div>
  );
}

/* 2. Model --------------------------------------------------------- */
const layers = [
  { n: "Input", s: "180 × 180 × 3", d: "Image resized to a fixed size, then scaled to 0–1." },
  { n: "Conv 16 + pool", s: "90 × 90 × 16", d: "3×3 filters pick up edges and rings." },
  { n: "Conv 32 + pool", s: "45 × 45 × 32", d: "Combines edges into shapes." },
  { n: "Conv 64 + pool", s: "22 × 22 × 64", d: "Shapes such as round, cracked, debris." },
  { n: "Flatten + dense 128", s: "30,976 → 128", d: "Weighs all features together." },
  { n: "Output", s: "4 classes", d: "One score per quality class." },
];

function ModelStep() {
  const [aug, setAug] = useState(false);
  return (
    <div className="panel">
      <p className="lead">
        A small convolutional network, trained from scratch. I compared two versions to see whether regularisation helps on this data.
      </p>
      <div className="seg" role="group" aria-label="Choose model version">
        <button type="button" aria-pressed={!aug} onClick={() => setAug(false)}>1 · Baseline</button>
        <button type="button" aria-pressed={aug} onClick={() => setAug(true)}>2 · Augmentation + dropout</button>
      </div>
      <ol className="stack">
        {aug && (
          <li className="layer add">
            <b>Random flip, rotate, zoom</b>
            <span className="mono">training only</span>
            <p>Shows the network each crop in new orientations and scales so it cannot memorise exact pixels.</p>
          </li>
        )}
        {layers.slice(0, 4).map((l) => (
          <li key={l.n} className="layer">
            <b>{l.n}</b>
            <span className="mono">{l.s}</span>
            <p>{l.d}</p>
          </li>
        ))}
        {aug && (
          <li className="layer add">
            <b>Dropout 20%</b>
            <span className="mono">training only</span>
            <p>Randomly switches off a fifth of the features at each step.</p>
          </li>
        )}
        {layers.slice(4).map((l) => (
          <li key={l.n} className="layer">
            <b>{l.n}</b>
            <span className="mono">{l.s}</span>
            <p>{l.d}</p>
          </li>
        ))}
      </ol>
      <p className="note">
        Both versions have about 4 million parameters and use an 80/20 train/validation split (940 and 234 images), batch size 32.
        The architecture follows the standard TensorFlow image-classification pattern. The data, the four-class setup, the regularisation comparison and the plate-level damage map are the project-specific parts.
      </p>
    </div>
  );
}

/* 3. Training ------------------------------------------------------ */
function Chart({ series }: { series: { label: string; v: readonly number[]; cls: string }[] }) {
  const W = 640, H = 310, L = 44, R = 12, T = 12, B = 46;
  const n = Math.max(...series.map((s) => s.v.length));
  const lo = 60, hi = 100;
  const x = (i: number) => L + (i * (W - L - R)) / (n - 1);
  const y = (v: number) => T + ((hi - v) * (H - T - B)) / (hi - lo);
  return (
    <svg className="chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={"Accuracy per epoch: " + series.map((s) => `${s.label} ends at ${s.v[s.v.length - 1]}%`).join("; ")}>
      {[60, 70, 80, 90, 100].map((g) => (
        <g key={g}>
          <line x1={L} x2={W - R} y1={y(g)} y2={y(g)} className="grid-l" />
          <text x={L - 8} y={y(g) + 4} textAnchor="end" className="ax">{g}%</text>
        </g>
      ))}
      {Array.from({ length: n }, (_, i) => (i + 1) % 5 === 0 || i === 0 ? (
        <text key={i} x={x(i)} y={H - 26} textAnchor="middle" className="ax">{i + 1}</text>
      ) : null)}
      <text x={(L + W - R) / 2} y={H - 6} textAnchor="middle" className="ax">epoch</text>
      {series.map((s) => (
        <polyline key={s.label} className={"ln " + s.cls} points={s.v.map((v, i) => `${x(i)},${y(v)}`).join(" ")} />
      ))}
    </svg>
  );
}

function TrainStep() {
  const [k, setK] = useState<"baseline" | "augmented">("baseline");
  const r = runs[k];
  const last = r.epochs - 1;
  const gap = +(r.train[last] - r.val[last]).toFixed(1);
  const peak = Math.max(...r.val);
  return (
    <div className="panel">
      <p className="lead">Real training logs from the notebook, one point per epoch. Switch between the two runs.</p>
      <div className="seg" role="group" aria-label="Choose run">
        <button type="button" aria-pressed={k === "baseline"} onClick={() => setK("baseline")}>Baseline · 10 epochs</button>
        <button type="button" aria-pressed={k === "augmented"} onClick={() => setK("augmented")}>Augmentation + dropout · 20 epochs</button>
      </div>
      <Chart
        series={[
          { label: "Training", v: r.train, cls: "tr" },
          { label: "Validation", v: r.val, cls: "va" },
        ]}
      />
      <div className="legend mono"><span className="k tr" />Training <span className="k va" />Validation</div>
      <div className="facts">
        <div><b>{r.train[last]}%</b><span>training accuracy, last epoch</span></div>
        <div><b>{r.val[last]}%</b><span>validation accuracy, last epoch</span></div>
        <div><b>{gap} pts</b><span>gap between them</span></div>
        <div><b>{peak}%</b><span>best validation epoch</span></div>
      </div>
      <p className="note">
        {k === "baseline"
          ? "Training accuracy climbs to nearly 99% while validation stays around 93%. The model fits its training set more tightly than it generalises."
          : "The gap closes, so augmentation and dropout do what they are meant to. But validation accuracy swings between about 85% and 92% from epoch to epoch and does not beat the baseline."}
      </p>
      <p className="note">
        The validation set is 234 images, so one image is about 0.4 points and epoch-to-epoch swings of 2 to 3 points are mostly noise. I read this as "no clear winner on accuracy", not as proof either way.
      </p>
    </div>
  );
}

/* 4. Inspect a plate ---------------------------------------------- */
function PlateStep() {
  const ids = useMemo(() => Array.from({ length: 15 }, (_, i) => i + 1), []);
  const [id, setId] = useState(13);
  const [sel, setSel] = useState<number | null>(null);
  const [grid, setGrid] = useState(true);
  const labels = plates[String(id)];
  const counts = useMemo(() => {
    const c: Record<string, number> = { g: 0, m: 0, d: 0, u: 0 };
    for (const ch of labels) c[ch]++;
    return c;
  }, [labels]);
  const flagged = counts.m + counts.d + counts.u;
  const pick = (n: number) => { setId(n); setSel(null); };
  const cell = sel === null ? null : { r: Math.floor(sel / 5), c: sel % 5, ch: labels[sel] };

  return (
    <div className="panel">
      <p className="lead">
        A printed plate holds a 5 × 5 array of structures. The plate is cut into 25 tiles about the size of a training crop, and each tile goes through the augmented model. Pick a plate, then a tile.
      </p>
      <div className="plates" role="group" aria-label="Choose a test plate">
        {ids.map((n) => (
          <button key={n} type="button" aria-pressed={id === n} onClick={() => pick(n)} aria-label={`Plate ${n}`}>{n}</button>
        ))}
      </div>
      <div className="plate-wrap">
        <div className="plate">
          <img src={`${base}tpl/plates/${id}.jpg`} alt={`Microscope image of test plate ${id}`} width={420} height={420} />
          <div className={"overlay" + (grid ? "" : " off")} role="group" aria-label="Tile predictions">
            {Array.from(labels).map((ch, i) => (
              <button key={i} type="button" className={`t ${TONE[ch]}` + (sel === i ? " sel" : "")} onClick={() => setSel(i)} aria-label={`Row ${Math.floor(i / 5) + 1}, column ${(i % 5) + 1}: ${LABEL[ch]}`} aria-pressed={sel === i} />
            ))}
          </div>
        </div>
        <aside className="readout">
          <div className="sum">
            <b>{flagged === 0 ? "No tile flagged" : `${flagged} of 25 tiles flagged`}</b>
            <span>Plate {id}</span>
          </div>
          <ul className="tally">
            {(["g", "m", "d", "u"] as const).map((ch) => (
              <li key={ch}><i className={"dot " + TONE[ch]} />{LABEL[ch]}<b className="mono">{counts[ch]}</b></li>
            ))}
          </ul>
          <label className="switch"><input type="checkbox" checked={grid} onChange={(e) => setGrid(e.target.checked)} /> Show tile overlay</label>
          <div className="tile-box" aria-live="polite">
            {cell ? (
              <>
                <div
                  className="crop"
                  style={{ backgroundImage: `url(${base}tpl/plates/${id}.jpg)`, backgroundSize: "500% 500%", backgroundPosition: `${cell.c * 25}% ${cell.r * 25}%` }}
                  role="img"
                  aria-label={`Tile at row ${cell.r + 1}, column ${cell.c + 1}`}
                />
                <div>
                  <b>Row {cell.r + 1}, column {cell.c + 1}</b>
                  <span className={"pill-t " + TONE[cell.ch]}>{LABEL[cell.ch]}</span>
                </div>
              </>
            ) : (
              <p className="note" style={{ margin: 0 }}>Select a tile to see the crop the model saw and the label it gave.</p>
            )}
          </div>
        </aside>
      </div>
      <p className="note">
        These 15 plates have no ground-truth labels, so this shows what the model predicts, not how often it is right. Plate 9 shows why that matters. Most of its structures look clean at a glance, yet no tile is labelled good. I also measured the structures: they are about 37 px across on plates 9 to 15 and about 55 px on plates 1 to 6, a scale change the model was not explicitly trained for. Whether that explains plate 9 is something a labelled test set would settle.
      </p>
    </div>
  );
}

/* Page ------------------------------------------------------------ */
function App() {
  const [step, setStep] = useState<StepId>("data");
  const i = steps.findIndex((s) => s.id === step);
  return (
    <div className="wrap tpl" role="main">
      <div className="rs-top">
        <a href={base} className="lnk">← Back to site</a>
        <span className="mono">Interactive walkthrough</span>
      </div>

      <div className="tpl-head">
        <div className="eyebrow mono">Team project · UIUC ME 453 · 2023</div>
        <h1>Checking micro-printed structures with a CNN</h1>
        <p>
          Two-photon lithography prints structures a fraction of a hair wide, and small changes in laser settings can ruin them. This project asks: can a camera image alone tell us whether a print is good? Step through the pipeline below. Everything shown is replayed from the real notebook outputs.
        </p>
      </div>

      <nav className="stepper" aria-label="Pipeline steps">
        {steps.map((s, n) => (
          <button key={s.id} type="button" className="stp" aria-current={step === s.id ? "step" : undefined} onClick={() => setStep(s.id)}>
            <span className="mono">{n + 1}</span>{s.label}
          </button>
        ))}
      </nav>

      {step === "data" && <DataStep />}
      {step === "model" && <ModelStep />}
      {step === "train" && <TrainStep />}
      {step === "plate" && <PlateStep />}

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
          <li><b>Team project.</b> Built for a university course in Fall 2023, using data from an NSF-funded digital manufacturing programme. I mainly worked on the algorithm, start to end: data loading, the CNN, the augmentation experiment and the plate damage map.</li>
          <li><b>Replay, not live.</b> The model does not run in your browser. Charts and tile labels are the notebook's saved outputs.</li>
          <li><b>Validation only.</b> Accuracy figures come from a 20% validation split. The test plates are unlabelled.</li>
          <li><b>Next steps.</b> Hold out labelled plates, report per-class precision and recall, and slide overlapping windows instead of a fixed 5 × 5 cut.</li>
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
