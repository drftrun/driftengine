/** Every movement the engine has, watched as it is posed: what a body cannot do, and what nobody looks at one by one. */
import { FigureWatch, createPose } from '@driftengine/animation';
import { expect, it } from 'vitest';

import { figureOf } from './figure.ts';
import { PERSON_PARTS, bodyLimits, restOfRig } from './limits.ts';
import { personLook } from './look.ts';
import { MOTIONS, motionNamed } from './motions.ts';
import { playMotion } from './playMotion.ts';
import { createPlaced } from './posture.ts';
import { JOINTS, SKELETON_JOINTS } from './rig.ts';

const HERE = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
/* Only turns are asked after here: where feet and hands go has tests of its own. */
const ELSEWHERE = {
  leaps: Infinity,
  races: Infinity,
  shakes: Infinity,
  slides: Infinity,
  sinks: Infinity,
  floats: Infinity,
  inside: Infinity,
};

it('NO KNEE OR ELBOW IS WRUNG, AND NO JOINT IS TURNED ANOTHER WAY IN ONE PICTURE, in any movement there is', () => {
  const { rig } = figureOf(personLook({}));
  const rest = restOfRig(rig);
  const limits = bodyLimits(rig);
  const placed = createPlaced(createPose(JOINTS.length));
  const found: string[] = [];
  for (const name of Object.keys(MOTIONS)) {
    const watch = new FigureWatch(SKELETON_JOINTS, PERSON_PARTS, rest, {
      limits,
      lets: { ...ELSEWHERE, past: 12 },
    });
    const { seconds } = motionNamed(name) ?? { seconds: 0 };
    for (let f = 0; f < seconds * 60 - 1; f += 1) {
      playMotion(rig, name, f / 60, placed);
      watch.see(placed.pose, HERE, 1 / 60, { stands: true });
    }
    for (const { kind, name: joint, says } of watch.found())
      if (kind !== 'past' || /Lower(Leg|Arm)$/.test(joint)) found.push(`${name}: ${says}`);
  }
  expect(found).toEqual([]);
});
