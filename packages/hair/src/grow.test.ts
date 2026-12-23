import { describe, expect, it } from 'vitest';

import { hanging } from './fixture.ts';
import { SEED, SEED_FLOATS, growHairs, placeOfHair } from './grow.ts';
import { countLocks, freedomOf } from './locks.ts';

const lockOf = (seeds: Float32Array, hair: number): number =>
  seeds[hair * SEED_FLOATS + SEED.lock] as number;

describe('hairs out of locks', () => {
  it('EACH LOCK HAS AS MANY AS ITS SHARE, and none is left without one', () => {
    const locks = { ...hanging(4), share: new Float32Array([1, 3, 1, 0]) };
    const { count, seeds } = growHairs(locks, { hairs: 1000 });
    const each = [0, 0, 0, 0];
    for (let i = 0; i < count; i += 1) each[lockOf(seeds, i)] = (each[lockOf(seeds, i)] ?? 0) + 1;
    expect(each).toEqual([200, 600, 200, 1]);
  });

  it('THE FIRST OF THEM ARE A LITTLE OF EVERY LOCK, so that fewer are thinner hair and not a bald patch', () => {
    const { seeds } = growHairs(hanging(10), { hairs: 10_000 });
    const each = new Array<number>(10).fill(0);
    for (let i = 0; i < 1000; i += 1) each[lockOf(seeds, i)] = (each[lockOf(seeds, i)] ?? 0) + 1;
    /* A hundred each, and by chance as much as thirty off. */
    for (const one of each) expect(Math.abs(one - 100)).toBeLessThan(35);
  });

  it('is the same head in every run, and another with another seed', () => {
    const [a, b, c] = [undefined, undefined, 7].map(
      (seed) =>
        growHairs(hanging(3), seed === undefined ? { hairs: 90 } : { hairs: 90, seed }).seeds,
    );
    expect(a).toEqual(b);
    expect(a).not.toEqual(c);
  });

  it('GROWS WITHIN ITS LOCK, on the outside of the head, and comes together as the lock does', () => {
    const locks = hanging(1);
    const hairs = growHairs(locks, { hairs: 400, wave: 0, strays: 0, uneven: 0 });
    const reach = [0, 0];
    for (let i = 0; i < hairs.count; i += 1)
      for (const [end, along] of [0, 1].entries()) {
        const [x, y, z] = placeOfHair(locks, hairs, i, along);
        expect(y).toBeCloseTo(-0.3 * along, 5);
        expect(z).toBeGreaterThanOrEqual(-1e-6);
        reach[end] = Math.max(reach[end] as number, Math.abs(x));
      }
    /* 62 % of a centimetre to a side at the root; of four millimetres at the tip, and four more where a hair goes its own way. */
    expect(reach[0]).toBeGreaterThan(0.0055);
    expect(reach[0]).toBeLessThanOrEqual(0.0062 + 1e-6);
    expect(reach[1]).toBeLessThanOrEqual(0.00248 + 0.004 + 1e-6);
  });

  it('runs through the places of its lock and not from corner to corner', () => {
    const locks = hanging(1, 0.3, 4);
    /* The third place a hand to the side: half way between the second and it, a smooth line is short of the straight one. */
    locks.line[2 * 3] = 0.08;
    const hairs = growHairs(locks, { hairs: 1, wave: 0, strays: 0, uneven: 0 });
    const place = (along: number): number => placeOfHair(locks, hairs, 0, along)[0];
    const own = place(0) / 0.0062;
    /* 0, 0, 8 and 0 cm: at a half between the middle two, -0 + 9 * (0 + 8) / 16 - 0 = 4.5. */
    const r = (0.01 * 0.5 ** 0.8 + 0.004 * 0.5) * 0.62;
    expect(place(0.5)).toBeCloseTo(0.045 + own * r * 0.79, 2);
  });

  it('refuses arrays that do not agree, in words', () => {
    const locks = hanging(2);
    expect(() => countLocks({ ...locks, wide: new Float32Array(3) })).toThrow(
      /`wide` has 3 numbers, and 2 locks need 4/,
    );
    expect(() => countLocks({ ...locks, steps: 1 })).toThrow(/two places at the least/);
    expect(() => growHairs(locks, { hairs: 1 })).toThrow(/fewer than one for each of 2 locks/);
  });

  it('what is short stands and what is long hangs, where nobody said which', () => {
    const short = freedomOf(hanging(1, 0.04));
    expect(Math.max(...short)).toBeCloseTo(0, 5);
    const long = freedomOf(hanging(1, 0.3));
    expect([long[0], long[3], long[6]]).toEqual([0, 0.5, 1]);
  });
});
