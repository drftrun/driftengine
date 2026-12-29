/** Somebody who stands at ease: on one leg, and after a while on the other. */
import { describe, expect, it } from 'vitest';

import type { Pose } from '../pose.ts';
import { EasyStance } from './easyStance.ts';
import type { EaseNow } from './easyStance.ts';
import {
  DEG,
  FRAME,
  JOINTS,
  PARTS,
  about,
  apart,
  at,
  copy,
  far,
  of,
  seenAt,
  standing,
  turned,
} from './fixture.ts';
import type { Q, V } from './fixture.ts';
import { standIn, turns } from './standing.ts';

const HERE = at(0, 0, 0);
const NOW: EaseNow = { amount: 1, pace: 1 };

/** Somebody kept for so many seconds: each picture of them, over a pose that is made again for each. */
function kept(
  seconds: number,
  { pose = standing, now = () => NOW, seed = 1 } = {} as {
    pose?: (t: number) => Pose;
    now?: (t: number) => EaseNow;
    seed?: number;
  },
): Pose[] {
  const ease = new EasyStance(JOINTS, PARTS, standing(), { seed });
  return Array.from({ length: Math.round(seconds / FRAME) }, (_, f) => {
    const one = copy(pose(f * FRAME));
    ease.step(one, FRAME, now(f * FRAME));
    return one;
  });
}
/** How a joint is turned in the body, and not in the one above it. */
const turnIn = (pose: Pose, name: string): Q => {
  standIn(JOINTS, pose);
  return Array.from(turns.subarray(of(name) * 4, of(name) * 4 + 4)) as Q;
};
const middle = (a: V, b: V, by: number): number => a[0] * (1 - by) + b[0] * by;
/**
 * How much of a body's weight is on its left foot: where its middle is between the two, by what each part of anybody weighs. Told anew
 * here, and rounder, so that it does not only say what the code says.
 */
function onLeft(pose: Pose): number {
  const p = (name: string): V => seenAt(pose, HERE, name);
  let x = 0.5 * middle(p('hips'), p('neck'), 0.5) + 0.08 * p('head')[0];
  for (const side of ['left', 'right'] as const) {
    x += 0.05 * p(`${side}Forearm`)[0];
    x += 0.1 * middle(p(`${side}Thigh`), p(`${side}Shin`), 0.43);
    x += 0.06 * middle(p(`${side}Shin`), p(`${side}Foot`), 0.6);
  }
  const [left, right] = [p('leftFoot')[0], p('rightFoot')[0]];
  return (x - right) / (left - right);
}
/** How far the left of a part is up, in degrees. */
const leftUp = (pose: Pose, left: string, right: string): number => {
  const [a, b] = [seenAt(pose, HERE, left), seenAt(pose, HERE, right)];
  return Math.asin((a[1] - b[1]) / far(a, b)) * DEG;
};
const isAsItWas = (pose: Pose, was = standing()): boolean =>
  pose.rotation.every((x, i) => x === was.rotation[i]) &&
  pose.translation.every((x, i) => x === was.translation[i]);

describe('somebody who stands at ease', () => {
  it('HAS THEIR WEIGHT ON ONE LEG, with that hip up, its shoulder down and their head level', () => {
    for (const seed of [1, 2, 3, 4, 5, 6]) {
      const pose = kept(2, { seed }).at(-1) as Pose;
      const side = onLeft(pose) > 0.5 ? 1 : -1;
      const on = 0.5 + (onLeft(pose) - 0.5) * side;
      expect(on, `seed ${seed}`).toBeGreaterThan(0.58);
      expect(on, `seed ${seed}`).toBeLessThan(0.88);
      expect(leftUp(pose, 'leftThigh', 'rightThigh') * side).toBeGreaterThan(4);
      expect(leftUp(pose, 'leftUpperArm', 'rightUpperArm') * side).toBeLessThan(-2);
      expect(apart(turnIn(pose, 'head'), turnIn(standing(), 'head'))).toBeLessThan(1.5);
    }
  });

  it('HAS ITS FEET FLAT WHERE THEY WERE, on bones as long as they were', () => {
    for (const pose of kept(20))
      for (const side of ['left', 'right']) {
        for (const one of ['Toe', 'Foot'])
          expect(
            far(seenAt(pose, HERE, side + one), seenAt(standing(), HERE, side + one)),
          ).toBeLessThan(1e-3);
        expect(apart(turnIn(pose, `${side}Foot`), turnIn(standing(), `${side}Foot`))).toBeLessThan(
          0.2,
        );
      }
  });

  it('GOES OVER TO THE OTHER LEG AFTER A WHILE, in its own time and never all at once', () => {
    const all = kept(180);
    const on = all.map(onLeft);
    const overs: number[] = [];
    let [leg, from] = [Math.sign((on[0] as number) - 0.5), 0];
    on.forEach((x, f) => {
      if ((x - 0.5) * leg > 0.08) from = f;
      if ((x - 0.5) * leg > -0.08) return;
      overs.push((f - from) * FRAME);
      [leg, from] = [-leg, f];
    });
    /* Every six seconds or so, for three minutes. */
    expect(overs.length).toBeGreaterThan(12);
    expect(overs.length).toBeLessThan(50);
    expect(Math.min(...overs)).toBeGreaterThan(0.3);
    expect(Math.max(...overs)).toBeLessThan(2);
    const went = all.map((pose) => seenAt(pose, HERE, 'hips'));
    for (let f = 2; f < went.length; f += 1) {
      const [a, b, c] = [went[f - 2], went[f - 1], went[f]] as [V, V, V];
      /* No faster than a fifth of a metre a second: more, and somebody who waits sways. */
      expect(far(b, c)).toBeLessThan(0.2 * FRAME);
      expect(Math.hypot(c[0] - 2 * b[0] + a[0], c[1] - 2 * b[1] + a[1])).toBeLessThan(8e-4);
    }
  });

  it('goes over sooner where it is told to', () => {
    const crossings = (pace: number): number => {
      const on = kept(120, { now: () => ({ amount: 1, pace }) }).map((x) => onLeft(x) > 0.5);
      return on.filter((x, f) => f > 0 && x !== on[f - 1]).length;
    };
    expect(crossings(3)).toBeGreaterThan(crossings(1) * 1.7);
  });

  it('IS NOT SENT FARTHER WHERE THE POSE IS ON ONE LEG ALREADY, and begins on that one', () => {
    for (const seed of [1, 2, 3, 4]) {
      const leaning = kept(2, { seed }).at(-1) as Pose;
      for (const again of [5, 6, 7]) {
        const now = kept(1.5, { seed: again, pose: () => leaning }).at(-1) as Pose;
        expect(Math.abs(onLeft(now) - onLeft(leaning))).toBeLessThan(0.05);
        expect(far(seenAt(now, HERE, 'hips'), seenAt(leaning, HERE, 'hips'))).toBeLessThan(0.02);
      }
    }
  });

  it('TAKES A HAND THAT LIES ON A HIP ALONG WITH IT, and lets the elbow give', () => {
    const akimbo = standing();
    /* The left one on the hip itself, and the right one at the waist over it. */
    for (const [side, up, fore] of [
      ['left', 0.45, -1.3],
      ['right', -0.55, 1.75],
    ] as const) {
      turned(akimbo, `${side}UpperArm`, about([0, 0, 1], up));
      turned(akimbo, `${side}Forearm`, about([0, 0, 1], fore));
    }
    const held = (pose: Pose, side: string): V => {
      const [hand, hips] = [seenAt(pose, HERE, `${side}Hand`), seenAt(pose, HERE, 'hips')];
      const [x, y, z, w] = turnIn(pose, 'hips');
      const d = [hand[0] - hips[0], hand[1] - hips[1], hand[2] - hips[2]] as V;
      /* As the pelvis has it, however that is turned. */
      const t = [
        2 * (-y * d[2] + z * d[1]),
        2 * (-z * d[0] + x * d[2]),
        2 * (-x * d[1] + y * d[0]),
      ] as V;
      return [
        d[0] + w * t[0] + (-y * t[2] + z * t[1]),
        d[1] + w * t[1] + (-z * t[0] + x * t[2]),
        d[2] + w * t[2] + (-x * t[1] + y * t[0]),
      ];
    };
    for (const side of ['left', 'right']) {
      const at = held(akimbo, side);
      expect(Math.abs(at[0])).toBeLessThan(0.24);
      expect(Math.abs(at[1])).toBeLessThan(0.2);
      for (const pose of kept(20, { pose: () => akimbo }))
        expect(far(held(pose, side), at)).toBeLessThan(0.006);
    }
  });

  it('LEAVES A HAND THAT HANGS BESIDE THE HIP THAT COMES OUT, and not in it', () => {
    const beside = (pose: Pose, side: string): number =>
      Math.abs(seenAt(pose, HERE, `${side}Hand`)[0] - seenAt(pose, HERE, `${side}Thigh`)[0]);
    for (const pose of kept(20))
      for (const side of ['left', 'right'])
        expect(beside(pose, side)).toBeGreaterThan(beside(standing(), side) - 0.03);
  });

  it('nor one that hangs beside the thigh that swings out under them as the hips go over to the other leg', () => {
    /* How far a hand is out from the thigh beside it, at its own height, over so many seconds. */
    const beside = (pose: Pose, side: 'left' | 'right'): number => {
      const [hand, hip, knee] = [`${side}Hand`, `${side}Thigh`, `${side}Shin`].map((name) =>
        seenAt(pose, HERE, name),
      ) as [V, V, V];
      const thigh = middle(hip, knee, (hip[1] - hand[1]) / (hip[1] - knee[1]));
      return (hand[0] - thigh) * (side === 'left' ? 1 : -1);
    };
    /* Hung lower than the fixture has them, as arms are: half of the way down a thigh. */
    const low = (): Pose => {
      const pose = standing();
      for (const side of ['left', 'right'] as const) {
        const o = of(`${side}Forearm`) * 3 + 1;
        pose.translation[o] = (pose.translation[o] as number) - 0.2;
      }
      return pose;
    };
    for (const side of ['left', 'right'] as const) {
      const was = beside(low(), side);
      const least = Math.min(...kept(25, { pose: low }).map((pose) => beside(pose, side)));
      expect(least, side).toBeGreaterThan(was - 0.008);
    }
  });

  it('DOES NOTHING TO WHO HAS NO TWO FEET TO STAND ON: one up, together, or on their way', () => {
    const up = turned(standing(), 'leftThigh', about([1, 0, 0], -0.9));
    const walks = (t: number): Pose => {
      const by = 0.5 * Math.sin(t * 6);
      return turned(
        turned(standing(), 'leftThigh', about([1, 0, 0], by)),
        'rightThigh',
        about([1, 0, 0], -by),
      );
    };
    const together = standing();
    for (const [side, s] of [
      ['left', 1],
      ['right', -1],
    ] as const)
      together.translation[of(`${side}Thigh`) * 3] = 0.02 * s;
    for (const pose of kept(2, { pose: () => up })) expect(isAsItWas(pose, up)).toBe(true);
    for (const pose of kept(2, { pose: () => together }))
      expect(isAsItWas(pose, together)).toBe(true);
    kept(3, { pose: walks }).forEach((pose, f) =>
      expect(far(seenAt(pose, HERE, 'hips'), [0, 0.9, 0])).toBeLessThan(f < 30 ? 0.2 : 0.004),
    );
  });

  it('sits, kneels and crouches as it is told', () => {
    const low = standing();
    low.translation[1] = 0.55;
    for (const side of ['left', 'right']) {
      turned(low, `${side}Thigh`, about([1, 0, 0], -1.1));
      turned(low, `${side}Shin`, about([1, 0, 0], 2));
      turned(low, `${side}Foot`, about([1, 0, 0], -0.9));
    }
    for (const pose of kept(2, { pose: () => low })) expect(isAsItWas(pose, low)).toBe(true);
  });

  it('IS THE POSE TO THE LAST BIT WHERE NONE OF IT IS ASKED FOR, and comes home to it', () => {
    for (const pose of kept(1, { now: () => ({ amount: 0, pace: 1 }) }))
      expect(isAsItWas(pose)).toBe(true);
    const all = kept(6, { now: (t) => ({ amount: t < 2 ? 1 : 0, pace: 1 }) });
    expect(isAsItWas(all.at(-1) as Pose)).toBe(true);
    for (let f = 1; f < all.length; f += 1)
      expect(
        far(seenAt(all[f] as Pose, HERE, 'hips'), seenAt(all[f - 1] as Pose, HERE, 'hips')),
      ).toBeLessThan(0.012);
  });

  it('stands the same way whichever way its pose faces', () => {
    const face = (by: number): Pose => turned(standing(), 'hips', about([0, 1, 0], by));
    const [ahead, aside] = [0, 1.2].map((by) => kept(2, { pose: () => face(by) }).at(-1)) as [
      Pose,
      Pose,
    ];
    const height = (pose: Pose): number => seenAt(pose, HERE, 'hips')[1];
    const out = (pose: Pose): number => {
      const [x, , z] = seenAt(pose, HERE, 'hips');
      return Math.hypot(x, z);
    };
    expect(height(aside)).toBeCloseTo(height(ahead), 3);
    expect(out(aside)).toBeCloseTo(out(ahead), 3);
  });
});
