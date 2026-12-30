/** One of the people made here who goes down on a knee for something on the ground: walked up to it, or there already. Both knees in the air is nobody's kneel. */
import { PersonBody, Skeleton, createPose } from '@driftengine/animation';
import { describe, expect, it } from 'vitest';

import { figureOf } from './figure.ts';
import { PERSON_PARTS, bodyLimits, restOfRig } from './limits.ts';
import { personLook } from './look.ts';
import { motionNamed } from './motions.ts';
import { playMotion } from './playMotion.ts';
import { createPlaced } from './posture.ts';
import { JOINTS, SKELETON_JOINTS, indexOf } from './rig.ts';

const { rig } = figureOf(personLook({}));
const rest = restOfRig(rig);
const KNEELS = motionNamed('kneel');
const WALK = motionNamed('walk')?.seconds ?? 1;

/** `walks` seconds of a walk to it, a third of one on both feet, and then down over six tenths, from so far into a stand. What became of it, in metres. */
function takes(walks: number, into: number, ownPlaces: boolean) {
  const skeleton = new Skeleton(SKELETON_JOINTS, rig.inverseBind);
  const person = new PersonBody(skeleton, { person: PERSON_PARTS, rest, limits: bodyLimits(rig) });
  const told = createPlaced(createPose(JOINTS.length));
  const [stops, down] = [walks, walks + 0.3];
  let [was, z, quickest, last] = ['', 0, 0, Number.NaN];
  for (let f = 0; f < (down + 2) * 60; f += 1) {
    const t = f / 60;
    const v = t < stops ? 1.3 * Math.min(1, (stops - t) / 0.15) : 0;
    z += v / 60;
    const name = t < stops ? 'walk' : t < down ? 'stand' : 'kneel';
    if (name !== was && was !== '') person.begins({ seconds: name === 'kneel' ? 0.6 : 0.2 });
    was = name;
    playMotion(rig, name, name === 'walk' ? (z / 1.3) % WALK : t + into, told);
    person.pose.translation.set(told.pose.translation);
    person.pose.rotation.set(told.pose.rotation);
    person.pose.scale.set(told.pose.scale);
    const m = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, z, 1];
    const comes = ownPlaces ? Math.min(1, Math.max(0, (t - down) / 0.6)) : 0;
    person.show(m, 1 / 60, { stands: true, breathes: 0, ownPlaces: comes });
    const y = (joint: Parameters<typeof indexOf>[0]): number =>
      skeleton.world[indexOf(joint) * 16 + 13] as number;
    if (t > down) quickest = Math.max(quickest, Number.isNaN(last) ? 0 : (last - y('hips')) * 60);
    last = y('hips');
  }
  const wants = (joint: Parameters<typeof indexOf>[0]): number[] =>
    [0, 1, 2].map((c) => told.at[indexOf(joint) * 3 + c] as number);
  const is = (joint: Parameters<typeof indexOf>[0]): number[] =>
    [12, 13, 14].map((c) => skeleton.world[indexOf(joint) * 16 + c] as number);
  const off = (joint: Parameters<typeof indexOf>[0]): number =>
    Math.hypot(...wants(joint).map((x, c) => x - (is(joint)[c] as number)));
  return {
    feet: Math.max(off('leftFoot'), off('rightFoot')),
    knee: is('rightLowerLeg')[1] as number,
    wantsKnee: wants('rightLowerLeg')[1] as number,
    quickest,
  };
}

describe('somebody who goes down for something on the ground', () => {
  it.each([
    ['there already', 0],
    ['who walked there', 0.8],
    ['who walked there and stops on the other foot', 1.05],
  ])('IS ON A KNEE, one %s: each foot where a kneel has it, and nobody drops', (_, walks) => {
    expect(KNEELS?.ownPlaces).toBe(true);
    for (const into of [0, 0.4, 0.8]) {
      const { feet, knee, wantsKnee, quickest } = takes(walks, into, true);
      expect(wantsKnee).toBeLessThan(0.12);
      expect(Math.abs(knee - wantsKnee)).toBeLessThan(0.01);
      expect(feet).toBeLessThan(0.025);
      /* Forty centimetres in six tenths of a second, begun and ended slowly: they fall at ten. */
      expect(quickest).toBeLessThan(1.2);
    }
  });
});
