import { expect, test } from 'vitest';
import { FarAway, solidBox, solidQuad, solidToMesh, transformSolid } from '@driftengine/core';
import type { MeshData } from '@driftengine/drft';
import { sidesOf } from './sidesOf.ts';
import type { Sides } from './sidesOf.ts';

/** A cube whose sides are each another colour, by the way they look: red to x, green up, blue to z, and half of that to the other ways. */
function cube(): MeshData {
  const mesh = solidToMesh(solidBox(1, 1, 1), [1, 1, 1]) as MeshData;
  const colors = Float32Array.from(mesh.normals, (n) => (n > 0.5 ? 1 : n < -0.5 ? 0.3 : 0));
  return { ...mesh, colors };
}
const texel = (
  sides: Sides,
  column: number,
  row: number,
  u: number,
  v: number,
  of: 'color' | 'normal' = 'color',
): number[] => {
  const cell = sides.width / sides.round;
  const at =
    ((row * cell + Math.floor(v * cell)) * sides.width + column * cell + Math.floor(u * cell)) * 4;
  return [...sides[of].subarray(at, at + 4)];
};

test('EACH PICTURE IS OF ITS OWN SIDE: the front, the right a quarter turn on, the back, and from above the top as well', () => {
  const sides = sidesOf([{ mesh: cube() }], { round: 4, heights: [0, 60], cell: 32 });
  expect([sides.width, sides.height, sides.reach.toFixed(3)]).toEqual([
    128,
    64,
    (Math.sqrt(0.75) * 1.02).toFixed(3),
  ]);
  expect(texel(sides, 0, 0, 0.5, 0.5)).toEqual([0, 0, 255, 255]);
  expect(texel(sides, 1, 0, 0.5, 0.5)).toEqual([255, 0, 0, 255]);
  const back = texel(sides, 2, 0, 0.5, 0.5);
  expect([back[0], back[1], back[2]! > 120 && back[2]! < 180]).toEqual([0, 0, true]);
  expect(texel(sides, 0, 1, 0.5, 0.35)).toEqual([0, 255, 0, 255]);
  expect(texel(sides, 0, 0, 0.03, 0.03)[3]).toBe(0);
  /* A face straight on looks straight out; the top, from sixty degrees up, leans up by thirty. */
  expect(texel(sides, 0, 0, 0.5, 0.5, 'normal')).toEqual([127, 127, 255, 255]);
  const [, y] = texel(sides, 0, 1, 0.5, 0.35, 'normal');
  expect((y! - 127.5) / 127.5).toBeCloseTo(-0.5, 1);
});

test('WHAT IS SHOWN IS THE SIDE THAT IS LOOKED AT, whichever way it is turned, and the card stands where the thing does', () => {
  const sheet = sidesOf([{ mesh: cube() }], { round: 4, heights: [0, 60], cell: 8 });
  const far = new FarAway({ most: 4, sheet: { ...sheet, middle: [0, 2, 1] } });
  far.put(10, 0, 0);
  far.put(10, 0, 0, Math.PI / 2, 2);
  far.look([10, 2, 50]);
  const cell = (i: number): number[] => [...far.data.uvRegions.subarray(i * 4, i * 4 + 4)];
  expect(cell(0)).toEqual([0.25, 0.5, 0, 0]);
  /* Turned a quarter, z looks to x: from z it is its own minus x that is seen, three quarters round. */
  expect(cell(1)).toEqual([0.25, 0.5, 0.75, 0]);
  const m = [...far.data.models.subarray(16, 32)].map((x) => Math.round(x * 1000) / 1000 + 0);
  expect(m.slice(12, 15)).toEqual([12, 4, 0]);
  /* It faces the eye, upright, as wide as the thing. */
  const n = [...far.data.models.subarray(0, 16)];
  expect(Math.hypot(n[0]!, n[1]!, n[2]!)).toBeCloseTo(sheet.reach * 2, 5);
  far.look([10, 80, 30]);
  expect(cell(0)[3]).toBe(0.5);
  for (const i of [0, 1]) {
    const [a, b, c, , d, e, f, , g, h, k] = far.data.models.subarray(i * 16, i * 16 + 16);
    expect(
      a! * (e! * k! - f! * h!) - b! * (d! * k! - f! * g!) + c! * (d! * h! - e! * g!),
    ).toBeGreaterThan(0);
    expect(e!).toBeGreaterThan(0);
  }
  far.put(0, 0, 0);
  far.put(0, 0, 0);
  expect(() => far.put(0, 0, 0)).toThrow('room for 4');
});

test('a hole in a picture is a hole in it, and what is behind shows through', () => {
  const back = solidToMesh(solidBox(1, 1, 0.1), [1, 0, 0]) as MeshData;
  const front = solidToMesh(
    transformSolid(solidQuad(1, 1), [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0.5, 1]),
    [1, 1, 1],
  ) as MeshData;
  const picture = { rgba: Uint8Array.from([0, 0, 0, 0, 0, 255, 0, 255]), width: 2, height: 1 };
  const sides = sidesOf([{ mesh: back }, { mesh: front, picture }], {
    round: 1,
    heights: [0],
    cell: 32,
  });
  expect(texel(sides, 0, 0, 0.4, 0.5)).toEqual([255, 0, 0, 255]);
  expect(texel(sides, 0, 0, 0.6, 0.5)).toEqual([0, 255, 0, 255]);
});
