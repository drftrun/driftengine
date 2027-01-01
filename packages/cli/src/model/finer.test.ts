import type { MeshData } from '@driftengine/drft';
import { expect, it } from 'vitest';
import { finerMesh } from './finer.ts';

/** A shape out of corners and triangles, with what else is said of its corners. */
const shape = (
  at: readonly number[][],
  faces: readonly number[][],
  more: Partial<MeshData> = {},
): MeshData =>
  ({
    positions: new Float32Array(at.flat()),
    normals: new Float32Array(at.length * 3),
    colors: new Float32Array(at.length * 3).fill(1),
    emissive: new Float32Array(at.length),
    specular: new Float32Array(at.length),
    indices: new Uint32Array(faces.flat()),
    ...more,
  }) as MeshData;
const far = (mesh: MeshData): number[] =>
  Array.from({ length: mesh.positions.length / 3 }, (_, i) =>
    Math.hypot(...mesh.positions.subarray(i * 3, i * 3 + 3)),
  );
const EIGHT = [
  [1, 0, 0],
  [-1, 0, 0],
  [0, 1, 0],
  [0, -1, 0],
  [0, 0, 1],
  [0, 0, -1],
];
const FACES = [
  [0, 2, 4],
  [2, 1, 4],
  [1, 3, 4],
  [3, 0, 4],
  [2, 0, 5],
  [1, 2, 5],
  [3, 1, 5],
  [0, 3, 5],
];

it('A ROUGH ROUND THING COMES OUT ROUND: every corner of an octahedron is as far from its middle as the next, by a few hundredths', () => {
  const fine = finerMesh(shape(EIGHT, FACES), { times: 3, sharp: 180 });
  expect(fine.indices.length / 3).toBe(8 * 4 ** 3);
  const all = far(fine);
  const [least, most] = [Math.min(...all), Math.max(...all)];
  expect(most / least).toBeLessThan(1.09);
  /* A corner that nobody pulls lies where Loop's rule has it in the end: with four neighbours whose mean is the middle, 1 - 4 / (3 / (8 b) + 4) of the way out. */
  const b = (1 / 4) * (5 / 8 - (3 / 8 + Math.cos((2 * Math.PI) / 4) / 4) ** 2);
  expect(most).toBeCloseTo(1 - 4 / (3 / (8 * b) + 4), 5);
  /* Its normals look out of it. */
  for (let i = 0; i < fine.positions.length; i += 3) {
    const [p, n] = [fine.positions.subarray(i, i + 3), fine.normals.subarray(i, i + 3)];
    expect((p[0]! * n[0]! + p[1]! * n[1]! + p[2]! * n[2]!) / Math.hypot(...p)).toBeGreaterThan(
      0.97,
    );
  }
});

/** How well each corner of every triangle looks the way that triangle does, at the worst: 1 is exactly. */
const facing = ({ positions: p, normals, indices }: MeshData): number => {
  let least = 1;
  for (let t = 0; t < indices.length; t += 3) {
    const at = [0, 1, 2].map((k) => indices[t + k]! * 3) as [number, number, number];
    const [u, v] = [at[1], at[2]].map((o) => [0, 1, 2].map((c) => p[o + c]! - p[at[0] + c]!)) as [
      number[],
      number[],
    ];
    const n = [0, 1, 2].map(
      (c) => u[(c + 1) % 3]! * v[(c + 2) % 3]! - u[(c + 2) % 3]! * v[(c + 1) % 3]!,
    );
    for (const o of at)
      least = Math.min(
        least,
        n.reduce((sum, x, c) => sum + x * normals[o + c]!, 0) / Math.hypot(...n),
      );
  }
  return least;
};

it('A SHARP EDGE STAYS SHARP AND A FLAT THING FLAT, with its outline where it was', () => {
  const box = finerMesh(shape(EIGHT, FACES), { times: 2, sharp: 30 });
  expect(Math.max(...far(box))).toBeCloseTo(1, 6);
  expect(facing(box), 'each side of it looks the way it lies').toBeGreaterThan(0.999);
  const square = shape(
    [
      [0, 0, 0],
      [2, 0, 0],
      [2, 0, 2],
      [0, 0, 2],
    ],
    [
      [0, 2, 1],
      [0, 3, 2],
    ],
  );
  const least = (sharp: number): number[] => {
    const { positions } = finerMesh(square, { times: 2, sharp });
    expect([...positions].filter((_, i) => i % 3 === 1).every((y) => y === 0)).toBe(true);
    const xs = [...positions].filter((_, i) => i % 3 === 0);
    return [Math.min(...xs), Math.max(...xs)];
  };
  expect(least(60)).toEqual([0, 2]);
  /* Told to round that as well, its outline is one curve: half way along a side it is (1 · 2 + 23 · 0 + 23 · 0 + 1 · 2) / 48 from it. */
  expect(least(180)[0]).toBeCloseTo(4 / 48, 5);
});

it('A SEAM OF ITS PICTURE STAYS ONE EDGE, and what holds a corner is shared by the corners between', () => {
  /* Two triangles that meet at an edge whose corners each has for itself, with places on a picture that jump there. */
  const at = [
    [0, 0, 0],
    [0, 0, 2],
    [2, 0.5, 1],
    [0, 0, 0],
    [0, 0, 2],
    [-2, 0.5, 1],
  ];
  const uvs = new Float32Array([0, 0, 0, 1, 0.4, 0.5, 1, 0, 1, 1, 0.6, 0.5]);
  const joints = new Float32Array(24).map((_, i) => (i % 4 === 0 ? [3, 3, 7, 3, 3, 9][i / 4]! : 0));
  const weights = new Float32Array(24).map((_, i) => (i % 4 === 0 ? 1 : 0));
  const fine = finerMesh(
    shape(
      at,
      [
        [0, 1, 2],
        [4, 3, 5],
      ],
      { uvs, joints, weights } as never,
    ),
    { times: 1, sharp: 180 },
  );
  const corners = Array.from({ length: fine.positions.length / 3 }, (_, i) => ({
    p: [...fine.positions.subarray(i * 3, i * 3 + 3)].map((x) => x.toFixed(5)).join(),
    u: fine.uvs![i * 2]!,
    z: fine.positions[i * 3 + 2]!,
    j: [...fine.joints!.subarray(i * 4, i * 4 + 4)],
    w: [...fine.weights!.subarray(i * 4, i * 4 + 4)],
  }));
  /* On the seam each place is there for both sides, and nothing in between them on the picture. */
  const seam = corners.filter(({ u }) => u === 0 || u === 1);
  expect(seam).toHaveLength(6);
  for (const one of seam)
    expect(
      seam
        .filter(({ p }) => p === one.p)
        .map(({ u }) => u)
        .sort(),
    ).toEqual([0, 1]);
  /* Half way from a corner that joint 3 holds to one that 7 does, each has half. */
  const half = corners.find(({ u }) => Math.abs(u - 0.2) < 1e-6)!;
  expect(half.w.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 6);
  expect(
    Object.fromEntries(half.j.map((j, k) => [j, half.w[k]!]).filter(([, w]) => w! > 0)),
  ).toEqual({ 3: 0.5, 7: 0.5 });
});

it('A CORNER HELD BY EIGHT BONES STAYS HELD BY THEM, and one between two by the largest of both', () => {
  const first = [0, 1, 2, 3].map((j) => [j, 0.15] as const);
  const second = [4, 5, 6, 7].map((j) => [j, 0.1] as const);
  const four = (list: readonly (readonly [number, number])[], k: 0 | 1): number[] =>
    [0, 1, 2].flatMap(() => list.map((one) => one[k]));
  const fine = finerMesh(
    shape(
      [
        [0, 0, 0],
        [1, 0, 0],
        [0, 0, 1],
      ],
      [[0, 2, 1]],
      {
        joints: new Float32Array(four(first, 0)),
        weights: new Float32Array(four(first, 1)),
        joints2: new Float32Array(four(second, 0)),
        weights2: new Float32Array(four(second, 1)),
      },
    ),
    { times: 1, sharp: 60 },
  );
  for (let v = 0; v < fine.positions.length / 3; v++) {
    const own = new Map(
      [0, 1, 2, 3].flatMap(
        (k) =>
          [
            [fine.joints![v * 4 + k]!, fine.weights![v * 4 + k]!],
            [fine.joints2![v * 4 + k]!, fine.weights2![v * 4 + k]!],
          ] as const,
      ),
    );
    expect([...own.keys()].sort()).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
    for (const [j, w] of own) expect(w).toBeCloseTo(j < 4 ? 0.15 : 0.1, 5);
  }
});
