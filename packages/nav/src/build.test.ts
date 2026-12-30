import { expect, it } from 'vitest';
import { navMeshFor } from './build.ts';
import { polyArea } from './polymesh.ts';
import { NavMeshQuery } from './query.ts';

/** Boxes as triangles, each a middle and half its size. */
function boxes(...all: readonly (readonly [number[], number[]])[]): {
  positions: Float32Array;
  indices: Uint32Array;
} {
  const [positions, indices]: [number[], number[]] = [[], []];
  for (const [at, half] of all) {
    const from = positions.length / 3;
    for (let k = 0; k < 8; k += 1)
      positions.push(...[0, 1, 2].map((c) => at[c]! + ((k >> c) & 1 ? half[c]! : -half[c]!)));
    for (const [a, b, c, d] of [
      [0, 4, 6, 2],
      [1, 3, 7, 5],
      [0, 1, 5, 4],
      [2, 6, 7, 3],
      [0, 2, 3, 1],
      [4, 5, 7, 6],
    ] as const)
      indices.push(from + a, from + b, from + c, from + a, from + c, from + d);
  }
  return { positions: Float32Array.from(positions), indices: Uint32Array.from(indices) };
}
const area = (mesh: ReturnType<typeof navMeshFor>): number =>
  Array.from({ length: mesh.polyCount }, (_, i) => polyArea(mesh, i)).reduce(
    (sum, one) => sum + Math.abs(one),
    0,
  ) *
  mesh.cellSize ** 2;

it('A YARD OF TEN METRES IS TEN LESS WHAT ITS WALKER IS WIDE, and a wall across it leaves two', () => {
  const ground = [
    [0, -0.1, 0],
    [5, 0.1, 5],
  ] as const;
  const open = navMeshFor(boxes(ground as never));
  /* 9.4 by 9.4, give or take a cell of ten centimetres at each edge. */
  expect(area(open)).toBeGreaterThan(9.2 ** 2);
  expect(area(open)).toBeLessThan(9.6 ** 2);
  const way = (mesh: typeof open): number =>
    new NavMeshQuery(mesh).findPath(-4, 0, 4, 0, 0.5, new Float64Array(300));
  expect(way(open)).toBeGreaterThan(0);
  const parted = navMeshFor(
    boxes(ground as never, [
      [0, 1.5, 0],
      [0.2, 1.5, 5],
    ]),
  );
  expect(way(parted)).toBe(0);
  /* A kerb is walked over, and one that is as high as a chair is not. */
  expect(
    way(
      navMeshFor(
        boxes(ground as never, [
          [0, 0.1, 0],
          [0.5, 0.15, 5],
        ]),
      ),
    ),
  ).toBeGreaterThan(0);
  expect(
    way(
      navMeshFor(
        boxes(ground as never, [
          [0, 0.2, 0],
          [0.5, 0.3, 5],
        ]),
      ),
    ),
  ).toBe(0);
});
