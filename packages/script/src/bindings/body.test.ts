import { CharacterBody, JointLimits, Skeleton, createPose, restPose } from '@driftengine/animation';
import { BODY_STATIC, PhysicsWorld, boxShape, ragdollFromBones } from '@driftengine/core';
import { expect, test } from 'vitest';

import { animationImplementation } from './animation.ts';

type Call = (...given: unknown[]) => unknown;

/** Somebody of five joints: hips, a chest and a head over them, and an arm out to the side. */
const JOINTS = [
  { name: 'hips', parent: -1 },
  { name: 'chest', parent: 0 },
  { name: 'head', parent: 1 },
  { name: 'arm', parent: 1 },
  { name: 'forearm', parent: 3 },
  { name: 'hand', parent: 4 },
];
const FROM = [
  [0, 1, 0],
  [0, 0.4, 0],
  [0, 0.3, 0],
  [0.2, 0, 0],
  [0.3, 0, 0],
  [0.3, 0, 0],
];

test('A SCRIPT RUNS A BODY: it writes the pose, reaches, is knocked down, says how it lies and gets up again', () => {
  const calls = animationImplementation() as Record<string, Call>;
  const rest = createPose(6);
  restPose(6, rest);
  FROM.forEach((at, j) => rest.translation.set(at, j * 3));
  const identity = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
  const skeleton = (): Skeleton =>
    new Skeleton(JOINTS, new Float32Array(JOINTS.flatMap(() => identity)));
  const world = new PhysicsWorld({ allowSleep: false });
  world.addBody({ type: BODY_STATIC, shape: boxShape(9, 1, 9), y: -1 });
  const standing = skeleton();
  standing.applyPose(rest);
  const doll = ragdollFromBones(
    world,
    JOINTS.map(({ parent }) => parent),
    standing.world,
    { swingCos: -1, twistSin: 1 },
  );
  const limbs = { right: { root: 'arm', mid: 'forearm', tip: 'hand', pole: [0, 0, -1] } };
  const body = new CharacterBody(skeleton(), { rest, doll, limbs });
  const tick = (n: number): void => {
    for (let i = 0; i < n; i += 1) {
      calls['bodyShow']?.(body, 1, 0, 2, 0, 1 / 60);
      calls['bodyBefore']?.(body, world, 1 / 60);
      world.step(1 / 60);
      calls['bodyAfter']?.(body, world);
    }
  };
  expect(calls['bodyPose']?.(body)).toBe(body.pose);
  calls['bodyReach']?.(body, 'right', 1.4, 1.6, 2.2, 1);
  calls['bodyShow']?.(body, 1, 0, 2, 0, 1 / 60);
  const hand = [12, 13, 14].map((k) => body.skeleton.world[5 * 16 + k] as number);
  expect(hand).toEqual([expect.closeTo(0.4, 3), expect.closeTo(1.6, 3), expect.closeTo(0.2, 3)]);
  tick(2);
  expect(calls['bodyState']?.(body)).toBe('up');
  calls['bodyFall']?.(body, world, 0, 0, -3, 0);
  tick(120);
  expect(calls['bodyState']?.(body)).toBe('down');
  expect(typeof calls['bodyLies']?.(body, 'head')).toBe('boolean');
  expect(calls['bodyLiesZ']?.(body)).toBeLessThan(1.7);
  expect(Math.abs(calls['bodyLiesX']?.(body) as number)).toBeLessThan(3);
  expect(Number.isFinite(calls['bodyLiesFacing']?.(body))).toBe(true);
  calls['bodyRise']?.(body, 0.2);
  tick(20);
  expect(calls['bodyState']?.(body)).toBe('up');
  calls['bodyLoosen']?.(body, world, 'arm', 0);
  expect(calls['bodyState']?.(body)).toBe('hanging');
});

test('and holds the joints of a pose to how far they go, and hears how many were past', () => {
  const calls = animationImplementation() as Record<string, Call>;
  const pose = createPose(6);
  restPose(6, pose);
  const limits = new JointLimits(JOINTS, pose, [
    { joint: 4, kind: 'hinge', axis: [0, 1, 0], from: -90, to: 0 },
  ]);
  limits.setMode('hard');
  pose.rotation.set([0, Math.sin(Math.PI / 12), 0, Math.cos(Math.PI / 12)], 4 * 4);
  expect(calls['holdJoints']?.(limits, pose)).toBe(1);
  expect(calls['holdJoints']?.(limits, pose)).toBe(0);
  expect(pose.rotation[4 * 4 + 1]).toBeCloseTo(0, 5);
});
