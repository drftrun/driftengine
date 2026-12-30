import { expect, test } from 'vitest';
import { hotAirMesh, hotAirMoves, hotAirPicture } from './hotAir.ts';

test('IT IS NOTHING ALL ALONG ITS RIM AND MOST OF ITSELF LOW IN ITS MIDDLE, so no edge of it is ever seen', () => {
  const { positions, channel } = hotAirMesh(2, 3);
  let [rim, middle] = [0, 0];
  for (let v = 0; v < positions.length / 3; v += 1) {
    const [x, y, there] = [positions[v * 3]!, positions[v * 3 + 1]!, channel![v * 4 + 2]!];
    if (Math.abs(x) > 0.999 || y < 0.001 || y > 2.999) rim = Math.max(rim, there);
    if (Math.abs(x) < 0.3 && y > 0.6 && y < 1.2) middle = Math.max(middle, there);
  }
  expect(rim).toBe(0);
  expect(middle).toBeGreaterThan(0.85);
});

test('ITS MAP IS SMOOTH, goes on at its edges and fills its range', () => {
  const { size, normal } = hotAirPicture(128);
  let [step, far] = [0, 0];
  for (let y = 0; y < size; y += 1)
    for (let x = 0; x < size; x += 1)
      for (const c of [0, 1]) {
        const at = (i: number, k: number): number =>
          normal[((k % size) * size + (i % size)) * 4 + c]!;
        step = Math.max(step, Math.abs(at(x + 1, y) - at(x, y)), Math.abs(at(x, y + 1) - at(x, y)));
        far = Math.max(far, Math.abs(at(x, y) - 127.5));
      }
  /* The seam as well: no texel is further from its neighbour than a twelfth of the range. */
  expect(step).toBeLessThan(22);
  expect(far).toBeGreaterThan(100);
});

test('it goes by the clock, and an evening later in no larger steps', () => {
  expect(hotAirMoves(2)).toEqual(hotAirMoves(2));
  const step = (t: number): number =>
    Math.abs(hotAirMoves(t + 1 / 60).vOffset - hotAirMoves(t).vOffset);
  expect(step(20_000.1)).toBeCloseTo(step(0.1), 6);
  expect(Math.abs(hotAirMoves(50_000).vOffset)).toBeLessThan(1);
});
