import { expect, it } from 'vitest';
import { SUN_HAS_MOVERS, SUN_HAS_NEAR, SUN_HAS_PEEL } from './shadowMap.ts';
import type { SunShadowLayer } from './shadowMap.ts';
import { SunLayersFilled } from './sunLayersFilled.ts';

const after = (...passes: SunShadowLayer[]): number => {
  const filled = new SunLayersFilled();
  for (const layer of passes) {
    filled.opened(layer);
    filled.closed(layer);
  }
  return filled.read();
};

it('READS WHAT IS NEAR ONLY IN THE FRAME IT WAS DRAWN FOR, and not what a camera that went off left behind', () => {
  expect(after('static', 'near')).toBe(SUN_HAS_MOVERS | SUN_HAS_NEAR);
  expect(after('static', 'near', 'static')).toBe(0);
  expect(after('static', 'near', 'static', 'near')).toBe(SUN_HAS_MOVERS | SUN_HAS_NEAR);
});

it('keeps the movers a world draws only when something moved, and the peel of its own frame alone', () => {
  expect(after('static', 'dynamic', 'static')).toBe(SUN_HAS_MOVERS);
  expect(after('static', 'static-peel', 'dynamic')).toBe(SUN_HAS_PEEL | SUN_HAS_MOVERS);
  expect(after('static', 'static-peel', 'static')).toBe(0);
  expect(after('static', 'near', 'static', 'dynamic')).toBe(SUN_HAS_MOVERS);
});

it('reads no layer nobody drew, none of maps that were made anew, and no peel where there is none', () => {
  expect(after()).toBe(0);
  expect(after('static')).toBe(0);
  const filled = new SunLayersFilled();
  for (const layer of ['static', 'static-peel', 'near'] as const) filled.closed(layer);
  expect(filled.read(false)).toBe(SUN_HAS_MOVERS | SUN_HAS_NEAR);
  filled.remade();
  expect(filled.read()).toBe(0);
});
