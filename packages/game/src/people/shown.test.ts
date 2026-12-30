import { checkShown, createPose } from '@driftengine/animation';
import type { ShownFault } from '@driftengine/animation';
import { expect, test } from 'vitest';
import { MOTIONS } from './motions.ts';
import type { MotionName } from './motions.ts';
import { playMotion } from './playMotion.ts';
import { createPlaced } from './posture.ts';
import { JOINTS, SKELETON_JOINTS, ordinaryRig } from './rig.ts';

const rig = ordinaryRig();
const shown = (
  name: MotionName,
  lets: { readonly millimetres?: number } = {},
): readonly ShownFault[] => {
  const { seconds, loop } = MOTIONS[name];
  return checkShown(
    name,
    SKELETON_JOINTS,
    () => {
      const placed = createPlaced(createPose(JOINTS.length));
      return {
        show: (_alpha, _dt, t) => {
          playMotion(rig, name, loop ? t % seconds : Math.min(t, seconds), placed);
          return { pose: placed.pose };
        },
      };
    },
    { seconds: loop ? seconds * 2.2 : seconds * 1.05, ...lets },
  );
};
/** A limb or a body is thrown in these, and is as far off its way as what is thrown is. */
const THROWN: readonly MotionName[] = ['lowKick', 'spinKick', 'roundKick', 'jab', 'flung'];

test('NONE OF THE ENGINE’S OWN MOVEMENTS IS SHOWN WRONG at any rate of pictures, even ones or uneven', () => {
  const names = Object.keys(MOTIONS) as MotionName[];
  expect(names.length).toBeGreaterThan(50);
  expect(
    names
      .flatMap((name) => shown(name, THROWN.includes(name) ? { millimetres: 330 } : {}))
      .map(({ says }) => says),
  ).toEqual([]);
}, 30_000);
