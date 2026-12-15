/** A person made from numbers: what stands on the ground, what is skinned to what, and what every motion promises. */
import { createPose } from '@driftengine/animation';
import { describe, expect, it } from 'vitest';

import { COMPONENTS } from '../project/componentTable.ts';
import { defaultsOf } from '../project/fields.ts';
import { figureOf } from './figure.ts';
import { ORDINARY } from './look.ts';
import { MOTIONS, sampleMotion } from './motions.ts';
import { CHANNELS, applyRow, createPlaced, mirrored, rowOf } from './posture.ts';
import { JOINTS, indexOf, makeRig } from './rig.ts';
import type { JointName, Rig } from './rig.ts';

const rig = makeRig({ height: 1.8, shoulders: 1, hips: 1, legs: 1, arms: 1, head: 1 });
const posed = (row: Float32Array, body: Rig = rig) => {
  const placed = createPlaced(createPose(JOINTS.length));
  applyRow(body, row, placed);
  const of = (name: JointName): [number, number, number] =>
    [0, 1, 2].map((k) => placed.at[indexOf(name) * 3 + k] as number) as [number, number, number];
  return { placed, of };
};

describe('a posture', () => {
  it('SITS WITH A HAND ON EACH THIGH, its fingers forward, and never one into the other', () => {
    const row = new Float32Array(CHANNELS);
    let [wrists, fingers] = [Infinity, Infinity];
    for (let t = 0; t < 4; t += 0.25) {
      const { of } = posed(sampleMotion(MOTIONS.sit, t, row));
      /* A hand goes on past its wrist the way its forearm points, about twelve centimetres to the ends of its fingers. */
      const tip = (elbow: number[], wrist: number[]): number[] => {
        const d = [0, 1, 2].map((k) => (wrist[k] as number) - (elbow[k] as number));
        const length = Math.hypot(d[0] as number, d[1] as number, d[2] as number);
        return [0, 1, 2].map((k) => (wrist[k] as number) + ((d[k] as number) / length) * 0.12);
      };
      const [left, right] = [of('leftHand'), of('rightHand')];
      const [l, r] = [tip(of('leftLowerArm'), left), tip(of('rightLowerArm'), right)];
      wrists = Math.min(
        wrists,
        Math.hypot(left[0] - right[0], left[1] - right[1], left[2] - right[2]),
      );
      fingers = Math.min(
        fingers,
        Math.hypot(
          (l[0] as number) - (r[0] as number),
          (l[1] as number) - (r[1] as number),
          (l[2] as number) - (r[2] as number),
        ),
      );
    }
    /* On two thighs a hip's width apart, about a quarter of a metre, at the wrists and at the fingers alike. */
    expect(wrists).toBeGreaterThan(0.24);
    expect(fingers).toBeGreaterThan(0.24);
  });

  it('HANGS THE ARMS DOWN WHEN NOTHING IS SAID, though they were built half raised', () => {
    const { of } = posed(rowOf({}));
    const [shoulder, wrist] = [of('leftUpperArm'), of('leftHand')];
    expect(wrist[0]).toBeCloseTo(shoulder[0], 3);
    expect(wrist[1]).toBeLessThan(shoulder[1] - 0.5);
    expect(of('leftHand')[0]).toBeCloseTo(-of('rightHand')[0], 5);
  });

  it('says forward, out and bent the way a person would, on both sides', () => {
    const { of } = posed(rowOf({ lArm: 90, rArmOut: 90, lLeg: 60, lKnee: 60, lUp: 1 }));
    expect(of('leftHand')[2]).toBeGreaterThan(0.45);
    expect(of('rightHand')[0]).toBeLessThan(-0.6);
    expect(of('leftFoot')[2]).toBeGreaterThan(0.3);
    const elbow = posed(rowOf({ rElbow: 90 }));
    expect(elbow.of('rightHand')[2]).toBeGreaterThan(0.2);
  });

  it('PUTS BOTH FEET ON THE GROUND, whatever the legs do, but for one that is up', () => {
    const sole = rig.foot.sole;
    for (const name of ['guard', 'cross', 'uppercut', 'low', 'step', 'hurtMid'] as const) {
      const row = new Float32Array(CHANNELS);
      for (const t of [0, 0.1, 0.25]) {
        const { of } = posed(sampleMotion(MOTIONS[name], t, row));
        for (const foot of ['leftFoot', 'rightFoot'] as const) {
          /* A heel may be up with its toes on the ground, so the ankle is somewhere from its own height to a foot above it. */
          expect(of(foot)[1], `${name} at ${t}: ${foot}`).toBeGreaterThan(sole * 0.5);
          expect(of(foot)[1], `${name} at ${t}: ${foot}`).toBeLessThan(sole + 0.14);
        }
      }
    }
    const kick = posed(
      sampleMotion(MOTIONS.frontKick, MOTIONS.frontKick.hit, new Float32Array(CHANNELS)),
    );
    expect(kick.of('rightFoot')[1]).toBeGreaterThan(0.9);
    expect(kick.of('leftFoot')[1]).toBeLessThan(0.2);
  });

  it('is its own mirror twice over', () => {
    const row = sampleMotion(MOTIONS.hook, 0.2, new Float32Array(CHANNELS));
    expect([...mirrored(mirrored(row))]).toEqual([...row]);
    expect(posed(mirrored(row)).of('rightHand')[0]).toBeCloseTo(-posed(row).of('leftHand')[0], 5);
  });
});

describe('the motions', () => {
  it('EVERY ONE IS IN ORDER, LANDS INSIDE ITSELF AND NEVER TEARS A JOINT', () => {
    const row = new Float32Array(CHANNELS);
    for (const [name, one] of Object.entries(MOTIONS)) {
      expect(
        [...one.at].sort((a, b) => a - b),
        name,
      ).toEqual([...one.at]);
      expect(one.hit, name).toBeLessThan(one.seconds);
      for (let t = 0; t <= one.seconds; t += one.seconds / 12) {
        const { placed } = posed(sampleMotion(one, t, row));
        expect(placed.at.every(Number.isFinite), `${name} at ${t}`).toBe(true);
        expect(placed.pose.rotation.every(Number.isFinite), `${name} at ${t}`).toBe(true);
      }
    }
  });

  it('a walk ends where it began, and a blow is at its furthest when it lands', () => {
    const [a, b] = [new Float32Array(CHANNELS), new Float32Array(CHANNELS)];
    sampleMotion(MOTIONS.walk, 0, a);
    sampleMotion(MOTIONS.walk, MOTIONS.walk.seconds, b);
    expect([...a]).toEqual([...b]);
    const reach = (t: number): number =>
      posed(sampleMotion(MOTIONS.cross, t, a)).of('rightHand')[2];
    const { hit, seconds } = MOTIONS.cross;
    expect(reach(hit)).toBeGreaterThan(reach(0) + 0.25);
    expect(reach(hit)).toBeGreaterThan(reach(seconds) + 0.25);
  });
});

describe('a fight', () => {
  /** What each of them hits with. */
  const BLOWS = {
    jab: 'leftHand',
    cross: 'rightHand',
    hook: 'leftHand',
    uppercut: 'rightHand',
    body: 'rightHand',
    hammer: 'rightHand',
    elbow: 'rightLowerArm',
    lowKick: 'rightFoot',
    frontKick: 'rightFoot',
    roundKick: 'rightFoot',
    sideKick: 'leftFoot',
    spinKick: 'rightFoot',
    sweep: 'rightFoot',
    knee: 'rightLowerLeg',
    flyingKick: 'leftFoot',
  } as const satisfies Partial<Record<keyof typeof MOTIONS, JointName>>;

  it('EVERY BLOW LANDS IN FRONT OF WHOEVER THROWS IT, though they stand side on and turn as they hit', () => {
    const row = new Float32Array(CHANNELS);
    for (const [name, end] of Object.entries(BLOWS) as [keyof typeof BLOWS, JointName][]) {
      const { of } = posed(sampleMotion(MOTIONS[name], MOTIONS[name].hit, row));
      const [x, , z] = of(end).map((one, k) => one - (of('hips')[k] as number)) as [
        number,
        number,
        number,
      ];
      expect(z, `${name} goes out`).toBeGreaterThan(0.35);
      expect(Math.abs(x), `${name} goes straight`).toBeLessThan(0.2);
    }
  });

  it('both hands are up by the chin while they wait, and neither of them is still', () => {
    const row = new Float32Array(CHANNELS);
    const heights = [0, 0.25, 0.5, 0.75].map((part) => {
      const { of } = posed(sampleMotion(MOTIONS.guard, part * MOTIONS.guard.seconds, row));
      for (const hand of ['leftHand', 'rightHand'] as const) {
        expect(of(hand)[1], hand).toBeGreaterThan(of('chest')[1] + 0.1);
        expect(of(hand)[2], hand).toBeGreaterThan(of('head')[2]);
      }
      return [of('leftHand')[1], of('rightHand')[1]];
    });
    for (const side of [0, 1])
      expect(
        Math.max(...heights.map((one) => one[side] as number)) -
          Math.min(...heights.map((one) => one[side] as number)),
      ).toBeGreaterThan(0.03);
  });
});

describe('a body', () => {
  it('EACH LEG HAS CLOTH OF ITS OWN: nothing below the crotch follows both', () => {
    for (const bottoms of ['trousers', 'loose', 'shorts'] as const) {
      const { mesh, rig: made } = figureOf({ ...ORDINARY, bottoms });
      const hip = made.at[indexOf('leftUpperLeg')]?.[1] as number;
      const [joints, weights] = [mesh.joints as Float32Array, mesh.weights as Float32Array];
      const of = (i: number, name: RegExp): number =>
        [0, 1, 2, 3].reduce(
          (sum, k) =>
            name.test(JOINTS[joints[i * 4 + k] as number] as string)
              ? sum + (weights[i * 4 + k] as number)
              : sum,
          0,
        );
      let torn = 0;
      for (let i = 0; i < mesh.positions.length / 3; i += 1) {
        if ((mesh.positions[i * 3 + 1] as number) > hip - 0.15 * made.unit) continue;
        if (Math.min(of(i, /^left.*(Leg|Foot)/), of(i, /^right.*(Leg|Foot)/)) > 0.05) torn += 1;
      }
      expect(torn, bottoms).toBe(0);
    }
  });

  it('IS AS TALL AS IT WAS ASKED TO BE, STANDS ON THE GROUND, AND EVERY POINT OF IT IS CARRIED WHOLE', () => {
    for (const height of [1.1, 1.75, 2.2]) {
      const { mesh } = figureOf({ ...ORDINARY, height, hair: 'none' });
      const ys = mesh.positions.filter((_, i) => i % 3 === 1);
      expect(Math.min(...ys)).toBeGreaterThan(-0.005);
      expect(Math.max(...ys)).toBeGreaterThan(height * 0.96);
      expect(Math.max(...ys)).toBeLessThan(height * 1.05);
      const weights = mesh.weights as Float32Array;
      for (let i = 0; i < weights.length; i += 4 * 97)
        expect(
          (weights[i] as number) +
            (weights[i + 1] as number) +
            (weights[i + 2] as number) +
            (weights[i + 3] as number),
        ).toBeCloseTo(1, 4);
      expect(Math.max(...(mesh.joints as Float32Array))).toBeLessThan(JOINTS.length);
      expect(mesh.indices.every((one) => one * 3 < mesh.positions.length)).toBe(true);
    }
  });

  it('LOOKS LIKE WHAT THE TABLE SAYS WHEN NOTHING IS SET', () => {
    const kind = COMPONENTS.find((one) => one.type === 'person');
    const defaults = kind === undefined ? {} : defaultsOf(kind);
    for (const [name, value] of Object.entries(ORDINARY)) expect(defaults[name], name).toBe(value);
  });
});
