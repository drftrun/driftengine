import { describe, expect, test } from 'vitest';
import { createResolvedAtmosphere, resolveAtmosphere } from './atmosphere.ts';
import type { UnderwaterAtmosphere } from './atmosphere.ts';
import { createEnvironment } from './environment.ts';
import { atmosphereFog, createFogTarget, mediumFog } from './fog.ts';
import { createResolvedWater, resolveWater } from './waterDraw.ts';
import type { WaterBody } from './waterRenderer.ts';
import { PATCH_RESOLUTION, buildUnitSheet, buildWaterGrid } from './waterGrid.ts';
import { createWavePoint, waterParticleAt, wavePointAt } from './waveField.ts';
import { WaveOverEye } from './waveOverEye.ts';

const SEA: WaterBody = {
  level: 2,
  deepColor: [0, 0, 0],
  shallowColor: [0, 0, 0],
  agitation: 1,
};
const UNDER: UnderwaterAtmosphere = {
  surfaceY: 2,
  color: [0, 0.2, 0.2],
  fogDensity: 0.1,
  transitionDepth: 0.02,
  lens: 0.1,
};
const laid = (body: WaterBody, x: number, z: number) =>
  resolveWater(body, x, z, 2, 100, 400, 3, 0, createResolvedWater());
/** What the frame after goes by, once this one drew the body. */
function after(
  body: WaterBody,
  under: UnderwaterAtmosphere | null,
  x: number,
  z: number,
  at = 11.5,
) {
  const over = new WaveOverEye();
  over.begin();
  over.meet(body, under, [x, 0, z], laid(body, x, z), at);
  expect(over.height, 'not in the frame the water is drawn in: it began without').toBe(0);
  over.begin();
  return over;
}

describe('the wave over the eye', () => {
  /*
   * Against the sheet itself, as the vertex stage lays it: every corner carried by the waves, and the triangle that then lies
   * over the eye. The wave worked out for the very place is off that by centimetres, which an eye half in the water shows.
   */
  test('AN EYE IS IN THE WATER WHERE THE SHEET THAT IS DRAWN HAS IT, up on a crest and down in a trough', () => {
    const pool: WaterBody = {
      ...SEA,
      bounds: { centreX: 7, centreZ: -4, halfX: 30, halfZ: 50, forwardX: 0.6, forwardZ: 0.8 },
    };
    const heights: number[] = [];
    let off = 0;
    for (const body of [SEA, pool])
      for (let k = 0; k < 24; k += 1) {
        const [x, z] = [k * 1.37 - 9, k * 0.83 - 11];
        const w = laid(body, x, z);
        const grid = body.bounds ? buildUnitSheet(PATCH_RESOLUTION) : buildWaterGrid(100, 200, 400);
        const [fx, fz] = [w.forward[0] as number, w.forward[1] as number];
        const wave = createWavePoint();
        const drawn = Array.from({ length: grid.offsets.length / 2 }, (_, i) => {
          const u = (grid.offsets[i * 2] as number) * (w.span[0] as number);
          const v = (grid.offsets[i * 2 + 1] as number) * (w.span[1] as number);
          const rim = Math.max(
            Math.abs(u) / (w.nearHalf[0] as number),
            Math.abs(v) / (w.nearHalf[1] as number),
          );
          const t = Math.min(1, Math.max(0, (rim - 0.35) / 0.62));
          const restX = (w.origin[0] as number) + fz * u + fx * v;
          const restZ = (w.origin[1] as number) - fx * u + fz * v;
          const gain = w.waveGain * (1 - t * t * (3 - 2 * t));
          waterParticleAt(restX, restZ, 11.5, 1, 0, gain, wave);
          return [restX + wave.sideX, wave.height, restZ + wave.sideZ] as const;
        });
        let over = Number.NaN;
        for (let i = 0; i < grid.indices.length; i += 3) {
          const [p, q, r] = [0, 1, 2].map((c) => drawn[grid.indices[i + c] as number]) as [
            (typeof drawn)[number],
            (typeof drawn)[number],
            (typeof drawn)[number],
          ];
          const whole = (q[0] - p[0]) * (r[2] - p[2]) - (r[0] - p[0]) * (q[2] - p[2]);
          const b = ((x - p[0]) * (r[2] - p[2]) - (r[0] - p[0]) * (z - p[2])) / whole;
          const c = ((q[0] - p[0]) * (z - p[2]) - (x - p[0]) * (q[2] - p[2])) / whole;
          if (b < 0 || c < 0 || b + c > 1) continue;
          over = p[1] + b * (q[1] - p[1]) + c * (r[1] - p[1]);
          break;
        }
        const { height } = after(body, UNDER, x, z);
        expect(height, `over ${x.toFixed(1)}, ${z.toFixed(1)}`).toBeCloseTo(over, 3);
        heights.push(height);
        const there = wavePointAt(x, z, 11.5, 1, 0, w.waveGain, wave).height;
        if (!body.bounds) off = Math.max(off, Math.abs(there - height));
      }
    expect(Math.max(...heights), 'crests').toBeGreaterThan(0.1);
    expect(Math.min(...heights), 'troughs').toBeLessThan(-0.1);
    expect(off, 'what the wave of the very place is off by').toBeGreaterThan(0.005);
  });

  test('A HEIGHT OF THE CALLER’S OWN IS TAKEN AS IT IS, so waves it has added are not had twice', () => {
    expect(after(SEA, { ...UNDER, surfaceY: 2.3 }, 3, 5).height).toBe(0);
    expect(after(SEA, null, 3, 5).height).toBe(0);
    expect(after({ ...SEA, waveScale: 0 }, UNDER, 3, 5).height).toBe(0);
  });

  test('A pool has waves in its middle and none at its rim, and the eye past it is over none', () => {
    const pool = {
      ...SEA,
      bounds: { centreX: 40, centreZ: 0, halfX: 10, halfZ: 30, forwardX: 1, forwardZ: 0 },
    };
    /* Turned a quarter: its long side, which is its own z, lies along the world's x. */
    expect(Math.abs(after(pool, UNDER, 45, 2).height)).toBeGreaterThan(0.01);
    expect(
      Math.abs(after(pool, UNDER, 62, 0).height),
      'three quarters of the long way',
    ).toBeGreaterThan(0);
    expect(Math.abs(after(pool, UNDER, 45, 9.8).height), 'at the short side’s rim').toBeLessThan(
      0.01,
    );
    expect(after(pool, UNDER, 90, 0).height, 'past it').toBe(0);
  });

  test('A frame that draws no water goes by the level as it was said', () => {
    const over = after(SEA, UNDER, 3, 5);
    expect(over.height).not.toBe(0);
    over.begin();
    expect(over.height).toBe(0);
  });
});

describe('what a look goes through', () => {
  const none = { height: 0, crest: 0 };

  test('IS WHAT IT WOULD BE WITH THE SURFACE SAID THAT MUCH HIGHER, in every number of it', () => {
    const env = createEnvironment();
    for (const eye of [1.5, 1.9, 2, 2.05, 2.4])
      for (const height of [-0.3, 0, 0.25]) {
        env.underwater = { ...UNDER, surfaceY: 2 + height };
        const said = resolveAtmosphere(env, eye, none, createResolvedAtmosphere());
        env.underwater = UNDER;
        const seen = resolveAtmosphere(
          env,
          eye,
          { height, crest: height },
          createResolvedAtmosphere(),
        );
        /* But for where rain ends, which is told by itself below. */
        expect({ ...seen, underwaterSurfaceY: 0 }).toEqual({ ...said, underwaterSurfaceY: 0 });
      }
  });

  /*
   * By the height over the eye alone, the top of a post under a wave was seen as through air: a hard level line across the
   * picture, with the sheet that covers it well above. What stands over the water is behind that sheet, or in its window.
   */
  test('A POST UNDER A WAVE IS IN THE WATER, though it stands higher than the water over the eye', () => {
    const env = createEnvironment();
    env.fogDensity = 0;
    env.underwater = { ...UNDER, fogMode: 'exponential', absorption: [0.3, 0, 0], window: true };
    const over = after(SEA, UNDER, 21, 5);
    const eye = 2 + over.height - 0.15;
    const tint = (y: number): number => {
      const fog = atmosphereFog(env, eye, over, createFogTarget());
      return mediumFog(fog, 6, y);
    };
    const wet = 1 - Math.exp(-0.1 * 6);
    expect(tint(eye), 'level').toBeCloseTo(wet, 5);
    expect(tint(eye + 0.25), 'ten centimetres over the water that is over the eye').toBeCloseTo(
      wet,
      5,
    );
    expect(over.crest, 'the four waves of a full sea, one on another').toBeCloseTo(
      1.35 * 1.0711,
      3,
    );
  });

  test('RAIN ENDS AT THE STILL LEVEL FOR AN EYE IN THE AIR, whatever wave is over it', () => {
    const env = createEnvironment();
    env.underwater = UNDER;
    const seen = (eye: number, height: number) =>
      resolveAtmosphere(env, eye, { height, crest: 0.9 }, createResolvedAtmosphere());
    expect(seen(4, -0.3).underwaterSurfaceY).toBe(2);
    expect(seen(4, 0.3).underwaterSurfaceY).toBe(2);
    expect(seen(1, 0.3).underwaterSurfaceY).toBeCloseTo(2.9, 9);
  });

  test('and with no water in the profile there is none, however high the waves', () => {
    const env = createEnvironment();
    env.underwater = UNDER;
    expect(resolveAtmosphere(env, 0, false, createResolvedAtmosphere()).underwaterFactor).toBe(0);
  });
});
