import { describe, expect, it } from 'vitest';

import { BODY_STATIC } from './bodies.ts';
import { DollStates } from './dollStates.ts';
import type { JointGave, JointStrength } from './dollStates.ts';
import { ragdollFromBones } from './ragdoll.ts';
import type { Ragdoll } from './ragdoll.ts';
import { boxShape } from './shape.ts';
import { PhysicsWorld } from './world.ts';

/** An arm out to the side from a chest: 0 the hips, 1 a chest over them, 2 a shoulder, 3 an elbow, 4 a wrist, 5 the end of a hand. */
const UP = [-1, 0, 1, 2, 3, 4];
const AT = [
  [0, 1, 0],
  [0, 1.4, 0],
  [0.2, 1.4, 0],
  [0.5, 1.4, 0],
  [0.8, 1.4, 0],
  [0.95, 1.4, 0],
] as const;
const [ELBOW, WRIST] = [3, 4] as const;
const matrices = (high = 0): Float32Array => {
  const out = new Float32Array(AT.length * 16);
  AT.forEach(([x, y, z], j) =>
    out.set([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y + high, z, 1], j * 16),
  );
  return out;
};
const LIMITS = [
  { joint: ELBOW, kind: 'hinge', axis: [0, 0, 1], from: -5, to: 140 },
  { joint: WRIST, kind: 'hinge', axis: [0, 0, 1], from: -5, to: 5 },
  {
    joint: 2,
    kind: 'ball',
    axis: [1, 0, 0],
    toward: [0, 1, 0],
    swing: [5, 5, 5, 5],
    twist: [-5, 5],
  },
  {
    joint: 1,
    kind: 'ball',
    axis: [1, 0, 0],
    toward: [0, 1, 0],
    swing: [5, 5, 5, 5],
    twist: [-5, 5],
  },
] as const;
function arm(strengths: readonly JointStrength[] = [], gravityY = -9.81) {
  const world = new PhysicsWorld({ allowSleep: false, gravityY });
  world.addBody({ type: BODY_STATIC, shape: boxShape(20, 1, 20), y: -1, friction: 0.7 });
  const doll = ragdollFromBones(world, UP, matrices(), { limits: LIMITS });
  return { world, doll, states: new DollStates(doll, strengths) };
}
const pose = () => ({
  translation: new Float32Array(AT.length * 3),
  rotation: new Float32Array(AT.length * 4),
  scale: new Float32Array(AT.length * 3),
});
/** Where a joint is as the doll is drawn, by going down from the root. */
function drawn(doll: Ragdoll, joint: number): [number, number, number] {
  const p = pose();
  doll.writePose(p);
  const chain: number[] = [];
  for (let j: number = joint; j > 0; j = UP[j] as number) chain.unshift(j);
  let at: [number, number, number] = [doll.rootX(), doll.rootY(), doll.rootZ()];
  let q = [...p.rotation.subarray(0, 4)] as [number, number, number, number];
  for (const j of chain) {
    const [x, y, z] = p.translation.subarray(j * 3) as unknown as [number, number, number];
    const [a, b, c, w] = q;
    const [tx, ty, tz] = [2 * (b * z - c * y), 2 * (c * x - a * z), 2 * (a * y - b * x)];
    at = [
      at[0] + x + w * tx + b * tz - c * ty,
      at[1] + y + w * ty + c * tx - a * tz,
      at[2] + z + w * tz + a * ty - b * tx,
    ];
    const r = p.rotation.subarray(j * 4) as unknown as [number, number, number, number];
    q = [
      w * r[0] + a * r[3] + b * r[2] - c * r[1],
      w * r[1] - a * r[2] + b * r[3] + c * r[0],
      w * r[2] + a * r[1] - b * r[0] + c * r[3],
      w * r[3] - a * r[0] - b * r[1] - c * r[2],
    ];
  }
  return at;
}
/** Where a bone begins as its body has it. */
const head = (world: PhysicsWorld, doll: Ragdoll, bone: number): [number, number] => {
  const b = doll.bodyOf[bone] as number;
  const { posX, posY, rotX, rotY, rotZ, rotW } = world.bodies;
  const [x, y, z, w] = [rotX[b] ?? 0, rotY[b] ?? 0, rotZ[b] ?? 0, rotW[b] ?? 1];
  const half = ((AT[bone] as readonly number[])[0]! - (AT[bone - 1] as readonly number[])[0]!) / 2;
  return [
    (posX[b] ?? 0) - half * 2 * (x * y - w * z),
    (posY[b] ?? 0) - half * (1 - 2 * (x * x + z * z)),
  ];
};

describe('a joint of a ragdoll that gives', () => {
  it('NEVER DOES WHERE NOBODY SAID WHAT IT BEARS, however hard it lands', () => {
    const { world, doll, states } = arm();
    for (const body of doll.bodyOf) if (body >= 0) world.setVelocity(body, 0, -30, 0);
    let gave = 0;
    for (let i = 0; i < 120; i += 1) {
      world.step(1 / 60);
      states.step(world, () => (gave += 1));
    }
    expect(gave).toBe(0);
    expect(states.given).toBe(false);
  });

  it('BROKEN, IT GOES WHERE ITS LIMIT WOULD NOT LET IT, and is still held by its socket', () => {
    const fold = (broken: boolean): number => {
      const { world, doll, states } = arm([], 0);
      if (broken) states.set(world, ELBOW, 'broken');
      for (let i = 0; i < 60; i += 1) {
        /* The forearm turned the way an elbow does not go. */
        const b = doll.bodyOf[WRIST] as number;
        world.bodies.angZ[b] = (world.bodies.angZ[b] ?? 0) - 0.5;
        world.step(1 / 60);
      }
      const p = pose();
      doll.writePose(p);
      const [x, y] = head(world, doll, WRIST);
      const at = drawn(doll, ELBOW);
      expect(Math.hypot(x - at[0], y - at[1])).toBeLessThan(0.03);
      return (2 * Math.asin(p.rotation[ELBOW * 4 + 2] ?? 0) * 180) / Math.PI;
    };
    expect(fold(false)).toBeGreaterThan(-15);
    expect(Math.abs(fold(true))).toBeGreaterThan(40);
  });

  it('TAKEN OFF, WHAT HUNG FROM IT IS A BODY OF ITS OWN, drawn where it lies and all of it together', () => {
    const { world, doll, states } = arm();
    states.set(world, ELBOW, 'severed');
    /* The forearm and its hand are thrown up, and the rest falls. */
    for (const bone of [WRIST, 5]) world.setVelocity(doll.bodyOf[bone] as number, 3, 3, 0);
    for (let i = 0; i < 30; i += 1) world.step(1 / 60);
    const [x, y] = head(world, doll, WRIST);
    const elbow = drawn(doll, ELBOW);
    expect(Math.hypot(x - elbow[0], y - elbow[1])).toBeLessThan(0.01);
    expect(elbow[0]).toBeGreaterThan(1.3);
    /* A forearm's length from there, and not where it hung. */
    const wrist = drawn(doll, WRIST);
    expect(Math.hypot(wrist[0] - elbow[0], wrist[1] - elbow[1], wrist[2] - elbow[2])).toBeCloseTo(
      0.3,
      3,
    );
    expect(drawn(doll, 2)[0]).toBeLessThan(0.6);
  });

  it('GIVES WHEN IT BEARS TOO MUCH, and says which, how hard and where, once', () => {
    const gave: JointGave[] = [];
    const { world, doll, states } = arm(
      [{ joint: ELBOW, breaks: { pull: 3 }, severs: { pull: 12 } }],
      0,
    );
    const pull = (speed: number): void => {
      world.setVelocity(doll.bodyOf[WRIST] as number, speed, 0, 0);
      for (let i = 0; i < 4; i += 1) {
        world.step(1 / 60);
        states.step(world, (one) => gave.push(one));
      }
    };
    pull(0.2);
    expect(gave).toEqual([]);
    pull(3);
    expect(gave.map(({ joint, state }) => [joint, state])).toEqual([[ELBOW, 'broken']]);
    expect(gave[0]?.pull).toBeGreaterThan(3);
    expect(gave[0]?.x).toBeGreaterThan(0.45);
    expect(gave[0]?.y).toBeCloseTo(1.4, 1);
    expect(states.holds[ELBOW]).toBe(0);
    pull(60);
    expect(gave.map(({ state }) => state)).toEqual(['broken', 'severed']);
    pull(60);
    expect(gave).toHaveLength(2);
  });

  it('or a little at a time, where it is worn down, once, and not by what it carries as it lies there', () => {
    const strengths = [{ joint: ELBOW, severs: { pull: 20 }, wears: { pull: 5 } }];
    const { world, doll } = arm();
    /* Fallen, and lying there before anybody counts. */
    for (let i = 0; i < 240; i += 1) world.step(1 / 60);
    const states = new DollStates(doll, strengths);
    let gave = 0;
    const ticks = (n: number, tug: number): void => {
      for (let i = 0; i < n; i += 1) {
        if (tug > 0) world.setVelocity(doll.bodyOf[WRIST] as number, tug, 0, 0);
        world.step(1 / 60);
        states.step(world, () => (gave += 1));
      }
    };
    ticks(400, 0);
    expect(states.stateOf(ELBOW)).toBe('whole');
    ticks(1, 5);
    expect(states.stateOf(ELBOW)).toBe('whole');
    ticks(12, 5);
    expect(states.stateOf(ELBOW)).toBe('severed');
    ticks(30, 0);
    expect(gave).toBe(1);
  });

  it('or bent against its end, which is not a pull', () => {
    const { world, doll, states } = arm([{ joint: ELBOW, breaks: { turn: 0.5 } }], 0);
    const bend = (much: number): void => {
      const b = doll.bodyOf[WRIST] as number;
      world.bodies.angZ[b] = (world.bodies.angZ[b] ?? 0) - much;
      world.step(1 / 60);
      states.step(world);
    };
    for (let i = 0; i < 30; i += 1) bend(0.05);
    expect(states.stateOf(ELBOW)).toBe('whole');
    for (let i = 0; i < 5; i += 1) bend(30);
    expect(states.stateOf(ELBOW)).toBe('broken');
  });

  it('BEARS NOTHING WHILE AN ANIMATION CARRIES IT, whatever it bore last', () => {
    const { world, doll, states } = arm(
      [{ joint: ELBOW, severs: { pull: 20 }, wears: { pull: 5 } }],
      0,
    );
    world.setVelocity(doll.bodyOf[WRIST] as number, 5, 0, 0);
    world.step(1 / 60);
    states.step(world);
    expect(states.stateOf(ELBOW)).toBe('whole');
    for (let i = 0; i < 60; i += 1) {
      doll.carry(world, matrices(), 1 / 60);
      world.step(1 / 60);
      states.step(world);
    }
    expect(states.stateOf(ELBOW)).toBe('whole');
  });

  it('broken, it swings to rest and not for ever, as nothing holds it any more', () => {
    const { world, doll, states } = arm();
    states.set(world, ELBOW, 'broken');
    const loose = [0, 0, 0, 1, 0, 0];
    let fastest = 0;
    for (let i = 0; i < 300; i += 1) {
      doll.carry(world, matrices(), 1 / 60, loose);
      world.step(1 / 60);
      states.step(world);
      if (i >= 240)
        fastest = Math.max(fastest, Math.abs(world.bodies.velX[doll.bodyOf[WRIST] as number] ?? 0));
    }
    expect(fastest).toBeLessThan(0.05);
    expect(world.bodies.posY[doll.bodyOf[WRIST] as number]).toBeLessThan(1.27);
  });

  it('meets what it hung from once it is off, and did not before', () => {
    const { world, doll, states } = arm();
    const pair = [doll.bodyOf[ELBOW] as number, doll.bodyOf[WRIST] as number] as const;
    expect(world.pairIgnored(...pair)).toBe(true);
    states.set(world, ELBOW, 'broken');
    expect(world.pairIgnored(...pair)).toBe(true);
    states.set(world, ELBOW, 'severed');
    expect(world.pairIgnored(...pair)).toBe(false);
  });

  it('IS SAVED IN TWO BITS A JOINT, and another body put in the same pieces', () => {
    const one = arm();
    one.states.set(one.world, ELBOW, 'severed');
    one.states.set(one.world, 2, 'broken');
    const saved = one.states.save();
    expect(saved).toHaveLength(2);
    const other = arm();
    other.states.load(other.world, saved);
    expect(UP.map((_, j) => other.states.stateOf(j))).toEqual(
      UP.map((_, j) => one.states.stateOf(j)),
    );
    expect(other.states.save()).toEqual(saved);
    /* And whole again, as it was: every physics joint of the kind it was made. */
    const types = (world: PhysicsWorld): number[] => [
      ...world.joints.type.subarray(0, world.joints.count),
    ];
    other.states.load(other.world, new Uint8Array(2));
    expect(other.states.given).toBe(false);
    expect(types(other.world)).toEqual(types(arm().world));
    expect(() => other.states.load(other.world, new Uint8Array(9))).toThrow(/9 bytes/);
  });
});
