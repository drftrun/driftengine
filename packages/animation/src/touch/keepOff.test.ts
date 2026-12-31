/** Two bodies in one place: a limb that is kept off somebody else, and how deep one trunk is in another. */
import { describe, expect, it } from 'vitest';

import { solveTwoBone } from '../ik.ts';
import type { Pose } from '../pose.ts';
import type { Skeleton } from '../skeleton.ts';
import { LIMITS, at, posed, somebody } from './fixture.ts';

/** Somebody at the origin who looks along +z, and another so far ahead who looks back at them. */
function two(ahead: number) {
  const [mine, theirs] = [somebody(), somebody()];
  theirs.skeleton.applyPose(posed({}));
  const of = {
    touch: theirs.touch,
    model: [-1, 0, 0, 0, 0, 1, 0, 0, 0, 0, -1, 0, 0, 0, ahead, 1],
    mine: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1],
  };
  return { mine, theirs, of };
}
/** A blow straight ahead at the height of a chest, that is out all the way at 1, with nobody there; as an arm can do it. */
function blow(skeleton: Skeleton, out: number): Pose {
  const pose = posed({ upperArm: [[1, 0, 0], -30] });
  solveTwoBone(
    skeleton,
    pose,
    at('upperArm'),
    at('forearm'),
    at('hand'),
    [0.12 - 0.07 * out, 1.3, 0.12 + 0.37 * out],
    [0.9, 0.9, 0],
    { limits: LIMITS },
  );
  return pose;
}

describe('a limb that is kept off somebody else', () => {
  it('STOPS AT WHOM IT HITS, on the side it came from, though it is animated through them and out behind', () => {
    const { mine, of } = two(0.43);
    const { touch, skeleton } = mine;
    /* Where their front is and their middle. */
    const [front, middle] = [0.43 - 0.12, 0.43];
    let [through, deepest, moved] = [0, 0, 0];
    const last: number[] = [];
    for (let f = 0; f <= 70; f += 1) {
      const out = f <= 6 ? f / 6 : f <= 24 ? 1 : Math.max(0, 1 - (f - 24) / 10);
      const raw = blow(skeleton, out);
      skeleton.applyPose(raw);
      through = Math.max(through, skeleton.world[at('hand') * 16 + 14] as number);
      const pose = blow(skeleton, out);
      if (touch.keepOff(pose, of)) moved += 1;
      const z = skeleton.world[at('hand') * 16 + 14] as number;
      expect(z, `frame ${f}`).toBeLessThan(middle);
      deepest = Math.max(deepest, z);
      if (f === 70) last.push(...pose.rotation.map((x, k) => Math.abs(x - (raw.rotation[k] ?? 0))));
    }
    /* As it is animated its hand is behind them. */
    expect(through).toBeGreaterThan(middle + 0.05);
    /* Kept off them the hand's joint is before their front, by no more than a hand is long: it hits them. */
    expect(deepest).toBeLessThan(front + 0.01);
    expect(deepest).toBeGreaterThan(front - 0.16);
    expect(moved).toBeGreaterThan(15);
    /* And once it is home it is just as it was animated. */
    expect(Math.max(...last)).toBe(0);
  });

  it('IS LET GO OF AS AN ARM GOES, and not in one picture, where whoever was in its way is gone', () => {
    for (const rate of [30, 60, 120]) {
      const { mine, of } = two(0.34);
      let last: number[] | null = null;
      let most = 0;
      let went = 0;
      for (let k = 0; k < rate; k += 1) {
        /* A fist that is out all the while, and somebody who steps back from it half way through. */
        const pose = blow(mine.skeleton, Math.min(1, (k / rate) * 5));
        const there =
          k < rate / 2 ? of : { ...of, model: of.model.map((v, i) => (i === 14 ? 3 : v)) };
        mine.touch.keepOff(pose, there, undefined, 1 / rate);
        mine.skeleton.applyPose(pose);
        const now = [...mine.skeleton.world.subarray(at('hand') * 16 + 12, at('hand') * 16 + 15)];
        if (last !== null && k >= rate / 2) {
          const by = Math.hypot(...now.map((x, c) => x - last![c]!));
          most = Math.max(most, by * rate);
          went += by;
        }
        last = now;
      }
      expect(went, `${rate}`).toBeGreaterThan(0.08);
      /* In metres a second: no faster than a fist goes. */
      expect(most, `${rate}`).toBeLessThan(11);
    }
  });

  it('WHAT WAS FORGOTTEN SAYS NOTHING ANY MORE: gone over again it comes out as it did, to the last bit', () => {
    const { mine, of } = two(0.36);
    /* An arm that is in them from its first picture on, and is somewhere else as it ends. */
    const goes = (): number[] => {
      const all: number[] = [];
      for (let f = 0; f < 30; f += 1) {
        const pose = blow(mine.skeleton, f < 15 ? 0.8 + f / 75 : 1 - (f - 15) / 20);
        mine.touch.keepOff(pose, of);
        all.push(...pose.rotation);
      }
      return all;
    };
    const first = goes();
    mine.touch.forget();
    expect(goes()).toEqual(first);
  });

  it('leaves whoever touches nobody as they are, to the last bit', () => {
    const { mine, of } = two(1.5);
    const pose = blow(mine.skeleton, 1);
    const was = pose.rotation.slice();
    expect(mine.touch.keepOff(pose, of)).toBe(false);
    expect(pose.rotation).toEqual(was);
  });
});

describe('a trunk in a trunk', () => {
  it('SAYS HOW DEEP, and that two who stand apart are not', () => {
    /* Each is 0.12 from its middle to its front, so at 0.2 apart they are 0.04 in each other. */
    for (const [ahead, deep] of [
      [0.2, 0.04],
      [0.18, 0.06],
    ] as const) {
      const { mine, of } = two(ahead);
      mine.skeleton.applyPose(posed({}));
      expect(mine.touch.overlaps(of)).toBeCloseTo(deep, 2);
    }
    const { mine, of } = two(0.6);
    mine.skeleton.applyPose(posed({}));
    expect(mine.touch.overlaps(of)).toBeLessThan(0);
  });
});
