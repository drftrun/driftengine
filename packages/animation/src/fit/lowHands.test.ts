import { expect, it } from 'vitest';

import { JOINTS, PARTS, at, far, of, seenAt, standing } from '../alive/fixture.ts';
import type { V } from '../alive/fixture.ts';
import { jointOf, trunkOf } from '../alive/standing.ts';
import type { Pose } from '../pose.ts';
import { Skeleton } from '../skeleton.ts';
import { bent } from './fixture.ts';
import { LowHands } from './lowHands.ts';

const HERE = at(0, 0, 0);
const X: V = [1, 0, 0];
const Z: V = [0, 0, 1];

/** Arms that were told to hang and are kept off as `kept` has them, over so many pictures: where the right hand is in each of what is made of it. */
function lowered(count: number, kept: (pose: Pose, f: number) => void): V[] {
  const skeleton = new Skeleton([...JOINTS], new Float32Array(JOINTS.length * 16));
  const low = new LowHands(skeleton, PARTS, trunkOf(JOINTS, PARTS).hips, count);
  const n = JOINTS.length * 4;
  const turns = new Float32Array(count * n);
  for (let f = 0; f < count; f += 1) {
    turns.set(standing().rotation, f * n);
    const pose = standing();
    kept(pose, f);
    low.sees(f, pose, turns, f * n);
  }
  low.settles(60);
  return Array.from({ length: count }, (_, f) => {
    low.writes(f, turns, f * n);
    const pose = standing();
    pose.rotation.set(turns.subarray(f * n, (f + 1) * n));
    return seenAt(pose, HERE, 'rightHand');
  });
}
const told = seenAt(standing(), HERE, 'rightHand');

it('A HAND THAT IS KEPT OFF BY GOING UP BESIDE A HEAD GOES UP BY NO MORE THAN A HAND\u2019S BREADTH', () => {
  const up = (pose: Pose, much: number): void => {
    bent(pose, 'rightUpperArm', X, -100 * much);
    bent(pose, 'rightForearm', X, -60 * much);
  };
  const raised = standing();
  up(raised, 1);
  expect(seenAt(raised, HERE, 'rightHand')[1] - told[1]).toBeGreaterThan(0.5);
  const hands = lowered(60, (pose, f) => up(pose, Math.min(1, f / 30)));
  for (const hand of hands) expect(hand[1] - told[1]).toBeLessThan(0.135);
  /* And it is kept off by as much as that is. */
  expect(hands.at(-1)![1] - told[1]).toBeGreaterThan(0.05);
});

it('ONE THAT IS ON THE OTHER SIDE OF THEM FROM ONE PICTURE TO THE NEXT GOES OVER BY WHERE IT WAS TOLD, and leaps in none', () => {
  const side = (f: number): number => (f < 30 ? 22 : -22);
  const aside = (pose: Pose, f: number): void => void bent(pose, 'rightUpperArm', X, side(f));
  const [a, b] = [29, 30].map((f) => {
    const pose = standing();
    aside(pose, f);
    return seenAt(pose, HERE, 'rightHand');
  }) as [V, V];
  expect(far(a, b)).toBeGreaterThan(0.3);
  const hands = lowered(60, aside);
  for (let f = 1; f < 60; f += 1) expect(far(hands[f]!, hands[f - 1]!)).toBeLessThan(0.06);
  /* Far from there it is where it is kept off to. */
  expect(far(hands[5]!, a)).toBeLessThan(0.002);
  expect(far(hands[55]!, b)).toBeLessThan(0.002);
});

it('what hardly moves is left as it is kept off, to the last of it', () => {
  const little = (pose: Pose): void => void bent(pose, 'rightUpperArm', Z, 8);
  const pose = standing();
  little(pose);
  const wants = seenAt(pose, HERE, 'rightHand');
  for (const hand of lowered(10, little)) expect(far(hand, wants)).toBeLessThan(1e-4);
  expect(jointOf(JOINTS, 'rightHand')).toBe(of('rightHand'));
});
