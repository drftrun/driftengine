import { describe, expect, it } from 'vitest';

import { hanging } from './fixture.ts';
import { HairMotion } from './motion.ts';
import { tieLocks, tiedJoints } from './tied.ts';

const HEAD = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
/* Three joints down the middle of a tail thirty centimetres long, and its end. */
const ROW = [0.01, 0, 0, 0.01, -0.1, 0, 0.01, -0.2, 0, 0.01, -0.3, 0];
/** A joint turned about the line one looks along, where it is, in the space of the head. */
function turned(y: number, by: number): number[] {
  const [c, s] = [Math.cos(by), Math.sin(by)];
  return [
    c,
    s,
    0,
    0,
    -s,
    c,
    0,
    0,
    0,
    0,
    1,
    0,
    0.01 - (c * 0.01 - s * y),
    y - (s * 0.01 + c * y),
    0,
    1,
  ];
}
const place = (motion: HairMotion, lock: number, s: number): number[] => [
  ...motion.line.subarray((lock * 7 + s) * 3, (lock * 7 + s) * 3 + 3),
];

describe('hair that is tied to a row of joints', () => {
  it('SAYS WHICH LOCKS ARE A PART OF IT AND WHERE ALONG IT EACH PLACE HANGS, and leaves the others alone', () => {
    const locks = hanging(3);
    /* One more that hangs a hand's breadth off. */
    for (let s = 0; s < 7; s += 1) locks.line[(14 + s) * 3] = 0.2;
    const tied = tieLocks(locks, ROW);
    expect(tied[0]).toBeCloseTo(0, 5);
    expect(tied[2]).toBeCloseTo(1, 5);
    expect(tied[3]).toBeCloseTo(1.5, 5);
    expect(tied[6]).toBeCloseTo(2.999, 5);
    expect([...tied.subarray(14)].every((x) => x === -1)).toBe(true);
  });

  it('GOES WHERE THE JOINTS GO AND AS ONE, no longer for it, while the rest swings as it did', () => {
    const locks = hanging(3);
    for (let s = 0; s < 7; s += 1) locks.line[(14 + s) * 3] = 0.2;
    const motion = new HairMotion(locks, { tied: tieLocks(locks, ROW) });
    motion.step(HEAD, 1 / 60);
    /* The whole of it to one side by forty degrees. */
    const joints = Float32Array.from([...turned(0, 0.7), ...turned(0, 0.7), ...turned(0, 0.7)]);
    motion.tell(joints);
    motion.step(HEAD, 1 / 60);
    expect(motion.hasMoved).toBe(true);
    const tip = place(motion, 1, 6);
    expect(tip[0]).toBeCloseTo(0.01 + Math.sin(0.7) * 0.3, 3);
    expect(tip[1]).toBeCloseTo(-Math.cos(0.7) * 0.3, 3);
    expect(place(motion, 2, 6)[0]).toBeCloseTo(0.2, 3);
    /* Two that lie beside each other still do. */
    expect(Math.hypot(...place(motion, 0, 6).map((x, c) => x - tip[c]!))).toBeCloseTo(0.01, 3);
    motion.step(HEAD, 1 / 60);
    expect(motion.hasMoved).toBe(false);
  });

  it('BENDS OVER A JOINT WITHOUT A CORNER, by halves where two of them meet', () => {
    const locks = hanging(1, 0.3, 25);
    for (let s = 0; s < 25; s += 1) locks.line[s * 3] = 0.01;
    const motion = new HairMotion(locks, { tied: tieLocks(locks, ROW) });
    motion.step(HEAD, 1 / 60);
    motion.tell(Float32Array.from([...turned(0, 0), ...turned(-0.1, 0.8), ...turned(-0.1, 0.8)]));
    motion.step(HEAD, 1 / 60);
    let longest = 0;
    const ways = Array.from({ length: 24 }, (_, i) => {
      const s = i + 1;
      const [a, b] = [place(motion, 0, s - 1), place(motion, 0, s)];
      longest = Math.max(longest, Math.abs(Math.hypot(b[0]! - a[0]!, b[1]! - a[1]!) - 0.0125));
      return Math.atan2(b[0]! - a[0]!, a[1]! - b[1]!);
    });
    expect(longest).toBeLessThan(0.0035);
    for (let i = 1; i < ways.length; i += 1)
      expect(Math.abs(ways[i]! - ways[i - 1]!)).toBeLessThan(0.3);
    expect(ways.at(-1)).toBeCloseTo(0.8, 1);
  });

  it('IS TOLD WHERE THEY ARE BY THE SKELETON, whichever way the head is turned and however large it is', () => {
    const [c, s] = [Math.cos(0.9) * 2, Math.sin(0.9) * 2];
    /* A head turned round, twice as large and somewhere else, and a joint that has gone nowhere but with it. */
    const head = [c, 0, -s, 0, 0, 2, 0, 0, s, 0, c, 0, 3, 4, 5, 1];
    const out = tiedJoints([...head, ...head], 0, [1], new Float32Array(16));
    out.forEach((v, i) => expect(v).toBeCloseTo(i % 5 === 0 ? 1 : 0, 5));
  });

  it('refuses a cut and a tie that are not of each other', () => {
    expect(() => new HairMotion(hanging(2), { tied: new Float32Array(3) })).toThrow(/14 places/);
  });
});
