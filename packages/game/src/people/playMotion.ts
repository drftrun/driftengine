import { motionNamed, sampleMotion } from './motions.ts';
import { CHANNELS, applyRow } from './posture.ts';
import type { Placed } from './posture.ts';
import type { Rig } from './rig.ts';

const row = new Float32Array(CHANNELS);

/**
 * Pose a person by one of the engine's own motions, `walk` or `stand`, so many seconds into it: into `out`, which `createPlaced` makes and whose
 * `pose` is any skeleton pose. Says whether there is a motion of that name.
 */
export function playMotion(rig: Rig, name: string, seconds: number, out: Placed): boolean {
  const motion = motionNamed(name);
  if (motion === undefined) return false;
  applyRow(rig, sampleMotion(motion, seconds, row), out);
  return true;
}
