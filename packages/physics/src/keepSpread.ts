/**
 * Which of the points two faces meet in are kept, where there are more than a manifold has room for.
 *
 * **The ones that are farthest apart, from the deepest on, and not the deepest four.** Two boxes that lie flat, one turned on the other, meet in
 * eight points that are all as deep, and the first four of those are along one side: the upper box stood on half of what was under it and
 * tipped over. What this gives up is a deep point between two others, which bears nothing the two beside it do not.
 */
import type { Manifold } from './manifold.ts';

/** Depths this near each other are one depth, and distances this near one distance: rounding picks among them otherwise, anew each tick. */
const SAME_DEPTH = 0.0005;
const SAME_SPREAD = 1.01;

/** How far each point is from the face, which whoever asks fills in. */
export const DEPTH = new Float64Array(64);
const open = new Int32Array(64);
/** How far each is from the nearest that is kept, squared. */
const apart = new Float64Array(64);

function put(out: Manifold, at: number, points: ArrayLike<number>, ids: Int32Array, i: number) {
  out.points[at * 3] = points[i * 3] as number;
  out.points[at * 3 + 1] = points[i * 3 + 1] as number;
  out.points[at * 3 + 2] = points[i * 3 + 2] as number;
  out.separations[at] = DEPTH[i] as number;
  out.featureIds[at] = ids[i] as number;
}

/** Of `count` points and their `DEPTH`, those within `margin`, as many as `out` holds. Its normal has to be there already. Returns how many. */
export function keepSpread(
  count: number,
  margin: number,
  points: ArrayLike<number>,
  ids: Int32Array,
  out: Manifold,
): number {
  const room = out.separations.length;
  let near = 0;
  for (let i = 0; i < count; i += 1) if ((DEPTH[i] as number) <= margin) open[near++] = i;
  if (near <= room) {
    for (let k = 0; k < near; k += 1) put(out, k, points, ids, open[k] as number);
    return near;
  }

  let deepest = Infinity;
  for (let k = 0; k < near; k += 1) deepest = Math.min(deepest, DEPTH[open[k] as number] as number);
  /* Of those as deep as the deepest, the outermost along one way across the face, which is the same way every tick. */
  const isSteep = Math.abs(out.ny) > 0.7;
  const [ax, ay, az] = isSteep ? AXES[0] : AXES[1];
  let chosen = -1;
  let most = -Infinity;
  for (let k = 0; k < near; k += 1) {
    const i = open[k] as number;
    if ((DEPTH[i] as number) > deepest + SAME_DEPTH) continue;
    const along =
      ax * (points[i * 3] as number) +
      ay * (points[i * 3 + 1] as number) +
      az * (points[i * 3 + 2] as number);
    if (along <= most + SAME_DEPTH) continue;
    most = along;
    chosen = k;
  }

  apart.fill(Infinity, 0, near);
  for (let kept = 0; kept < room; kept += 1) {
    const i = open[chosen] as number;
    put(out, kept, points, ids, i);
    apart[chosen] = -1;
    most = 0;
    let farthest = -1;
    for (let k = 0; k < near; k += 1) {
      if ((apart[k] as number) < 0) continue;
      const j = open[k] as number;
      const dx = (points[j * 3] as number) - (points[i * 3] as number);
      const dy = (points[j * 3 + 1] as number) - (points[i * 3 + 1] as number);
      const dz = (points[j * 3 + 2] as number) - (points[i * 3 + 2] as number);
      const d = Math.min(apart[k] as number, dx * dx + dy * dy + dz * dz);
      apart[k] = d;
      if (farthest >= 0 && d <= most * SAME_SPREAD) continue;
      most = d;
      farthest = k;
    }
    chosen = farthest;
  }
  return room;
}

/** A way across a face that lies level, and one across a face that stands: neither is ever along its normal. */
const AXES = [
  [0.8, 0, 0.6],
  [0, 1, 0],
] as const;
