/**
 * Cars and their wheels, looked at from all around. A face that is wound the wrong way is not drawn, and what is seen in its
 * place is the far side of the thing from within: nothing throws, and every number about it is right.
 */
import type { MeshData } from '@driftengine/core';
import { describe, expect, it } from 'vitest';
import { CARS } from '../runtime/carShape.ts';
import { carMeshes, wheelMesh } from './carMesh.ts';

type V = readonly [number, number, number];
const sub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: V, b: V): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V, b: V): V => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];

/** Twice the area of a face of a few millimetres by a few, where two cuts of a body meet: nothing is seen through it. */
const SLIVER = 5e-4;

const trianglesOf = (meshes: readonly MeshData[]): (readonly [V, V, V])[] =>
  meshes.flatMap(({ positions, indices }) => {
    const at = (i: number): V =>
      [0, 1, 2].map((k) => positions[i * 3 + k] as number) as unknown as V;
    return Array.from(
      { length: indices.length / 3 },
      (_, t) =>
        [
          at(indices[t * 3] as number),
          at(indices[t * 3 + 1] as number),
          at(indices[t * 3 + 2] as number),
        ] as const,
    ).filter(([a, b, c]) => Math.hypot(...cross(sub(b, a), sub(c, a))) > SLIVER);
  });

/** Of lines that reach it from outside, how many meet the back of a face first: what would be seen through. */
function seenThrough(meshes: readonly MeshData[], froms: readonly V[], to: V, spread: V): string[] {
  const triangles = trianglesOf(meshes);
  const bad: string[] = [];
  for (const from of froms)
    for (let i = 0; i < 81; i += 1) {
      /* Off the middle by a little that no edge of a mesh made of round numbers is at. */
      const aim: V = [
        to[0] + (((i % 9) - 4) / 4) * spread[0] + 0.00137,
        to[1] + ((Math.floor(i / 9) - 4) / 4) * spread[1] + 0.00211,
        to[2] + ((((i * 5) % 9) - 4) / 4) * spread[2] + 0.00173,
      ];
      const way = sub(aim, from);
      let best = Infinity;
      let facing = 0;
      for (const [a, b, c] of triangles) {
        const [e, f] = [sub(b, a), sub(c, a)];
        const p = cross(way, f);
        const det = dot(e, p);
        if (Math.abs(det) < 1e-9) continue;
        const s = sub(from, a);
        const u = dot(s, p) / det;
        const q = cross(s, e);
        const v = dot(way, q) / det;
        const t = dot(f, q) / det;
        if (u < 0 || v < 0 || u + v > 1 || t <= 1e-6 || t > best + 1e-5) continue;
        /* Two faces back to back are one wall, and the one that looks this way is drawn. */
        if (t > best - 1e-5 && facing > 0) continue;
        best = t;
        facing = det;
      }
      if (best < Infinity && facing < 0)
        bad.push(`from ${from.join()} at ${aim.map((n) => n.toFixed(2)).join()}`);
    }
  return bad;
}

const around = (far: number, up: number): V[] =>
  Array.from({ length: 12 }, (_, i): V => [
    Math.sin((i / 12) * Math.PI * 2 + 0.11) * far,
    up,
    Math.cos((i / 12) * Math.PI * 2 + 0.11) * far,
  ]);

describe('a wheel', () => {
  it('IS NOT SEEN THROUGH FROM ANYWHERE', () => {
    const froms = [...around(6, 0.3), ...around(5, 3), ...around(5, -3)];
    expect(seenThrough([wheelMesh()], froms, [0, 0, 0], [0.3, 0.9, 0.9])).toEqual([]);
  });
});

describe('a car', () => {
  it.each(Object.keys(CARS))('%s IS NOT SEEN THROUGH from beside it or from above', (kind) => {
    const { body, glass, lights } = carMeshes({
      kind: kind as keyof typeof CARS,
      color: '#c33',
      accent: '#222',
      stripes: true,
      spoiler: true,
      glass: '#0a0a0a',
    });
    const froms = [...around(9, 1.2), ...around(7, 6)];
    expect(seenThrough([body, glass, lights], froms, [0, 0.8, 0], [0.8, 0.5, 1.9])).toEqual([]);
  });
});
