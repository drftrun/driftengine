/**
 * A movement as a clip any skeleton's animation plays: a track a joint, turned in what it hangs from, and the hips' places.
 *
 * The shape is `@driftengine/animation`'s own, told here and not imported, so that this package depends on nothing.
 */
import type { Movement } from './movement.ts';
import { RATE } from './movement.ts';
import { sparseKeys } from './sparse.ts';
import type { Q } from './turns.ts';
import { STILL, back, joined, quat } from './turns.ts';

/** One joint's turns or places over time, as `sampleClip` reads them. */
export interface MovementTrack {
  readonly joint: number;
  readonly path: 'rotation' | 'translation';
  readonly times: Float32Array;
  readonly values: Float32Array;
}
/** A clip with a track for each joint of the rig, in its order. */
export interface MovementClip {
  readonly name: string;
  readonly durationSec: number;
  readonly tracks: MovementTrack[];
}

/**
 * A movement as a clip for a skeleton whose joints are the rig's, in the same order. `rest`: each joint's turn in the model's space
 * as the skeleton was bound, four numbers a joint, where its joints were not all bound without one.
 */
export function movementClip(m: Movement, name: string, rest?: ArrayLike<number>): MovementClip {
  const { turns, hips } = sparseKeys(m, 0.4, 0.001);
  const bound = (j: number): Q => (rest === undefined || j < 0 ? STILL : quat(rest, j * 4));
  const times = (keys: readonly { readonly frame: number }[]): Float32Array =>
    Float32Array.from(keys, (key) => key.frame / RATE);
  const tracks = turns.map((keys, joint): MovementTrack => {
    const before = back(bound(m.rig.joints[joint]?.parent ?? -1));
    const after = bound(joint);
    return {
      joint,
      path: 'rotation',
      times: times(keys),
      values: Float32Array.from(keys.flatMap(({ turn }) => joined(joined(before, turn), after))),
    };
  });
  tracks.push({
    joint: m.rig.part.hips,
    path: 'translation',
    times: times(hips),
    values: Float32Array.from(hips.flatMap(({ at }) => at)),
  });
  return { name, durationSec: (m.frames - 1) / RATE, tracks };
}
