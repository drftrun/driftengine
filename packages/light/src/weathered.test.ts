import { expect, test } from 'vitest';
import {
  mergeSolids,
  solidBox,
  solidRoundedBox,
  solidToMesh,
  transformSolid,
} from '@driftengine/core';
import type { MeshData } from '@driftengine/drft';
import { finerMesh, weathered } from './weathered.ts';

const moved = (x: number, y: number, z: number): number[] => [
  1,
  0,
  0,
  0,
  0,
  1,
  0,
  0,
  0,
  0,
  1,
  0,
  x,
  y,
  z,
  1,
];
/** How bright the point nearest to a place is. */
function at(mesh: MeshData, x: number, y: number, z: number): number {
  let [best, near] = [0, Infinity];
  for (let v = 0; v < mesh.positions.length / 3; v += 1) {
    const far = Math.hypot(
      mesh.positions[v * 3]! - x,
      mesh.positions[v * 3 + 1]! - y,
      mesh.positions[v * 3 + 2]! - z,
    );
    if (far < near) [best, near] = [v, far];
  }
  return mesh.colors[best * 3]!;
}
const area = ({ positions: p, indices }: MeshData): number => {
  let sum = 0;
  for (let t = 0; t < indices.length; t += 3) {
    const [a, b, c] = [indices[t]! * 3, indices[t + 1]! * 3, indices[t + 2]! * 3];
    const [e, f] = [b, c].map((k) => [0, 1, 2].map((i) => p[k + i]! - p[a + i]!)) as [
      number[],
      number[],
    ];
    sum +=
      Math.hypot(
        e[1]! * f[2]! - e[2]! * f[1]!,
        e[2]! * f[0]! - e[0]! * f[2]!,
        e[0]! * f[1]! - e[1]! * f[0]!,
      ) / 2;
  }
  return sum;
};

test('SPLIT FINER IT IS THE SAME SURFACE, with no side longer than asked and no crack where two triangles met', () => {
  const box = solidToMesh(solidBox(2, 1, 1), [0.5, 0.5, 0.5]) as MeshData;
  const finer = finerMesh(box, 0.21);
  expect(area(finer)).toBeCloseTo(10, 5);
  const uses = new Map<string, number>();
  const key = (v: number): string =>
    [0, 1, 2].map((c) => Math.round(finer.positions[v * 3 + c]! * 1e4)).join();
  let long = 0;
  for (let t = 0; t < finer.indices.length; t += 3)
    for (let k = 0; k < 3; k += 1) {
      const [a, b] = [finer.indices[t + k]!, finer.indices[t + ((k + 1) % 3)]!];
      long = Math.max(
        long,
        Math.hypot(
          ...[0, 1, 2].map((c) => finer.positions[a * 3 + c]! - finer.positions[b * 3 + c]!),
        ),
      );
      const edge = [key(a), key(b)].sort().join(' ');
      uses.set(edge, (uses.get(edge) ?? 0) + 1);
    }
  expect(long).toBeLessThanOrEqual(0.2101);
  expect([...uses.values()].every((n) => n === 2)).toBe(true);
});

test('AN EDGE IS WORN AND THE MIDDLE OF A FACE IS NOT', () => {
  const box = solidToMesh(solidRoundedBox(1, 1, 1, 0.04, 2), [0.4, 0.1, 0.1]) as MeshData;
  const worn = weathered(box, { wear: 1, finer: 0.08, edge: 0.05, reach: 0.25 });
  /* In patches, as wear is: most of it is lighter, and none of the face. */
  const edges = [-0.4, -0.3, -0.2, -0.1, 0, 0.1, 0.2, 0.3, 0.4].map((t) => at(worn, t, 0.49, 0.49));
  expect(edges.filter((is) => is > 0.48).length).toBeGreaterThan(4);
  for (const t of [0, 0.2, -0.2]) expect(at(worn, t, 0.5, 0.1)).toBeCloseTo(0.4, 5);
});

test('WHERE IT IS NARROW IT IS DARK AND DIRTY, and what stands beside it shades it too', () => {
  const step = solidToMesh(
    mergeSolids([solidBox(2, 0.2, 2), transformSolid(solidBox(2, 1, 0.2), moved(0, 0.6, -0.9))]),
    [0.5, 0.5, 0.5],
  ) as MeshData;
  const shaded = weathered(step, { shade: 1, finer: 0.1, reach: 0.4 });
  expect(at(shaded, 0, 0.1, -0.78)).toBeLessThan(0.32);
  expect(at(shaded, 0, 0.1, 0.5)).toBeCloseTo(0.5, 5);
  /* Its foot is no edge. */
  expect(at(weathered(step, { wear: 1, finer: 0.1, reach: 0.4 }), 0, 0.1, -0.78)).toBeLessThan(
    0.62,
  );
  const dirty = weathered(step, { dirt: 1, finer: 0.1, reach: 0.4 });
  /* In patches as well: along the foot of the wall, against the open floor. */
  const along = (z: number): number =>
    [-0.8, -0.6, -0.4, -0.2, 0, 0.2, 0.4, 0.6, 0.8].reduce(
      (sum, x) => sum + at(dirty, x, 0.1, z) / 9,
      0,
    );
  expect(along(-0.78)).toBeLessThan(along(0.3) * 0.75);
  const wall = solidToMesh(
    transformSolid(solidBox(0.2, 1, 2), moved(0.9, 0.6, 0)),
    [1, 1, 1],
  ) as MeshData;
  const beside = weathered(step, { shade: 1, finer: 0.1, reach: 0.4 }, [wall]);
  expect(at(beside, 0.75, 0.1, 0.5)).toBeLessThan(0.4);
  expect(at(shaded, 0.75, 0.1, 0.5)).toBeCloseTo(0.5, 5);
});

test('SPLIT ONLY WHERE IT LOOKS DIFFERENT IT HAS NO CRACK EITHER, though the faces that meet share no point', () => {
  const box = solidToMesh(solidRoundedBox(1, 0.7, 0.7, 0.02, 2), [0.4, 0.1, 0.1]) as MeshData;
  const made = weathered(box, { wear: 0.9, dirt: 0.7, finer: 0.02, reach: 0.14, edge: 0.02 });
  const key = (v: number): string =>
    [0, 1, 2].map((c) => Math.round(made.positions[v * 3 + c]! * 1e5)).join();
  const uses = new Map<string, number>();
  for (let i = 0; i < made.indices.length; i += 1) {
    const [a, b] = [key(made.indices[i]!), key(made.indices[i % 3 === 2 ? i - 2 : i + 1]!)];
    if (a !== b) uses.set([a, b].sort().join(' '), (uses.get([a, b].sort().join(' ')) ?? 0) + 1);
  }
  expect([...uses.values()].filter((n) => n % 2 !== 0).length).toBe(0);
  /* And flat paint stays a few points. */
  expect(made.indices.length).toBeLessThan(finerMesh(box, 0.02).indices.length * 0.5);
});

test('THE VERY MIDDLE OF A FACE IS NOT WORN, where all the ways to its edges cancel out and what is left of them points anywhere', () => {
  for (let n = 1; n <= 12; n += 1) {
    const [c, s] = [Math.cos(n * 0.37), Math.sin(n * 0.37)];
    const turned = transformSolid(solidBox(1, 0.7, 0.7), [
      c,
      0,
      -s,
      0,
      0,
      1,
      0,
      0,
      s,
      0,
      c,
      0,
      0,
      0,
      0,
      1,
    ]);
    const made = weathered(solidToMesh(turned, [0.4, 0.1, 0.1]) as MeshData, {
      wear: 1,
      finer: 0.2,
      reach: 0.14,
    });
    for (const [x, y, z] of [
      [0, 0, 0.35],
      [0, 0, -0.35],
      [0.5, 0, 0],
      [-0.5, 0, 0],
      [0, 0.35, 0],
      [0, -0.35, 0],
    ] as const)
      expect(at(made, c * x + s * z, y, -s * x + c * z), `turned ${n}, ${x} ${y} ${z}`).toBeCloseTo(
        0.4,
        5,
      );
  }
});

test('nothing asked for is nothing done, and the same is done twice alike', () => {
  const box = solidToMesh(solidBox(1, 1, 1), [0.4, 0.3, 0.2]) as MeshData;
  expect(weathered(box).colors).toEqual(box.colors);
  const twice = [0, 1].map(
    () => weathered(box, { wear: 0.6, dirt: 0.5, shade: 0.5, finer: 0.2 }).colors,
  );
  expect(twice[0]).toEqual(twice[1]);
});
