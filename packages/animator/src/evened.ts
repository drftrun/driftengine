/** Numbers over time made even, and lines drawn through a few of them. */
import { clamp } from './turns.ts';

/** A bell over the frames either side, `width` frames wide; the first and the last are taken to go on, or the row to come round. */
export function soften(x: Float64Array, width: number, each = 1, round = false): Float64Array {
  if (width <= 0.05) return x.slice();
  const n = x.length / each;
  const r = Math.floor(width * 3) + 1;
  const k = Float64Array.from({ length: 2 * r + 1 }, (_, i) =>
    Math.exp(-0.5 * ((i - r) / width) ** 2),
  );
  const sum = k.reduce((a, b) => a + b, 0);
  const out = new Float64Array(x.length);
  for (let f = 0; f < n; f += 1)
    for (let i = -r; i <= r; i += 1) {
      const g = round ? (((f + i) % n) + n) % n : clamp(f + i, 0, n - 1);
      const w = (k[i + r] as number) / sum;
      for (let c = 0; c < each; c += 1)
        out[f * each + c] = (out[f * each + c] as number) + w * (x[g * each + c] as number);
    }
  return out;
}

/** The most of the frames up to `reach` either side. */
export function widest(x: Float64Array, reach: number, round = false): Float64Array {
  const n = x.length;
  return x.map((_, f) => {
    let most = -Infinity;
    for (let i = -reach; i <= reach; i += 1) {
      const g = round ? (((f + i) % n) + n) % n : clamp(f + i, 0, n - 1);
      most = Math.max(most, x[g] as number);
    }
    return most;
  });
}

/** Straight lines between points in order, level before the first and after the last. */
export function lineAt(x: ArrayLike<number>, y: ArrayLike<number>, at: number): number {
  const n = x.length;
  if (at <= (x[0] as number)) return y[0] as number;
  for (let i = 1; i < n; i += 1) {
    const [a, b] = [x[i - 1] as number, x[i] as number];
    if (at <= b)
      return b === a
        ? (y[i] as number)
        : (y[i - 1] as number) + (((y[i] as number) - (y[i - 1] as number)) * (at - a)) / (b - a);
  }
  return y[n - 1] as number;
}

/**
 * A smooth line through points that never goes past one of them: between two that are level it is level, and it turns
 * only where they do. So a foot told twice to be in one place is in that place in between, which a round curve would not keep.
 */
export function through(x: readonly number[], y: readonly number[]): (at: number) => number {
  const n = x.length;
  if (n === 1) return () => y[0] as number;
  const h = x.slice(1).map((one, i) => one - (x[i] as number));
  const d = h.map((one, i) => ((y[i + 1] as number) - (y[i] as number)) / one);
  const end = (h0: number, h1: number, d0: number, d1: number): number => {
    const m = ((2 * h0 + h1) * d0 - h0 * d1) / (h0 + h1);
    if (Math.sign(m) !== Math.sign(d0)) return 0;
    return Math.sign(d0) !== Math.sign(d1) && Math.abs(m) > 3 * Math.abs(d0) ? 3 * d0 : m;
  };
  const m = y.map((_, i) => {
    if (n === 2) return d[0] as number;
    if (i === 0) return end(h[0] as number, h[1] as number, d[0] as number, d[1] as number);
    if (i === n - 1)
      return end(h[n - 2] as number, h[n - 3] as number, d[n - 2] as number, d[n - 3] as number);
    const [a, b] = [d[i - 1] as number, d[i] as number];
    if (a * b <= 0) return 0;
    const [p, q] = [
      2 * (h[i] as number) + (h[i - 1] as number),
      (h[i] as number) + 2 * (h[i - 1] as number),
    ];
    return (p + q) / (p / a + q / b);
  });
  return (asked) => {
    const at = clamp(asked, x[0] as number, x[n - 1] as number);
    let i = 0;
    while (i < n - 2 && at >= (x[i + 1] as number)) i += 1;
    const w = h[i] as number;
    const t = (at - (x[i] as number)) / w;
    const [t2, t3] = [t * t, t * t * t];
    return (
      (2 * t3 - 3 * t2 + 1) * (y[i] as number) +
      (t3 - 2 * t2 + t) * w * (m[i] as number) +
      (3 * t2 - 2 * t3) * (y[i + 1] as number) +
      (t3 - t2) * w * (m[i + 1] as number)
    );
  };
}
