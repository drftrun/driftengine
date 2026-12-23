/** A ragdoll as thick as whoever it is of: what lies on the ground is held off it, and a head is more than the end of a neck. */
import { describe, expect, it } from 'vitest';
import { BODY_STATIC } from './bodies.ts';
import { squaredBetween } from './dollShape.ts';
import { ragdollFromBones } from './ragdoll.ts';
import type { RagdollOptions } from './ragdoll.ts';
import { boxShape } from './shape.ts';
import { PhysicsWorld } from './world.ts';

/** A trunk along x, a neck and a head joint at its end, one metre over the ground: root, chest, neck, head. */
const PARENTS = [-1, 0, 1, 2];
const ALONG = [0, 0.3, 0.6, 0.7];
const lying = (): Float32Array => {
  const out = new Float32Array(PARENTS.length * 16);
  ALONG.forEach((x, j) => out.set([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, 1, 0, 1], j * 16));
  return out;
};
function dropped(options: RagdollOptions, ticks = 300) {
  const world = new PhysicsWorld({ allowSleep: false });
  world.addBody({ type: BODY_STATIC, shape: boxShape(20, 1, 20), y: -1, friction: 0.8 });
  const doll = ragdollFromBones(world, PARENTS, lying(), options);
  for (let i = 0; i < ticks; i += 1) world.step(1 / 60);
  const high = (bone: number): number => world.bodies.posY[doll.bodyOf[bone] as number] as number;
  return { world, doll, high };
}

describe('a ragdoll as thick as somebody is', () => {
  it('LIES AS HIGH AS IT IS TOLD IT IS THICK, and one that is told nothing by the length of its bones', () => {
    expect(dropped({ radii: [0, 0.12, 0.12, 0.05] }).high(1)).toBeCloseTo(0.12, 1);
    /* 0.22 of a bone of 0.3. */
    expect(dropped({}).high(1)).toBeCloseTo(0.066, 1);
  });

  it('HAS A SKULL, which is a bone after the skeleton’s own and is held off the ground by its own thickness', () => {
    const { doll, high } = dropped({
      radii: [0, 0.1, 0.1, 0.05],
      tips: [{ joint: 3, at: [0.12, 0, 0], radius: 0.1 }],
    });
    expect([doll.joints, doll.bodyOf.length, doll.boneCount]).toEqual([4, 5, 4]);
    expect(high(4)).toBeGreaterThan(0.08);
    expect(high(4)).toBeLessThan(0.13);
  });

  it('turns the head joint by its skull, and writes nothing past the skeleton', () => {
    const { world, doll } = dropped({ tips: [{ joint: 3, at: [0.12, 0, 0], radius: 0.06 }] }, 0);
    const pose = {
      translation: new Float32Array(5 * 3).fill(9),
      rotation: new Float32Array(5 * 4).fill(9),
      scale: new Float32Array(5 * 3).fill(9),
    };
    const skull = doll.bodyOf[4] as number;
    /* A quarter turn about y in the world, before whatever way the body itself was built. */
    const { rotX, rotY, rotZ, rotW } = world.bodies;
    const [x, y, z, w] = [rotX, rotY, rotZ, rotW].map((lane) => lane[skull] as number) as [
      number,
      number,
      number,
      number,
    ];
    const h = Math.SQRT1_2;
    rotX[skull] = h * x + h * z;
    rotY[skull] = h * y + h * w;
    rotZ[skull] = h * z - h * x;
    rotW[skull] = h * w - h * y;
    doll.writePose(pose);
    [0, h, 0, h].forEach((each, k) => expect(pose.rotation[12 + k]).toBeCloseTo(each, 5));
    expect([...pose.rotation.slice(16), ...pose.translation.slice(12)]).toEqual(Array(7).fill(9));
  });

  it('is as much wider to its sides as it says, and lies on one of them that high', () => {
    /* Told along y, which is up as it lies: it falls over onto its flat side or stands on the narrow one, and is dropped too short to turn. */
    const world = new PhysicsWorld({ allowSleep: false });
    world.addBody({ type: BODY_STATIC, shape: boxShape(20, 1, 20), y: -1 });
    const at = lying();
    for (const j of [0, 1, 2, 3]) at[j * 16 + 13] = 0.2;
    const doll = ragdollFromBones(world, PARENTS, at, {
      radii: [0, 0.06, 0.06, 0.04],
      sides: [undefined, [0, 0.1, 0], [0, 0.1, 0]],
    });
    for (let i = 0; i < 20; i += 1) world.step(1 / 60);
    expect(world.bodies.posY[doll.bodyOf[1] as number]).toBeCloseTo(0.16, 1);
  });

  it('refuses a tip of a joint the skeleton has not', () => {
    expect(() => dropped({ tips: [{ joint: 4, at: [0, 1, 0] }] }, 0)).toThrow(/tip of joint 4/);
  });
});

describe('how far two bones are from each other', () => {
  it('is told between the points of each that are nearest, past no end of either', () => {
    /* Crossing a metre apart; side by side; end to end with a gap of two; and one that is a point. */
    expect(squaredBetween([-1, 0, 0], [1, 0, 0], [0, 1, -1], [0, 1, 1])).toBeCloseTo(1, 9);
    expect(squaredBetween([0, 0, 0], [1, 0, 0], [0, 0, 3], [1, 0, 3])).toBeCloseTo(9, 9);
    expect(squaredBetween([0, 0, 0], [1, 0, 0], [3, 0, 0], [5, 0, 0])).toBeCloseTo(4, 9);
    expect(squaredBetween([0, 0, 0], [0, 0, 0], [3, 4, 0], [3, 9, 0])).toBeCloseTo(25, 9);
  });
});
