import { expect, test } from 'vitest';
import { solidVolume } from '../solid.ts';
import { buildLevel } from './buildLevel.ts';
import { floorOf } from './floorOf.ts';
import { looseGround, looseStone } from './looseGround.ts';

/** A floor of six by four at nought, a wall along x = 0, and nothing past x = 6. */
const floorAt = (x: number, z: number): number | null =>
  z < 0 || z > 4 ? null : x < 0 ? Infinity : x <= 6 ? 0 : null;
const over = {
  min: [-1, -1],
  max: [7, 5],
  floorAt,
  depth: 0.1,
  edge: 0.4,
  wall: 0.8,
  uneven: 0,
} as const;

test('IT STOPS WHERE THE FLOOR STOPS AND THINS OUT AGAINST A WALL, and lies as deep as asked between', () => {
  const { mesh, depthAt } = looseGround(over);
  expect(depthAt(3, 2)).toBeCloseTo(0.1, 6);
  expect([
    depthAt(0.02, 2),
    depthAt(5.98, 2),
    depthAt(3, 0.02),
    depthAt(3, 3.98),
    depthAt(-0.5, 2),
    depthAt(6.5, 2),
  ]).toEqual([0, 0, 0, 0, 0, 0]);
  /* Slower against the wall than at the edge of the pit: at half a metre from both. */
  expect(depthAt(0.5, 2)).toBeLessThan(depthAt(5.5, 2) * 0.75);
  const { positions, indices } = mesh;
  expect(indices.length).toBeGreaterThan(1000);
  for (let i = 0; i < positions.length; i += 3) {
    const [x, y, z] = [positions[i], positions[i + 1], positions[i + 2]] as [
      number,
      number,
      number,
    ];
    expect(
      x >= 0 && x <= 6 && z >= 0 && z <= 4 && y <= 0.1001 && y >= -0.0041,
      `${x} ${y} ${z}`,
    ).toBe(true);
  }
});

test('its rim goes in under the floor, so the two are nowhere at one height', () => {
  const { positions, indices } = looseGround(over).mesh;
  const uses = new Map<string, number>();
  for (let t = 0; t < indices.length; t += 3)
    for (const [a, b] of [
      [0, 1],
      [1, 2],
      [2, 0],
    ] as const) {
      const key = [indices[t + a] as number, indices[t + b] as number].sort((p, q) => p - q).join();
      uses.set(key, (uses.get(key) ?? 0) + 1);
    }
  const rim = [...uses]
    .filter(([, count]) => count === 1)
    .flatMap(([key]) => key.split(',').map(Number));
  expect(rim.length).toBeGreaterThan(50);
  expect(Math.max(...rim.map((v) => positions[v * 3 + 1] as number))).toBeCloseTo(-0.004, 5);
});

test('STONES LIE WHERE IT LIES, a few large ones among small ones, and none in a wall or over the pit', () => {
  const { stones, depthAt } = looseGround({ ...over, stones: { each: 30, size: [0.03, 0.3] } });
  const count = stones.length / 16;
  expect(count).toBeGreaterThan(300);
  let large = 0;
  for (let n = 0; n < count; n += 1) {
    const [x, y, z] = [stones[n * 16 + 12], stones[n * 16 + 13], stones[n * 16 + 14]] as [
      number,
      number,
      number,
    ];
    expect(depthAt(x, z)).toBeGreaterThan(0.02);
    expect(y).toBeGreaterThan(0);
    if (Math.hypot(stones[n * 16] as number, stones[n * 16 + 2] as number) > 0.15) large += 1;
  }
  expect(large).toBeGreaterThan(5);
  expect(large).toBeLessThan(count / 4);
});

test('on a level of boxes it asks the level itself, and goes up no step', () => {
  const level = buildLevel([
    { as: 'room', min: [0, 0, 0], max: [5, 3, 4] },
    { as: 'block', min: [0, 0, 3], max: [2, 0.4, 4] },
  ]);
  expect([
    level.floorAt(3, 2, 1),
    level.floorAt(1, 3.5, 1),
    level.floorAt(3, 2),
    level.floorAt(20, 2),
  ]).toEqual([0, 0.4, 3.3, null]);
  const { depthAt } = looseGround({
    min: [0, 0],
    max: [5, 4],
    floorAt: (x, z) => level.floorAt(x, z, 1),
    uneven: 0,
  });
  expect(depthAt(3, 1.8)).toBeCloseTo(0.05, 5);
  expect([depthAt(1, 2.99), depthAt(1, 3.02)]).toEqual([0, 0]);
});

test('a stone is closed, has flat faces and is no ball', () => {
  const stone = looseStone(3);
  expect(solidVolume(stone)).toBeGreaterThan(0.1);
  expect(solidVolume(stone)).toBeLessThan(0.4);
  expect([...looseStone(4).positions]).not.toEqual([...stone.positions]);
});

test('A HALL OUT OF TRIANGLES ANSWERS AS ITS BOXES DO: its floor, its step, inside its walls and outside of it', () => {
  const level = buildLevel([
    { as: 'room', min: [0, 0, 0], max: [5, 3, 4] },
    { as: 'block', min: [0, 0, 3], max: [2, 0.4, 4] },
  ]);
  const floor = floorOf([level.solid], 1);
  for (const [x, z] of [
    [3, 2],
    [1, 3.5],
    [-0.1, 2],
    [2.5, 4.2],
    [9, 9],
    [4.99, 0.01],
  ] as const)
    expect(floor(x, z) ?? -9, `${x}, ${z}`).toBeCloseTo(level.floorAt(x, z, 1) ?? -9, 5);
  expect(floorOf([])(0, 0)).toBeNull();
});
