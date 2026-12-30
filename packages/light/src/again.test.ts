import { unpackRgb9e5 } from '@driftengine/core';
import { expect, test } from 'vitest';
import { room, sheet } from '../test/rooms.ts';
import { bakeLight } from './bake.ts';
import type { BakeOptions, BakedLight } from './bake.ts';
import type { BakeMesh, BakeScene } from './scene.ts';

const QUICK: BakeOptions = { threads: 0, density: 3, rays: 8, bounces: 1 };
const lamp = (x: number, r = 6) => ({
  x,
  y: 2.6,
  z: 2,
  r,
  g: 6,
  b: 6,
  radius: 7,
  sourceRadius: 0.05,
});
/** A table's top, a metre and a half square and a metre over the floor. */
const top = (x: number): BakeMesh => ({
  mesh: sheet([x - 0.75, 1, 1.25], [0, 0, 1.5], [1.5, 0, 0]),
  material: { twoSided: true },
});
/** A hall 30 metres long with a lamp at either end, and a table under one of them. */
const hall = (table: number, more: Partial<BakeScene> = {}): BakeScene => ({
  meshes: [...room(30, 3, 4), top(table)],
  lamps: [lamp(4), lamp(26)],
  ...more,
});

/** The light on the floor, along its middle: how bright at every half a metre. */
function floor({ layout, pages }: BakedLight): number[] {
  const laid = layout.meshes[0]!;
  const { positions, lightmapUvs } = laid.mesh;
  const { width, height, irradiance } = pages[laid.page]!;
  const word = [0, 0, 0];
  /* The floor's four corners say how far across its light a place is. */
  const at = (x: number, z: number): [number, number] => {
    const uv = (v: number, c: number): number => lightmapUvs![v * 2 + c]!;
    const corner = (cx: number, cz: number): number =>
      [0, 1, 2, 3].find((v) => positions[v * 3] === cx && positions[v * 3 + 2] === cz)!;
    const [o, alongX, alongZ] = [corner(0, 0), corner(30, 0), corner(0, 4)];
    return [0, 1].map(
      (c) =>
        uv(o, c) + ((uv(alongX, c) - uv(o, c)) * x) / 30 + ((uv(alongZ, c) - uv(o, c)) * z) / 4,
    ) as [number, number];
  };
  return Array.from({ length: 59 }, (_, i) => {
    const [u, v] = at(0.5 + i * 0.5, 2);
    unpackRgb9e5(irradiance[Math.floor(v * height) * width + Math.floor(u * width)]!, word);
    return word[1]!;
  });
}

test('A TABLE THAT WAS MOVED IS TRACED AGAIN WITH WHAT IS ROUND IT, and the other end of the hall keeps its light', async () => {
  const was = await bakeLight(hall(4), QUICK);
  const next = await bakeLight(hall(6), { ...QUICK, before: was.before, reach: 2 });
  const whole = await bakeLight(hall(6), QUICK);
  expect(whole.numbers.traced).toBe(whole.numbers.texels);
  expect(next.numbers.traced / next.numbers.texels).toBeGreaterThan(0.17);
  expect(next.numbers.traced / next.numbers.texels).toBeLessThan(0.6);
  const [before, now, right] = [floor(was), floor(next), floor(whole)];
  /* Under where it stood it is light now, under where it stands it is dark, as in a whole bake. */
  expect(now[7]! / before[7]!).toBeGreaterThan(2);
  for (const [i, value] of now.entries())
    expect(Math.abs(value - right[i]!), `${0.5 + i * 0.5} m along`).toBeLessThan(
      0.12 * Math.max(...right) + 0.02,
    );
  /* And what was kept is what it was, to the bit, before it was cleaned. */
  const far = next.before.places.findIndex((x, i) => i % 6 === 0 && x > 25) / 6;
  const same =
    was.before.places.findIndex(
      (_, i) =>
        i % 6 === 0 &&
        [0, 1, 2, 3, 4, 5].every(
          (c) => was.before.places[i + c] === next.before.places[far * 6 + c],
        ),
    ) / 6;
  const part = was.before.parts.length - 2;
  expect([...next.before.light[part]!.subarray(far * 8, far * 8 + 8)]).toEqual([
    ...was.before.light[part]!.subarray(same * 8, same * 8 + 8),
  ]);
}, 60_000);

test('WHERE NOTHING CHANGED NOTHING IS TRACED, a lamp is traced as far as it shines, and another sky is everything', async () => {
  const was = await bakeLight(hall(4), QUICK);
  expect((await bakeLight(hall(4), { ...QUICK, before: was.before })).numbers.traced).toBe(0);
  const dimmed = await bakeLight(hall(4, { lamps: [lamp(4), lamp(26, 1)] }), {
    ...QUICK,
    before: was.before,
    reach: 1,
  });
  const share = dimmed.numbers.traced / dimmed.numbers.texels;
  expect(share).toBeGreaterThan(0.25);
  expect(share).toBeLessThan(0.6);
  for (const more of [{ sky: { above: [0.1, 0.1, 0.1], below: [0, 0, 0] } as const }, {}]) {
    const other = await bakeLight(hall(4, more), {
      ...QUICK,
      ...('sky' in more ? {} : { rays: 16 }),
      before: was.before,
    });
    expect(other.numbers.traced).toBe(other.numbers.texels);
  }
}, 60_000);
