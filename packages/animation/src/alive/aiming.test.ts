import { describe, expect, it } from 'vitest';

import type { Pose } from '../pose.ts';
import { Skeleton } from '../skeleton.ts';
import { Aiming } from './aiming.ts';
import { ArmReach } from './armReach.ts';
import {
  DEG,
  FRAME,
  JOINTS,
  PARTS,
  about,
  at,
  far,
  of,
  seenAt,
  standing,
  turned,
} from './fixture.ts';
import type { V } from './fixture.ts';
import { standIn, turnInto, turns } from './standing.ts';

const looks = (pose: Pose, name: string): V => {
  standIn(JOINTS, pose);
  const out = new Float64Array(3);
  turnInto(out, 0, turns, of(name) * 4, 0, 0, 1);
  return [...out] as V;
};
const angle = (a: V, b: readonly number[]): number =>
  Math.acos(Math.min(1, a.reduce((s, x, c) => s + x * b[c]!, 0) / Math.hypot(...b))) * DEG;
const M = at(0, 0, 0);
/** Somebody who runs: their hips go round and over and their chest with them. */
const running = (k: number): Pose =>
  turned(
    turned(standing(), 'hips', about([0, 1, 0], 0.35 * Math.sin(k / 5))),
    'spine',
    about([1, 0, 0], 0.25 + 0.1 * Math.sin(k / 2.5)),
  );
const after = (
  one: Aiming,
  along: V,
  seconds: number,
  m = M,
  pose: (k: number) => Pose = standing,
): Pose => {
  let shown = standing();
  for (let k = 0; k < seconds * 60; k += 1) one.step((shown = pose(k)), m, FRAME, { along, up: 1 });
  return shown;
};

describe('somebody who aims', () => {
  it('TURNS THEIR TRUNK AND THEIR HEAD TO IT, as far as each goes, and has what they hold before them along it', () => {
    for (const along of [
      [0, 0, 1],
      [0.7, 0.2, 0.7],
      [-0.5, -0.5, 0.7],
    ] as V[]) {
      const one = new Aiming(JOINTS, PARTS, standing());
      const pose = after(one, along, 1);
      expect(angle(looks(pose, 'head'), along), `${along}`).toBeLessThan(12);
      const way = new Float64Array(3);
      turnInto(way, 0, one.frame, 3, 0, 0, 1);
      expect(angle([...way] as V, along)).toBeLessThan(0.5);
      /* Between the shoulders, which is what a stance is told from. */
      const [l, r] = [seenAt(pose, M, 'leftUpperArm'), seenAt(pose, M, 'rightUpperArm')];
      expect(
        far([...one.frame.slice(0, 3)] as V, l.map((x, c) => (x + r[c]!) / 2) as V),
      ).toBeLessThan(0.01);
    }
    /* What is behind them is for their feet to turn to. */
    const back = after(new Aiming(JOINTS, PARTS, standing()), [0.1, 0, -1], 1);
    expect(angle(looks(back, 'chest'), [0, 0, 1])).toBeLessThan(80);
  });

  it('HOLDS IT STEADY OVER A RUN, and lets some of the run be seen', () => {
    const one = new Aiming(JOINTS, PARTS, standing());
    after(one, [0, 0, 1], 0.5, M, running);
    let [most, plain, moves] = [0, 0, 0];
    let was: V | null = null;
    for (let k = 30; k < 90; k += 1) {
      const pose = running(k);
      plain = Math.max(plain, angle(looks(pose, 'chest'), [0, 0, 1]));
      one.step(pose, M, FRAME, { along: [0, 0, 1], up: 1 });
      const chest = looks(pose, 'chest');
      most = Math.max(most, angle(chest, [0, 0, 1]));
      if (was !== null) moves += angle(chest, was);
      was = chest;
    }
    expect(most).toBeLessThan(plain * 0.6);
    expect(moves).toBeGreaterThan(5);
  });

  it('IS KICKED BY WHAT THEY FIRE, up and back into the shoulder, and has it down again, the same at any rate', () => {
    const seen = [30, 120].map((rate) => {
      const one = new Aiming(JOINTS, PARTS, standing());
      after(one, [0, 0, 1], 1);
      one.kick({ up: 6, back: 0.05 });
      const at: number[][] = [];
      for (let k = 0; k < rate; k += 1) {
        one.step(standing(), M, 1 / rate, { along: [0, 0, 1], up: 1 });
        const way = new Float64Array(3);
        turnInto(way, 0, one.frame, 3, 0, 0, 1);
        if ((k + 1) % (rate / 30) === 0) at.push([Math.asin(way[1]!) * DEG, one.frame[2]!]);
      }
      return at;
    });
    const ups = seen[0]!.map(([up]) => up!);
    expect(Math.max(...ups)).toBeGreaterThan(4);
    expect(Math.max(...ups)).toBeLessThan(6.5);
    expect(Math.min(...seen[0]!.map(([, z]) => z!))).toBeLessThan(seen[0]!.at(-1)![1]! - 0.03);
    expect(Math.abs(ups.at(-1)!)).toBeLessThan(0.2);
    seen[0]!.forEach(([up], k) => expect(up).toBeCloseTo(seen[1]![k]![0]!, 1));
  });

  it('GIVES BOTH HANDS A PLACE ON WHAT THEY HOLD, which arms come to', () => {
    const one = new Aiming(JOINTS, PARTS, standing());
    const skeleton = new Skeleton([...JOINTS], new Float32Array(JOINTS.length * 16));
    const hand = new ArmReach(skeleton, PARTS, 'right', standing());
    const place = new Float64Array(7);
    const grip = [0, -0.05, 0.38, 0, 0, 0, 1];
    for (const along of [
      [0, 0, 1],
      [0.6, 0.3, 0.7],
    ] as V[]) {
      const pose = after(one, along, 0.6);
      one.held(grip, place);
      const short = hand.reach(pose, place, FRAME, { trunk: 0 });
      expect(short).toBeLessThan(0.01);
      expect(far(seenAt(pose, M, 'rightHand'), [...place.slice(0, 3)] as V)).toBeLessThan(0.01);
    }
  });

  it('LEAVES A POSE TO THE LAST BIT WHERE NOTHING IS AIMED', () => {
    const pose = running(3);
    new Aiming(JOINTS, PARTS, standing()).step(pose, M, FRAME, { along: [0, 0, 1], up: 0 });
    expect([...pose.rotation]).toEqual([...running(3).rotation]);
  });

  it('HAS WHAT THEY HOLD BEFORE THEIR EYE where they look along it, and not under it by a hand', () => {
    const head = seenAt(standing(), M, 'head');
    const eye = [head[0] - 0.032, head[1] + 0.07, head[2] + 0.09];
    const one = new Aiming(JOINTS, PARTS, standing(), { eye });
    const out = new Float64Array(7);
    for (const along of [
      [0, 0, 1],
      [0.5, 0.3, 1],
    ] as const) {
      let shown = standing();
      for (let k = 0; k < 60; k += 1)
        one.step((shown = standing()), M, FRAME, { along, up: 1, sights: 1 });
      const sights = [...one.held([0, 0, 0.36, 0, 0, 0, 1], out)].slice(0, 3) as unknown as V;
      /* The eye as it is drawn, in the head that was turned. */
      standIn(JOINTS, shown);
      const [x, y, z] = eye.map((v, c) => v - head[c]!) as unknown as V;
      const off = new Float64Array(3);
      turnInto(off, 0, turns, of('head') * 4, x, y, z);
      const now = seenAt(shown, M, 'head').map((v, c) => v + off[c]!);
      const line = sights.map((v, c) => v - now[c]!) as unknown as V;
      expect(Math.hypot(...line)).toBeCloseTo(0.36, 3);
      expect(angle(line.map((v) => v / 0.36) as unknown as V, along), `${along}`).toBeLessThan(0.2);
    }
    /* And without them it is before their chest as ever. */
    for (let k = 0; k < 60; k += 1) one.step(standing(), M, FRAME, { along: [0, 0, 1], up: 1 });
    expect(one.held([0, 0, 0.36, 0, 0, 0, 1], out)[1]).toBeLessThan(head[1] - 0.1);
  });
});
