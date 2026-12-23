import type { Joint, JointLimit } from '@driftengine/drft';
import { quat, vec3 } from 'gl-matrix';
import { describe, expect, it } from 'vitest';

import { solveAim, solveChain } from './ikChain.ts';
import { JointLimits } from './limits.ts';
import type { Pose } from './pose.ts';
import { createPose } from './pose.ts';
import { Skeleton } from './skeleton.ts';

/** Something of eight joints that hang from each other, a fifth of a metre each: a tail that stands straight up. */
const JOINTS: Joint[] = Array.from({ length: 8 }, (_, j) => ({ name: `tail ${j}`, parent: j - 1 }));
const ALL = JOINTS.map((_, j) => j);
const upright = (): Pose => {
  const pose = createPose(8);
  for (let j = 1; j < 8; j += 1) pose.translation[j * 3 + 1] = 0.2;
  return pose;
};
const skeletonOf = (): Skeleton => new Skeleton(JOINTS, new Float32Array(8 * 16));
const place = (skeleton: Skeleton, j: number): vec3 =>
  vec3.fromValues(
    skeleton.world[j * 16 + 12] as number,
    skeleton.world[j * 16 + 13] as number,
    skeleton.world[j * 16 + 14] as number,
  );
/** How far a joint is turned from how it was built, in degrees. */
const bend = (pose: Pose, j: number): number =>
  (2 * Math.acos(Math.min(1, Math.abs(pose.rotation[j * 4 + 3] as number))) * 180) / Math.PI;
/** Each gives so many degrees every way. */
const stiff = (degrees: number, mode: 'hard' | 'off' = 'hard'): JointLimits =>
  new JointLimits(
    JOINTS,
    upright(),
    ALL.map((joint): JointLimit => ({
      joint,
      kind: 'ball',
      axis: [0, 1, 0],
      toward: [0, 0, 1],
      swing: [degrees, degrees, degrees, degrees],
      twist: [-degrees, degrees],
    })),
    mode,
  );

describe('a chain that goes to a place', () => {
  it('GETS THERE, with every joint of it bent a little and none of them right over', () => {
    const [skeleton, pose] = [skeletonOf(), upright()];
    const target = vec3.fromValues(0.7, 0.8, 0.3);
    expect(solveChain(skeleton, pose, ALL, target)).toBe(true);
    expect(vec3.distance(place(skeleton, 7), target)).toBeLessThan(1.4 * 1e-3);
    for (let j = 0; j < 7; j += 1) {
      expect(bend(pose, j)).toBeLessThan(60);
      if (j > 0)
        expect(vec3.distance(place(skeleton, j), place(skeleton, j - 1))).toBeCloseTo(0.2, 5);
    }
    expect(ALL.filter((j) => j < 7 && bend(pose, j) > 2).length).toBeGreaterThan(4);
  });

  it('stretches out toward what it cannot reach, and says that it did not', () => {
    const [skeleton, pose] = [skeletonOf(), upright()];
    expect(solveChain(skeleton, pose, ALL, [3, 0, 0])).toBe(false);
    expect(place(skeleton, 7)[0]).toBeGreaterThan(1.38);
  });

  it('a straight one that has to be shorter leaves its line, and all of it bends', () => {
    const [skeleton, pose] = [skeletonOf(), upright()];
    expect(solveChain(skeleton, pose, ALL, [0, 1, 0])).toBe(true);
    for (let j = 0; j < 7; j += 1) expect(bend(pose, j)).toBeLessThan(50);
  });

  it('no joint of it is thrown about in one round', () => {
    const [skeleton, pose] = [skeletonOf(), upright()];
    solveChain(skeleton, pose, ALL, [0.1, 0.1, 0.1], { rounds: 1, step: 5 });
    for (let j = 0; j < 7; j += 1) expect(bend(pose, j)).toBeLessThan(5.01);
  });

  it('BENDS NO JOINT FARTHER THAN IT GOES, and gets there all the same where it can', () => {
    const [skeleton, pose, limits] = [skeletonOf(), upright(), stiff(20)];
    const target = [0.75, 1.0, 0];
    expect(solveChain(skeleton, pose, ALL, target, { limits })).toBe(true);
    expect(limits.apply(pose)).toBe(0);
    /* With hardly any give it does not, and is still within it. */
    const [other, tight] = [upright(), stiff(5)];
    expect(solveChain(skeleton, other, ALL, target, { limits: tight })).toBe(false);
    expect(tight.apply(other)).toBe(0);
    const off = upright();
    solveChain(skeleton, off, ALL, target, { limits: stiff(5, 'off') });
    expect(vec3.distance(place(skeleton, 7), target as unknown as vec3)).toBeLessThan(2e-3);
  });

  it('is done by as much as is asked, and can be a part of a skeleton that is somewhere else and larger', () => {
    const [skeleton, pose] = [skeletonOf(), upright()];
    pose.translation.set([2, 1, 0], 0);
    pose.rotation.set(quat.setAxisAngle(quat.create(), [1, 0, 0], 0.7), 0);
    pose.scale.set([2, 2, 2], 0);
    skeleton.applyPose(pose);
    const from = place(skeleton, 7);
    const target = vec3.add(vec3.create(), from, [0.4, -0.3, 0.2]);
    const part = [3, 4, 5, 6, 7];
    const whole: Pose = { ...pose, rotation: pose.rotation.slice() };
    expect(solveChain(skeleton, whole, part, target)).toBe(true);
    skeleton.applyPose(whole);
    expect(vec3.distance(place(skeleton, 7), target)).toBeLessThan(2e-3);
    expect([...whole.rotation.slice(0, 12)]).toEqual([...pose.rotation.slice(0, 12)]);
    const none: Pose = { ...pose, rotation: pose.rotation.slice() };
    solveChain(skeleton, none, part, target, { weight: 0 });
    expect([...none.rotation]).toEqual([...pose.rotation]);
    const half: Pose = { ...pose, rotation: pose.rotation.slice() };
    solveChain(skeleton, half, part, target, { weight: 0.5 });
    expect(bend(half, 4)).toBeCloseTo(bend(whole, 4) / 2, 3);
  });

  it('refuses joints that do not hang from each other', () => {
    expect(() => solveChain(skeletonOf(), upright(), [0, 2, 3], [0, 0, 0])).toThrow(/2.*0/);
    expect(() => solveChain(skeletonOf(), upright(), [3], [0, 0, 0])).toThrow(/two/);
  });
});

describe('joints that look at a place between them', () => {
  const [forward, neck] = [
    [0, 0, 1],
    [5, 6, 7],
  ];

  it('EACH TAKES ITS SHARE, and the last of them looks at it', () => {
    const [skeleton, pose] = [skeletonOf(), upright()];
    /* At a right angle to its left, far enough away for where the head is to be the same. */
    expect(solveAim(skeleton, pose, neck, forward, [1000, 1.4, 0])).toBeLessThan(0.01);
    for (const j of neck) expect(bend(pose, j)).toBeCloseTo(30, 0);
    const other = upright();
    solveAim(skeleton, other, neck, forward, [1000, 1.4, 0], { shares: [0, 1, 2] });
    expect(neck.map((j) => Math.round(bend(other, j)))).toEqual([0, 30, 60]);
  });

  it('WHAT ONE OF THEM WILL NOT TURN THE OTHERS DO, and what none will is answered', () => {
    const [skeleton, pose] = [skeletonOf(), upright()];
    /* A right angle: with the first of them held at 10, the rest is still turned by the two after it. */
    const tight = new JointLimits(JOINTS, upright(), [
      {
        joint: 5,
        kind: 'ball',
        axis: [0, 1, 0],
        toward: [0, 0, 1],
        swing: [10, 10, 10, 10],
        twist: [-10, 10],
      },
    ]);
    expect(solveAim(skeleton, pose, neck, forward, [1000, 1.4, 0], { limits: tight })).toBeLessThan(
      0.05,
    );
    expect(bend(pose, 5)).toBeCloseTo(10, 1);
    /* And where it is the last of them that will not, those before it are asked again. */
    const last = upright();
    const stuck = new JointLimits(JOINTS, upright(), [
      { joint: 7, kind: 'hinge', axis: [1, 0, 0], from: 0, to: 0 },
    ]);
    expect(solveAim(skeleton, last, neck, forward, [1000, 1.4, 0], { limits: stuck })).toBeLessThan(
      1,
    );
    expect(bend(last, 7)).toBeLessThan(0.01);
    /* Right behind it, with 40 in each of three. */
    const [behind, kept] = [upright(), stiff(40)];
    const off = solveAim(skeleton, behind, neck, forward, [1, 1.4, -1000], { limits: kept });
    expect(off).toBeGreaterThan(50);
    expect(off).toBeLessThan(75);
    expect(kept.apply(behind)).toBe(0);
  });

  it('and by as much as is asked', () => {
    const [skeleton, pose] = [skeletonOf(), upright()];
    const off = solveAim(skeleton, pose, neck, forward, [1000, 1.4, 0], { weight: 0.5 });
    expect(off).toBeCloseTo(45, 0);
    expect(solveAim(skeleton, upright(), neck, forward, [0, 1.4, 5])).toBeLessThan(1e-3);
  });
});
