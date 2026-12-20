import { describe, expect, test } from 'vitest';

import { Camera } from './camera.ts';
import type { WaterEdges } from './renderQuality.ts';
import { WAVES_BESIDE_GLSL } from './shaders/waterEdge.ts';
import { createResolvedWater, resolveWater } from './waterDraw.ts';
import { WAVES_TOGETHER, createResolvedWaterEdge, resolveWaterEdge } from './waterEdge.ts';
import type { WaterBody } from './waterRenderer.ts';

const SEA: WaterBody = { level: 0, deepColor: [0, 0, 0], shallowColor: [0, 0, 0], edge: {} };

/** A camera at `eye` looking at `to`, square, with its far plane at a hundred metres. */
function looking(
  eye: readonly [number, number, number],
  to: readonly [number, number, number],
): Camera {
  const camera = new Camera();
  camera.fovYDeg = 60;
  camera.near = 0.5;
  camera.far = 100;
  [camera.position[0], camera.position[1], camera.position[2]] = eye;
  camera.lookAt(...to);
  camera.updateMatrices(1);
  return camera;
}

function resolved(
  body: WaterBody,
  camera: Camera,
  { quality = 'full' as WaterEdges, seconds = 0, wind = 0, reversed = true, yDown = false } = {},
) {
  const water = createResolvedWater();
  resolveWater(body, camera.position[0], camera.position[2], 4, 250, 4000, wind, 0, water);
  const out = createResolvedWaterEdge();
  const drawn = resolveWaterEdge(
    body,
    quality,
    water,
    camera.position,
    camera.viewProjection,
    seconds,
    wind,
    0,
    reversed,
    yDown,
    out,
  );
  return { drawn, out };
}

const through = (m: ArrayLike<number>, v: readonly number[]): number[] => {
  const at = [0, 1, 2, 3].map((r) =>
    [0, 1, 2, 3].reduce((sum, c) => sum + (m[c * 4 + r] as number) * (v[c] as number), 0),
  );
  return at.map((one) => one / (at[3] as number));
};

describe('whether water has an edge in a frame', () => {
  const over = looking([0, 2, 0], [0, 0, 10]);

  test('ONLY WATER THAT ASKS FOR ONE, AND NONE OF IT WHERE BOTH ITS HALVES ARE NOTHING', () => {
    expect(resolved(SEA, over).drawn).toBe(true);
    expect(resolved({ ...SEA, edge: undefined }, over).drawn).toBe(false);
    expect(resolved({ ...SEA, edge: { foam: 0, wet: 0 } }, over).drawn).toBe(false);
    expect(resolved({ ...SEA, edge: { foam: 0 } }, over).drawn).toBe(true);
    expect(resolved({ ...SEA, visibility: 0 }, over).drawn).toBe(false);
  });

  test('the quality says which: none, 1 for the cheap one and 2 for all of it, with the two amounts beside it', () => {
    expect(resolved(SEA, over, { quality: 'off' }).drawn).toBe(false);
    expect([...resolved(SEA, over, { quality: 'cheap' }).out.edge]).toEqual([1, 1, 1]);
    const own = resolved({ ...SEA, edge: { foam: 1.5, wet: 0.5 } }, over).out.edge;
    expect([...own]).toEqual([2, 1.5, 0.5]);
  });

  test('NOT SEEN FROM UNDER THE WATER, WHICH IS WHERE THE WAVES HAVE IT AND NOT WHERE IT RESTS', () => {
    expect(resolved(SEA, looking([0, -1, 0], [0, -1, 10])).drawn).toBe(false);
    /*
     * In a gale, 1.4 m of wave and more, an eye twenty centimetres under the resting level is out of the water in a trough
     * and in it under a crest. Both have to come up in the time a swell takes to pass, or a low eye reads the level.
     */
    const low = looking([0, -0.2, 0], [0, -0.2, 10]);
    const seen = new Set(
      Array.from(
        { length: 20 },
        (_, i) => resolved(SEA, low, { wind: 8, seconds: i * 0.35 }).drawn,
      ),
    );
    expect(seen).toEqual(new Set([true, false]));
  });

  test('NO COPY OF THE DEPTH IS TAKEN FOR WATER THAT IS NOT IN THE PICTURE', () => {
    const pond = (centreX: number, centreZ: number): WaterBody => ({
      ...SEA,
      bounds: { centreX, centreZ, halfM: 3 },
    });
    expect(resolved(pond(0, 10), over).drawn, 'before the eye').toBe(true);
    expect(resolved(pond(0, -10), over).drawn, 'behind it').toBe(false);
    expect(resolved(pond(40, 10), over).drawn, 'well to one side').toBe(false);
    expect(resolved(pond(0, 120), over).drawn, 'past the far plane').toBe(false);
    /* Looking up at 45 degrees with 30 to each side of that, nothing under the horizon is seen. */
    expect(resolved(SEA, looking([0, 5, 0], [0, 15, 10])).drawn, 'a sea under the picture').toBe(
      false,
    );
  });
});

describe('where a pixel of the depth is in the world', () => {
  /* One place in view of the camera, and where it lands: worked through the camera's own matrix and each buffer's sense. */
  const camera = looking([3, 4, -2], [0, 0, 10]);
  const place = [1, 0.5, 6, 1];
  const [x, y, z] = through(camera.viewProjection, place) as [number, number, number];

  for (const [name, reversed, yDown, stored, row] of [
    ['WebGPU: rows from the top, depth reversed', true, true, 0.5 - 0.5 * z, 0.5 - 0.5 * y],
    ['WebGL2, reversed', true, false, 0.5 - 0.5 * z, 0.5 + 0.5 * y],
    ['WebGL2 where the context cannot reverse it', false, false, 0.5 + 0.5 * z, 0.5 + 0.5 * y],
  ] as const)
    test(`${name}: back to the same place, and from it to the same pixel`, () => {
      const { out } = resolved(SEA, camera, { reversed, yDown });
      /* A place on the screen goes from 0 to 1 each way, and the shader takes it to -1 to 1 before anything else. */
      const ndc = [(0.5 + 0.5 * x) * 2 - 1, row * 2 - 1, stored, 1];
      const back = through(out.depthToWorld, ndc);
      for (let i = 0; i < 3; i += 1) expect(back[i]).toBeCloseTo(place[i] as number, 2);
      const again = through(out.worldToDepth, place);
      for (let i = 0; i < 3; i += 1) expect(again[i]).toBeCloseTo(ndc[i] as number, 3);
    });
});

test('THE FOUR WAVES SIDE BY SIDE ARE THE FOUR THE SURFACE IS MADE OF', () => {
  /* The first of the table, 34 m long and 0.115 steep, by hand: k = 2pi/34, its height 0.115/k, and sqrt(9.81 k) a second. */
  const of = (name: string): number[] =>
    (new RegExp(`${name} = vec4\\(([^)]*)\\)`).exec(WAVES_BESIDE_GLSL)?.[1] ?? '')
      .split(',')
      .map(Number);
  expect(of('WAVE_K')[0]).toBeCloseTo(0.1848, 4);
  expect(of('WAVE_HIGH')[0]).toBeCloseTo(0.6223, 4);
  expect(of('WAVE_OMEGA')[0]).toBeCloseTo(1.3464, 4);
  /* The second runs along (0.6, 0.8), which is of length one already. */
  expect([of('WAVE_X')[1], of('WAVE_Z')[1]]).toEqual([0.6, 0.8]);
  /* And what the pass lets a pixel off by covers all four at their crests together. */
  expect(WAVES_TOGETHER).toBeCloseTo(
    of('WAVE_HIGH').reduce((sum, one) => sum + one, 0),
    5,
  );
});
