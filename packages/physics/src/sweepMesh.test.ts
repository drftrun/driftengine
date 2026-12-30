import { expect, test } from 'vitest';
import { BODY_STATIC, PhysicsWorld, createRayHit, meshShape, sphereShape } from './index.ts';

/** Sheets that lean toward whoever comes from z = 0, each from one x to another, a grid of squares fine enough to fill any list. */
function rock(sheets: readonly (readonly [number, number])[], cells: number): PhysicsWorld {
  const at: number[] = [];
  for (const [left, right] of sheets)
    for (let i = 0; i < cells; i++)
      for (let k = 0; k < cells; k++) {
        const x = (n: number): number => left + ((right - left) * n) / cells;
        const place = (n: number, m: number): number[] => [x(n), (4 * m) / cells, 4 - m / cells];
        const [a, b, c, d] = [place(i, k), place(i, k + 1), place(i + 1, k + 1), place(i + 1, k)];
        at.push(...a, ...b, ...c, ...a, ...c, ...d);
      }
  const world = new PhysicsWorld();
  world.addBody({
    shape: meshShape(
      Float32Array.from(at),
      Uint32Array.from({ length: at.length / 3 }, (_, i) => i),
    ),
    type: BODY_STATIC,
  });
  return world;
}
const START = { x: 0, y: 1.5, z: 0, qx: 0, qy: 0, qz: 0, qw: 1 };
/* The plane is z = 4 - y / 4. A ball stops where its middle is its radius off it: 0.25 · √(1 + 1/16) before 3.625. */
const STOPS = (4 - 1.5 / 4 - 0.25 * Math.sqrt(17 / 16)) / 6;

test('A BALL STOPS WITH ITS OUTSIDE ON THE ROCK, however many triangles the rock is of and wherever it comes on it', () => {
  const hit = createRayHit();
  for (const cells of [1, 2, 9, 40]) {
    const world = rock([[-6, 6]], cells);
    for (const x of [-2.3, 0, 0.7, 3]) {
      expect(
        world.shapecast(sphereShape(0.25), { ...START, x }, 0, 0, 6, hit),
        `${cells} cells at ${x}`,
      ).toBe(true);
      expect(hit.fraction).toBeCloseTo(STOPS, 3);
      expect(hit.nz).toBeCloseTo(-4 / Math.sqrt(17), 2);
    }
  }
});

test('IT DOES NOT GO THROUGH A CRACK THAT IS NARROWER THAN IT IS, and does through one that is wider', () => {
  const hit = createRayHit();
  for (const cells of [1, 12]) {
    expect(
      rock(
        [
          [-6, -0.05],
          [0.05, 6],
        ],
        cells,
      ).shapecast(sphereShape(0.25), START, 0, 0, 6, hit),
    ).toBe(true);
    expect(hit.fraction).toBeGreaterThan(STOPS - 0.001);
    expect(hit.fraction).toBeLessThan(STOPS + 0.004);
    expect(
      rock(
        [
          [-6, -0.3],
          [0.3, 6],
        ],
        cells,
      ).shapecast(sphereShape(0.25), START, 0, 0, 6, hit),
    ).toBe(false);
  }
});

test('A FLOOR IT LIES ON SAYS NOTHING OF THE WALL IT ROLLS INTO', () => {
  const at: number[] = [];
  const quad = (a: number[], b: number[], c: number[], d: number[]): void =>
    void at.push(...a, ...b, ...c, ...a, ...c, ...d);
  quad([-5, 0, -5], [-5, 0, 5], [5, 0, 5], [5, 0, -5]);
  quad([-5, 0, 3], [-5, 3, 3], [5, 3, 3], [5, 0, 3]);
  const world = new PhysicsWorld();
  world.addBody({
    shape: meshShape(
      Float32Array.from(at),
      Uint32Array.from({ length: at.length / 3 }, (_, i) => i),
    ),
    type: BODY_STATIC,
  });
  const hit = createRayHit();
  expect(world.shapecast(sphereShape(0.5), { ...START, y: 0.5 }, 0, 0, 5, hit)).toBe(true);
  expect(hit.fraction).toBeCloseTo(0.5, 3);
  expect(world.shapecast(sphereShape(0.5), { ...START, y: 0.5 }, 0, 0, -4, hit)).toBe(false);
});
