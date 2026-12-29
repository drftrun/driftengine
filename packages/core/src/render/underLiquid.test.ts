import { describe, expect, it } from 'vitest';
import { createEnvironment } from './environment.ts';
import { LIQUIDS } from './liquid.ts';
import { createUnderLiquid, underLiquid } from './underLiquid.ts';

const env = createEnvironment({
  directionalDir: [0, 1, 0],
  directionalColor: [2, 2, 2],
  ambient: [0.5, 0.5, 0.5],
});
const inside = (body: Parameters<typeof underLiquid>[0], murk?: number) =>
  underLiquid(body, env, createUnderLiquid(), murk);
/** How far off half of a thing is hidden, metres. */
const sight = (fogDensity: number): number => Math.LN2 / fogDensity;

describe('a head under a liquid', () => {
  it('IN TAR A HAND IS LOST BEFORE THE FACE AND ALL OF IT IS BLACK, in water a wall is seen across a pool', () => {
    const [water, tar] = [
      inside({ level: 0, ...LIQUIDS.water }),
      inside({ level: 0, ...LIQUIDS.tar }),
    ];
    expect(sight(water.fogDensity)).toBeGreaterThan(8);
    expect(sight(tar.fogDensity)).toBeLessThan(0.25);
    expect(Math.max(...tar.color)).toBeLessThan(0.02);
    expect(water.color[1]).toBeGreaterThan(0.1);
  });

  it('is as thick as it is told to be, where somebody says', () => {
    expect(inside({ level: 0, ...LIQUIDS.tar }, 0.05).fogDensity).toBeCloseTo(0.05, 6);
    expect(inside({ level: 0, ...LIQUIDS.water }, 9).fogDensity).toBeCloseTo(9, 6);
  });

  it('glows with what glows, and bends light as it does', () => {
    const lava = inside({ level: 0, ...LIQUIDS.lava });
    expect(lava.color[0]).toBeGreaterThan(1);
    expect(inside({ level: 0, ...LIQUIDS.oil }).index).toBeCloseTo(1.48, 6);
    expect(inside({ level: 3, ...LIQUIDS.water }).surfaceY).toBe(3);
  });
});
