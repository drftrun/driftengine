import { expect, test } from 'vitest';
import { buildWaterGrid } from './waterGrid.ts';

const RESOLUTION = 128;
const NEAR_EXTENT = 500;
const FAR_HALF = 30000;

test('the wave sheet stays uniform so its lattice survives camera snapping', () => {
  /*
   * The failure this guards against looks like a rendering glitch rather than a
   * geometry bug: the surface swims underfoot as you move.
   *
   * The grid origin snaps to whole cells. That only holds the wave field still
   * if every cell *is* the snap quantum — then a one-cell shift lands each
   * vertex exactly where its neighbour was and the sampled surface is unchanged.
   * Cells wider than the quantum get re-sampled at a new phase on every snap.
   */
  const grid = buildWaterGrid(RESOLUTION, NEAR_EXTENT, FAR_HALF);

  expect(grid.cellSize).toBeCloseTo(NEAR_EXTENT / RESOLUTION, 10);
  for (let x = 0; x < RESOLUTION; x++) {
    const spacing = (grid.offsets[(x + 1) * 2] ?? 0) - (grid.offsets[x * 2] ?? 0);
    expect(spacing, `cell ${x} matches the snap quantum`).toBeCloseTo(grid.cellSize, 4);
  }
  expect(grid.nearHalfExtent).toBe(NEAR_EXTENT / 2);
});

test('the skirt steps out to the horizon rather than leaping there', () => {
  /*
   * Reach alone is not enough. Fog is evaluated per fragment from world
   * position, so a single triangle spanning the near rim to the far edge
   * compresses the whole fog gradient into the few pixels it covers — which
   * restores the hard line at the rim that the skirt exists to remove.
   *
   * So no ring may be more than a small multiple of the previous one: that
   * bounds how much fog a single triangle can span.
   */
  const grid = buildWaterGrid(RESOLUTION, NEAR_EXTENT, FAR_HALF);

  const radii = new Set<number>();
  const nearVertices = (RESOLUTION + 1) ** 2;
  for (let v = nearVertices; v < grid.offsets.length / 2; v++) {
    const x = grid.offsets[v * 2] ?? 0;
    const z = grid.offsets[v * 2 + 1] ?? 0;
    radii.add(Number(Math.max(Math.abs(x), Math.abs(z)).toFixed(3)));
  }

  const sorted = [...radii].sort((a, b) => a - b);
  expect(sorted[0], 'the skirt starts exactly at the near rim').toBeCloseTo(grid.nearHalfExtent, 2);
  expect(sorted[sorted.length - 1]).toBeCloseTo(FAR_HALF, 0);
  expect(sorted.length, 'enough rings to resolve the gradient').toBeGreaterThan(8);

  for (let i = 1; i < sorted.length; i++) {
    const ratio = (sorted[i] ?? 0) / (sorted[i - 1] ?? 1);
    expect(ratio, `ring ${i} step`).toBeLessThan(2.2);
  }
});

test('every triangle references a real vertex', () => {
  // The skirt is stitched by index arithmetic that wraps at each ring's last
  // vertex; an off-by-one there draws garbage rather than failing loudly.
  const grid = buildWaterGrid(16, 64, 5000);
  const vertexCount = grid.offsets.length / 2;
  for (const index of grid.indices) {
    expect(index).toBeGreaterThanOrEqual(0);
    expect(index).toBeLessThan(vertexCount);
  }
  expect(grid.indices.length % 3).toBe(0);

  // The skirt must stay a rounding error next to the sheet it extends.
  const nearTriangles = 16 * 16 * 2;
  expect(grid.indices.length / 3 - nearTriangles).toBeLessThan(1500);
});

/*
 * The sheet is seen through and writes no depth, so nothing but the order its triangles are drawn in keeps a wave behind a crest
 * from being laid over it. Walked out from the eye along forty ways, half a cell at a time: what is met later was drawn earlier.
 */
test('THE SEA IS DRAWN FROM FAR OFF TO NEAR, whichever way somebody looks', () => {
  for (const resolution of [16, 24]) {
    const grid = buildWaterGrid(resolution, resolution * 2, 400);
    /* The sheet is laid with the eye in the first cell past its middle: see `waterDraw.ts`. */
    const eye = [0.7, 1.3] as const;
    const corner = (i: number): [number, number] => {
      const v = grid.indices[i] as number;
      return [grid.offsets[v * 2] as number, grid.offsets[v * 2 + 1] as number];
    };
    /** Which triangle of them all, in the order they are drawn, has this place in it. */
    const drawnAs = (x: number, z: number): number => {
      for (let t = 0; t < grid.indices.length / 3; t += 1) {
        const [a, b, c] = [corner(t * 3), corner(t * 3 + 1), corner(t * 3 + 2)];
        const side = (p: [number, number], q: [number, number]): number =>
          (q[0] - p[0]) * (z - p[1]) - (q[1] - p[1]) * (x - p[0]);
        const sides = [side(a, b), side(b, c), side(c, a)];
        if (sides.every((one) => one >= 0) || sides.every((one) => one <= 0)) return t;
      }
      throw new Error(`no triangle at ${x}, ${z}`);
    };
    for (let way = 0; way < 40; way += 1) {
      const turn = ((way + 0.37) / 40) * Math.PI * 2;
      let before = Infinity;
      const at = (far: number): number =>
        drawnAs(eye[0] + Math.sin(turn) * far, eye[1] + Math.cos(turn) * far);
      /* From the third cell on: in the two about the eye nothing stands before anything. */
      for (let far = 5; far < resolution - 2; far += 1) {
        const t = at(far);
        expect(t, `${far} m off, way ${way}, of ${resolution} cells`).toBeLessThanOrEqual(before);
        before = t;
      }
      /* What lies past the waves is flat, so none of it stands before the rest, and all of it is behind them. */
      const first = grid.indices.length / 3 - resolution * resolution * 2;
      for (const far of [40, 80, 300])
        expect(at(far), `${far} m off, way ${way}`).toBeLessThan(first);
    }
  }
});
