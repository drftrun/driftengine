/**
 * One list of limits, asked by two that never heard of each other: what `@driftengine/animation` keeps a pose to and what
 * `@driftengine/physics` keeps a body on the floor to have to be the same region, however each works it out.
 */
import { createPose } from '@driftengine/animation';
import { BODY_STATIC, PhysicsWorld, boxShape, ragdollFromBones } from '@driftengine/physics';
import type { Ragdoll } from '@driftengine/physics';
import { describe, expect, it } from 'vitest';
import { bodyLimits, keepBut, limitsOfModel, limitsOfRig, restOfRig } from './limits.ts';
import { JOINTS, PARENT, SKELETON_JOINTS, indexOf, ordinaryRig } from './rig.ts';

const rig = ordinaryRig();
/** Somebody `high` over the floor, tipped over so far, as matrices of where each joint is. */
function falling(high: number, tip: readonly [number, number, number]): Float32Array {
  const [a, b, c] = tip;
  const [sa, ca, sb, cb, sc, cc] = [a, b, c].flatMap((x) => [Math.sin(x), Math.cos(x)]) as [
    number,
    number,
    number,
    number,
    number,
    number,
  ];
  /* About x, then y, then z. */
  const m = [
    [cc * cb, cc * sb * sa - sc * ca, cc * sb * ca + sc * sa],
    [sc * cb, sc * sb * sa + cc * ca, sc * sb * ca - cc * sa],
    [-sb, cb * sa, cb * ca],
  ] as const;
  const out = new Float32Array(JOINTS.length * 16);
  rig.at.forEach((p, j) => {
    for (let r = 0; r < 3; r += 1) {
      for (let k = 0; k < 3; k += 1) out[j * 16 + k * 4 + r] = m[r]?.[k] as number;
      out[j * 16 + 12 + r] =
        (m[r] as readonly number[]).reduce((sum, x, k) => sum + x * (p[k] as number), 0) +
        (r === 1 ? high : 0);
    }
    out[j * 16 + 15] = 1;
  });
  return out;
}
const TIPS = [
  [1.2, 0.3, 0],
  [-1.1, 0, 0.4],
  [0.2, 1, 1.4],
  [2.8, 0, 0.3],
] as const;
/** A fall of three seconds, and what `look` makes of the doll on each of its frames. */
function fall(
  tip: (typeof TIPS)[number],
  limited: boolean,
  look: (doll: Ragdoll, world: PhysicsWorld, tick: number) => void,
): void {
  const world = new PhysicsWorld({ allowSleep: false });
  world.addBody({ type: BODY_STATIC, shape: boxShape(20, 1, 20), y: -1, friction: 0.7 });
  const doll = ragdollFromBones(world, PARENT, falling(1.2, tip), {
    density: 985,
    ...(limited ? { limits: limitsOfRig(rig) } : {}),
  });
  for (const body of doll.bodyOf) if (body >= 0) world.setVelocity(body, 1.5, 0, 2.5);
  for (let i = 0; i < 180; i += 1) {
    world.step(1 / 60);
    look(doll, world, i);
  }
}
/** How far every joint is past its limit on every frame of these falls, as whoever keeps poses tells it, least first. */
function pastIn(limited: boolean): { readonly all: number[]; readonly lying: number[] } {
  const limits = bodyLimits(rig, 'report');
  const pose = createPose(JOINTS.length);
  const [all, lying]: [number[], number[]] = [[], []];
  for (const tip of TIPS)
    fall(tip, limited, (doll, _, tick) => {
      doll.writePose(pose);
      limits.apply(pose);
      all.push(...limits.past);
      if (tick === 179) lying.push(...limits.past);
    });
  return { all: all.sort((a, b) => a - b), lying: lying.sort((a, b) => a - b) };
}
const share = (sorted: readonly number[], part: number): number =>
  sorted[Math.floor((sorted.length - 1) * part)] as number;

describe('somebody who falls', () => {
  it('KEEPS TO THE LIMITS A POSE IS KEPT TO, as they fall and lying there', () => {
    const { all, lying } = pastIn(true);
    /* The floor wins over a joint for a frame or two where a hand or a foot comes down on it, and is not argued with. */
    expect(share(all, 0.99)).toBeLessThan(18);
    expect(share(all, 0.9)).toBeLessThan(2);
    expect(share(lying, 1)).toBeLessThan(15);
  });

  it('and without them is what no body is, which is what they are for', () => {
    const { all, lying } = pastIn(false);
    expect(share(all, 0.9)).toBeGreaterThan(40);
    expect(share(lying, 1)).toBeGreaterThan(80);
  });

  it('BENDS THEIR KNEES ONE WAY ONLY, as hinges with a from and a to', () => {
    const pose = createPose(JOINTS.length);
    for (const tip of TIPS)
      fall(tip, true, (doll) => {
        doll.writePose(pose);
        for (const name of ['leftLowerLeg', 'rightLowerLeg'] as const) {
          const [x, y, z, w] = pose.rotation.subarray(indexOf(name) * 4) as unknown as number[];
          const folded = (2 * Math.atan2(x as number, w as number) * 180) / Math.PI;
          expect(folded).toBeGreaterThan(-25);
          expect(Math.hypot(y as number, z as number)).toBeLessThan(0.25);
        }
      });
  });

  it('comes to rest, in one piece', () => {
    for (const tip of TIPS)
      fall(tip, true, (doll, world, tick) => {
        if (tick < 179) return;
        const fastest = Math.max(
          ...[...doll.bodyOf].map((body) =>
            body < 0
              ? 0
              : Math.hypot(
                  world.bodies.velX[body] as number,
                  world.bodies.velY[body] as number,
                  world.bodies.velZ[body] as number,
                ),
          ),
        );
        expect(fastest, `tipped ${tip}`).toBeLessThan(1);
      });
  });
});

describe('a model', () => {
  const human = { ours: Int16Array.from(JOINTS, (_, j) => j) };

  it('goes as far as its file says, or as a person does where it is one, or anywhere', () => {
    const said = [{ joint: 1, kind: 'hinge', axis: [1, 0, 0], from: 0, to: 10 }] as const;
    const joints = SKELETON_JOINTS;
    const of = (one: Parameters<typeof limitsOfModel>[2], who: typeof human | null) =>
      limitsOfModel(joints, restOfRig(rig), one, who);
    expect(JOINTS.map((_, j) => of(said, human)?.has(j)).filter(Boolean)).toHaveLength(1);
    expect(of(undefined, human)?.has(indexOf('leftLowerLeg'))).toBe(true);
    expect(of(undefined, null)).toBeNull();
    /* One whose feet have no toes is a person still, and is kept to nothing rather than to half of it. */
    expect(
      of(undefined, { ours: human.ours.map((k) => (k === indexOf('leftToe') ? -1 : k)) }),
    ).toBeNull();
  });

  it('is told what it lets go of once, and takes it back', () => {
    const limits = bodyLimits(rig);
    const free = ['leftLowerLeg', 'tail'];
    keepBut(limits, 'hard', free);
    expect([limits.modeOf('leftLowerLeg'), limits.modeOf('head')]).toEqual(['off', 'hard']);
    keepBut(limits, 'soft', undefined);
    expect([limits.modeOf('leftLowerLeg'), limits.modeOf('head')]).toEqual(['soft', 'soft']);
  });
});
