import { expect, test } from 'vitest';

import type { Pose } from '../pose.ts';
import { JointLimits } from '../limits.ts';
import { personLimits } from '../personLimits.ts';
import { FRAME, JOINTS, PARTS, about, at, of, seenAt, standing, turned } from './fixture.ts';
import { SteadyFeet } from './steadyFeet.ts';

/** Somebody who stands with their feet all but together, the left one lifted by so many degrees at the thigh and folded under it. */
const narrow = (lifted: number): Pose => {
  const pose = standing();
  const a = (lifted * Math.PI) / 180;
  const inwards = 0.1;
  turned(pose, 'rightThigh', about([0, 0, 1], inwards));
  const [x, y, z, w] = about([1, 0, 0], -a);
  const [, , s, c] = about([0, 0, 1], -inwards);
  /* Brought in, and lifted in that. */
  turned(pose, 'leftThigh', [c * x - s * y, c * y + s * x, c * z + s * w, c * w - s * z]);
  turned(pose, 'leftShin', about([1, 0, 0], 2 * a));
  turned(pose, 'leftFoot', about([1, 0, 0], -a));
  return pose;
};

/** They pick the left foot up and put it down where it was, close beside the other: how far to its side it is in each picture. */
function steps(): { aside: number[]; landed: number } {
  const feet = new SteadyFeet([...JOINTS], PARTS, standing());
  const m = at(0, 0, 0);
  const aside: number[] = [];
  let landed = -1;
  for (let k = 0; k < 90; k += 1) {
    const t = Math.min(1, Math.max(0, (k - 20) / 26));
    const pose = narrow(38 * Math.sin(Math.PI * t));
    feet.step(pose, m, FRAME, { on: true, left: 0, told: null });
    aside.push(seenAt(pose, m, 'leftToe')[0] - seenAt(pose, m, 'rightToe')[0]);
    if (t >= 1 && landed < 0) landed = k;
  }
  return { aside, landed };
}

test('A FOOT THAT IS KEPT CLEAR OF THE ONE THAT STANDS IS SO IN THE PICTURE IT LANDS AS WELL: it stands where it came down and does not spring back', () => {
  const { aside } = steps();
  /* Nobody is moved apart for standing with their feet together. */
  expect(Math.abs((aside[19] as number) - 0.053)).toBeLessThan(0.002);
  /* It was let by the other one, by more than it stands from it. */
  expect(Math.max(...aside)).toBeGreaterThan((aside[0] as number) + 0.03);
  let most = 0;
  for (let k = 30; k < aside.length; k += 1)
    most = Math.max(most, Math.abs((aside[k] as number) - (aside[k - 1] as number)));
  expect(most).toBeLessThan(0.012);
});

test('A HEEL THAT IS UP BECAUSE ITS ANKLE GOES NO FARTHER RISES AND SINKS, and is not there in one picture and gone in another', () => {
  const limits = new JointLimits(
    JOINTS,
    standing(),
    personLimits(JOINTS, standing(), PARTS),
    'hard',
  );
  const feet = new SteadyFeet([...JOINTS], PARTS, standing());
  const m = at(0, 0, 0);
  const heels: number[] = [];
  for (let k = 0; k < 90; k += 1) {
    const pose = standing();
    feet.step(pose, m, FRAME, { on: true, left: 0, told: null });
    /* For twenty pictures something has their knees far ahead of their feet, farther than an ankle bends. */
    if (k >= 20 && k < 40) {
      const h = of('hips') * 3;
      pose.translation[h + 1] = (pose.translation[h + 1] as number) - 0.3;
      pose.translation[h + 2] = (pose.translation[h + 2] as number) + 0.32;
    }
    limits.apply(pose);
    feet.putBack(pose, m, { limits });
    heels.push(seenAt(pose, m, 'leftFoot')[1]);
    /* The ball of it stays where it stands. */
    expect(seenAt(pose, m, 'leftToe')[1]).toBeCloseTo(seenAt(standing(), m, 'leftToe')[1], 3);
  }
  const rest = seenAt(standing(), m, 'leftFoot')[1];
  expect(heels[39]! - rest).toBeGreaterThan(0.05);
  expect(Math.abs(heels.at(-1)! - rest)).toBeLessThan(0.001);
  /* It was six and a half centimetres, both ways. */
  const by = heels.slice(1).map((y, k) => y - heels[k]!);
  expect(Math.max(...by)).toBeLessThan(0.026);
  expect(Math.min(...by)).toBeGreaterThan(-0.013);
});
