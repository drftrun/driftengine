import type { MeshData } from '@driftengine/drft';
import { expect, it } from 'vitest';
import { onOneSheet } from './sheets.ts';

const flat = (faces: readonly (readonly (readonly [number, number])[])[], z = 0): MeshData => {
  const at = faces.flat().map(([x, y]) => [x, y, z]);
  return {
    positions: new Float32Array(at.flat()),
    normals: new Float32Array(at.flatMap(() => [0, 0, 1])),
    colors: new Float32Array(at.length * 3).fill(1),
    emissive: new Float32Array(at.length),
    indices: new Uint32Array(at.map((_, i) => i)),
  } as MeshData;
};
/** How long each side of a triangle is on the sheet for a metre of it. */
const scales = ({ positions: p, uvs, indices }: MeshData): number[] =>
  [...indices].map((a, i) => {
    const b = indices[i % 3 === 2 ? i - 2 : i + 1]!;
    return (
      Math.hypot(uvs![a * 2]! - uvs![b * 2]!, uvs![a * 2 + 1]! - uvs![b * 2 + 1]!) /
      Math.hypot(...[0, 1, 2].map((c) => p[a * 3 + c]! - p[b * 3 + c]!))
    );
  });
/** Of `n` by `n` places on the sheet, how many have a triangle over them and how many two. */
const covered = (meshes: readonly MeshData[], n = 256): readonly [number, number] => {
  const over = new Uint8Array(n * n);
  for (const { uvs, indices } of meshes)
    for (let t = 0; t < indices.length; t += 3) {
      const [a, b, c] = [0, 1, 2].map((k) => [
        uvs![indices[t + k]! * 2]! * n,
        uvs![indices[t + k]! * 2 + 1]! * n,
      ]) as [number[], number[], number[]];
      const whole = (b[0]! - a[0]!) * (c[1]! - a[1]!) - (c[0]! - a[0]!) * (b[1]! - a[1]!);
      for (let y = 0; y < n; y++)
        for (let x = 0; x < n; x++) {
          const v =
            ((x + 0.5 - a[0]!) * (c[1]! - a[1]!) - (c[0]! - a[0]!) * (y + 0.5 - a[1]!)) / whole;
          const w =
            ((b[0]! - a[0]!) * (y + 0.5 - a[1]!) - (x + 0.5 - a[0]!) * (b[1]! - a[1]!)) / whole;
          if (v > 1e-6 && w > 1e-6 && v + w < 1 - 1e-6) over[y * n + x]! += 1;
        }
    }
  return [over.filter((x) => x > 0).length / n ** 2, over.filter((x) => x > 1).length / n ** 2];
};

it('PIECES THAT ARE NOT SQUARE LIE INTO EACH OTHER: sixteen corners of a square take far less than a box for each would', () => {
  const corner = flat(
    Array.from(
      { length: 16 },
      (_, i) =>
        [
          [i * 3, 0],
          [i * 3 + 2, 0],
          [i * 3, 2],
        ] as const,
    ),
  );
  const { meshes, full } = onOneSheet([corner], { free: 0.004 });
  const [on, twice] = covered(meshes);
  expect(twice).toBe(0);
  /* Each is half of the box round it, so no more than half could be used by boxes. */
  expect(on).toBeGreaterThan(0.6);
  expect(full).toBeCloseTo(on, 1);
  for (const x of meshes[0]!.uvs!) expect(x >= 0 && x <= 1).toBe(true);
});

it('EVERYTHING ON ONE SHEET IS AS LARGE ON IT AS IT IS, whatever part it is of', () => {
  const [shirt, cuff] = [
    flat([
      [
        [0, 0],
        [1, 0],
        [0, 1],
      ],
    ]),
    flat(
      [
        [
          [0, 0],
          [0.2, 0],
          [0.2, 0.05],
        ],
        [
          [5, 5],
          [5.1, 5],
          [5.1, 5.3],
        ],
      ],
      2,
    ),
  ] as const;
  const { meshes, density } = onOneSheet([shirt, cuff], { free: 0.004 });
  const all = meshes.flatMap(scales);
  expect(Math.max(...all) / Math.min(...all)).toBeLessThan(1.001);
  expect(all[0]).toBeCloseTo(density, 3);
  expect(covered(meshes)[1]).toBe(0);
});

it('PIECES STAY APART BY WHAT IS TO BE FREE, or one shows at the edge of another from afar', () => {
  const two = flat(
    Array.from(
      { length: 9 },
      (_, i) =>
        [
          [i * 3, 0],
          [i * 3 + 1, 0],
          [i * 3, 1],
        ] as const,
    ),
  );
  const { meshes } = onOneSheet([two], { free: 0.02 });
  const uvs = meshes[0]!.uvs!;
  const at = (v: number): readonly [number, number] => [uvs[v * 2]!, uvs[v * 2 + 1]!];
  let least = Infinity;
  for (let v = 0; v < 27; v++)
    for (let t = 0; t < 9; t++)
      if (Math.floor(v / 3) !== t)
        for (let k = 0; k < 3; k++) {
          const [[ax, ay], [bx, by], [x, y]] = [at(t * 3 + k), at(t * 3 + ((k + 1) % 3)), at(v)];
          const s = Math.min(
            1,
            Math.max(
              0,
              ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2),
            ),
          );
          least = Math.min(least, Math.hypot(ax + (bx - ax) * s - x, ay + (by - ay) * s - y));
        }
  expect(least).toBeGreaterThan(0.018);
});
