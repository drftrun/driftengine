/**
 * Where on a head its features are, read off its shape: looked at from the front, down the middle of it.
 *
 * A sculpt has no names in it. But every face has a nose that stands out farthest, a bridge above it that goes in, a mouth that is a slit under it and a chin under that where the front of it ends, and those are enough to lay one
 * face on another. What would make it wrong is a head that looks another way than towards you, one with a helmet, or a beard that hides the chin: then the points are said by whoever sees them.
 */
import type { MeshData } from '@driftengine/drft';

export type Point = readonly [number, number, number];
export const POINTS = [
  'bridge',
  'nose',
  'underNose',
  'mouth',
  'chin',
  'underChin',
  'leftEye',
  'rightEye',
] as const;
export type HeadPoints = Record<(typeof POINTS)[number], Point>;
export interface HeadShape {
  readonly points: HeadPoints;
  /** Its widest, and from under its chin to the top of it. */
  readonly wide: number;
  readonly tall: number;
}

const ACROSS = 160;

/** What is seen from the front, as how far towards you it comes: one number for each place of a net that is `step` wide. */
export function seenFrom(
  { positions: p, indices }: Pick<MeshData, 'positions' | 'indices'>,
  [x0, y0]: readonly [number, number],
  [wide, high]: readonly [number, number],
  step: number,
): Float64Array {
  const out = new Float64Array(wide * high).fill(-Infinity);
  for (let t = 0; t < indices.length; t += 3) {
    const [a, b, c] = [indices[t]! * 3, indices[t + 1]! * 3, indices[t + 2]! * 3];
    const [ax, ay, bx, by, cx, cy] = [
      (p[a]! - x0) / step,
      (p[a + 1]! - y0) / step,
      (p[b]! - x0) / step,
      (p[b + 1]! - y0) / step,
      (p[c]! - x0) / step,
      (p[c + 1]! - y0) / step,
    ];
    const area = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
    if (Math.abs(area) < 1e-12) continue;
    for (
      let y = Math.max(0, Math.ceil(Math.min(ay, by, cy)));
      y <= Math.min(high - 1, Math.floor(Math.max(ay, by, cy)));
      y += 1
    )
      for (
        let x = Math.max(0, Math.ceil(Math.min(ax, bx, cx)));
        x <= Math.min(wide - 1, Math.floor(Math.max(ax, bx, cx)));
        x += 1
      ) {
        const v = ((x - ax) * (cy - ay) - (y - ay) * (cx - ax)) / area;
        const w = ((bx - ax) * (y - ay) - (by - ay) * (x - ax)) / area;
        if (v < 0 || w < 0 || v + w > 1) continue;
        const z = p[a + 2]! * (1 - v - w) + p[b + 2]! * v + p[c + 2]! * w;
        const at = y * wide + x;
        if (z > out[at]!) out[at] = z;
      }
  }
  return out;
}

/** The points of a head that stands upright and looks along +z, whatever it is measured in. */
export function headIn(mesh: Pick<MeshData, 'positions' | 'indices'>): HeadShape {
  const { positions: p, indices } = mesh;
  let [low, high] = [Infinity, -Infinity];
  for (const v of indices) {
    low = Math.min(low, p[v * 3 + 1]!);
    high = Math.max(high, p[v * 3 + 1]!);
  }
  /* How wide it is at each height says where a head ends: under the widest of it, where it is narrowest before the shoulders. */
  const rows = 120;
  const [left, right] = [
    new Float64Array(rows).fill(Infinity),
    new Float64Array(rows).fill(-Infinity),
  ];
  /* By the triangles, not the corners: a row between two rings of them has none. */
  const rowOf = (y: number): number =>
    Math.min(rows - 1, Math.floor(((y - low) / (high - low)) * rows));
  for (let t = 0; t < indices.length; t += 3) {
    const own = [indices[t]! * 3, indices[t + 1]! * 3, indices[t + 2]! * 3];
    const [from, to] = [
      Math.min(...own.map((o) => p[o + 1]!)),
      Math.max(...own.map((o) => p[o + 1]!)),
    ];
    const [x0, x1] = [Math.min(...own.map((o) => p[o]!)), Math.max(...own.map((o) => p[o]!))];
    for (let r = rowOf(from); r <= rowOf(to); r += 1) {
      left[r] = Math.min(left[r]!, x0);
      right[r] = Math.max(right[r]!, x1);
    }
  }
  const wide = Array.from(left, (x, r) => Math.max(0, right[r]! - x));
  let most = rows - 1;
  let neck = 0;
  for (let r = rows - 1, thin = Infinity; r >= 0; r -= 1) {
    if (wide[r]! > wide[most]! && thin === Infinity) most = r;
    else if (wide[r]! > 0 && wide[r]! < wide[most]! * 0.82 && r < most) {
      if (wide[r]! < thin) [thin, neck] = [wide[r]!, r];
      if (wide[r]! > thin * 1.25) break;
    } else if (thin < Infinity && wide[r]! > thin * 1.25) break;
  }
  /* Seen from the front it is narrowest behind the chin, whose front goes on lower than that. */
  const narrow = low + ((high - low) * neck) / rows;
  const bottom = Math.max(low, narrow - (high - narrow) * 0.3);
  const tall = high - bottom;
  const mid = (left[most]! + right[most]!) / 2;
  const step = tall / ACROSS;
  const [w, h] = [Math.ceil((wide[most]! * 1.1) / step), ACROSS + 1];
  const x0 = mid - (w * step) / 2;
  const seen = seenFrom(mesh, [x0, bottom], [w, h], step);
  const at = (x: number, y: number): number => seen[y * w + x] ?? -Infinity;
  const place = (x: number, y: number, z = at(x, y)): Point => [
    x0 + x * step,
    bottom + y * step,
    z,
  ];
  let nose = [0, 0] as readonly [number, number];
  let far = -Infinity;
  for (let y = Math.floor(h * 0.12); y < h * 0.8; y += 1)
    for (let x = Math.floor(w * 0.36); x < w * 0.64; x += 1)
      if (at(x, y) > far) {
        far = at(x, y);
        nose = [x, y];
      }
  const [nx, ny] = nose;
  /** The profile, over three beside each other. */
  const profile = Array.from({ length: h }, (_, y) =>
    Math.max(at(nx - 1, y), at(nx, y), at(nx + 1, y)),
  );
  /* Into a mouth one sees as far as the throat: what is that deep and no higher than a finger is told by what is over and under it. */
  for (let y = 1; y < h - 1; y += 1) {
    let to = y;
    while (to < h - 1 && profile[to]! < Math.max(profile[y - 1]!, -1e9) - 0.05 * tall) to += 1;
    if (to === y || to - y > 0.05 * ACROSS || profile[to]! < profile[y - 1]! - 0.05 * tall)
      continue;
    for (let k = y; k < to; k += 1)
      profile[k] = Math.min(profile[y - 1]!, profile[to]!) - 0.004 * tall;
  }
  /** How many steps of the net a share of the head's height is. */
  const by = (share: number): number => Math.round((share * tall) / step);
  const least = (from: number, to: number): number => {
    let best = Math.min(from, to);
    for (let y = best; y <= Math.max(from, to); y += 1) if (profile[y]! < profile[best]!) best = y;
    return best;
  };
  const farthest = (from: number, to: number): number => {
    let best = Math.min(from, to);
    for (let y = best; y <= Math.max(from, to); y += 1) if (profile[y]! > profile[best]!) best = y;
    return best;
  };
  /* Down from the nose until the front of the face is over: a jaw goes back under a chin and stays back, while a mouth that is a little open is as thin as a slit. */
  let under = ny;
  for (let y = ny; y > 0 && under - y < by(0.05); y -= 1)
    if (profile[y]! > far - 0.17 * tall) under = y;
  const span = ny - under;
  if (span < by(0.08)) throw new Error('no chin is found under the nose');
  const chin = farthest(under + Math.round(span * 0.04), under + Math.round(span * 0.3));
  const underNose = steepest(profile, ny - Math.round(span * 0.3), ny - Math.round(span * 0.08));
  const mouth = notch(profile, chin + Math.round(span * 0.12), underNose - Math.round(span * 0.12));
  const bridge = least(ny + Math.round(span * 0.3), ny + Math.round(span * 0.55));
  /** The inner corner of an eye: deepest beside the bridge, a little under it. */
  const eye = (side: 1 | -1): Point => {
    let best = [nx, bridge] as readonly [number, number];
    for (let y = bridge - Math.round(span * 0.16); y <= bridge; y += 1)
      for (
        let x = nx + side * Math.round(span * 0.11);
        Math.abs(x - nx) <= Math.round(span * 0.25);
        x += side
      )
        /* A head without its eyes is seen through to the back of it. */
        if (at(x, y) > profile[bridge]! - 0.12 * tall && at(x, y) < at(...best)) best = [x, y];
    return place(...best);
  };
  const points: HeadPoints = {
    nose: place(nx, ny),
    bridge: place(nx, bridge, profile[bridge]),
    underNose: place(nx, underNose, profile[underNose]),
    mouth: place(nx, mouth, profile[mouth]),
    chin: place(nx, chin, profile[chin]),
    underChin: place(nx, under, profile[under]),
    /* Their left is at +x for one who looks at you. */
    leftEye: eye(1),
    rightEye: eye(-1),
  };
  return { points, wide: wide[most]!, tall: high - points.underChin[1] };
}

export const pointsOf = (mesh: Pick<MeshData, 'positions' | 'indices'>): HeadPoints =>
  headIn(mesh).points;

/** Where a profile is bent in most between two heights. */
function notch(profile: readonly number[], from: number, to: number): number {
  let [best, much] = [Math.round((from + to) / 2), -Infinity];
  const reach = Math.max(2, Math.round((to - from) / 6));
  for (let y = from; y <= to; y += 1) {
    const bent = (profile[y - reach]! + profile[y + reach]!) / 2 - profile[y]!;
    if (bent > much) [best, much] = [y, bent];
  }
  return best;
}
const steepest = (profile: readonly number[], from: number, to: number): number =>
  notch(profile, from, to);
