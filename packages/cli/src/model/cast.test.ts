import type { MeshData } from '@driftengine/drft';
import { expect, it } from 'vitest';
import { castOnto } from './cast.ts';

/** A sheet of cloth over x and z, so high at each place, in so many squares a side, a metre wide. Its picture goes as x and z do. */
const sheet = (
  high: (x: number, z: number) => number,
  n = 1,
  colour?: (x: number) => number,
): MeshData => {
  const [positions, colors, uvs, indices]: number[][] = [[], [], [], []];
  for (let j = 0; j <= n; j++)
    for (let i = 0; i <= n; i++) {
      const [x, z] = [i / n, j / n];
      positions!.push(x, high(x, z), z);
      colors!.push(...[1, 1, 1].map((c) => c * (colour?.(x) ?? 1)));
      uvs!.push(x, z);
    }
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const o = j * (n + 1) + i;
      indices!.push(o, o + n + 1, o + 1, o + 1, o + n + 1, o + n + 2);
    }
  const count = positions!.length / 3;
  const normals = new Float32Array(count * 3);
  for (let v = 0; v < count; v++) {
    const [x, z, e] = [positions![v * 3]!, positions![v * 3 + 2]!, 1e-4];
    const [a, b] = [
      (high(x + e, z) - high(x - e, z)) / (2 * e),
      (high(x, z + e) - high(x, z - e)) / (2 * e),
    ];
    const long = Math.hypot(a, 1, b);
    normals.set([-a / long, 1 / long, -b / long], v * 3);
  }
  return {
    positions: new Float32Array(positions!),
    normals,
    colors: new Float32Array(colors!),
    emissive: new Float32Array(count),
    uvs: new Float32Array(uvs!),
    indices: new Uint32Array(indices!),
  } as MeshData;
};
const HOW = { size: 64, outside: 0.05, within: 0.1, rays: 64, reach: 1, free: 2 };
const at = (picture: Uint8Array, x: number, y: number): number[] => [
  ...picture.subarray((y * 64 + x) * 4, (y * 64 + x) * 4 + 3),
];

it('A SLOPE OF THE DETAILED ONE IS THAT SLOPE IN THE PICTURE OF THE PLAIN ONE', () => {
  /* It rises by 1 in 10 along the picture: its normal leans back by that, 127.5 - 127.5 · 0.1 / √1.01 = 114.8. */
  const { normal, met } = castOnto(
    sheet(() => 0),
    [sheet((x) => x * 0.1 - 0.05, 4)],
    HOW,
  );
  expect(met).toBeGreaterThan(0.98);
  const [x, y, z] = at(normal, 32, 32);
  expect(x).toBeCloseTo(115, -0.5);
  expect(Math.abs(y! - 127.5)).toBeLessThan(1);
  expect(z).toBeCloseTo(254, -0.5);
  /* And across it, where it rises with z. */
  const across = at(
    castOnto(
      sheet(() => 0),
      [sheet((_, z) => z * 0.1 - 0.05, 4)],
      HOW,
    ).normal,
    32,
    32,
  );
  expect(Math.abs(across[0]! - 127.5)).toBeLessThan(1);
  expect(Math.abs(Math.abs(across[1]! - 127.5) - 12.7)).toBeLessThan(1);
});

it('WHERE THERE IS NOTHING OF THE DETAILED ONE THE PLAIN ONE IS AS IT WAS', () => {
  const { normal, shut, met } = castOnto(
    sheet(() => 0),
    [sheet(() => 5)],
    HOW,
  );
  expect(met).toBe(0);
  expect(at(normal, 10, 50)).toEqual([128, 128, 255]);
  expect(shut![(50 * 64 + 10) * 4]).toBe(255);
});

it('HOW SHUT IN A PLACE IS IS TOLD: open on a plain, half of the sky at the foot of a wall', () => {
  const plain = castOnto(
    sheet(() => 0),
    [sheet(() => 0.01, 2)],
    HOW,
  ).shut!;
  expect(plain[(32 * 64 + 32) * 4]).toBe(255);
  /* A wall that goes up past the middle, all but straight: beside it half of what comes from above is gone. */
  const wall = (x: number): number => (x > 0.503 ? Math.min(3, (x - 0.503) * 300) : 0);
  const { shut } = castOnto(
    sheet(() => 0),
    [sheet(wall, 100)],
    { ...HOW, rays: 256 },
  );
  const foot = shut![(32 * 64 + 31) * 4]!;
  expect(foot / 255).toBeGreaterThan(0.45);
  expect(foot / 255).toBeLessThan(0.56);
  expect(shut![(32 * 64 + 3) * 4]! / 255).toBeGreaterThan(0.75);
});

it('WHAT IS PAINTED ON ITS POINTS COMES ALONG AS A PICTURE, in what a picture is stored in', () => {
  /* Half as bright, linear, is 188 of 255 in a picture. */
  const { colour } = castOnto(
    sheet(() => 0),
    [
      sheet(
        () => 0.01,
        2,
        (x) => (x < 0.6 ? 0.5 : 0.5),
      ),
    ],
    HOW,
  );
  expect(at(colour!, 32, 32)).toEqual([188, 188, 188]);
  expect(
    castOnto(
      sheet(() => 0),
      [sheet(() => 0.01, 2)],
      HOW,
    ).colour,
  ).toBeNull();
});

it('A SHEET ON WHICH PLACES LIE ON EACH OTHER IS REFUSED, and one that has none', () => {
  const twice = sheet(() => 0, 2);
  twice.uvs!.forEach((x, i) => (twice.uvs![i] = Math.abs(x - 0.5)));
  expect(() => castOnto(twice, [sheet(() => 0)], HOW)).toThrow(/on each other/);
  const { uvs: _, ...none } = sheet(() => 0);
  expect(() => castOnto(none as MeshData, [sheet(() => 0)], HOW)).toThrow(/no coordinates/);
});
