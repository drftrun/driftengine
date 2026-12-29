import { describe, expect, it } from 'vitest';
import { LIQUIDS, createResolvedLiquid, paintOf, resolveLiquid } from './liquid.ts';
import { createResolvedWater, resolveWater } from './waterDraw.ts';
import type { WaterBody } from './waterRenderer.ts';

const WATER: WaterBody = { level: 0, deepColor: [0, 0.1, 0.2], shallowColor: [0.1, 0.3, 0.3] };
const waves = (body: WaterBody): number =>
  resolveWater(body, 0, 0, 4, 250, 4000, 9, 0, createResolvedWater()).waveGain;

describe('what is no water', () => {
  it('A BODY THAT NAMES NO LIQUID IS THE WATER IT WAS, to the number', () => {
    const plain = resolveLiquid(WATER, createResolvedLiquid());
    expect(plain.pace).toBe(1);
    /* A fiftieth of the light straight down, which is what the sea has always sent back. */
    expect([...plain.look]).toEqual([...new Float32Array([0.02, 1.333, 0, 0])]);
    expect([...plain.stain]).toEqual([0, 0, 0, 0]);
    expect(plain.chop).toBe(1);
    expect(waves({ ...WATER, liquid: {} })).toBe(waves(WATER));
  });

  it('THE THICKER IT RUNS THE LOWER, SLOWER AND SMOOTHER ITS WAVES ARE', () => {
    const [oil, tar] = [LIQUIDS.oil, LIQUIDS.tar].map((one) =>
      resolveLiquid({ ...WATER, ...one }, createResolvedLiquid()),
    );
    expect(oil?.pace).toBeLessThan(1);
    expect(tar?.pace).toBeLessThan((oil?.pace ?? 0) / 2);
    expect(tar?.chop).toBeLessThan((oil?.chop ?? 0) / 2);
    expect(waves({ ...WATER, ...LIQUIDS.tar })).toBeLessThan(
      waves({ ...WATER, ...LIQUIDS.oil }) / 2,
    );
  });

  it('sends back as much light as its index says, and leaves of itself what it is told to', () => {
    /* ((1.5 - 1) / (1.5 + 1))^2, a twenty-fifth. */
    const glass = resolveLiquid(
      { ...WATER, liquid: { index: 1.5, stain: 0.5 } },
      createResolvedLiquid(),
    );
    expect(glass.look[0]).toBeCloseTo(0.04, 6);
    expect(glass.stain[3]).toBeCloseTo(0.5, 6);
    expect(glass.stain[1]).toBeGreaterThan(glass.stain[0] as number);
  });

  it('A PAINT LEAVES ITS OWN COLOUR, and anything leaves another where it is told to', () => {
    const red = resolveLiquid(
      { ...WATER, ...LIQUIDS.paint, ...paintOf([0.6, 0.02, 0.01]) },
      createResolvedLiquid(),
    );
    expect([...red.stain]).toEqual([...new Float32Array([0.6, 0.02, 0.01, 1])]);
    const rust = resolveLiquid(
      { ...WATER, liquid: { stain: 0.4, stainColor: [0.3, 0.1, 0.02] } },
      createResolvedLiquid(),
    );
    expect([...rust.stain]).toEqual([...new Float32Array([0.3, 0.1, 0.02, 0.4])]);
  });

  it('every one there is by name is a whole body but for where it lies', () => {
    for (const one of Object.values(LIQUIDS)) {
      const body: WaterBody = { level: 2, ...one };
      const { look, pace } = resolveLiquid(body, createResolvedLiquid());
      expect(pace).toBeGreaterThan(0);
      for (const value of look) expect(Number.isFinite(value)).toBe(true);
    }
  });
});
