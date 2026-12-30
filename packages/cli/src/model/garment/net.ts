/** The net a garment falls as: its own triangles, each in four as often as it takes, with where each corner of the garment is on it, and which way it faces anywhere on one of those triangles. */
import { unitAll } from './cut.ts';
import type { Sheet } from './cut.ts';

/** No thread of the net is longer than this at the middle of all of them, in metres, nor are there more points than that. */
const FINE = 0.009;
const POINTS = 60_000;

/** A sheet with every triangle in four as often as it takes, and the middles of its edges by their ends, for each time it was. */
export interface Net {
  readonly count: number;
  /** How many of them it was cut with. */
  readonly cut: number;
  readonly positions: Float32Array;
  readonly normals: Float32Array;
  readonly held: readonly ReadonlyMap<number, number>[];
  readonly indices: Uint32Array;
  readonly middles: readonly ReadonlyMap<string, number>[];
  /** Where on it each corner of the garment is. */
  readonly at: ReadonlyMap<string, number>;
}
const keyOf = (a: number, b: number): string => (a < b ? `${a},${b}` : `${b},${a}`);
export const placeOf = (p: ArrayLike<number>, v: number): string =>
  [0, 1, 2].map((c) => Math.round(p[v * 3 + c]! * 2e4)).join();

export function finer(sheet: Sheet): Net {
  const at = new Map(sheet.held.map((_, v) => [placeOf(sheet.positions, v), v]));
  const positions = [...sheet.positions];
  const normals = [...sheet.normals];
  const held: Map<number, number>[] = [...sheet.held];
  let { indices } = sheet;
  const middles: Map<string, number>[] = [];
  const long = (): number => {
    let sum = 0;
    for (let i = 0; i < indices.length; i += 1) {
      const [a, b] = [indices[i]!, indices[i % 3 === 2 ? i - 2 : i + 1]!];
      sum += Math.hypot(...[0, 1, 2].map((c) => positions[a * 3 + c]! - positions[b * 3 + c]!));
    }
    return sum / indices.length;
  };
  while (long() > FINE && held.length * 4 < POINTS) {
    const middle = new Map<string, number>();
    const between = (a: number, b: number): number => {
      const key = keyOf(a, b);
      const has = middle.get(key);
      if (has !== undefined) return has;
      const mine = held.length;
      middle.set(key, mine);
      for (let c = 0; c < 3; c += 1) {
        positions.push((positions[a * 3 + c]! + positions[b * 3 + c]!) / 2);
        normals.push(normals[a * 3 + c]! + normals[b * 3 + c]!);
      }
      const own = new Map<number, number>();
      for (const v of [a, b]) for (const [j, w] of held[v]!) own.set(j, (own.get(j) ?? 0) + w / 2);
      held.push(own);
      return mine;
    };
    const next: number[] = [];
    for (let i = 0; i < indices.length; i += 3) {
      const [a, b, c] = [indices[i]!, indices[i + 1]!, indices[i + 2]!];
      const [ab, bc, ca] = [between(a, b), between(b, c), between(c, a)];
      next.push(a, ab, ca, ab, b, bc, ca, bc, c, ab, bc, ca);
    }
    indices = next;
    middles.push(middle);
  }
  unitAll(normals);
  return {
    count: held.length,
    cut: sheet.held.length,
    positions: Float32Array.from(positions),
    normals: Float32Array.from(normals),
    held,
    indices: Uint32Array.from(indices),
    middles,
    at,
  };
}

/** Which way each corner of a net faces, by the triangles there. */
export function facing(p: Float32Array, indices: Uint32Array): Float32Array {
  const out = new Float32Array(p.length);
  for (let i = 0; i < indices.length; i += 3) {
    const [a, b, c] = [indices[i]! * 3, indices[i + 1]! * 3, indices[i + 2]! * 3];
    const e = [0, 1, 2].map((k) => p[b + k]! - p[a + k]!) as [number, number, number];
    const f = [0, 1, 2].map((k) => p[c + k]! - p[a + k]!) as [number, number, number];
    const n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]];
    for (const v of [a, b, c]) for (let k = 0; k < 3; k += 1) out[v + k]! += n[k]!;
  }
  unitAll(out);
  return out;
}

/** Which way the cloth faces at a place of one of the garment's own triangles: down through the fours it was cut into. */
export function lies(
  { middles }: Net,
  folds: Float32Array,
  a: number,
  b: number,
  c: number,
  share: Float64Array,
): readonly [number, number, number] {
  let [s, t, u] = [share[0]!, share[1]!, share[2]!];
  for (const middle of middles) {
    const [ab, bc, ca] = [
      middle.get(keyOf(a, b))!,
      middle.get(keyOf(b, c))!,
      middle.get(keyOf(c, a))!,
    ];
    if (s >= 0.5) [b, c, s, t, u] = [ab, ca, 2 * s - 1, 2 * t, 2 * u];
    else if (t >= 0.5) [a, c, s, t, u] = [ab, bc, 2 * s, 2 * t - 1, 2 * u];
    else if (u >= 0.5) [a, b, s, t, u] = [ca, bc, 2 * s, 2 * t, 2 * u - 1];
    else [a, b, c, s, t, u] = [ab, bc, ca, 1 - 2 * u, 1 - 2 * s, 1 - 2 * t];
  }
  const [x, y, z] = [0, 1, 2].map(
    (k) => s * folds[a * 3 + k]! + t * folds[b * 3 + k]! + u * folds[c * 3 + k]!,
  ) as [number, number, number];
  const long = Math.hypot(x, y, z) || 1;
  return [x / long, y / long, z / long];
}
