import { expect, test } from 'vitest';

import { buildContours } from './contour.ts';
import type { PolyMesh } from './polymesh.ts';
import { buildPolyMesh } from './polymesh.ts';
import { buildPortalGraph } from './portalGraph.ts';
import { NavMeshQuery } from './query.ts';
import { buildRegions } from './regions.ts';
import { ShortestWay } from './shortestWay.ts';
import { fieldFromMap } from './testField.ts';

/** A mesh of squares two across, each named by where it is among the others: `[column, row]`. */
function squares(at: readonly (readonly [number, number])[]): PolyMesh {
  const vertices: number[] = [];
  const named = new Map<string, number>();
  const vertex = (x: number, z: number): number => {
    const held = named.get(`${x},${z}`);
    if (held !== undefined) return held;
    named.set(`${x},${z}`, vertices.length / 2);
    vertices.push(x, z);
    return vertices.length / 2 - 1;
  };
  const polys = at.flatMap(([x, z]) => [
    vertex(x * 2, z * 2),
    vertex(x * 2 + 2, z * 2),
    vertex(x * 2 + 2, z * 2 + 2),
    vertex(x * 2, z * 2 + 2),
  ]);
  return {
    vertices: Int32Array.from(vertices),
    vertexCount: vertices.length / 2,
    polys: Int32Array.from(polys),
    neighbours: new Int32Array(polys.length).fill(-1),
    polyCount: at.length,
    maxVertsPerPoly: 4,
    polyRegion: new Int32Array(at.length),
    originX: 0,
    originZ: 0,
    cellSize: 1,
  };
}

const lengthOf = (out: Float64Array, count: number): number => {
  let sum = 0;
  for (let at = 1; at < count; at += 1)
    sum += Math.hypot(
      (out[at * 2] as number) - (out[at * 2 - 2] as number),
      (out[at * 2 + 1] as number) - (out[at * 2 - 1] as number),
    );
  return sum;
};

/*
 * Four squares about one vertex, and the start on it: every one is in sight of it and joined to the next in a ring, which a search
 * that went on from each would never leave. The goal is in none of them, so that it has to look at them all.
 */
test('A START WHERE FOUR POLYGONS MEET IS LEFT ONCE BY EACH, and the search ends', () => {
  const mesh = squares([
    [0, 0],
    [1, 0],
    [1, 1],
    [0, 1],
    [2, 1],
  ]);
  const query = new NavMeshQuery(mesh);
  const out = new Float64Array(16);
  const count = query.findPath(2, 2, 5, 3, 0.1, out);
  expect(lengthOf(out, count)).toBeCloseTo(Math.hypot(3, 1), 9);
});

/*
 * Two squares corner to corner at (2, 2), and the long way round between them by three more. A corner reached from the first is
 * not reached for the second, though it is the same vertex: nobody walks through a point.
 */
test('FLOOR THAT TOUCHES AT A POINT IS NO WAY THROUGH IT, and does not cut off the way round', () => {
  const ring = squares([
    [0, 0],
    [1, 1],
    [0, -1],
    [1, -1],
    [2, -1],
    [2, 0],
    [2, 1],
  ]);
  const query = new NavMeshQuery(ring);
  const out = new Float64Array(32);
  const count = query.findPath(1, 1, 3, 3, 0.1, out);
  /* Down to (2,0), along to (4,0), up to (4,2), and across. */
  expect(lengthOf(out, count)).toBeCloseTo(Math.SQRT2 + 2 + 2 + Math.SQRT2, 9);
  /* With the way round taken away there is none. */
  expect(
    new NavMeshQuery(
      squares([
        [0, 0],
        [1, 1],
      ]),
    ).findPath(1, 1, 3, 3, 0.1, out),
  ).toBe(0);
});

test('a place no door leads to is known without a search, and one across the room is found by one', () => {
  const mesh = squares([
    [0, 0],
    [1, 0],
    [5, 5],
  ]);
  const way = new ShortestWay(mesh, buildPortalGraph(mesh));
  const out = new Uint32Array(8);
  expect(way.find(0, 1, 1, 2, 11, 11, out)).toBe(-1);
  expect(way.find(0, 1, 1, 1, 3, 1, out)).toBe(1);
  /* No room to say it in is no answer, and not half of one. */
  expect(way.find(0, 1, 1, 1, 3, 1, new Uint32Array(0))).toBe(-1);
});

/*
 * Halls with blocks in them, laid by a rule and not by chance. A route and the same one back are one line, whatever is between, and
 * no route is longer than one by way of anywhere else: the two things a search over the middles of doors did not hold to.
 */
test('NO ROUTE IS LONGER THAN BY WAY OF ANOTHER PLACE, NOR THERE THAN BACK, on floors of many blocks', () => {
  const out = new Float64Array(256);
  for (let map = 0; map < 12; map += 1) {
    const [width, depth] = [24 + ((map * 7) % 13), 18 + ((map * 5) % 11)];
    const isBlock = (x: number, z: number): boolean =>
      (x * 3 + z * 5 + map * 11) % 23 < 4 && x % (3 + (map % 3)) !== 0 && z % 4 !== map % 4;
    const rows = Array.from({ length: depth }, (_, z) =>
      Array.from({ length: width }, (__, x) => (isBlock(x >> 1, z >> 1) ? '#' : '.')).join(''),
    );
    const field = fieldFromMap(rows);
    const regions = buildRegions(field, { minRegionSpans: 1, maxStep: 1 });
    const query = new NavMeshQuery(buildPolyMesh(buildContours(field, regions, 0.5), 6, field));
    const places: [number, number][] = [];
    for (let at = 0; places.length < 9 && at < width * depth; at += 37) {
      const [x, z] = [at % width, Math.floor(at / width)];
      if (rows[z]?.[x] === '.') places.push([x + 0.37, z + 0.61]);
    }
    const between = places.map(([ax, az]) =>
      places.map(([bx, bz]) => {
        const count = query.findPath(ax, az, bx, bz, 1, out);
        return count === 0 ? Infinity : lengthOf(out, count);
      }),
    );
    for (const [a, row] of between.entries())
      for (const [b, direct] of row.entries()) {
        expect(direct, `map ${map}: ${a} to ${b} and back`).toBeCloseTo(
          between[b]?.[a] as number,
          7,
        );
        for (const [via, first] of row.entries())
          expect(direct, `map ${map}: ${a} to ${b} by ${via}`).toBeLessThanOrEqual(
            first + (between[via]?.[b] as number) + 1e-7,
          );
      }
  }
});
