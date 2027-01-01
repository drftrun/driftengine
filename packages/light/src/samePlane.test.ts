import { expect, it } from 'vitest';
import type { BakeMesh } from './scene.ts';
import { samePlane, tellsPlanes } from './samePlane.ts';

/** A plate that looks up, so wide and deep, with its middle there. Turned over it looks down. */
const plate = (
  [x, y, z]: readonly [number, number, number],
  [wide, deep]: readonly [number, number] = [1, 1],
  isOver = false,
): BakeMesh => ({
  mesh: {
    positions: new Float32Array(
      [
        [-1, 1],
        [1, 1],
        [1, -1],
        [-1, -1],
      ].flatMap(([a, b]) => [x + (a! * wide) / 2, y, z + (b! * deep) / 2]),
    ),
    normals: new Float32Array(12),
    colors: new Float32Array(12),
    emissive: new Float32Array(4),
    indices: new Uint32Array(isOver ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3]),
  },
});

it('TWO THAT LIE IN ONE PLANE AND LOOK THE SAME WAY ARE FOUND, with how much of them does and where', () => {
  const [found, ...more] = samePlane([plate([0, 2, 0]), plate([5, 2, 0]), plate([0.75, 2, 0])]);
  expect(more).toEqual([]);
  expect([found!.one, found!.two]).toEqual([0, 2]);
  /* A quarter of a metre by a metre, whose middle is at 0.375. */
  expect(found!.area).toBeCloseTo(0.25, 5);
  found!.at.forEach((v, c) => expect(v).toBeCloseTo([0.375, 2, 0][c]!, 5));
});

it('THE LARGEST COMES FIRST, and one mesh may lie on itself', () => {
  const twice = plate([0, 0, 0]);
  const { positions, indices } = twice.mesh;
  const own: BakeMesh = {
    mesh: { ...twice.mesh, positions, indices: new Uint32Array([...indices, ...indices]) },
  };
  const found = samePlane([own, plate([0.9, 0, 0])]);
  expect(found.map(({ one, two }) => [one, two])).toEqual([
    [0, 0],
    [0, 1],
  ]);
  expect(found[0]!.area).toBeCloseTo(1, 5);
  /* The second lies on both of the first's. */
  expect(found[1]!.area).toBeCloseTo(0.2, 5);
});

it('WHAT IS SEEN AS IT SHOULD BE IS NOT NAMED: back to back, side by side, five millimetres over it, across it', () => {
  const beside = Array.from({ length: 9 }, (_, i) => plate([i % 3, 0, Math.floor(i / 3)]));
  expect(samePlane(beside)).toEqual([]);
  expect(samePlane([plate([0, 0, 0]), plate([0, 0, 0], [1, 1], true)])).toEqual([]);
  expect(samePlane([plate([0, 0, 0]), plate([0, 0.005, 0])])).toEqual([]);
});

it('A HAIR BETWEEN THEM IS NOTHING, wherever the two are', () => {
  /* Every height a millimetre is counted at is met by one of these from either side. */
  for (let i = 0; i < 40; i++) {
    const y = 1 + i * 0.00017;
    expect(samePlane([plate([0, y, 0]), plate([0, y + 0.0003, 0])]), `${y}`).toHaveLength(1);
  }
});

it('A FLOOR OF TEN THOUSAND TILES IS ASKED IN A MOMENT', () => {
  const tiles = Array.from({ length: 10_000 }, (_, i) => plate([i % 100, 0, Math.floor(i / 100)]));
  const began = performance.now();
  expect(samePlane([...tiles, plate([50.5, 0, 50.5])])).toHaveLength(4);
  expect(performance.now() - began).toBeLessThan(3000);
});

it('A COPY IS WHERE IT STANDS', () => {
  const at = (x: number): Float32Array =>
    new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, 0, 0, 1]);
  const tile = { ...plate([0, 0, 0]), copies: [at(10), at(20)] };
  expect(samePlane([tile, plate([0, 0, 0])])).toEqual([]);
  /* The middle of a piece of it, which is a triangle: a sixth of a metre off the plate's own. */
  expect(Math.abs(samePlane([tile, plate([20, 0, 0])])[0]!.at[0] - 20)).toBeLessThan(0.2);
});

it('TWO MESHES FLICKER AND ONE THAT LIES ON ITSELF IS DRAWN TWICE, which are two things to say', () => {
  const pair = { one: 0, two: 1, area: 2, at: [1, 2, 3] } as const;
  const names = ['floor', ''];
  expect(tellsPlanes([], names)).toEqual([]);
  const [both, own] = tellsPlanes([pair, { ...pair, two: 0, area: 63.2 }], names);
  expect(both).toMatch(
    /^1 pair of meshes .*2\.00 m².*flicker.*"floor" and mesh 1, 2\.00 m² round 1, 2, 3$/,
  );
  expect(own).toMatch(/^1 mesh lies on itself, 63\.20 m².*"floor", 63\.20 m²/);
  const many = tellsPlanes(
    Array.from({ length: 9 }, () => pair),
    names,
  );
  expect(many[0]).toMatch(/^9 pairs .*18\.00 m².*; and 4 more$/);
});
