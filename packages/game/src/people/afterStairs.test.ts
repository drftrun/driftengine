/** Somebody who comes off a stair onto a landing, and goes on: they stand up again. Seen first in a picture, where they went over it as if they were about to sit down. */
import { PersonBody, Skeleton, createPose } from '@driftengine/animation';
import { describe, expect, it } from 'vitest';

import { figureOf } from './figure.ts';
import { playGait } from './gait.ts';
import { PERSON_PARTS, bodyLimits, restOfRig } from './limits.ts';
import { personLook } from './look.ts';
import { createPlaced } from './posture.ts';
import { JOINTS, SKELETON_JOINTS, indexOf } from './rig.ts';

const { rig } = figureOf(personLook({}));
const rest = restOfRig(rig);
const [HIGH, DEEP, STEPS] = [0.17, 0.3, 5];
const TOP = HIGH * STEPS;
const HIPS = indexOf('hips') * 3 + 1;

/** How much lower their hips are than the walk itself has them, in centimetres, at every picture: over a metre of floor, five steps up, `flat` metres and on. */
function lowerBy(speed: number, flat: number): { z: number; lower: number }[] {
  const person = new PersonBody(new Skeleton(SKELETON_JOINTS, rig.inverseBind), {
    person: PERSON_PARTS,
    rest,
    limits: bodyLimits(rig),
  });
  const ends = 1 + STEPS * DEEP;
  const ground = (_: number, z: number): number =>
    z < 1 ? 0 : Math.min(TOP, (Math.floor((z - 1) / DEEP) + 1) * HIGH);
  const told = createPlaced(createPose(JOINTS.length));
  const out: { z: number; lower: number }[] = [];
  let gone = 0;
  let goes = 1;
  for (let f = 0; (f / 60) * speed < ends + flat; f += 1) {
    const z = (f / 60) * speed;
    const y = Math.max(0, Math.min(TOP, ((z - 1) / DEEP + 0.5) * HIGH));
    gone += speed / 60 / goes;
    goes = playGait(rig, 'walk', gone, person.slope, told);
    person.pose.translation.set(told.pose.translation);
    person.pose.rotation.set(told.pose.rotation);
    person.pose.scale.set(told.pose.scale);
    person.show([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, y, z, 1], 1 / 60, { stands: true, ground });
    out.push({
      z: z - ends,
      lower:
        ((told.pose.translation[HIPS] as number) - (person.pose.translation[HIPS] as number)) * 100,
    });
  }
  return out;
}

describe('WHOEVER COMES OFF A STAIR STANDS UP AGAIN', () => {
  it.each([0.8, 1.25, 2])('within three quarters of a metre at %d m/s, and stays up', (speed) => {
    const seen = lowerBy(speed, 3);
    const after = seen.filter(({ z }) => z > 0.75);
    expect(Math.max(...after.map(({ lower }) => lower))).toBeLessThan(2.5);
    /* And comes up as somebody does and not as something let go of: no faster than a walk carries hips up anyway. */
    let fastest = 0;
    for (let i = 1; i < seen.length; i += 1)
      fastest = Math.max(fastest, (seen[i - 1]!.lower - seen[i]!.lower) * 60);
    expect(fastest, 'centimetres a second').toBeLessThan(60);
  });
});
