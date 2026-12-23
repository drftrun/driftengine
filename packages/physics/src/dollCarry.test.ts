import { describe, expect, it } from 'vitest';

import { BODY_DYNAMIC, BODY_KINEMATIC, BODY_STATIC } from './bodies.ts';
import { DollStates } from './dollStates.ts';
import { ragdollFromBones } from './ragdoll.ts';
import { boxShape } from './shape.ts';
import { PhysicsWorld } from './world.ts';

/** A post with an arm out to the side: 0 the foot of it, 1 its top, 2 an elbow, 3 a wrist. */
const UP = [-1, 0, 1, 2];
const AT = [
  [0, 1, 0],
  [0, 2, 0],
  [0.5, 2, 0],
  [1, 2, 0],
] as const;
const ELBOW = 2;
/** The post turned about its foot, and moved. */
function matrices(x = 0, radians = 0): Float32Array {
  const [c, s] = [Math.cos(radians), Math.sin(radians)];
  const out = new Float32Array(AT.length * 16);
  AT.forEach(([px, py], j) => {
    const [dx, dy] = [px, py - 1];
    out.set(
      [c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, x + c * dx - s * dy, 1 + s * dx + c * dy, 0, 1],
      j * 16,
    );
  });
  return out;
}
/** With joints that go anywhere: its arm stands out farther from the post than a ragdoll's own cone lets one. */
function post() {
  const world = new PhysicsWorld({ allowSleep: false });
  return { world, doll: ragdollFromBones(world, UP, matrices(), { swingCos: -1, twistSin: 1 }) };
}
const middle = (world: PhysicsWorld, body: number): [number, number] => [
  world.bodies.posX[body] ?? 0,
  world.bodies.posY[body] ?? 0,
];

describe('a ragdoll an animation carries', () => {
  it('IS WHERE THE POSE IS AFTER THE TICK IT WAS CARRIED IN, turned and all, whatever pulls at it', () => {
    const { world, doll } = post();
    for (let i = 1; i <= 60; i += 1) {
      const to = matrices(i * 0.02, i * 0.03);
      doll.carry(world, to, 1 / 60);
      world.step(1 / 60);
      const out = {
        translation: new Float32Array(12),
        rotation: new Float32Array(16),
        scale: new Float32Array(12),
      };
      doll.writePose(out);
      expect(doll.rootX()).toBeCloseTo(i * 0.02, 4);
      expect(doll.rootY()).toBeCloseTo(1, 4);
      expect(2 * Math.atan2(out.rotation[2] ?? 0, out.rotation[3] ?? 1)).toBeCloseTo(i * 0.03, 4);
    }
  });

  it('BUT FOR A LIMB THAT IS LOOSE, which hangs from the rest and is dragged after it', () => {
    const { world, doll } = post();
    const loose = [0, 0, 1, 0];
    for (let i = 1; i <= 240; i += 1) {
      doll.carry(world, matrices(), 1 / 60, loose);
      world.step(1 / 60);
    }
    /* The upper arm out where the pose has it, and the forearm straight down from its end. */
    expect(middle(world, doll.bodyOf[2] as number)).toEqual([
      expect.closeTo(0.25, 3),
      expect.closeTo(2, 3),
    ]);
    const [x, y] = middle(world, doll.bodyOf[3] as number);
    expect(x).toBeLessThan(0.62);
    expect(y).toBeLessThan(1.8);
  });

  it('and everything that hangs from what is loose is loose with it', () => {
    const { world, doll } = post();
    doll.carry(world, matrices(), 1 / 60, [0, 1, 0, 0]);
    const kinds = [1, 2, 3].map((j) => world.bodies.type[doll.bodyOf[j] as number]);
    expect(kinds).toEqual([BODY_KINEMATIC, BODY_DYNAMIC, BODY_DYNAMIC]);
  });

  it('LET GO, IT GOES ON AS IT WAS GOING, with the weight it had', () => {
    const { world, doll } = post();
    const before = [1, 2, 3].map((j) => world.bodies.invMass[doll.bodyOf[j] as number]);
    for (let i = 1; i <= 5; i += 1) {
      doll.carry(world, matrices(i * 0.05), 1 / 60);
      world.step(1 / 60);
    }
    doll.release(world);
    for (const [k, j] of [1, 2, 3].entries()) {
      const body = doll.bodyOf[j] as number;
      expect(world.bodies.velX[body]).toBeCloseTo(3, 3);
      expect(world.bodies.type[body]).toBe(BODY_DYNAMIC);
      expect(world.bodies.invMass[body]).toBe(before[k]);
      expect(world.bodies.invInertia[body * 6]).toBeGreaterThan(0);
    }
    const [x] = middle(world, doll.bodyOf[3] as number);
    for (let i = 0; i < 10; i += 1) world.step(1 / 60);
    expect(middle(world, doll.bodyOf[3] as number)[0]).toBeGreaterThan(x + 0.4);
  });

  it('and turning as it was turning', () => {
    const { world, doll } = post();
    for (let i = 1; i <= 5; i += 1) {
      doll.carry(world, matrices(0, i * 0.05), 1 / 60);
      world.step(1 / 60);
    }
    doll.release(world);
    for (const j of [1, 2, 3])
      expect(world.bodies.angZ[doll.bodyOf[j] as number]).toBeCloseTo(3, 2);
  });

  it('knocks over what it is carried into, and PUT AWAY MEETS NOTHING AND LIES NOWHERE IN THE WAY', () => {
    const push = (away: boolean): number => {
      const { world, doll } = post();
      world.addBody({ type: BODY_STATIC, shape: boxShape(9, 0.1, 9), y: -0.1 });
      const box = world.addBody({
        type: BODY_DYNAMIC,
        shape: boxShape(0.2, 1, 0.2),
        x: 1.5,
        y: 1,
        density: 50,
      });
      if (away) doll.away(world);
      for (let i = 1; i <= 60; i += 1) {
        if (!away) doll.carry(world, matrices(i * 0.02), 1 / 60);
        world.step(1 / 60);
      }
      return middle(world, box)[0];
    };
    expect(push(false)).toBeGreaterThan(1.8);
    expect(push(true)).toBeCloseTo(1.5, 3);
  });

  it('and comes back from there to where the pose is, and not flying to it', () => {
    const { world, doll } = post();
    doll.away(world);
    doll.carry(world, matrices(40), 1 / 60);
    expect(world.bodies.velX[doll.bodyOf[1] as number]).toBe(0);
    expect(doll.rootX()).toBeCloseTo(40, 4);
    doll.release(world);
    world.step(1 / 60);
    expect(doll.rootX()).toBeCloseTo(40, 2);
    expect(world.bodies.layer[doll.bodyOf[1] as number]).toBe(1);
  });

  it('is not driven where it is carried, and what is off is left where it lies', () => {
    const { world, doll } = post();
    const states = new DollStates(doll);
    doll.carry(world, matrices(), 1 / 60, [0, 0, 1, 0]);
    const pose = {
      translation: new Float32Array(12),
      rotation: new Float32Array(16),
      scale: new Float32Array(12),
    };
    for (let j = 0; j < 4; j += 1) pose.rotation.set([0, 0, Math.SQRT1_2, Math.SQRT1_2], j * 4);
    doll.drive(world, pose, 1);
    expect(world.bodies.angZ[doll.bodyOf[1] as number]).toBe(0);
    expect(world.bodies.angZ[doll.bodyOf[3] as number]).not.toBe(0);
    states.set(world, ELBOW, 'severed');
    for (let i = 0; i < 30; i += 1) {
      doll.carry(world, matrices(-i * 0.1), 1 / 60, [0, 0, 1, 0]);
      world.step(1 / 60);
    }
    expect(middle(world, doll.bodyOf[3] as number)[0]).toBeGreaterThan(0.4);
  });
});
