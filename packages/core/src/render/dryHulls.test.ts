import { describe, expect, it } from 'vitest';
import { DRY_HULLS_GLSL, hullBreadth } from './dryHulls.ts';

describe('a hull kept dry', () => {
  it('IS FULL A LITTLE ABAFT AMIDSHIPS, three quarters at its stern and nothing at its bow', () => {
    expect(hullBreadth(-0.15)).toBe(1);
    expect(hullBreadth(-1)).toBeCloseTo(0.75, 9);
    expect(hullBreadth(1)).toBe(0);
    /* Half way to the bow from its widest: 1 - 0.5^2.4 = 0.8105. */
    expect(hullBreadth(0.425)).toBeCloseTo(0.8105, 4);
  });

  it('IS THE SAME OUTLINE IN THE SHADER, written from the same numbers', () => {
    expect(DRY_HULLS_GLSL).toContain('if (s <= -0.15)');
    expect(DRY_HULLS_GLSL).toContain('1.0 - 0.25 * t * t');
    expect(DRY_HULLS_GLSL).toContain('/ 1.15, 0.0), 2.4)');
  });
});
