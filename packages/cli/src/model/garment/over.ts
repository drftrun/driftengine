/**
 * How far out from the skin whatever is worn on it reaches: from each corner straight out, to the last thing that is met.
 *
 * The last one, because a lining and the fold of a hem are met before the cloth they belong to. What would make it wrong is a hollow that faces another part of the body, an armpit whose way out ends in the sleeve
 * across from it: so nothing is looked for farther out than `MOST`.
 */
import type { MeshData } from '@driftengine/drft';

/** Farther out than this it is something else, in metres: a thick coat over a jacket is about half of it. */
const MOST = 0.07;
const CELL = 0.03;

export function reachOf(
  {
    positions,
    normals,
  }: { readonly positions: ArrayLike<number>; readonly normals: ArrayLike<number> },
  { positions: p, indices }: Pick<MeshData, 'positions' | 'indices'>,
): Float32Array {
  const cells = new Map<string, number[]>();
  const cell = (x: number): number => Math.floor(x / CELL);
  for (let t = 0; t < indices.length; t += 3) {
    const [lo, hi]: [number[], number[]] = [
      [Infinity, Infinity, Infinity],
      [-Infinity, -Infinity, -Infinity],
    ];
    for (let k = 0; k < 3; k += 1)
      for (let c = 0; c < 3; c += 1) {
        const x = p[indices[t + k]! * 3 + c]!;
        lo[c] = Math.min(lo[c]!, x);
        hi[c] = Math.max(hi[c]!, x);
      }
    for (let x = cell(lo[0]!); x <= cell(hi[0]!); x += 1)
      for (let y = cell(lo[1]!); y <= cell(hi[1]!); y += 1)
        for (let z = cell(lo[2]!); z <= cell(hi[2]!); z += 1) {
          const key = `${x},${y},${z}`;
          const own = cells.get(key);
          if (own === undefined) cells.set(key, [t]);
          else own.push(t);
        }
  }
  const out = new Float32Array(positions.length / 3);
  for (let v = 0; v < out.length; v += 1) {
    const from = [positions[v * 3]!, positions[v * 3 + 1]!, positions[v * 3 + 2]!] as const;
    const way = [normals[v * 3]!, normals[v * 3 + 1]!, normals[v * 3 + 2]!] as const;
    const asked = new Set<string>();
    for (let far = 0; far <= MOST; far += CELL / 3) {
      const key = from.map((x, c) => cell(x + way[c]! * far)).join();
      if (asked.has(key)) continue;
      asked.add(key);
      for (const t of cells.get(key) ?? []) {
        const at = metAt(p, indices, t, from, way);
        if (at !== null && at > out[v]! && at <= MOST) out[v] = at;
      }
    }
  }
  return out;
}

type V = readonly [number, number, number];
const less = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: V, b: V): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V, b: V): V => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];

/** How far along a line a triangle is met, from either side of it, or null. */
function metAt(
  p: ArrayLike<number>,
  indices: ArrayLike<number>,
  t: number,
  from: V,
  way: V,
): number | null {
  const [a, b, c] = [0, 1, 2].map((k): V => {
    const v = indices[t + k]! * 3;
    return [p[v]!, p[v + 1]!, p[v + 2]!];
  }) as [V, V, V];
  const [e, g] = [less(b, a), less(c, a)];
  const h = cross(way, g);
  const det = dot(e, h);
  if (Math.abs(det) < 1e-12) return null;
  const s = less(from, a);
  const u = dot(s, h) / det;
  if (u < 0 || u > 1) return null;
  const q = cross(s, e);
  const w = dot(way, q) / det;
  if (w < 0 || u + w > 1) return null;
  const at = dot(g, q) / det;
  return at >= 0 ? at : null;
}
