/** How deep a place is in the bodies of a mesh, by a line that goes on to the end of it. */
import { describe, expect, it } from 'vitest';
import { TriangleGrid } from './triangleGrid.ts';
import { trianglesOf } from './triangles.ts';

/** A closed box about the origin, half as wide as `half`, its outside out or its inside. */
function box(half: number, isInsideOut = false): { positions: number[]; indices: number[] } {
  const positions: number[] = [];
  for (let c = 0; c < 8; c += 1)
    for (let a = 0; a < 3; a += 1) positions.push((c >> a) & 1 ? half : -half);
  const out = [
    0, 2, 1, 1, 2, 3, 4, 5, 6, 5, 7, 6, 0, 1, 4, 1, 5, 4, 2, 6, 3, 3, 6, 7, 0, 4, 2, 2, 4, 6, 1, 3,
    5, 3, 7, 5,
  ];
  const indices = isInsideOut ? out.map((_, i) => out[i - (i % 3) + [0, 2, 1][i % 3]!]!) : out;
  return { positions, indices };
}

/** Cells of 5 mm, as they are asked for in a model of metres. */
function grid(...boxes: { positions: number[]; indices: number[] }[]): TriangleGrid {
  const positions: number[] = [];
  const indices: number[] = [];
  for (const one of boxes) {
    const from = positions.length / 3;
    positions.push(...one.positions);
    indices.push(...one.indices.map((i) => i + from));
  }
  return new TriangleGrid(trianglesOf(Float32Array.from(positions), indices), 0.005);
}

const WAYS: readonly (readonly [x: number, y: number, z: number])[] = [
  [1, 0, 0],
  [-1, 0, 0],
  [0, 1, 0],
  [0, -1, 0],
  [0, 0, 1],
  [0, 0, -1],
  [0.6, -0.48, 0.64],
];

describe('how deep a place is', () => {
  it('IS ONE IN A BODY, NOTHING OUTSIDE OF IT AND LESS THAN NOTHING IN ONE THAT HAS ITS INSIDE OUT, WHICHEVER WAY IT IS ASKED', () => {
    for (const way of WAYS) {
      /* From the very middle, where a straight line goes through the edge that is across every side. */
      expect(grid(box(1)).depth(0, 0, 0, ...way)).toBe(1);
      expect(grid(box(1, true)).depth(0, 0, 0, ...way)).toBe(-1);
      expect(grid(box(1), box(0.3)).depth(0, 0, 0, ...way)).toBe(2);
      expect(grid(box(1), box(0.3)).depth(0.5, 0.52, 0.47, ...way)).toBe(1);
      expect(grid(box(1), box(0.3, true)).depth(0, 0, 0, ...way)).toBe(0);
    }
  });

  it('and goes on to the end of the mesh, past any number of cells there is nothing in', () => {
    const speck = { positions: [-0.1, 3, -0.1, 0.3, 3, -0.1, -0.1, 3, 0.3], indices: [0, 1, 2] };
    const floor = { positions: [-0.1, 0, -0.1, 0.3, 0, -0.1, -0.1, 0, 0.3], indices: [0, 2, 1] };
    /* The one looks down and the other up: from between them both look back. */
    expect(grid(speck, floor).depth(0, 0.01, 0, 0, 1, 0)).toBe(-1);
    expect(grid(speck, floor).depth(0, 2.99, 0, 0, -1, 0)).toBe(-1);
  });

  it('and counts a side once, though it is in as many cells as the line goes through', () => {
    const { positions, indices } = box(1);
    /* A sheet that leans, so that one triangle is come upon again and again. */
    positions.push(-3, -2, -3, 3, 2.1, -3, -3, -2, 3);
    indices.push(8, 10, 9);
    const all = grid({ positions, indices });
    /* From over it down onto its face, and from under it up and out of it. */
    expect(all.depth(-2.9, -1.4, -2.5, 0, -1, 0)).toBe(-1);
    expect(all.depth(-2.9, -1.97, -2.5, 0, 1, 0)).toBe(1);
  });
});
