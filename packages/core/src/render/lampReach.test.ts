import { describe, expect, it } from 'vitest';

import { lampReach } from './lampReach.ts';

const lamp = { x: 0, y: 0, z: 0, r: 1, g: 1, b: 1, radius: 10 };

describe('HOW MUCH OF A LAMP ARRIVES IS WHAT THE LIT SHADER SAYS', () => {
  it('by each of the three falloffs', () => {
    expect(lampReach(lamp, 5, 0, 0, false)).toBeCloseTo(0.5, 9);
    /* (1 - (1/2)^4)^2 / 25 */
    expect(lampReach(lamp, 5, 0, 0, true)).toBeCloseTo(0.8789 / 25, 5);
    expect(lampReach({ ...lamp, falloffExponent: 2 }, 5, 0, 0, true)).toBeCloseTo(0.5625, 9);
    for (const inverse of [true, false]) expect(lampReach(lamp, 11, 0, 0, inverse)).toBe(0);
  });

  it('a blue one weighs less than a green one, and one twice as bright twice as much', () => {
    expect(lampReach({ ...lamp, r: 0, g: 0 }, 5, 0, 0, false)).toBeLessThan(
      lampReach({ ...lamp, r: 0, b: 0 }, 5, 0, 0, false) / 5,
    );
    expect(lampReach({ ...lamp, r: 2, g: 2, b: 2 }, 5, 0, 0, false)).toBeCloseTo(1, 9);
  });

  it('and nothing behind a cone, all of it in the middle, and a little just beside it', () => {
    const cone = { ...lamp, dirX: 0, dirY: 0, dirZ: 3, coneInnerDeg: 20, coneOuterDeg: 30 };
    expect(lampReach(cone, 0, 0, -5, false)).toBe(0);
    expect(lampReach(cone, 0, 0, 5, false)).toBeCloseTo(0.5, 9);
    const beside = 34 * (Math.PI / 180);
    const there = lampReach(cone, 5 * Math.sin(beside), 0, 5 * Math.cos(beside), false);
    expect(there).toBeGreaterThan(0);
    expect(there).toBeLessThan(0.15);
  });
});
