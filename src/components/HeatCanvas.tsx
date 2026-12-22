import { useEffect, useRef } from "react";

// Draws a 56 x 56 grayscale map from the PatchCore export on a canvas the browser scales up smoothly.
// "heat": 0 to 1 on a fixed scale, where 1 means a patch is at or above the decision threshold.
// "mask": the MVTec ground-truth defect area, drawn as a blue tint.
export default function HeatCanvas({ src, kind }: { src: string; kind: "heat" | "mask" }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    let live = true;
    const img = new Image();
    img.onload = () => {
      if (!live) return;
      const w = img.naturalWidth, h = img.naturalHeight;
      cv.width = w; cv.height = h;
      const ctx = cv.getContext("2d")!;
      ctx.drawImage(img, 0, 0);
      const d = ctx.getImageData(0, 0, w, h);
      for (let i = 0; i < d.data.length; i += 4) {
        const v = d.data[i] / 255;
        if (kind === "mask") {
          d.data[i] = 30; d.data[i + 1] = 90; d.data[i + 2] = 220; d.data[i + 3] = v > 0.5 ? 140 : 0;
        } else {
          const t = Math.min(1, Math.max(0, (v - 0.4) / 0.6));
          d.data[i] = 230 - 36 * t; d.data[i + 1] = 160 - 102 * t; d.data[i + 2] = 20;
          d.data[i + 3] = Math.round(165 * t);
        }
      }
      ctx.putImageData(d, 0, 0);
    };
    img.src = src;
    return () => { live = false; };
  }, [src, kind]);
  return <canvas ref={ref} className="hc" aria-hidden="true" />;
}
