/**
 * Where somebody gets to from where a game puts them: they walk, they drop, and they climb so high. One responsibility: which places of a level are ever looked from.
 *
 * What is seen from a roof nobody comes to is nobody's fault, and a list of it hides what is.
 */
import type { Triple } from '../model/step.ts';
import type { Sight } from './check.ts';

/** How far apart the places are that are gone to: a door is a metre wide. */
const STRIDE = 0.4;
/** A level is gone through no farther than this many places. */
const AT_MOST = 120_000;
/** How tall somebody is who bends down a little under a beam. */
const TALL = 1.6;
const WAYS = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
] as const;

export interface Reached {
  /** Everywhere they get to, thinned to no more than what was asked for. */
  readonly places: readonly Triple[];
  /** Whether there was more than is gone through. */
  readonly isCut: boolean;
}

/** `solid` is what holds and stops them, `climbs` how high they get in one go. */
export function reachedFrom(
  solid: Sight,
  starts: readonly Triple[],
  climbs: number,
  most = 300,
): Reached {
  const { positions } = solid.level;
  let low = Infinity;
  for (let i = 1; i < positions.length; i += 3) low = Math.min(low, positions[i]!);
  const known = new Map<string, Triple>();
  const next: Triple[] = [];
  /** The highest they stand on at a place, coming from a height over it: what lies deeper is under that. */
  const stands = (x: number, z: number, from: number): number | null => {
    for (const y of solid.floorsAt(x, z, from - 1, low))
      if (solid.look(x, y + 0.05, z, 0, 1, 0, TALL) === null) return y;
    return null;
  };
  /* Two that stand at one place on two floors are two places. */
  const add = (x: number, y: number, z: number): void => {
    const key = `${Math.round(x / STRIDE)},${Math.round(y * 2)},${Math.round(z / STRIDE)}`;
    if (known.has(key)) return;
    const at: Triple = [x, y, z];
    known.set(key, at);
    next.push(at);
  };
  for (const [x, y, z] of starts) {
    const floor = stands(x, z, y + 0.3);
    if (floor !== null) add(x, floor, z);
  }
  while (next.length > 0 && known.size < AT_MOST) {
    const [x, y, z] = next.pop()!;
    for (const [dx, dz] of WAYS) {
      const [to, along] = [x + dx * STRIDE, z + dz * STRIDE];
      const floor = stands(to, along, y + climbs);
      if (floor === null) continue;
      /* Over what they climb, or as high as they walk: nothing may be in their way at their knees nor at their head. */
      const over = Math.max(y, floor);
      if ([0.4, TALL - 0.2].every((up) => solid.look(x, over + up, z, dx, 0, dz, STRIDE) === null))
        add(to, floor, along);
    }
  }
  return { places: thinned([...known.values()], most), isCut: next.length > 0 };
}

/** One of each stretch, as large as it takes. */
function thinned(all: readonly Triple[], most: number): readonly Triple[] {
  for (let wide = 1; ; wide *= 1.25) {
    const out = new Map<string, Triple>();
    for (const at of all) {
      const key = `${Math.floor(at[0] / wide)},${Math.round(at[1] / 2)},${Math.floor(at[2] / wide)}`;
      if (!out.has(key)) out.set(key, at);
    }
    if (out.size <= most) return [...out.values()];
  }
}
