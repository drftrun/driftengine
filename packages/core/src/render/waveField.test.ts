import { describe, expect, it } from 'vitest';
import { GERSTNER_GLSL } from './shaders/gerstner.ts';
import { GERSTNER_WAVES, createWavePoint, waterParticleAt, wavePointAt } from './waveField.ts';

describe('the wave field, where it is wanted off the device', () => {
  it('IS FLAT AT NO GAIN, standing at the water level with its face straight up', () => {
    const at = createWavePoint();
    wavePointAt(12, -7, 3.4, 1, 0, 0, at);
    expect([at.height, at.normalX, at.normalY, at.normalZ]).toEqual([0, 0, 1, 0]);
  });

  it('GIVES THE HEIGHT OF THE SURFACE OVER THE PLACE ASKED, which waves have carried there from elsewhere', () => {
    /*
     * A Gerstner surface moves every point sideways as well as up, so the water over (x, z) is the point that rested at some
     * other p with p + sideways(p) = (x, z). The answer is right when that point, moved, lands on the place asked.
     */
    const at = createWavePoint();
    for (const [x, z, t] of [
      [0, 0, 0],
      [5.5, -3, 1.25],
      [-20, 14, 9.7],
    ] as const) {
      wavePointAt(x, z, t, 0.8, 0.6, 1, at);
      expect(Math.abs(at.restX + at.sideX - x)).toBeLessThan(1e-4);
      expect(Math.abs(at.restZ + at.sideZ - z)).toBeLessThan(1e-4);
    }
  });

  it('STANDS WHERE THE SHADER PUTS THE SURFACE, at one place and moment worked out from the GLSL by itself', () => {
    /* From shaders/gerstner.ts's sum, carried out apart from this module: (3, -2) at 1.7 s, wind (0.8, 0.6), gain 0.9. */
    const at = wavePointAt(3, -2, 1.7, 0.8, 0.6, 0.9, createWavePoint());
    expect(at.height).toBeCloseTo(-0.58186, 4);
    expect(at.normalX).toBeCloseTo(0.08493, 4);
    expect(at.normalY).toBeCloseTo(0.99505, 4);
    expect(at.normalZ).toBeCloseTo(0.05164, 4);
  });

  it('HAS ONE TABLE OF WAVES, which the shader is written from', () => {
    /* The first wave: along x, steepness 0.115 over 34 m. */
    expect(GERSTNER_WAVES[0]).toEqual([1, 0, 0.115, 34]);
    for (const [x, z, steepness, length] of GERSTNER_WAVES)
      expect(GERSTNER_GLSL).toContain(
        `vec4(${[x, z, steepness, length].map((n) => n.toFixed(Math.max(1, `${n}`.split('.')[1]?.length ?? 0))).join(', ')})`,
      );
  });

  it('MOVES THE WATER AS FAST AS ITS PARTICLES GO ROUND: the speed given is the change of where one is, over time', () => {
    const [before, now, after] = [createWavePoint(), createWavePoint(), createWavePoint()];
    const h = 1e-4;
    for (const [rx, rz, t] of [
      [3, -2, 1.7],
      [-11, 7, 40.2],
    ] as const) {
      waterParticleAt(rx, rz, t - h, 0.8, 0.6, 0.9, before);
      waterParticleAt(rx, rz, t, 0.8, 0.6, 0.9, now);
      waterParticleAt(rx, rz, t + h, 0.8, 0.6, 0.9, after);
      expect(now.velX).toBeCloseTo((after.sideX - before.sideX) / (2 * h), 4);
      expect(now.velZ).toBeCloseTo((after.sideZ - before.sideZ) / (2 * h), 4);
      expect(now.velY).toBeCloseTo((after.height - before.height) / (2 * h), 4);
      /* Something is moving: a sea at this gain carries its water at tenths of a metre a second. */
      expect(Math.hypot(now.velX, now.velY, now.velZ)).toBeGreaterThan(0.05);
    }
  });

  it('FINDS THE PARTICLE THAT RESTED AT A PLACE WHERE THE SURFACE IS DRAWN, as asking at its drawn place finds it again', () => {
    const particle = createWavePoint();
    const asked = createWavePoint();
    waterParticleAt(3, -2, 1.7, 0.8, 0.6, 0.9, particle);
    wavePointAt(3 + particle.sideX, -2 + particle.sideZ, 1.7, 0.8, 0.6, 0.9, asked);
    expect(asked.restX).toBeCloseTo(3, 6);
    expect(asked.restZ).toBeCloseTo(-2, 6);
    expect(asked.height).toBeCloseTo(particle.height, 6);
    expect(asked.velX).toBeCloseTo(particle.velX, 6);
  });
});
