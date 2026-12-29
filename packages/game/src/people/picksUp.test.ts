/** One of the people made here who takes something off the ground, watched as they are drawn. */
import { FigureWatch, PersonBody, Skeleton, createPose } from '@driftengine/animation';
import { describe, expect, it } from 'vitest';

import { figureOf } from './figure.ts';
import { PERSON_PARTS, bodyLimits, restOfRig } from './limits.ts';
import { personLook } from './look.ts';
import { playMotion } from './playMotion.ts';
import { createPlaced } from './posture.ts';
import { JOINTS, SKELETON_JOINTS, indexOf } from './rig.ts';

const { rig } = figureOf(personLook({}));
const rest = restOfRig(rig);
const HERE = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
const smooth = (t: number): number => {
  const s = Math.min(1, Math.max(0, t));
  return s * s * (3 - 2 * s);
};

/** Down for something and up again within two seconds, a hand's palm to go on to it. */
function takes(place: readonly number[]): { says: string[]; short: number; tips: number } {
  const limits = bodyLimits(rig);
  const skeleton = new Skeleton(SKELETON_JOINTS, rig.inverseBind);
  const person = new PersonBody(skeleton, { person: PERSON_PARTS, rest, limits });
  const watch = new FigureWatch(SKELETON_JOINTS, PERSON_PARTS, rest, { limits });
  const told = createPlaced(createPose(JOINTS.length));
  let [short, tips] = [Infinity, 0];
  for (let f = 0; f < 200; f += 1) {
    playMotion(rig, 'stand', f / 60, told);
    person.pose.translation.set(told.pose.translation);
    person.pose.rotation.set(told.pose.rotation);
    person.pose.scale.set(told.pose.scale);
    const weight = smooth((f - 40) / 48) * (1 - smooth((f - 110) / 48));
    if (weight > 0)
      person.reach('right', place, { weight, palm: [0, -1, 0], fingers: [0, 0, 1], thick: 0.02 });
    person.show(HERE, 1 / 60, { stands: true, breathes: 0 });
    if (f > 5) watch.see(person.pose, HERE, 1 / 60, { stands: true });
    if (weight < 1) continue;
    short = Math.min(short, person.shortOf('right'));
    const up = skeleton.world[indexOf('hips') * 16 + 5] as number;
    tips = Math.max(tips, (Math.acos(Math.min(1, up)) * 180) / Math.PI);
  }
  return { says: watch.found().map(({ says }) => says), short, tips };
}

describe('somebody who takes something off the ground', () => {
  it.each([
    ['before their feet', [-0.15, 0.04, 0.42]],
    ['beside them', [-0.45, 0.04, 0.15]],
    ['on a low box', [-0.2, 0.35, 0.5]],
  ] as const)('GETS THERE, WITH THEIR PELVIS UPRIGHT, and comes up again: %s', (_, place) => {
    const { says, short, tips } = takes(place);
    expect(says).toEqual([]);
    expect(short).toBeLessThan(0.02);
    expect(tips).toBeLessThan(25);
  });
});
