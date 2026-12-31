import type { MeshData } from '@driftengine/drft';
import { expect, test } from 'vitest';
import type { Measured } from './body.ts';
import { sewnOn } from './sewnOn.ts';

/** Hips at a metre, a chest at a metre and forty, and a neck over that; no more of anybody is asked. */
const WHO = {
  thighs: [
    [0.09, 1, 0],
    [-0.09, 1, 0],
  ],
  hipY: 1,
  neckAt: [0, 1.45, 0],
  limbs: [{ line: [[0.18, 1.4, 0]] }, { line: [[-0.18, 1.4, 0]] }],
} as unknown as Measured;
/** A sheet before them and one behind, from a height up to another, a corner every two centimetres. */
const cloth = (low: number, high: number): MeshData => {
  const [positions, normals]: [number[], number[]] = [[], []];
  for (const way of [1, -1])
    for (let y = low; y <= high; y += 0.02)
      for (let x = -0.2; x <= 0.2; x += 0.02) {
        positions.push(x, y, 0.1 * way);
        normals.push(0, 0, way);
      }
  return {
    positions: Float32Array.from(positions),
    normals: Float32Array.from(normals),
  } as unknown as MeshData;
};
/** Where any of it stands higher by more than half a millimetre: on which side of a garment, and from where to where. */
function where(mesh: MeshData, of: ReturnType<typeof sewnOn>) {
  const found: { x: number; y: number; z: number }[] = [];
  for (const { across, up, high } of of)
    across.forEach((a, v) => {
      if (Number.isNaN(a) || high(a, up[v]!) < 0.0005) return;
      const [x, y, z] = [0, 1, 2].map((c) => mesh.positions[v * 3 + c]!) as [
        number,
        number,
        number,
      ];
      found.push({ x, y, z });
    });
  return found;
}
const NONE = { pockets: false, fly: false, stitched: false };

test('TROUSERS HAVE A POCKET ON EACH SIDE BEHIND AND ONE TO PUT A HAND IN BEFORE, and a top one over its heart', () => {
  const legs = cloth(0.5, 1.1);
  const on = where(legs, sewnOn(legs, WHO, { ...NONE, pockets: true }, []));
  const behind = on.filter(({ z }) => z < 0);
  for (const side of [1, -1]) {
    const own = behind.filter(({ x }) => x * side > 0);
    const [xs, ys] = [own.map(({ x }) => Math.abs(x)), own.map(({ y }) => y)];
    expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThan(0.09);
    expect(Math.max(...xs) - Math.min(...xs)).toBeLessThan(0.14);
    expect(Math.max(...ys)).toBeLessThan(1.05);
    expect(Math.min(...ys)).toBeGreaterThan(0.86);
    expect(on.some(({ x, z }) => z > 0 && x * side > 0.05)).toBe(true);
  }
  const shirt = cloth(0.9, 1.5);
  const chest = where(shirt, sewnOn(shirt, WHO, { ...NONE, pockets: true }, []));
  expect(chest.length).toBeGreaterThan(8);
  expect(chest.every(({ x, y, z }) => z > 0 && x > 0 && y > 1.15 && y < 1.4)).toBe(true);
});

test('A ROW OF STITCHES IS THREAD AND GAP, beside a seam and not on it; a fly is before, and what was not asked for is not there', () => {
  const legs = cloth(0.5, 1.1);
  expect(sewnOn(legs, WHO, NONE, [])).toEqual([]);
  const seam = Float32Array.from(
    { length: legs.positions.length / 3 },
    (_, v) => legs.positions[v * 3]!,
  );
  const [{ high }] = sewnOn(legs, WHO, { ...NONE, stitched: true }, [seam]) as [
    ReturnType<typeof sewnOn>[number],
  ];
  const along = Array.from({ length: 200 }, (_, i) => high(0.0055, i * 0.0002));
  const starts = along.filter((h, i) => h > 0.0001 && (along[i - 1] ?? 0) <= 0.0001).length;
  /* Four centimetres of it, a stitch every four millimetres and a fifth. */
  expect(starts).toBeGreaterThanOrEqual(9);
  expect(starts).toBeLessThanOrEqual(10);
  expect(high(0, 0.001)).toBe(0);
  expect(high(-0.0055, 0.001)).toBeCloseTo(high(0.0055, 0.001), 9);
  const fly = sewnOn(legs, WHO, { ...NONE, fly: true }, [])[0]!;
  expect(fly.across.every((a, v) => Number.isNaN(a) === legs.normals[v * 3 + 2]! < 0)).toBe(true);
});
