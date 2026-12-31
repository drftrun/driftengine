import { MeshBuilder } from '@driftengine/core';
import type { MeshData } from '@driftengine/drft';
import { expect, test } from 'vitest';
import { unfold, unfolded } from './charts.ts';
import { layOut } from './layout.ts';
import { Page } from './packing.ts';

/** The area of a triangle on the surface and on its chart. */
function areas(mesh: MeshData, t: number): [number, number] {
  const [a, b, c] = [0, 1, 2].map((k) => mesh.indices[t * 3 + k]!) as [number, number, number];
  const p = mesh.positions;
  const uv = mesh.lightmapUvs!;
  const e = [0, 1, 2].map((k) => p[b * 3 + k]! - p[a * 3 + k]!);
  const f = [0, 1, 2].map((k) => p[c * 3 + k]! - p[a * 3 + k]!);
  const n =
    Math.hypot(
      e[1]! * f[2]! - e[2]! * f[1]!,
      e[2]! * f[0]! - e[0]! * f[2]!,
      e[0]! * f[1]! - e[1]! * f[0]!,
    ) / 2;
  const flat =
    ((uv[b * 2]! - uv[a * 2]!) * (uv[c * 2 + 1]! - uv[a * 2 + 1]!) -
      (uv[b * 2 + 1]! - uv[a * 2 + 1]!) * (uv[c * 2]! - uv[a * 2]!)) /
    2;
  return [n, Math.abs(flat)];
}

test('A BOX IS SIX RECTANGLES OF ITS OWN SIZE, in metres', () => {
  const { mesh, charts } = unfold(
    new MeshBuilder().addBox([0, 0, 0], [1, 1.5, 2.5], [1, 1, 1]).build(),
  );
  expect(charts.length).toBe(6);
  const sizes = charts
    .map(({ width, height }) =>
      [width, height]
        .map((x) => Math.round(x * 1000) / 1000)
        .sort()
        .join('x'),
    )
    .sort();
  expect(sizes).toEqual(['2x3', '2x3', '2x5', '2x5', '3x5', '3x5']);
  for (let t = 0; t < mesh.indices.length / 3; t++) {
    const [on, flat] = areas(mesh, t);
    expect(flat).toBeCloseTo(on, 4);
  }
});

test('A CUBE IS SIX SQUARES, though four of its sides together face nowhere', () => {
  const { mesh, charts } = unfold(
    new MeshBuilder().addBox([0, 0, 0], [0.5, 0.5, 0.5], [1, 1, 1]).build(),
  );
  expect(charts.length).toBe(6);
  for (let t = 0; t < mesh.indices.length / 3; t++) expect(areas(mesh, t)[1]).toBeCloseTo(0.5, 5);
});

test('A WALL THAT LIES ASKEW IS TURNED STRAIGHT, so that its box holds nothing but wall', () => {
  const turn = 0.5;
  const at = (x: number, z: number): number[] => [
    x * Math.cos(turn) - z * Math.sin(turn),
    0,
    x * Math.sin(turn) + z * Math.cos(turn),
  ];
  const mesh: MeshData = {
    positions: Float32Array.from([...at(0, 0), ...at(0, 1), ...at(8, 1), ...at(8, 0)]),
    normals: new Float32Array([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0]),
    colors: new Float32Array(12),
    emissive: new Float32Array(4),
    indices: new Uint32Array([0, 1, 2, 0, 2, 3]),
  };
  const [only] = unfold(mesh).charts;
  expect([only!.width, only!.height].sort().map((x) => x.toFixed(3))).toEqual(['1.000', '8.000']);
});

test('A BALL KEEPS SEVEN TENTHS OF EVERY TRIANGLE, whichever way it faces', () => {
  const n = 24;
  const positions: number[] = [];
  const indices: number[] = [];
  for (let j = 0; j <= n; j++)
    for (let i = 0; i <= n; i++) {
      const [up, round] = [(j / n) * Math.PI, (i / n) * 2 * Math.PI];
      positions.push(Math.sin(up) * Math.cos(round), Math.cos(up), Math.sin(up) * Math.sin(round));
      if (j < n && i < n) {
        const a = j * (n + 1) + i;
        indices.push(a, a + 1, a + n + 1, a + 1, a + n + 2, a + n + 1);
      }
    }
  const ball: MeshData = {
    positions: Float32Array.from(positions),
    normals: Float32Array.from(positions),
    colors: new Float32Array(positions.length),
    emissive: new Float32Array(positions.length / 3),
    indices: Uint32Array.from(indices),
  };
  const { mesh, charts } = unfold(ball);
  expect(charts.length).toBeLessThan(18);
  for (let t = 0; t < mesh.indices.length / 3; t++) {
    const [on, flat] = areas(mesh, t);
    if (on > 1e-6) expect(flat / on).toBeGreaterThan(0.69);
  }
  expect(charts.reduce((sum, { triangles }) => sum + triangles.length, 0)).toBe(
    ball.indices.length / 3 - 2 * n,
  );
});

test('A WINDING STAIR NEVER COMES TO LIE ON ITSELF', () => {
  const steps = 60;
  const positions: number[] = [];
  const indices: number[] = [];
  for (let i = 0; i <= steps; i++) {
    const round = (i / 24) * 2 * Math.PI;
    for (const r of [1, 3]) positions.push(r * Math.cos(round), i * 0.02, r * Math.sin(round));
    if (i < steps) indices.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3);
  }
  const ramp: MeshData = {
    positions: Float32Array.from(positions),
    normals: new Float32Array(positions.length),
    colors: new Float32Array(positions.length),
    emissive: new Float32Array(positions.length / 3),
    indices: Uint32Array.from(indices),
  };
  const { charts, mesh } = unfold(ramp);
  /* Two and a half turns: one chart holds a turn at the most. */
  expect(charts.length).toBeGreaterThanOrEqual(3);
  for (const { triangles } of charts) expect(triangles.length).toBeLessThanOrEqual(48);
  expect(mesh.lightmapUvs!.length).toBe((mesh.positions.length / 3) * 2);
});

test('A LAYOUT ITS MAKER GAVE IS KEPT, piece by piece, wherever the pieces were laid', () => {
  const box = unfold(new MeshBuilder().addBox([0, 0, 0], [1, 1.5, 2.5], [1, 1, 1]).build()).mesh;
  const moved = { ...box, lightmapUvs: Float32Array.from(box.lightmapUvs!, (x) => x + 100) };
  const { charts, mesh } = unfolded(moved, false);
  expect(charts.length).toBe(6);
  expect(Math.min(...mesh.lightmapUvs!)).toBe(0);
  expect(unfolded(moved, true).charts.length).toBe(1);
});

test('PIECES THAT SHARE ONE CORNER STAY AS THEY WERE LAID, since that corner has one place for both of them', () => {
  /* Two squares of a metre, the second on from the first one's far corner, which they have in common. */
  const mesh: MeshData = {
    positions: new Float32Array([0, 0, 0, 0, 0, 1, 1, 0, 1, 1, 0, 0, 1, 0, 2, 2, 0, 2, 2, 0, 1]),
    normals: new Float32Array(21).map((_, i) => (i % 3 === 1 ? 1 : 0)),
    colors: new Float32Array(21).fill(0.5),
    emissive: new Float32Array(7),
    lightmapUvs: new Float32Array([0, 0, 0, 1, 1, 1, 1, 0, 1, 2, 2, 2, 2, 1]),
    indices: new Uint32Array([0, 1, 2, 0, 2, 3, 2, 4, 5, 2, 5, 6]),
  };
  const { charts, mesh: laid } = unfolded(mesh, false);
  expect(charts.map(({ width, height }) => [width, height])).toEqual([[2, 2]]);
  expect([...laid.lightmapUvs!]).toEqual([...mesh.lightmapUvs!]);
});

test('A PAGE FILLS TO NINE TENTHS WITH ALL SORTS OF BOXES, and none lies on another', () => {
  let state = 7;
  const next = (): number => (state = (Math.imul(state, 1103515245) + 12345) >>> 0) / 2 ** 32;
  const page = new Page(1024, 1024);
  const boxes = Array.from({ length: 700 }, () => ({
    width: 4 + Math.floor(next() ** 3 * 120),
    height: 4 + Math.floor(next() ** 3 * 120),
  })).sort((a, b) => b.height - a.height);
  const held = new Uint8Array(1024 * 1024);
  let area = 0;
  let twice = 0;
  for (const box of boxes) {
    const [spot] = page.put([box]) ?? [];
    if (spot === undefined) continue;
    area += box.width * box.height;
    for (let y = spot.y; y < spot.y + box.height; y++)
      for (let x = spot.x; x < spot.x + box.width; x++) {
        twice += held[y * 1024 + x]!;
        held[y * 1024 + x] = 1;
      }
  }
  expect(twice).toBe(0);
  expect(area / (1024 * page.used.height)).toBeGreaterThan(0.85);
  const full = new Page(10, 10);
  expect(
    full.put([
      { width: 6, height: 6 },
      { width: 6, height: 6 },
    ]),
  ).toBe(null);
  expect(full.put([{ width: 10, height: 10 }])).toEqual([{ x: 0, y: 0 }]);
});

test('A PAGE THAT WENT TO THE ROOM ROUND ITS PIECES SAYS WHOSE THEY ARE, and one that went to surfaces says nothing', () => {
  const wall = new MeshBuilder().addBox([0, 0, 0], [20, 5, 20], [1, 1, 1]).build();
  /* Leaves of five centimetres, each a triangle by itself: 2 texels by 2 in a box of 6 by 6. */
  const leaves = 30_000;
  const at = Array.from({ length: leaves }, (_, i) => [(i % 200) * 0.1, Math.floor(i / 200) * 0.1]);
  const tree: MeshData = {
    positions: Float32Array.from(
      at.flatMap(([x, z]) => [x!, 9, z!, x!, 9, z! + 0.05, x! + 0.05, 9, z!]),
    ),
    normals: Float32Array.from(at.flatMap(() => [0, 1, 0, 0, 1, 0, 0, 1, 0])),
    colors: new Float32Array(leaves * 9).fill(0.5),
    emissive: new Float32Array(leaves * 3),
    indices: Uint32Array.from({ length: leaves * 3 }, (_, i) => i),
  };
  expect(layOut([{ mesh: wall }]).notes).toEqual([]);
  /*
   * The leaves take 36 texels each, 1,080,000, of which 32 are rim. The box is 40 by 10 by 40 metres: two sides of 485 by 485 and
   * four of 485 by 125 are 712,950, and 17,424 of those are. So 60% is the leaves', and 977,424 of 1,792,950 is rim.
   */
  expect(layOut([{ mesh: wall }, { mesh: tree }]).notes).toEqual([
    expect.stringMatching(
      /^30,006 charts, and 55% of .*: mesh 1 has 30,000 of them on 60% of all that is used\. /,
    ),
  ]);
  /* A tenth of them are no page's worth, whatever they are made of. */
  const few = { ...tree, indices: tree.indices.slice(0, 9_000) };
  expect(layOut([{ mesh: wall }, { mesh: few }]).notes).toEqual([]);
});
