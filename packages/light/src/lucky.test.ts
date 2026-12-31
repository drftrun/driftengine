import { unpackRgb9e5 } from '@driftengine/core';
import { expect, test } from 'vitest';
import { bakeLight } from './bake.ts';
import { room, sheet } from '../test/rooms.ts';

/** A room with a bright panel a centimetre before one wall, in a frame that stands out round it: the frame has hundreds of times the light of anything else, and hardly a ray meets it. */
function framed() {
  const [x, y, z] = [7.99, 1.6, 3];
  const [w, h, out] = [0.115, 0.315, 0.1];
  const frame = [
    sheet([x, y - h - 0.02, z - w], [0, 0, w * 2], [-out, 0, 0]),
    sheet([x, y + h + 0.02, z - w], [-out, 0, 0], [0, 0, w * 2]),
    sheet([x, y - h, z - w - 0.02], [-out, 0, 0], [0, h * 2, 0]),
    sheet([x, y - h, z + w + 0.02], [0, h * 2, 0], [-out, 0, 0]),
  ].map((mesh) => ({ mesh, role: 'around' as const, material: { twoSided: true } }));
  const panel = {
    x,
    y,
    z,
    r: 373,
    g: 239,
    b: 127,
    rightX: 0,
    rightY: 0,
    rightZ: 1,
    upX: 0,
    upY: 1,
    upZ: 0,
    halfWidth: w,
    halfHeight: h,
    twoSided: false,
    range: 60,
  };
  return {
    meshes: [...room(8, 3, 6), ...frame],
    panels: [panel],
    falloff: 'inverseSquare' as const,
  };
}
const places = Float32Array.from(
  Array.from({ length: 30 }, (_, i) => [
    1 + (i % 5),
    0.5 + (i % 3),
    0.7 + Math.floor(i / 5),
  ]).flat(),
);

test('NO PLACE IN THE AIR IS SEVERAL TIMES TOO BRIGHT FOR ONE RAY that met the wall beside a lamp, whatever the seed', async () => {
  const all: number[][] = [];
  for (let seed = 1; seed <= 12; seed++) {
    const { samples } = await bakeLight(framed(), {
      threads: 0,
      density: 0.2,
      rays: 8,
      seed,
      samples: places,
    });
    all.push(Array.from({ length: places.length / 3 }, (_, i) => samples!.light[i * 27]!));
  }
  const worst = all[0]!.map((_, i) => {
    const seen = all.map((one) => one[i]!).sort((a, b) => a - b);
    return seen.at(-1)! / seen[6]!;
  });
  /* 2.8 without, in this room; and it had to be somewhere. */
  expect(Math.max(...worst)).toBeLessThan(1.6);
});

test('A FEW RAYS FOR A LOOK COME NEARER TO A BAKE FOR GOOD: the light of a spot beside a lamp is not left on the walls in patches', async () => {
  const page = async (rays: number, seed: number): Promise<Float32Array> => {
    const { pages } = await bakeLight(framed(), { threads: 0, density: 2, rays, seed });
    const word = new Float32Array(3);
    return Float32Array.from(pages[0]!.irradiance, (packed) => {
      unpackRgb9e5(packed, word, 0);
      return word[1]!;
    });
  };
  const good = await page(256, 99);
  let [miss, many] = [0, 0];
  for (const seed of [1, 2, 3]) {
    const quick = await page(32, seed);
    good.forEach((is, i) => {
      if (is <= 1e-3) return;
      miss += Math.abs(quick[i]! - is) / is;
      many += 1;
    });
  }
  /* By 0.11, and by 0.15 without. */
  expect(miss / many).toBeLessThan(0.13);
});
