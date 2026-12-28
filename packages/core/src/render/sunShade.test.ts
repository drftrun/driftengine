import { describe, expect, it } from 'vitest';
import { createSunShade, resolveSunShade, type SunShadeScene } from './sunShade.ts';

/** An environment with a sun straight overhead and its shadow pass drawn, 60 m deep. */
function scene(over: Partial<SunShadeScene['env']> = {}): SunShadeScene {
  const matrix = new Float32Array(16);
  matrix[0] = matrix[5] = matrix[15] = 1;
  matrix[10] = 2 / 60;
  return {
    env: {
      directionalDir: [0, 1, 0],
      directionalColor: [1, 1, 1],
      shadowStrength: 0.8,
      shadowDepthSpan: 60,
      lightViewProj: matrix,
      ...over,
    },
    moving: matrix,
    layers: 5,
    mapSize: 2048,
    maxDistance: 1000,
    maxSlope: 8,
  };
}

describe('what a pass that is no mesh is told of the sun`s shadow', () => {
  it('is the environment`s strength, the map`s size and how deep each map goes', () => {
    const shade = resolveSunShade(scene(), createSunShade());
    expect([...shade.numbers]).toEqual([expect.closeTo(0.8, 6), 2048, 60, expect.closeTo(60, 3)]);
    expect(shade.layers).toBe(5);
  });

  it('is nothing where there is no map, no sun, or no pass was drawn this frame', () => {
    const none = (over: Partial<SunShadeScene>): number =>
      resolveSunShade({ ...scene(), ...over }, createSunShade()).numbers[0] as number;
    expect(none({ mapSize: 0 })).toBe(0);
    expect(none({ env: { ...scene().env, directionalColor: [0, 0, 0] } })).toBe(0);
    expect(none({ env: { ...scene().env, shadowStrength: 0 } })).toBe(0);
  });

  it('fades with a sun too low for the map, as a mesh`s does', () => {
    /* maxSlope 8 is a sun 7.1 degrees up. The fade begins at DIRECTIONAL_SHADOW_FADE_START of it. */
    const strengthAt = (degrees: number): number => {
      const up = (degrees * Math.PI) / 180;
      return resolveSunShade(
        scene({ directionalDir: [Math.cos(up), Math.sin(up), 0] }),
        createSunShade(),
      ).numbers[0] as number;
    };
    expect(strengthAt(45)).toBeCloseTo(0.8, 6);
    expect(strengthAt(5)).toBe(0);
  });

  it('follows a caster as far along the light as a mesh does along the ground', () => {
    /* At 45 degrees a metre of ray is 0.7071 m of ground, so 1000 m of ground are 1414.2 of ray. */
    const shade = resolveSunShade(
      scene({ directionalDir: [Math.SQRT1_2, Math.SQRT1_2, 0] }),
      createSunShade(),
    );
    expect(shade.reach[1]).toBeCloseTo(1414.21, 1);
    expect(shade.reach[0] as number).toBeLessThan(shade.reach[1] as number);
  });

  it('is finite under a sun straight overhead, where a ray covers no ground', () => {
    const shade = resolveSunShade(scene(), createSunShade());
    expect(Number.isFinite(shade.reach[0] as number)).toBe(true);
    expect(Number.isFinite(shade.reach[1] as number)).toBe(true);
  });
});
