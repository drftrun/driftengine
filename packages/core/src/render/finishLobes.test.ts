import { describe, expect, it } from 'vitest';

import { coatFresnel, finishUnder, sheenAlbedo, sheenLobe } from './finishLobes.ts';

/** `∫ D V N·L dl` over the hemisphere toward an eye at `ndv`, by the middle of equal steps. */
function returned(ndv: number, roughness: number, steps = 300): number {
  const across = Math.sqrt(1 - ndv * ndv);
  let sum = 0;
  for (let i = 0; i < steps; i++) {
    const ndl = (i + 0.5) / steps;
    const sine = Math.sqrt(1 - ndl * ndl);
    for (let k = 0; k < steps; k++) {
      const x = sine * Math.cos(((k + 0.5) / steps) * Math.PI);
      /* |l + v|² is 2 + 2 l·v, and both stand `ndl + ndv` along the normal between them. */
      const ndh = (ndl + ndv) / Math.sqrt(2 + 2 * (x * across + ndl * ndv));
      sum += sheenLobe(Math.min(ndh, 1), ndl, ndv, roughness) * ndl;
    }
  }
  return (sum / (steps * steps)) * 2 * Math.PI;
}

describe('a sheen', () => {
  /*
   * The fit is what the surface beneath is dimmed by, so where it is wrong a cloth glows or goes dark.
   * The integral itself passes 1 near the edge at low roughness, and 1 is all that can be returned.
   */
  it('RETURNS WHAT ITS FIT SAYS, TO WITHIN 0.067 OF THE INTEGRAL AND 0.015 IN THE MEAN', () => {
    let worst = 0;
    let sum = 0;
    let count = 0;
    for (const roughness of [0.1, 0.2, 0.35, 0.5, 0.75, 1]) {
      for (const ndv of [0.05, 0.15, 0.3, 0.5, 0.75, 1]) {
        const off = Math.abs(sheenAlbedo(ndv, roughness) - Math.min(returned(ndv, roughness), 1));
        worst = Math.max(worst, off);
        sum += off;
        count++;
      }
    }
    expect(worst).toBeLessThan(0.067);
    expect(sum / count).toBeLessThan(0.015);
  });

  it('has a ceiling where light and eye both skim it, or a normal map draws white dots there', () => {
    const skimmed = sheenLobe(0.2, 1e-6, 1e-6, 0.5);
    expect(skimmed).toBeCloseTo((6 * 0.96 ** 2) / (2 * Math.PI), 6);
  });

  it('is at its brightest where the surface turns away, and the more so the smoother it is', () => {
    expect(sheenAlbedo(0.1, 0.3)).toBeGreaterThan(8 * sheenAlbedo(0.9, 0.3));
    expect(sheenAlbedo(0.1, 1) / sheenAlbedo(0.9, 1)).toBeLessThan(4);
  });
});

describe('the surface beneath', () => {
  /* White under a white sheen under a coat, in even white light: each layer's share and what is left. */
  it('LOSES WHAT IS OVER IT RETURNS, SO NOTHING WHITE COMES OUT BRIGHTER THAN WHITE', () => {
    for (const ndv of [0.02, 0.1, 0.4, 0.8, 1]) {
      for (const roughness of [0, 0.3, 1]) {
        for (const coat of [0, 0.5, 1]) {
          const beneath = finishUnder(coat, [1, 1, 1], roughness, ndv);
          const coated = coat * coatFresnel(ndv);
          const sheen = (1 - coated) * sheenAlbedo(ndv, roughness);
          expect(beneath + sheen + coated).toBeCloseTo(1, 12);
          expect(beneath).toBeGreaterThanOrEqual(0);
        }
      }
    }
  });

  it('is all there where there is neither coat nor sheen, and keeps 96% of itself under a lacquer', () => {
    expect(finishUnder(0, [0, 0, 0], 0.5, 0.3)).toBe(1);
    expect(finishUnder(1, [0, 0, 0], 0.5, 1)).toBeCloseTo(0.96, 12);
  });
});
