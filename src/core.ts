import { uz } from "./i18n";
export type Shape = { height: number; radii: number[] };
export type Model = Shape & { id: string; name: string; family: number };
export const N = 49;
export const limits = {
  minHeight: 0.28,
  maxHeight: 2.6,
  minRadius: 0.22,
  maxRadius: 1.65,
  ceiling: 3,
};
export const clamp = (v: number, a: number, b: number) =>
  Math.max(a, Math.min(b, v));
// Monotone cubic Hermite interpolation avoids overshoot and artificial scallops.
function profile(anchors: number[]) {
  const d = anchors.slice(1).map((r, i) => r - anchors[i]);
  const slopes = anchors.map((_, i) =>
    i === 0
      ? d[0]
      : i === anchors.length - 1
        ? d[d.length - 1]
        : d[i - 1] * d[i] <= 0
          ? 0
          : (2 * d[i - 1] * d[i]) / (d[i - 1] + d[i]),
  );
  return Array.from({ length: N }, (_, i) => {
    const p = (i / (N - 1)) * (anchors.length - 1),
      a = Math.min(Math.floor(p), anchors.length - 2),
      t = p - a;
    return (
      (2 * t ** 3 - 3 * t * t + 1) * anchors[a] +
      (t ** 3 - 2 * t * t + t) * slopes[a] +
      (-2 * t ** 3 + 3 * t * t) * anchors[a + 1] +
      (t ** 3 - t * t) * slopes[a + 1]
    );
  });
}
const definitions: [number, number, number[]][] = [
  [0, 1.05, [0.43, 0.64, 0.88, 1.2]],
  [0, 1.25, [0.36, 0.78, 1.02, 0.98]],
  [0, 1.35, [0.45, 0.66, 0.87, 1.08]],
  [0, 1.35, [0.38, 0.76, 0.78, 1.14]],
  [1, 1.65, [0.42, 0.91, 1.16, 1.25]],
  [1, 1.45, [0.48, 1.03, 1.28, 1.06]],
  [1, 1.9, [0.4, 0.66, 0.93, 1.2]],
  [1, 0.8, [0.54, 1.08, 1.4, 1.32]],
  [2, 0.35, [0.72, 1.02, 1.55, 1.6]],
  [2, 0.48, [0.65, 0.94, 1.25, 1.62]],
  [2, 0.4, [0.86, 1.34, 1.48, 1.49]],
  [2, 0.65, [0.7, 1.2, 1.48, 1.6]],
  [3, 1.35, [0.68, 0.96, 0.98, 0.72]],
  [3, 1.8, [0.48, 1.02, 0.86, 0.4]],
  [3, 1.65, [0.65, 0.78, 0.86, 0.48]],
  [3, 1.6, [0.64, 0.86, 0.48, 0.82]],
  [4, 2.2, [0.34, 0.58, 0.48, 0.25]],
  [4, 2.5, [0.35, 0.42, 0.62, 1.08]],
  [4, 2.3, [0.46, 0.9, 0.75, 0.28]],
  [4, 2.35, [0.78, 0.57, 0.36, 0.83]],
  [5, 1.8, [0.72, 0.97, 0.8, 0.35, 0.35]],
  [5, 2.55, [0.45, 0.94, 0.7, 0.27, 0.27]],
  [5, 2.35, [0.72, 0.63, 0.5, 0.3, 0.44]],
  [5, 2.4, [0.64, 0.82, 0.57, 0.42, 0.26]],
];
export const models: Model[] = definitions.map(([family, height, a], i) => ({
  id: `${["piyola", "kosa", "lagan", "jar", "vase", "bottle"][family]}-${String((i % 4) + 1).padStart(2, "0")}`,
  name: uz.modelNames[i],
  family,
  height,
  radii: profile(a),
}));
// Preserve the introductory profile and existing device records from checkpoint 1.
models[0].height = 1.25;
models[0].radii = Array.from(
  { length: N },
  (_, i) => 0.46 + 0.76 * Math.pow(i / (N - 1), 0.72),
);
export const target = models[0];
export const fresh = (): Shape => ({
  height: 1.05,
  radii: Array.from(
    { length: N },
    (_, i) => 0.55 + 0.21 * Math.sin((i / (N - 1)) * Math.PI * 0.85),
  ),
});
export function radius(s: Shape, t: number) {
  const p = clamp(t, 0, 1) * (s.radii.length - 1),
    i = Math.floor(p);
  return s.radii[i] + ((s.radii[i + 1] ?? s.radii[i]) - s.radii[i]) * (p - i);
}
export function score(a: Shape, b: Shape = target) {
  const tolerance = Math.max(...b.radii) * 0.015;
  let perfect = Math.abs(a.height - b.height) <= b.height * 0.01 + 1e-9;
  for (let i = 0; i < 256 && perfect; i++)
    perfect =
      Math.abs(radius(a, i / 255) - radius(b, i / 255)) <= tolerance + 1e-9;
  if (perfect) return 100;
  let intersection = 0,
    union = 0;
  for (let i = 0; i < 256; i++) {
    const y = ((i + 0.5) / 256) * limits.ceiling,
      x = y <= a.height ? radius(a, y / a.height) : 0,
      z = y <= b.height ? radius(b, y / b.height) : 0;
    intersection += Math.min(x, z);
    union += Math.max(x, z);
  }
  return Math.min(99.9, Math.round((intersection / union) * 1000) / 10);
}
export function widen(start: Shape, t: number, delta: number): Shape {
  return {
    height: start.height,
    radii: start.radii.map((r, i) =>
      clamp(
        r + delta * Math.exp(-0.5 * ((i / (N - 1) - t) / 0.12) ** 2),
        limits.minRadius,
        limits.maxRadius,
      ),
    ),
  };
}
export function correction(
  s: Shape,
  b: Shape = target,
): { text: string; band: number } {
  if (score(s, b) === 100) return { text: uz.perfect, band: 1 };
  if (Math.abs(s.height - b.height) > b.height * 0.04)
    return { text: s.height < b.height ? uz.taller : uz.shorter, band: 1 };
  let band = 0,
    error = 0;
  for (let i = 0; i < N; i++) {
    const e = b.radii[i] - s.radii[i];
    if (Math.abs(e) > Math.abs(error)) {
      error = e;
      band = i / (N - 1);
    }
  }
  const part =
    band > 0.85
      ? uz.mouth
      : band < 0.25
        ? uz.base
        : band > 0.6
          ? uz.shoulder
          : uz.middle;
  return {
    text: `${part} ${uz.little} ${error > 0 ? uz.wider : uz.narrower}.`,
    band,
  };
}
export const KEY = "kulol.records.v1";
export type StorageLike = Pick<Storage, "getItem" | "setItem">;
export class Records {
  best: Record<string, number> = {};
  available = true;
  constructor(private storage?: StorageLike) {
    try {
      if (!storage) {
        this.available = false;
        return;
      }
      const d = JSON.parse(storage.getItem(KEY) ?? "null");
      if (d?.version === 1 && d.best && typeof d.best === "object")
        for (const m of models) {
          const v = d.best[m.id];
          if (typeof v === "number" && Number.isFinite(v) && v >= 0 && v <= 100)
            this.best[m.id] = Math.round(v * 10) / 10;
        }
    } catch {
      this.available = false;
    }
  }
  get(id: string) {
    return this.best[id] ?? null;
  }
  record(id: string, value: number) {
    const current = Math.round(value * 10) / 10,
      previous = this.get(id),
      improved = previous === null || current > previous;
    if (improved) {
      this.best[id] = current;
      try {
        if (!this.storage) throw Error();
        this.storage.setItem(
          KEY,
          JSON.stringify({ version: 1, best: this.best }),
        );
        this.available = true;
      } catch {
        this.available = false;
      }
    }
    return {
      current,
      previous,
      best: this.get(id),
      improved,
      available: this.available,
    };
  }
}
