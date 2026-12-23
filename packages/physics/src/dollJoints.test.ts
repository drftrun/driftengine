import { describe, expect, it } from 'vitest';

import type { BoneLimit } from './dollJoints.ts';
import { JOINT_CONE_TWIST, JOINT_FIXED, JOINT_REVOLUTE, JOINT_SOCKET } from './joints.ts';
import { ragdollFromBones } from './ragdoll.ts';
import { PhysicsWorld } from './world.ts';

/**
 * Two hips with a leg each and a trunk, by where their joints are: 0 the hips, 1 a belly, 2 a chest, 3 and 6 the thighs, 4 and 7 the shins, 5
 * and 8 the feet. None is turned at rest.
 */
const UP = [-1, 0, 1, 0, 3, 4, 0, 6, 7];
const AT = [
  [0, 1, 0],
  [0, 1.12, 0],
  [0, 1.4, 0],
  [0.1, 0.95, 0],
  [0.1, 0.5, 0],
  [0.1, 0.1, 0],
  [-0.1, 0.95, 0],
  [-0.1, 0.5, 0],
  [-0.1, 0.1, 0],
] as const;
const matrices = (): Float32Array => {
  const out = new Float32Array(AT.length * 16);
  AT.forEach((p, j) => out.set([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, ...p, 1], j * 16));
  return out;
};
const knee = (joint: number): BoneLimit => ({
  joint,
  kind: 'hinge',
  axis: [1, 0, 0],
  from: -5,
  to: 140,
});
const ball = (joint: number, way: 1 | -1): BoneLimit => ({
  joint,
  kind: 'ball',
  axis: [0, way, 0],
  toward: [0, 0, 1],
  swing: [90, 30, 40, 40],
  twist: [-20, 20],
});
const LIMITS = [knee(4), knee(7), ball(3, -1), ball(6, -1), ball(1, 1)];

describe("a doll made from a skeleton's limits", () => {
  const build = (limits?: readonly BoneLimit[]): PhysicsWorld => {
    const world = new PhysicsWorld({ allowSleep: false });
    ragdollFromBones(world, UP, matrices(), limits === undefined ? {} : { limits });
    return world;
  };
  const kinds = (world: PhysicsWorld): number[] =>
    [...world.joints.type.subarray(0, world.joints.count)].sort((a, b) => a - b);

  it('HAS A HINGE FOR A KNEE, A SOCKET FOR A HIP, and hips that are one piece', () => {
    /* Eight bones in one piece are held by seven joints: two knees, two hips and a belly, and the other two of the hips' three. */
    expect(kinds(build(LIMITS))).toEqual([
      JOINT_REVOLUTE,
      JOINT_REVOLUTE,
      JOINT_FIXED,
      JOINT_FIXED,
      JOINT_SOCKET,
      JOINT_SOCKET,
      JOINT_SOCKET,
    ]);
    expect(kinds(build())).toEqual(Array.from({ length: 7 }, () => JOINT_CONE_TWIST));
  });

  it('keeps the cone for a joint nobody told it of', () => {
    expect(kinds(build([knee(4)]))).toEqual([
      JOINT_REVOLUTE,
      JOINT_FIXED,
      JOINT_FIXED,
      JOINT_CONE_TWIST,
      JOINT_CONE_TWIST,
      JOINT_CONE_TWIST,
      JOINT_CONE_TWIST,
    ]);
  });

  it('moves nothing on its first tick', () => {
    const world = new PhysicsWorld({ gravityY: 0, allowSleep: false });
    const doll = ragdollFromBones(world, UP, matrices(), {
      limits: LIMITS,
      /* Two thighs as thick as these touch, and would be let come apart. */
      selfCollision: false,
    });
    const before = [...doll.bodyOf].map((b) => (b < 0 ? 0 : world.bodies.posX[b]));
    world.step(1 / 60);
    [...doll.bodyOf].forEach((b, j) => {
      if (b >= 0) expect(world.bodies.posX[b]).toBeCloseTo(before[j] as number, 4);
    });
  });

  it('A PELVIS WEIGHS SOMETHING BESIDE THE LEGS THAT HANG FROM IT, and a leg what it did', () => {
    const weights = (world: PhysicsWorld): number[] =>
      [...world.bodies.invMass.subarray(0, 8)].map((x) => 1 / x);
    const [plain, kept] = [weights(build()), weights(build(LIMITS))];
    /* Bodies are made in the order of their joints: 0 is the belly's, 2 and 5 are the hips', and 3 and 6 the thighs. */
    expect(kept[3]).toBeCloseTo(plain[3] as number, 3);
    for (const hip of [2, 5]) {
      expect((plain[hip] as number) / (plain[3] as number)).toBeLessThan(0.05);
      expect((kept[hip] as number) / (plain[3] as number)).toBeCloseTo(0.2, 3);
    }
  });

  it('counts from its rest and not from the pose it is made in, where it is told the one', () => {
    /* Made with a knee folded 100, which the matrices alone would have for its rest. */
    const bent = matrices();
    const [s, c] = [Math.sin((100 * Math.PI) / 180), Math.cos((100 * Math.PI) / 180)];
    bent.set([1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0.1, 0.5, 0, 1], 4 * 16);
    bent.set([1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0.1, 0.5 - 0.4 * c, -0.4 * s, 1], 5 * 16);
    const straight = new Float32Array(AT.length * 4).map((_, i) => (i % 4 === 3 ? 1 : 0));
    const unfolded = (rest?: Float32Array): number => {
      const world = new PhysicsWorld({ gravityY: 0, allowSleep: false });
      const doll = ragdollFromBones(world, UP, bent, {
        limits: LIMITS,
        ...(rest === undefined ? {} : { rest }),
      });
      const [thigh, shin] = [doll.bodyOf[4] as number, doll.bodyOf[5] as number];
      for (let i = 0; i < 120; i++) {
        /* Opened: the other way about its line, and the thigh held where it is by being pushed as hard. */
        world.bodies.angX[shin] = (world.bodies.angX[shin] ?? 0) - 0.4;
        world.step(1 / 60);
      }
      const pose = {
        translation: new Float32Array(AT.length * 3),
        rotation: new Float32Array(AT.length * 4),
        scale: new Float32Array(AT.length * 3),
      };
      doll.writePose(pose);
      expect(thigh).toBeGreaterThanOrEqual(0);
      return (2 * Math.atan2(pose.rotation[16] ?? 0, pose.rotation[19] ?? 1) * 180) / Math.PI;
    };
    expect(unfolded(straight)).toBeGreaterThan(-12);
    expect(unfolded(straight)).toBeLessThan(10);
    expect(unfolded()).toBeGreaterThan(80);
  });
});
