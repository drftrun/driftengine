import { describe, expect, it } from 'vitest';

import { solveTwoBone } from '../ik.ts';
import type { Pose } from '../pose.ts';
import { Skeleton } from '../skeleton.ts';
import { DEG, JOINTS, PARTS, about, apart, copy, far, of, standing, turnOf } from './fixture.ts';
import type { Q, V } from './fixture.ts';
import { LIMBS } from './limbWeight.ts';
import { Momentum } from './momentum.ts';

const FEET = LIMBS.leftLeg | LIMBS.rightLeg;
const X: V = [1, 0, 0];
const made = () => {
  const skeleton = new Skeleton(JOINTS, new Float32Array(JOINTS.length * 16));
  return { skeleton, momentum: new Momentum(skeleton, PARTS) };
};
const about2 = (pose: Pose, name: string, degrees: number): Pose => {
  pose.rotation.set(about(X, degrees / DEG), of(name) * 4);
  return pose;
};
const angleOf = (pose: Pose, name: string): number => {
  const [x, , , w] = turnOf(pose, name);
  return 2 * Math.atan2(x, w) * DEG;
};
/** What is shown of poses that are told, so many a second; the skeleton is left as the last of them. */
function shows(told: (t: number) => Pose, seconds: number, holds = 0, rate = 60) {
  const { skeleton, momentum } = made();
  const all: Pose[] = [];
  const seen: ((name: string) => V)[] = [];
  for (let f = 0; f <= Math.round(seconds * rate); f += 1) {
    const pose = copy(told(f / rate));
    skeleton.applyPose(pose);
    momentum.step(pose, f === 0 ? 0 : 1 / rate, holds);
    skeleton.applyPose(pose);
    all.push(pose);
    const world = skeleton.world.slice();
    seen.push((name) => Array.from(world.subarray(of(name) * 16 + 12, of(name) * 16 + 15)) as V);
  }
  return { all, seen, momentum };
}
const leap = (values: readonly number[]): number =>
  Math.max(
    ...values.slice(2).map((v, i) => Math.abs(v - 2 * (values[i + 1] ?? 0) + (values[i] ?? 0))),
  );
/** A crouch with both feet where they were: hips lower by so much, and the legs folded for it. */
const crouched = (down: number): Pose => {
  const pose = standing();
  const long = Math.hypot(0.39, 0.05) + Math.hypot(0.39, 0.05);
  const bend = 2 * Math.acos(Math.min(1, (0.78 - down) / long));
  pose.translation[1] = 0.9 - down;
  for (const side of ['left', 'right']) {
    about2(pose, `${side}Thigh`, (-bend / 2) * DEG);
    about2(pose, `${side}Shin`, bend * DEG);
    about2(pose, `${side}Foot`, (-bend / 2) * DEG);
  }
  /* And back over their feet, so that those are where they were. */
  const skeleton = new Skeleton(JOINTS, new Float32Array(JOINTS.length * 16));
  const footOf = (one: Pose): V => {
    skeleton.applyPose(one);
    const o = of('leftFoot') * 16 + 12;
    return Array.from(skeleton.world.subarray(o, o + 3)) as V;
  };
  const [was, is] = [footOf(standing()), footOf(pose)];
  for (let c = 0; c < 3; c += 1)
    pose.translation[c] = (pose.translation[c] as number) + (was[c] as number) - (is[c] as number);
  return pose;
};

describe('every joint of a body has weight', () => {
  it('LEAVES WHAT IS SMOOTH BY ITSELF TO THE LAST BIT, at any rate, and counts nothing', () => {
    for (const rate of [15, 30, 60, 144]) {
      const told = (t: number): Pose =>
        about2(
          /* Fast from the first picture on, which is no leap: nobody saw it stand still. */
          about2(standing(), 'leftUpperArm', 100 * Math.sin(t * 11)),
          'spine',
          8 * Math.sin(t * 5),
        );
      const { all, momentum } = shows(told, 2, 0, rate);
      all.forEach((pose, f) => expect(pose.rotation).toEqual(copy(told(f / rate)).rotation));
      expect(momentum.caught).toBe(0);
    }
  });

  it('A LEAP BECOMES A MOVEMENT, and arrives, and is counted once with whose it was', () => {
    for (const rate of [30, 60, 144]) {
      const { all, momentum } = shows(
        (t) => about2(standing(), 'leftForearm', t < 0.5 ? 0 : -90),
        1.4,
        0,
        rate,
      );
      const angles = all.map((pose) => angleOf(pose, 'leftForearm'));
      const at = (t: number): number => angles[Math.round(t * rate)] as number;
      expect(momentum.caught).toBe(1);
      expect(momentum.who).toBe(of('leftForearm'));
      expect(Math.abs(at(0.5))).toBeLessThan(8);
      expect(at(0.9)).toBeLessThan(-84);
      expect(at(1.3)).toBeCloseTo(-90, 1);
      expect(Math.min(...angles)).toBeGreaterThan(-91);
      if (rate === 60) expect(leap(angles)).toBeLessThan(12);
    }
  });

  it('GOES ON AS IT WENT where the way it is told turns round in one picture', () => {
    /* Six degrees a picture, and then as fast the other way, from twenty-five degrees off. */
    const { all } = shows(
      (t) => about2(standing(), 'leftUpperArm', t < 0.5 ? t * 360 : 155 - (t - 0.5) * 360),
      1.2,
    );
    const angles = all.map((pose) => angleOf(pose, 'leftUpperArm'));
    expect((angles[30] as number) - (angles[29] as number)).toBeGreaterThan(4);
    expect(leap(angles)).toBeLessThan(7);
    expect(angles[60]).toBeCloseTo(155 - 180, 0);
  });

  it('A FOOT THAT STANDS DOES NOT MOVE for it, however the hips leap: down into a crouch, and up out of one', () => {
    for (const way of [1, -1]) {
      const { seen, momentum } = shows(
        (t) => (t < 0.4 === way > 0 ? standing() : crouched(0.3)),
        1.2,
        FEET,
      );
      expect(momentum.caught).toBeGreaterThan(0);
      const first = (seen[0] as (name: string) => V)('leftFoot');
      const heights = seen.map((at) => at('hips')[1]);
      for (const at of seen)
        for (const foot of ['leftFoot', 'rightFoot'] as const) {
          const told = foot === 'leftFoot' ? first : ([-first[0], first[1], first[2]] as V);
          expect(far(at(foot), told)).toBeLessThan(0.004);
        }
      /* And the hips came by and by. */
      expect(leap(heights)).toBeLessThan(0.05);
      expect(heights[70]).toBeCloseTo(way > 0 ? (crouched(0.3).translation[1] as number) : 0.9, 2);
    }
  });

  it('HIPS WAIT NO LONGER THAN A LEG IS LONG: a foot that is already far ahead is where it was sent, in every picture', () => {
    /* A lunge: hips down by a hand's length, and the left foot half a metre ahead. */
    const { skeleton } = made();
    const lunge = standing();
    lunge.translation[1] = 0.68;
    lunge.translation[2] = 0.15;
    skeleton.applyPose(lunge);
    const legs = (side: string) =>
      [of(`${side}Thigh`), of(`${side}Shin`), of(`${side}Foot`)] as const;
    for (const [side, z] of [
      ['left', 0.55],
      ['right', -0.1],
    ] as const) {
      const [root, mid, tip] = legs(side);
      const x = side === 'left' ? 0.11 : -0.11;
      solveTwoBone(skeleton, lunge, root, mid, tip, [x, 0.08, z], [x, 0.6, 2]);
      skeleton.applyPose(lunge);
    }
    const { seen } = shows((t) => (t < 0.3 ? standing() : lunge), 1, FEET);
    for (const at of seen.slice(18))
      expect(far(at('leftFoot'), [0.11, 0.08, 0.55])).toBeLessThan(0.004);
    expect(seen[59]?.('hips')[1]).toBeCloseTo(0.68, 2);
  });

  it('A HAND THAT HAS HOLD OF SOMETHING STAYS ON IT while the back comes after', () => {
    const told = (t: number): Pose => about2(standing(), 'spine', t < 0.4 ? 0 : 35);
    const { seen } = shows(told, 1, LIMBS.rightArm);
    const { skeleton } = made();
    seen.forEach((at, f) => {
      skeleton.applyPose(told(f / 60));
      const o = of('rightHand') * 16 + 12;
      expect(far(at('rightHand'), Array.from(skeleton.world.subarray(o, o + 3)) as V)).toBeLessThan(
        0.003,
      );
    });
    const left = seen.map((at) => at('leftHand')[2]);
    expect(leap(left)).toBeLessThan(0.06);
  });

  it('STANDS STILL WHILE NO TIME GOES BY, and remembers nothing of another place', () => {
    const { skeleton, momentum } = made();
    const tell = (degrees: number, dt: number): number => {
      const pose = about2(standing(), 'head', degrees);
      skeleton.applyPose(pose);
      momentum.step(pose, dt);
      return angleOf(pose, 'head');
    };
    for (let f = 0; f < 5; f += 1) tell(0, 1 / 60);
    tell(40, 1 / 60);
    const here = tell(40, 1 / 60);
    expect(here).toBeGreaterThan(0.1);
    expect(here).toBeLessThan(20);
    expect(tell(40, 0)).toBeCloseTo(here, 4);
    expect(tell(40, 0)).toBeCloseTo(here, 4);
    momentum.forget();
    expect(tell(-30, 1 / 60)).toBeCloseTo(-30, 4);
  });

  it('IS THERE IN THE SAME TIME HOWEVER FAR IT HAS TO GO, and is not taken for a leap again on its way', () => {
    for (const degrees of [30, 90, 170]) {
      const { all, momentum } = shows(
        (t) => about2(standing(), 'leftUpperArm', t < 0.3 ? 0 : -degrees),
        1.2,
      );
      expect(momentum.caught).toBe(1);
      const last = turnOf(all[all.length - 1] as Pose, 'leftUpperArm');
      expect(apart(last, about(X, -degrees / DEG) as Q)).toBeLessThan(0.3);
    }
  });
});
