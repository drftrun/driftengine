/**
 * A movement as few keys: for each joint only the frames it cannot do without, straight from one to the next.
 *
 * Sixty frames a second of every joint is a file nobody can read or change. Where a joint goes evenly two keys say it all, and
 * this puts one wherever the straight way between its neighbours is farther off than somebody would see.
 */
import type { Movement } from './movement.ts';
import { ownTurns } from './movement.ts';
import type { Q, V } from './turns.ts';
import { DEG, apart, between, lerp, long, minus, quat, vec } from './turns.ts';

/** A movement as the few keys each joint cannot do without. */
export interface SparseKeys {
  /** For each joint, in the order of the rig, its turn in the joint it hangs from. */
  readonly turns: readonly (readonly { readonly frame: number; readonly turn: Q }[])[];
  readonly hips: readonly { readonly frame: number; readonly at: V }[];
}

/** Between which frames keys are put until nothing is farther off than `most`. */
function kept(
  frames: number,
  off: (f: number, a: number, b: number) => number,
  most: number,
): number[] {
  const out = [0];
  const within = (a: number, b: number): void => {
    let [worst, far] = [-1, most];
    for (let f = a + 1; f < b; f += 1) {
      const x = off(f, a, b);
      if (x > far) [worst, far] = [f, x];
    }
    if (worst >= 0) {
      within(a, worst);
      within(worst, b);
    } else out.push(b);
  };
  if (frames > 1) within(0, frames - 1);
  return out;
}

/** `degrees` and `metres`: how far off a joint's turn and the hips may be between two keys. */
export function sparseKeys(m: Movement, degrees = 0.8, metres = 0.002): SparseKeys {
  const own = ownTurns(m);
  const n = m.rig.joints.length;
  const turns = m.rig.joints.map((_, j) => {
    const at = (f: number): Q => quat(own, (f * n + j) * 4);
    const all = kept(
      m.frames,
      (f, a, b) => apart(between(at(a), at(b), (f - a) / (b - a)), at(f)) * DEG,
      degrees,
    );
    return all.map((frame) => ({ frame, turn: at(frame) }));
  });
  const place = (f: number): V => vec(m.hips, f * 3);
  const hips = kept(
    m.frames,
    (f, a, b) => long(minus(lerp(place(a), place(b), (f - a) / (b - a)), place(f))),
    metres,
  );
  return { turns, hips: hips.map((frame) => ({ frame, at: place(frame) })) };
}
