import { expect, test } from 'vitest';
import { SoftGround } from './softGround.ts';
import type { SoftGroundOptions } from './softGround.ts';

const field = (more: Partial<SoftGroundOptions> = {}): SoftGround =>
  new SoftGround({ min: [0, 0], max: [8, 8], heightAt: () => 1, deep: 0.2, step: 0.05, ...more });
const taken = (ground: SoftGround): number => ground.tiles.filter((tile) => tile.take()).length;

test('PRESSED IN IT HAS A HOLLOW AND A RIM, and what stands in the rim is what was pushed out of the hollow', () => {
  const ground = field({ rim: 1 });
  ground.press(4, 4, 0.5, 0.1);
  expect(ground.heightAt(4, 4)).toBeCloseTo(0.9, 6);
  expect(ground.pressedAt(4.2, 4)).toBeCloseTo(-0.1, 6);
  expect(ground.pressedAt(4.6, 4)).toBeGreaterThan(0.02);
  expect(ground.pressedAt(4.9, 4)).toBe(0);
  let [down, up] = [0, 0];
  for (let x = 3; x <= 5; x += 0.05)
    for (let z = 3; z <= 5; z += 0.05) {
      const is = ground.pressedAt(x, z);
      if (is < 0) down -= is;
      else up += is;
    }
  expect(up / down).toBeGreaterThan(0.75);
  expect(up / down).toBeLessThan(1.25);
});

test('a second step beside the first does not fill it, one on top is as deep as the deeper, and none goes through the floor', () => {
  const ground = field();
  ground.press(4, 4, 0.3, 0.1);
  ground.press(4.45, 4, 0.3, 0.1);
  expect(ground.pressedAt(4, 4)).toBeCloseTo(-0.1, 6);
  ground.press(4, 4, 0.3, 0.05);
  expect(ground.pressedAt(4, 4)).toBeCloseTo(-0.1, 6);
  ground.press(4, 4, 0.3, 5);
  expect(ground.pressedAt(4, 4)).toBeCloseTo(-0.2, 6);
});

test('IT SLOWLY FILLS AGAIN, as fast along a seam as anywhere, and then it is at rest', () => {
  const ground = field({ fillSec: 10, square: 40 });
  /* 2 is where two squares meet, and 4, 4 where four do. */
  for (const [x, z] of [
    [1, 1],
    [2, 1],
    [4, 4],
  ] as const)
    ground.press(x, z, 0.4, 0.1);
  for (let t = 0; t < 600; t += 1) ground.update(1 / 60);
  for (const [x, z] of [
    [1, 1],
    [2, 1],
    [4, 4],
  ] as const)
    expect(ground.pressedAt(x, z)).toBeCloseTo(-0.1 / Math.E, 4);
  taken(ground);
  for (let t = 0; t < 6000; t += 1) ground.update(1 / 60);
  expect(ground.pressedAt(4, 4)).toBe(0);
  taken(ground);
  ground.update(1 / 60);
  expect(taken(ground)).toBe(0);
});

test('ONLY THE SQUARES THAT CHANGED ARE SENT, and two that meet are the same along their seam', () => {
  const ground = field({ square: 40 });
  expect(ground.tiles.length).toBe(16);
  expect(taken(ground)).toBe(16);
  ground.press(1, 1, 0.2, 0.1);
  expect(taken(ground)).toBe(1);
  ground.drag(1.8, 1, 2.2, 1, 0.2, 0.1);
  expect(taken(ground)).toBe(2);
  const [a, b] = [ground.tiles[0]!.mesh, ground.tiles[1]!.mesh];
  for (let k = 0; k <= 40; k += 1)
    for (let c = 0; c < 3; c += 1) {
      const [p, q] = [(k * 41 + 40) * 3 + c, k * 41 * 3 + c];
      expect(a.positions[p]).toBe(b.positions[q]);
      expect(a.normals[p]).toBe(b.normals[q]);
    }
});

test('where there is none there is nothing to press, and it says so', () => {
  const ground = field({ heightAt: (x) => (x > 4.01 ? null : 0) });
  ground.press(4, 4, 0.5, 0.1);
  expect([ground.heightAt(5, 4), ground.heightAt(9, 4), ground.pressedAt(3.9, 4)! < -0.09]).toEqual(
    [null, null, true],
  );
  const { positions, indices } = ground.tiles.at(-1)!.mesh;
  expect(indices.length).toBe(0);
  expect(positions.every((x) => Number.isFinite(x))).toBe(true);
});

test('the same steps make the same ground', () => {
  const walk = (): number[] => {
    const ground = field({ fillSec: 30 });
    for (let i = 0; i < 40; i += 1) {
      ground.press(1 + i * 0.15, 2 + (i % 2) * 0.3, 0.13, 0.08);
      ground.update(1 / 60);
    }
    return [...ground.tiles.flatMap(({ mesh }) => [...mesh.positions])];
  };
  expect(walk()).toEqual(walk());
});
