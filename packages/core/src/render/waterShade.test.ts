import { describe, expect, it } from 'vitest';
import { createResolvedPointShadows } from './pointShadowImage.ts';
import { createWaterShade, resolveWaterShade } from './waterShade.ts';

describe('what stands before a lamp, as water is told of it', () => {
  it('has a lamp with no map lit whole, and one with a map read by its own numbers', () => {
    const shadows = createResolvedPointShadows(16);
    shadows.layers.fill(-1);
    shadows.liveLayers.fill(-1);
    shadows.layers[1] = 6;
    shadows.near[1] = 0.25;
    shadows.presence[1] = 0.5;
    shadows.projections.set([3, 4, 5, 20], 4);
    const out = resolveWaterShade(2, shadows, createWaterShade());
    expect(out.still[2], 'presence 0 is no map').toBe(0);
    expect([...out.still.subarray(4, 8)]).toEqual([6, 0.25, 0.5, 0]);
    expect([...out.stillAt.subarray(4, 8)]).toEqual([3, 4, 5, 20]);
  });

  it('gives a live map to the lamp that owns it, by its number', () => {
    const shadows = createResolvedPointShadows(16);
    shadows.layers.fill(-1);
    shadows.liveLayers.fill(-1);
    shadows.liveLayers[2] = 12;
    shadows.liveNear[2] = 0.1;
    shadows.liveWeights[2] = 1;
    shadows.liveProjections.set([7, 8, 9, 30], 8);
    const out = resolveWaterShade(3, shadows, createWaterShade());
    expect(out.still[2 * 4 + 3]).toBe(1);
    expect(out.still[3], 'and to nobody else').toBe(0);
    expect(out.live[0]).toBe(12);
    expect(out.live[2]).toBe(1);
    expect([...out.liveAt.subarray(0, 4)]).toEqual([7, 8, 9, 30]);
  });

  it('forgets last frame`s maps where a profile has none', () => {
    const shadows = createResolvedPointShadows(16);
    shadows.layers.fill(3);
    shadows.presence.fill(1);
    shadows.liveLayers.fill(-1);
    const out = createWaterShade();
    resolveWaterShade(16, shadows, out);
    resolveWaterShade(16, null, out);
    for (let i = 0; i < 16; i++) expect(out.still[i * 4 + 2]).toBe(0);
  });
});
