/**
 * The engine's own movements as clips, for a skeleton of your own: stand, walk, run, jump, fall, land, crouch, sit, carry, wave and what else `MOTIONS` has.
 *
 * They are made of a few postures each and nobody was recorded for them, so there is no licence to ask after. They are on the engine's own ordinary body: `driftengine motion engine --on hero.glb` brings them over to
 * yours, and `retargetPersonClip` does it in a game.
 */
import { createPose } from '@driftengine/animation';
import type { AnimationClip, DrftSkin, JointTrack } from '@driftengine/drft';
import { MOTIONS } from './motions.ts';
import type { Motion, MotionName } from './motions.ts';
import { playMotion } from './playMotion.ts';
import { createPlaced } from './posture.ts';
import { JOINTS, SKELETON_JOINTS, ordinaryRig } from './rig.ts';

/** The engine's own movements as clips, for a skeleton of your own. */
export function motionClips(
  names: readonly MotionName[] = Object.keys(MOTIONS) as MotionName[],
  rate = 60,
): { readonly skin: DrftSkin; readonly clips: readonly AnimationClip[] } {
  const rig = ordinaryRig();
  const placed = createPlaced(createPose(JOINTS.length));
  const clips = names.map((name): AnimationClip => {
    const motion = MOTIONS[name] as Motion | undefined;
    if (motion === undefined)
      throw new Error(`there is no movement "${name}": ${Object.keys(MOTIONS).join(', ')}`);
    const count = Math.max(2, Math.round(motion.seconds * rate) + 1);
    const times = Float32Array.from(
      { length: count },
      (_, f) => (motion.seconds * f) / (count - 1),
    );
    const turns = JOINTS.map(() => new Float32Array(count * 4));
    const moves = new Float32Array(count * 3);
    for (let f = 0; f < count; f += 1) {
      /* The end of what goes round is its beginning, and not a hair before it. */
      playMotion(rig, name, motion.loop && f === count - 1 ? 0 : (times[f] as number), placed);
      const { rotation, translation } = placed.pose;
      moves.set(translation.subarray(0, 3), f * 3);
      turns.forEach((out, j) => {
        let dot = 0;
        for (let c = 0; c < 4; c += 1)
          dot += f === 0 ? 1 : (out[f * 4 - 4 + c] as number) * (rotation[j * 4 + c] as number);
        for (let c = 0; c < 4; c += 1)
          out[f * 4 + c] = (rotation[j * 4 + c] as number) * (dot < 0 ? -1 : 1);
      });
    }
    const tracks: JointTrack[] = [
      { joint: 0, path: 'translation', times, values: moves },
      ...turns.map((values, joint): JointTrack => ({ joint, path: 'rotation', times, values })),
    ];
    return { name, durationSec: motion.seconds, tracks };
  });
  return { skin: { joints: SKELETON_JOINTS, inverseBind: rig.inverseBind }, clips };
}
/** Which of them go round. */
export const goesRound = (name: MotionName): boolean => (MOTIONS[name] as Motion).loop;
