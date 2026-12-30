import { expect, test } from 'vitest';
import { hollowsOf, normalsOf, surfaceMap } from './maps.ts';
import { PATTERNS, type PatternName } from './patternNames.ts';
import { surfacePattern } from './patterns.ts';

const NAMES = Object.keys(PATTERNS) as PatternName[];
/** How much a picture's columns differ from the next, on the whole: across the seam it has to be no more than anywhere else. */
const leaps = (
  rgba: Uint8ClampedArray,
  size: number,
  across: boolean,
): { readonly seam: number; readonly most: number } => {
  const between = Array.from({ length: size }, (_, line) => {
    let sum = 0;
    for (let k = 0; k < size; k++) {
      const [a, b] = across
        ? [k * size + line, k * size + ((line + 1) % size)]
        : [line * size + k, ((line + 1) % size) * size + k];
      sum += Math.abs(rgba[a * 4]! - rgba[b * 4]!);
    }
    return sum / size;
  });
  return { seam: between[size - 1]!, most: Math.max(...between.slice(0, -1)) };
};

test('EVERY SURFACE GOES ON AT ITS OTHER SIDE, worn or not, whatever its seed', () => {
  for (const name of NAMES)
    for (const options of [{}, { seed: 5, wear: 0.8 }]) {
      const { color, normal, size } = surfacePattern(name, { size: 96, ...options });
      for (const map of [color, normal])
        for (const across of [true, false]) {
          const { seam, most } = leaps(map, size, across);
          expect(seam, `${name} ${across ? 'across' : 'up'}`).toBeLessThanOrEqual(most * 1.15 + 2);
        }
    }
});

test('ONE SEED IS ONE WALL, another is another, and nought is the one there always was', () => {
  const at = (seed: number) => surfacePattern('bricks', { size: 64, seed }).color;
  expect(at(4)).toEqual(at(4));
  expect(at(4)).not.toEqual(at(5));
  expect(at(0)).toEqual(surfacePattern('bricks', { size: 64 }).color);
});

test('YEARS DARKEN WHAT IS HOLLOW, and more of them more; what nothing stays in is as it was but for its edges', () => {
  const mean = (name: PatternName, wear: number): number => {
    const { color } = surfacePattern(name, { size: 96, wear });
    let sum = 0;
    for (let i = 0; i < color.length; i += 4) sum += color[i + 2]!;
    return sum / (color.length / 4);
  };
  expect(mean('bricks', 0.4)).toBeLessThan(mean('bricks', 0) - 3);
  expect(mean('bricks', 1)).toBeLessThan(mean('bricks', 0.4) - 3);
  expect(Math.abs(mean('snow', 1) - mean('snow', 0))).toBeLessThan(6);
  expect(() => surfacePattern('brix' as PatternName)).toThrow(
    /no pattern "brix": there are planks/,
  );
});

test('A HILL FACES UP AT ITS TOP AND AWAY ON ITS SIDES, and a pit is where it is hollow', () => {
  const size = 64;
  const hill = surfaceMap(size, (u, v) => 0.1 * Math.exp(-((u - 0.5) ** 2 + (v - 0.5) ** 2) * 60));
  const normal = normalsOf(hill, size, [1, 1]);
  const at = (x: number, y: number) =>
    [...normal.slice((y * size + x) * 4, (y * size + x) * 4 + 3)].map((n) => n / 127.5 - 1);
  expect(at(32, 32)[2]).toBeGreaterThan(0.99);
  expect(at(38, 32)[0]).toBeGreaterThan(0.3);
  expect(at(26, 32)[0]).toBeLessThan(-0.3);
  const pit = hollowsOf(
    hill.map((x) => -x),
    size,
    6,
  );
  expect(pit[32 * size + 32]).toBe(1);
  expect(pit[4 * size + 4]).toBeLessThan(0.05);
  expect(hollowsOf(hill, size, 6, true)[32 * size + 32]).toBe(1);
});
