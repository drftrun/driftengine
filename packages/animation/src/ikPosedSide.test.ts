import { quat } from 'gl-matrix';
import { expect, test } from 'vitest';
import { BendSide, solveTwoBone } from './ik.ts';
import type { ReachOptions } from './ik.ts';
import { createPose } from './pose.ts';
import { Skeleton } from './skeleton.ts';

/** A pole that is plain, and on another side than the elbow. */
const ASIDE = [-0.6, 1.6, 0.25];
/** An arm of 30 and 27 cm that hangs all but straight, its elbow a little behind it. */
const JOINTS = [
  { name: 'upper', parent: -1 },
  { name: 'fore', parent: 0 },
  { name: 'hand', parent: 1 },
];
const DEG = 180 / Math.PI;
/** Bent and turned by so many degrees. */
function hanging(bent: number, side: number) {
  const pose = createPose(3);
  pose.translation.set([0, 1.5, 0, 0, -0.3, 0, 0, -0.27, 0]);
  pose.scale.fill(1);
  const upper = quat.setAxisAngle(quat.create(), [0, 1, 0], side / DEG);
  const fore = quat.setAxisAngle(quat.create(), [1, 0, 0], -bent / DEG);
  pose.rotation.set([...upper, ...fore, 0, 0, 0, 1]);
  return pose;
}
const identity = new Float32Array(
  [...Array(3)].flatMap(() => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]),
);
const angle = (a: ArrayLike<number>, b: ArrayLike<number>): number =>
  2 * Math.acos(Math.min(1, Math.abs(quat.dot(a as quat, b as quat)))) * DEG;

/** Reaching over a second, 60 pictures of it, while the arm swings a little and the hand's target goes up: how far the upper arm turned at most from one to the next, over poles all round it. */
function raised(options: ReachOptions): { readonly most: number; readonly off: number } {
  const skeleton = new Skeleton(JOINTS, identity);
  let [most, off, many] = [0, 0, 0];
  for (let k = 0; k < 24; k += 1) {
    const a = (k / 24) * Math.PI * 2;
    const pole = [Math.cos(a) * 0.8, 1.6, Math.sin(a) * 0.8];
    const side = new BendSide();
    const targetAt = (t: number): readonly number[] => [
      0.12 * t,
      0.95 + 1.03 * t,
      0.05 + 0.32 * Math.sin(t * Math.PI) + 0.1 * t,
    ];
    /* One that comes to lie along the arm on its way says nothing of a side there, and is another matter. */
    const isPlain = Array.from({ length: 61 }, (_, i) => targetAt(i / 60)).every((target) => {
      const [a, b] = [target, pole].map((p) => [p[0]!, p[1]! - 1.5, p[2]!]) as [number[], number[]];
      return (
        Math.abs(a.reduce((sum, x, c) => sum + x * b[c]!, 0)) /
          Math.hypot(...a) /
          Math.hypot(...b) <
        0.85
      );
    });
    if (!isPlain) continue;
    many += 1;
    let before: number[] | null = null;
    for (let i = 0; i <= 60; i += 1) {
      const t = i / 60;
      const pose = hanging(1 + 3 * Math.sin(t * 9), 12 * Math.sin(t * 5));
      const target = targetAt(t);
      solveTwoBone(skeleton, pose, 0, 1, 2, target, pole, { ...options, side, weight: t });
      const now = [...pose.rotation.subarray(0, 4)];
      if (before !== null) most = Math.max(most, angle(before, now));
      before = now;
      off = Math.hypot(...target.map((x, c) => x - skeleton.world[2 * 16 + 12 + c]!));
    }
  }
  expect(many).toBeGreaterThan(8);
  return { most, off };
}

test('A LIMB THAT REACHES GOES OVER TO ITS POLE WITH ITS WEIGHT, and does not roll about itself from one picture to the next', () => {
  /* As it is without it, which is what was reported: a quarter round and more between two pictures, and since a limb that is nearly straight is turned by one rule still a quarter of that. */
  expect(raised({}).most).toBeGreaterThan(20);
  /* Half round to be raised and half round for the side, in 60 pictures, and fastest in the middle. */
  const at = raised({ startsPosed: true });
  expect(at.most).toBeLessThan(14);
  expect(at.off).toBeLessThan(1e-3);
});

test('at no weight it is as it was posed, and near to that near to none', () => {
  for (const weight of [0, 0.001]) {
    const pose = hanging(12, 23);
    const was = [...pose.rotation];
    solveTwoBone(new Skeleton(JOINTS, identity), pose, 0, 1, 2, [0.3, 1.9, 0.1], [0.8, 1.6, -0.2], {
      startsPosed: true,
      weight,
    });
    for (const j of [0, 1, 2])
      expect(
        angle(was.slice(j * 4, j * 4 + 4), pose.rotation.subarray(j * 4, j * 4 + 4)),
      ).toBeLessThan(0.4);
  }
});

test('all the way there elbow and hand are where the pole has them without it', () => {
  for (const bent of [3, 40]) {
    const places = [false, true].map((startsPosed) => {
      const skeleton = new Skeleton(JOINTS, identity);
      solveTwoBone(skeleton, hanging(bent, 0), 0, 1, 2, [0.2, 1.2, 0.3], ASIDE, { startsPosed });
      return [1, 2].flatMap((j) => [...skeleton.world.subarray(j * 16 + 12, j * 16 + 15)]);
    }) as [number[], number[]];
    places[1].forEach((x, i) => expect(x).toBeCloseTo(places[0][i]!, 4));
  }
});

test('with a pole right across from where it is, it keeps to the way round it began', () => {
  const skeleton = new Skeleton(JOINTS, identity);
  const side = new BendSide();
  let most = 0;
  let before: number[] | null = null;
  for (let i = 0; i <= 120; i += 1) {
    /* The elbow comes and goes a degree to either side of straight across, as in any movement. */
    const pose = hanging(20, (i % 2) * 2 - 1);
    solveTwoBone(skeleton, pose, 0, 1, 2, [0, 1.05, 0.1], [0, 1.2, 2], {
      startsPosed: true,
      side,
      weight: i / 120,
    });
    const now = [...pose.rotation.subarray(0, 4)];
    if (before !== null) most = Math.max(most, angle(before, now));
    before = now;
  }
  expect(most).toBeLessThan(12);
});
