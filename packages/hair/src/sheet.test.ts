import { describe, expect, it } from 'vitest';

import type { HairLocks } from './locks.ts';
import { lengthOfLock } from './locks.ts';
import { HairMotion } from './motion.ts';
import { sheetOf } from './sheet.ts';
import { freedomOf } from './locks.ts';

const STEPS = 8;
/** Loose hair of `long` metres round a head at the middle of everything, from one temple round the back to the other: the face looks along z and has none. And a fringe of six short locks before it. */
function loose(many = 60, long = 0.4): HairLocks {
  const all = many + 6;
  const line = new Float32Array(all * STEPS * 3);
  const out = new Float32Array(all * STEPS * 3);
  const wide = new Float32Array(all * 2).fill(0.01);
  for (let k = 0; k < all; k += 1) {
    const isFringe = k >= many;
    const a = isFringe ? (k - many - 2.5) * 0.15 : Math.PI / 2 + (k / (many - 1)) * Math.PI;
    const l = isFringe ? 0.05 : long;
    for (let s = 0; s < STEPS; s += 1) {
      const o = (k * STEPS + s) * 3;
      line.set([Math.sin(a) * 0.09, (-l * s) / (STEPS - 1), Math.cos(a) * 0.09], o);
      out.set([Math.sin(a), 0, Math.cos(a)], o);
    }
  }
  return { steps: STEPS, line, out, wide };
}
/** A head that has turned about its own height, and gone so far to the side. */
function head(turn: number, x = 0): Float32Array {
  const [c, s] = [Math.cos(turn), Math.sin(turn)];
  return new Float32Array([c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, x, 0, 0, 1]);
}
const tip = (motion: HairMotion, k: number): number[] => [
  ...motion.line.subarray((k * STEPS + STEPS - 1) * 3, (k * STEPS + STEPS) * 3),
];
const far = (a: ArrayLike<number>, b: ArrayLike<number>): number =>
  Math.hypot(
    (a[0] as number) - (b[0] as number),
    (a[1] as number) - (b[1] as number),
    (a[2] as number) - (b[2] as number),
  );

describe('loose hair hung as one sheet', () => {
  it('IS WHAT IS LONG AND HANGS, from one side of the face round the back to the other, and no fringe', () => {
    const locks = loose();
    const sheet = sheetOf(locks, freedomOf(locks));
    if (sheet === null) throw new Error('no sheet');
    expect([...sheet.has].slice(0, 60).every((one) => one === 1)).toBe(true);
    expect([...sheet.has].slice(60)).toEqual([0, 0, 0, 0, 0, 0]);
    /* The first lock on one end of the ring and the last on the other, with nobody across the face. */
    const ends = [sheet.where[0] as number, sheet.where[59 * STEPS * 2] as number].sort(
      (a, b) => a - b,
    );
    expect(ends[0]).toBeCloseTo(0, 1);
    expect(ends[1]).toBeCloseTo(6, 1);
    /* A string of the back hangs where the locks of the back do. */
    const middle = 3 * sheet.strings.steps;
    expect(sheet.strings.line[(middle + 1) * 3 + 2]).toBeLessThan(-0.08);
    expect(sheetOf(loose(60, 0.06), freedomOf(loose(60, 0.06))), 'short hair is none').toBeNull();
  });

  it('STANDS AS IT WAS MODELLED ON A HEAD THAT STANDS, to the hundredth of a millimetre', () => {
    const locks = loose();
    const motion = new HairMotion(locks, { sheet: true });
    for (let k = 0; k < 60; k += 1) motion.step(head(0), 1 / 60);
    for (let i = 0; i < locks.line.length; i += 1)
      expect(motion.line[i]).toBeCloseTo(locks.line[i] as number, 5);
  });

  it('LAGS BEHIND A HEAD THAT TURNS AND COMES BACK, each lock beside the ones it was beside, and none longer than it is', () => {
    const locks = loose();
    const motion = new HairMotion(locks, { sheet: true });
    motion.step(head(0), 1 / 60);
    let most = 0;
    for (let k = 1; k <= 60; k += 1) {
      const turn = Math.min(1, k / 12) * 1.2;
      motion.step(head(turn), 1 / 60);
      most = Math.max(
        most,
        far(tip(motion, 30), locks.line.subarray((30 * STEPS + STEPS - 1) * 3)),
      );
      for (let q = 1; q < 60; q += 1) {
        const [was, is] = [
          far(
            locks.line.subarray((q * STEPS + STEPS - 1) * 3),
            locks.line.subarray((q * STEPS - 1) * 3),
          ),
          far(tip(motion, q), tip(motion, q - 1)),
        ];
        expect(is, `locks ${q - 1} and ${q} at frame ${k}`).toBeLessThan(was + 0.015);
      }
    }
    expect(most, 'the tips stayed behind').toBeGreaterThan(0.05);
    const shape: HairLocks = { ...locks, line: motion.line };
    for (let q = 0; q < 60; q += 1) expect(lengthOfLock(shape, q)).toBeCloseTo(0.4, 4);
    for (let k = 0; k < 240; k += 1) motion.step(head(1.2), 1 / 60);
    expect(
      far(tip(motion, 30), locks.line.subarray((30 * STEPS + STEPS - 1) * 3)),
      'and it hangs again',
    ).toBeLessThan(0.004);
  });

  it('GOES ROUND WHAT IT HANGS AGAINST, and does not go through it', () => {
    const locks = loose();
    const motion = new HairMotion(locks, { sheet: true });
    /* A bar across the back, where the tips of it are. */
    const bar = [-0.3, -0.36, -0.08, 0.3, -0.36, -0.08, 0.07];
    motion.step(head(0), 1 / 60);
    for (let k = 0; k < 120; k += 1) motion.step(head(0), 1 / 60, bar);
    const at = tip(motion, 30);
    expect(Math.hypot((at[1] as number) + 0.36, (at[2] as number) + 0.08)).toBeGreaterThan(0.065);
  });

  it('AND WHAT PUSHES ONE PART OF IT TAKES THE PART BESIDE WITH IT, by less', () => {
    const locks = loose();
    const pushed = (together: number): readonly [number, number] => {
      const motion = new HairMotion(locks, { sheet: { together } });
      motion.step(head(0), 1 / 60);
      /* A ball against the middle of the back and nothing else. */
      const ball = [0, -0.36, -0.07, 0, -0.36, -0.07, 0.06];
      for (let k = 0; k < 120; k += 1) motion.step(head(0), 1 / 60, ball);
      const gone = (k: number): number =>
        far(tip(motion, k), locks.line.subarray((k * STEPS + STEPS - 1) * 3));
      return [gone(30), gone(40)];
    };
    const [middle, beside] = pushed(0.12);
    expect(middle).toBeGreaterThan(0.02);
    expect(beside).toBeGreaterThan(0.004);
    expect(beside).toBeLessThan(middle);
    expect(pushed(0)[1], 'each by itself').toBeLessThan(beside * 0.5);
  });
});
