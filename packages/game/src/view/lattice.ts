/**
 * Where a scene is photographed from: some places evenly spread over the part of it that is played in, at the height of
 * whoever plays, so that what stands at one end shows what is around it there and not what is at the other.
 */
import type { Play } from '../runtime/play.ts';
import type { Thing } from '../runtime/thing.ts';

export interface Lattice {
  readonly origin: [number, number, number];
  readonly spacing: [number, number, number];
  readonly counts: [number, number, number];
}

/** How far from the middle it reaches. Past that a thing is a few pixels, and shows the nearest photograph. */
const REACH = 24;
/** The least between two places: nearer than this they see the same. */
const APART = 5;
/** How high above what is stood on: a little under the eyes. */
const EYES = 1.5;

/** The middle of what is played in: where the player starts, or the middle of what stands still. */
function middleOf(play: Play, standing: readonly Thing[]): [number, number, number] {
  const player = play.tagged('player')[0];
  if (player !== undefined) return [0, 1, 2].map((i) => player.home[i]) as [number, number, number];
  if (standing.length === 0) return [0, 0, 0];
  /* The middle one and not the mean: one hill far away does not move the scene. */
  return [0, 1, 2].map((i) => {
    const all = standing.map((thing) => thing.home[i] as number).sort((a, b) => a - b);
    return all[all.length >> 1] as number;
  }) as [number, number, number];
}

/** As many places as `most`, or fewer where the scene is small. */
export function latticeOf(play: Play, standing: readonly Thing[], most: number): Lattice {
  const middle = middleOf(play, standing);
  const low = [...middle];
  const high = [...middle];
  for (const thing of standing) {
    const size = thing.components.has('shape') ? thing.triple('shape', 'size') : [1, 1, 1];
    for (const axis of [0, 2]) {
      const m = middle[axis] as number;
      const at = thing.home[axis] as number;
      const half = (size[axis] as number) / 2;
      low[axis] = Math.min(low[axis] as number, Math.max(m - REACH, at - half));
      high[axis] = Math.max(high[axis] as number, Math.min(m + REACH, at + half));
    }
  }
  const wide = Math.max(0, (high[0] as number) - (low[0] as number));
  const deep = Math.max(0, (high[2] as number) - (low[2] as number));
  /* The finest even spread that is not too many: places in the middles of equal parts, so none stands on an edge. */
  let [nx, nz] = [1, 1];
  for (let apart = APART; ; apart *= 1.15) {
    [nx, nz] = [Math.max(1, Math.round(wide / apart)), Math.max(1, Math.round(deep / apart))];
    if (nx * nz <= Math.max(1, most)) break;
  }
  const [sx, sz] = [Math.max(1, wide / nx), Math.max(1, deep / nz)];
  return {
    origin: [
      nx === 1 ? (middle[0] as number) : (low[0] as number) + sx / 2,
      (middle[1] as number) + EYES,
      nz === 1 ? (middle[2] as number) : (low[2] as number) + sz / 2,
    ],
    spacing: [sx, 1, sz],
    counts: [nx, 1, nz],
  };
}
