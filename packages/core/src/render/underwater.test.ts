import { describe, expect, test } from 'vitest';
import { createResolvedAtmosphere, resolveAtmosphere } from './atmosphere.ts';
import type { UnderwaterAtmosphere } from './atmosphere.ts';
import { createEnvironment } from './environment.ts';
import { atmosphereFog, createFogTarget, mediumColour, mediumFog, mediumGlow } from './fog.ts';
import { waterTakes } from './fog.ts';

/**
 * What it is to look about under water: lighter up than down, darker the deeper one is, red gone before green, and the light
 * from above where the sun is. Every one of them is asked for, and a world that asks for none is drawn as it was.
 */
const PLAIN: UnderwaterAtmosphere = {
  surfaceY: 10,
  color: [0.1, 0.4, 0.4],
  fogDensity: 0.1,
  transitionDepth: 0.1,
};

function seen(water: UnderwaterAtmosphere, eyeY: number) {
  const env = createEnvironment();
  env.fogColor = [0.7, 0.8, 0.9];
  env.directionalDir = [0, 0.6, 0.8];
  env.underwater = water;
  return atmosphereFog(env, eyeY, true, createFogTarget());
}

describe('under water', () => {
  test('A WATER THAT SAYS NOTHING NEW IS THE WATER IT WAS: one colour every way, at any depth, and nothing taken', () => {
    for (const eyeY of [9, 0, -40]) {
      const fog = seen(PLAIN, eyeY);
      for (const look of [-1, 0, 1])
        expect(mediumColour(fog, look)).toEqual([...new Float32Array([0.1, 0.4, 0.4])]);
      expect(waterTakes(fog, 30, eyeY)).toEqual([1, 1, 1]);
      /* The same squared law: at a tenth a metre, ten metres leave 1/e. */
      expect(mediumFog(fog, 10, eyeY)).toBeCloseTo(0.632121, 5);
      expect(mediumGlow(fog, 10, eyeY, [0, 0.6, 0.8], [0, 0, 0])).toEqual([0, 0, 0]);
    }
  });

  test('ITS COLOUR IS THE SURFACE’S STRAIGHT UP, its own looking level, and as much darker straight down', () => {
    const fog = seen({ ...PLAIN, surfaceColor: [0.2, 0.8, 0.6] }, 5);
    const [up, level, down] = [1, 0, -1].map((look) => mediumColour(fog, look));
    /* Within a hundredth, which is what keeps a black colour from being divided by. */
    [0.2, 0.8, 0.6].forEach((c, i) => expect(up?.[i]).toBeCloseTo(c, 1));
    [0.1, 0.4, 0.4].forEach((c, i) => expect(level?.[i]).toBeCloseTo(c, 5));
    [0.05, 0.2, 0.2667].forEach((c, i) => expect(down?.[i]).toBeCloseTo(c, 1));
  });

  test('IT IS DARKER THE DEEPER THE EYE IS, and lighter toward where the light comes from', () => {
    const water = { ...PLAIN, darkening: 0.1 };
    const level = (eyeY: number) => mediumColour(seen(water, eyeY), 0)[1];
    /* e^-0.1 a metre: ten metres down there is 0.3679 of it, twenty down 0.1353. */
    expect(level(0) / 0.4).toBeCloseTo(0.367879, 4);
    expect(level(-10) / 0.4).toBeCloseTo(0.135335, 4);
    const at = seen(water, 0);
    expect(mediumColour(at, 1)[1]).toBeGreaterThan(mediumColour(at, 0)[1] * 1.3);
    expect(mediumColour(at, -1)[1]).toBeLessThan(mediumColour(at, 0)[1] / 1.3);
  });

  test('A METRE OF WATER TAKES EACH COLOUR AT ITS OWN RATE, of what lies in the water alone', () => {
    const fog = seen({ ...PLAIN, absorption: [0.3, 0.1, 0] }, 5);
    const [r, g, b] = waterTakes(fog, 10, 5);
    expect(r).toBeCloseTo(Math.exp(-3), 5);
    expect(g).toBeCloseTo(Math.exp(-1), 5);
    expect(b).toBe(1);
    /* Something 5 m above the surface seen from 5 m under it: half of the way is air. */
    expect(waterTakes(fog, 10, 15)[1]).toBeCloseTo(Math.exp(-0.5), 5);
    expect(mediumFog(fog, 10, 15)).toBeCloseTo(1 - Math.pow(2, -0.25 * 1.442695), 5);
  });

  test('THE LIGHT FROM ABOVE IS WHERE THE WATER BENDS IT TO, and is hidden as the water hides', () => {
    const sun = { color: [2, 2, 1] as [number, number, number], exponent: 8 };
    const fog = seen({ ...PLAIN, sunGlow: sun }, 5);
    /* Out of the air at 0.8 across, 0.6 across in water, so 0.8 up: Snell at 1.333. */
    const [x, y, z] = fog.glowDirection;
    expect([x, y, z].map((c) => Number(c.toFixed(3)))).toEqual([0, 0.8, 0.6]);
    const toward = mediumGlow(fog, 10, 13, fog.glowDirection, [0, 0, 0]);
    const across = mediumGlow(fog, 10, 5, [1, 0, 0], [0, 0, 0]);
    expect(toward[0]).toBeGreaterThan(0.4);
    expect(across[0]).toBeCloseTo(0, 5);
    /* And none of it in the air, whose own glow is another. */
    expect(
      mediumGlow(seen({ ...PLAIN, sunGlow: sun }, 12), 10, 13, [0, 0.8, 0.6], [0, 0, 0]),
    ).toEqual([0, 0, 0]);
  });

  test('WHERE THE SURFACE CROSSES THE LENS, what is looked down on is water and what is looked up at is air', () => {
    const fog = seen({ ...PLAIN, transitionDepth: 0.02, lens: 0.2 }, 10);
    expect(mediumColour(fog, 0.5)[0]).toBeCloseTo(0.7, 5);
    expect(mediumColour(fog, -0.5)[0]).toBeCloseTo(0.1, 5);
    expect(mediumColour(fog, 0)[0]).toBeCloseTo(0.4, 5);
    /* Well under and well over it there is one medium. */
    for (const look of [-1, 1]) {
      expect(
        mediumColour(seen({ ...PLAIN, transitionDepth: 0.02, lens: 0.2 }, 9), look)[0],
      ).toBeCloseTo(0.1, 5);
      expect(
        mediumColour(seen({ ...PLAIN, transitionDepth: 0.02, lens: 0.2 }, 11), look)[0],
      ).toBeCloseTo(0.7, 5);
    }
  });

  test('BY THE EVEN LAW WHAT IS NEAR IS IN THE WATER TOO, and as much is gone at one over its density', () => {
    const fog = seen({ ...PLAIN, fogMode: 'exponential' }, 5);
    expect(mediumFog(fog, 1, 5)).toBeCloseTo(0.0951626, 5);
    expect(mediumFog(fog, 10, 5)).toBeCloseTo(0.632121, 5);
    expect(mediumFog(seen(PLAIN, 5), 1, 5)).toBeCloseTo(0.0099502, 5);
  });

  test('numbers a maker may write by mistake are held', () => {
    const env = createEnvironment();
    env.underwater = {
      ...PLAIN,
      color: [0, 0, 0],
      surfaceColor: [1, 1, 1],
      darkening: -3,
      absorption: [-1, Number.NaN, 2],
      lens: -4,
    };
    const m = resolveAtmosphere(env, -500, true, createResolvedAtmosphere());
    for (const value of [...m.underwater, ...m.underwaterRise, ...m.underwaterColor])
      expect(Number.isFinite(value)).toBe(true);
    expect([...m.underwater].slice(1)).toEqual([0, 0, 2]);
  });
});
