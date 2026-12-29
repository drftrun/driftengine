import { describe, expect, it } from 'vitest';

import { Skeleton } from '../skeleton.ts';
import type { Pose } from '../pose.ts';
import { CalmHands } from './calmHands.ts';
import { FRAME, JOINTS, PARTS, about, at, copy, far, seenAt, standing, turned } from './fixture.ts';
import type { V } from './fixture.ts';
import { LIMBS } from './limbWeight.ts';

/** Somebody whose left arm is lifted ahead by so much, in radians. */
const lifted = (by: number): Pose => turned(standing(), 'leftUpperArm', about([1, 0, 0], -by));
/** Where the left hand is drawn through some pictures of that. */
function hands(by: (k: number) => number, pictures: number, firm = 0): V[] {
  const skeleton = new Skeleton([...JOINTS], new Float32Array(JOINTS.length * 16));
  const calm = new CalmHands(skeleton, PARTS);
  return Array.from({ length: pictures }, (_, k) => {
    const pose = lifted(by(k));
    skeleton.applyPose(pose);
    calm.step(pose, FRAME, firm);
    return seenAt(copy(pose), at(0, 0, 0), 'leftHand');
  });
}
/** How much faster or slower it is from one picture to the next at most, in metres a second a second. */
const sudden = (places: readonly V[]): number => {
  const by = places.slice(1).map((p, k) => p.map((x, c) => (x - places[k]![c]!) / FRAME));
  return Math.max(
    ...by.slice(1).map((v, k) => Math.hypot(...v.map((x, c) => x - by[k]![c]!)) / FRAME),
  );
};

describe('the hands of somebody to whom much is done at once', () => {
  it('ARE LEFT TO THE LAST BIT WHERE AN ARM COULD DO IT', () => {
    const swing = (k: number): number => 0.8 * Math.sin(k * FRAME * 7);
    const drawn = hands(swing, 60);
    drawn.forEach((p, k) => expect(p).toEqual(seenAt(lifted(swing(k)), at(0, 0, 0), 'leftHand')));
  });

  it('GO AFTER WHAT NO ARM COULD DO, AND ARE THERE A MOMENT LATER, without going past it', () => {
    /* Forty degrees from one picture to the next: a third of a metre. */
    const jump = (k: number): number => (k < 10 ? 0.2 : 0.9);
    const told = Array.from({ length: 40 }, (_, k) =>
      seenAt(lifted(jump(k)), at(0, 0, 0), 'leftHand'),
    );
    expect(sudden(told)).toBeGreaterThan(1000);
    const drawn = hands(jump, 40);
    expect(sudden(drawn)).toBeLessThan(140);
    expect(far(drawn[24]!, told[24]!)).toBeLessThan(0.01);
    expect(far(drawn[39]!, told[39]!)).toBeLessThan(1e-3);
    for (const p of drawn) expect(p[1]).toBeLessThan(told[39]![1] + 0.03);
  });

  it('and one that strikes or holds something is not asked', () => {
    const jump = (k: number): number => (k < 10 ? 0.2 : 0.9);
    const drawn = hands(jump, 12, LIMBS.leftArm);
    expect(far(drawn[10]!, seenAt(lifted(0.9), at(0, 0, 0), 'leftHand'))).toBeLessThan(1e-6);
  });
});
