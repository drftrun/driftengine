import { describe, expect, it } from 'vitest';

import { clothStrained, foldsOf, strainAt } from './clothStrain.ts';
import { SkinnedCloth } from './skinnedCloth.ts';
import type { SkinnedClothSetup } from './skinnedClothSetup.ts';

const WIDE = 5;
/** A square of cloth in the plane of x and y, five particles each way and 3 cm between them; its picture is `turned` on it by a quarter where that is said. */
function square(turned = false, seam = false): SkinnedClothSetup {
  const positions: number[] = [];
  const uvs: number[] = [];
  const pairs: number[] = [];
  const rest: number[] = [];
  for (let r = 0; r < WIDE; r += 1)
    for (let c = 0; c < WIDE; c += 1) {
      const i = r * WIDE + c;
      positions.push(c * 0.03, r * 0.03, 0);
      const across = c * 0.1 + (seam && c > 2 ? 5 : 0);
      uvs.push(...(turned ? [r * 0.1, across] : [across, r * 0.1]));
      for (const [other, long] of [
        [c + 1 < WIDE ? i + 1 : -1, 0.03],
        [r + 1 < WIDE ? i + WIDE : -1, 0.03],
        [c + 1 < WIDE && r + 1 < WIDE ? i + WIDE + 1 : -1, 0.03 * Math.SQRT2],
      ] as const)
        if (other >= 0) {
          pairs.push(i, other);
          rest.push(long);
        }
    }
  return {
    positions: Float32Array.from(positions),
    inverseMass: new Float32Array(WIDE * WIDE).fill(1),
    distance: {
      pairs: Uint32Array.from(pairs),
      rest: Float32Array.from(rest),
      compliance: new Float32Array(rest.length),
    },
    parameters: { gravity: [0, 0, 0] },
    strain: { uvs: Float32Array.from(uvs) },
  };
}
/** The strains of a square that was drawn out or squeezed by so much along x and along y, and then turned in the room. */
function strains(setup: SkinnedClothSetup, x: number, y: number): Float32Array {
  const now = setup.positions.map((v, i) => (i % 3 === 0 ? v * x : i % 3 === 1 ? v * y : v));
  const turned = new Float32Array(now.length);
  for (let i = 0; i < now.length; i += 3)
    turned.set([0.6 * (now[i] as number), now[i + 1] as number, 0.8 * (now[i] as number) + 2], i);
  const out = new Float32Array((now.length / 3) * 2);
  strainAt(clothStrained(setup) as NonNullable<ReturnType<typeof clothStrained>>, turned, out);
  return out;
}

describe('how much cloth is squeezed', () => {
  it('SAYS BY HOW MUCH AND WHICH WAY, however it is turned in the room, and nothing of cloth that is as it was made', () => {
    const asMade = strains(square(), 1, 1);
    const squeezed = strains(square(), 0.75, 1.1);
    for (let i = 0; i < WIDE * WIDE; i += 1) {
      expect(asMade[i * 2]).toBeCloseTo(0, 5);
      expect(asMade[i * 2 + 1]).toBeCloseTo(0, 5);
      expect(squeezed[i * 2]).toBeCloseTo(-0.25, 5);
      expect(squeezed[i * 2 + 1]).toBeCloseTo(0.1, 5);
    }
  });

  it('goes by the picture on it: turned by a quarter, what was along u is along v', () => {
    const out = strains(square(true), 0.75, 1.1);
    for (let i = 0; i < WIDE * WIDE; i += 1) {
      expect(out[i * 2]).toBeCloseTo(0.1, 5);
      expect(out[i * 2 + 1]).toBeCloseTo(-0.25, 5);
    }
  });

  it('DOES NOT LOOK ACROSS A SEAM of the picture, where the next thread is somewhere else in it', () => {
    const out = strains(square(false, true), 0.75, 1);
    for (let i = 0; i < WIDE * WIDE; i += 1) expect(out[i * 2]).toBeCloseTo(-0.25, 4);
  });

  it('as one number is above nothing for what is squeezed along u, below for along v, and nothing for what is drawn out', () => {
    expect(foldsOf(-0.2, 0.1)).toBeCloseTo(0.2, 9);
    expect(foldsOf(0.3, -0.15)).toBeCloseTo(-0.15, 9);
    expect(foldsOf(0.3, 0.1)).toBeCloseTo(0, 9);
  });

  it('is what a cloth tells of itself, and only one that was asked to', () => {
    const cloth = new SkinnedCloth(square());
    for (let i = 0; i < cloth.positions.length; i += 3)
      cloth.positions[i] = (cloth.positions[i] as number) * 0.8;
    const folds = new Float32Array(cloth.count);
    expect(cloth.folds(folds)).toBe(true);
    for (const one of folds) expect(one).toBeCloseTo(0.2, 5);
    const { strain: _, ...untold } = square();
    const other = new SkinnedCloth(untold);
    expect(other.strain()).toBeNull();
    expect(other.folds(folds)).toBe(false);
  });
});
