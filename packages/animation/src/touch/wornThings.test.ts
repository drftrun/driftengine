import { expect, it } from 'vitest';
import { FRAME, at, copy, far, seenAt, standing } from '../alive/fixture.ts';
import type { V } from '../alive/fixture.ts';
import { bent, body } from '../fit/fixture.ts';
import { wornThings } from './wornThings.ts';

const X: V = [1, 0, 0];
const M = at(0, 0, 0);
/** A holster on the outside of the left thigh, where the hand comes by. */
const HOLSTER = { joint: 'leftThigh', at: [0.19, -0.02, 0], half: [0.06, 0.1, 0.05] } as const;
/** Two seconds of a walk: an arm goes one way and the leg beside it the other. */
const walk = (f: number) => {
  const pose = copy(standing());
  const swing = Math.sin(f * FRAME * Math.PI * 2 * 0.95);
  bent(pose, 'leftUpperArm', X, -26 * swing);
  bent(pose, 'leftForearm', X, -14);
  bent(pose, 'leftThigh', X, 22 * swing);
  return pose;
};

it('A HAND THAT SWINGS PAST A HOLSTER GOES ROUND IT, in every picture of a walk and without a jump', () => {
  const { skeleton, touch } = body({ wears: [HOLSTER] });
  const without = body({});
  let [was, is, most, last, step] = [0, 0, 0, null as V | null, null as V | null];
  let through = 0;
  for (let f = 0; f < 120; f += 1) {
    const pose = walk(f);
    skeleton.applyPose(pose);
    const deep = touch.deepest('left').depth;
    was = Math.max(was, deep);
    if (deep > 0.02) through += 1;
    /* Nobody who is asked of their skin alone knows of it. */
    without.skeleton.applyPose(pose);
    expect(without.touch.deepest('left').depth).toBeLessThan(0.005);
    touch.settle(pose, FRAME);
    skeleton.applyPose(pose);
    is = Math.max(is, touch.deepest('left').depth);
    const hand = seenAt(pose, M, 'leftHand');
    if (last !== null) {
      const now = hand.map((x, c) => x - last![c]!) as V;
      if (step !== null) most = Math.max(most, far(now, step));
      step = now;
    }
    last = hand;
  }
  expect(was).toBeGreaterThan(0.04);
  expect(through).toBeGreaterThan(20);
  expect(is).toBeLessThan(0.015);
  /* A third of what a hand does that hits something, in metres to a picture. */
  expect(most).toBeLessThan(0.03);
});

it('IS A CLOSED BOX WHERE IT WAS TOLD, turned as it was told, whichever way its joint is', () => {
  const { skeleton } = body({});
  const [s, c] = [Math.sin(Math.PI / 4), Math.cos(Math.PI / 4)];
  const mesh = wornThings(skeleton.joints, standing(), [{ ...HOLSTER, turn: [0, 0, s, c] }]);
  const size = [0, 1, 2].map((k) => {
    const all = Array.from({ length: 24 }, (_, v) => mesh.positions[v * 3 + k]!);
    return Math.max(...all) - Math.min(...all);
  });
  /* A quarter turn about the line ahead: as wide as it was high. */
  for (const [k, long] of [0.2, 0.12, 0.1].entries()) expect(size[k]).toBeCloseTo(long, 6);
  let volume = 0;
  for (let i = 0; i < mesh.indices.length; i += 3) {
    const [a, b, d] = [0, 1, 2].map((n) => {
      const v = mesh.indices[i + n]!;
      return [0, 1, 2].map((k) => mesh.positions[v * 3 + k]!);
    }) as [number[], number[], number[]];
    volume +=
      (a[0]! * (b[1]! * d[2]! - b[2]! * d[1]!) -
        a[1]! * (b[0]! * d[2]! - b[2]! * d[0]!) +
        a[2]! * (b[0]! * d[1]! - b[1]! * d[0]!)) /
      6;
  }
  /* Its faces look out. */
  expect(volume).toBeCloseTo(0.2 * 0.12 * 0.1, 6);
});
