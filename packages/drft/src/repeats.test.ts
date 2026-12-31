import { expect, test } from 'vitest';
import { packPlane, unpackPlane } from './planes.ts';
import { packRepeats, unpackRepeats } from './repeats.ts';

/** Numbers that are the same each time, 0 to 1. */
const chance = (seed: number) => () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};
const noise = (count: number, most: number, seed = 7): Uint8Array => {
  const next = chance(seed);
  return Uint8Array.from({ length: count }, () => Math.floor(next() * most));
};

test('WHAT GOES IN COMES OUT, whatever it is: nothing, one byte, noise, long runs, what repeats near and far', () => {
  const far = noise(90_000, 256, 3);
  const cases: Uint8Array[] = [
    new Uint8Array(0),
    Uint8Array.of(9),
    Uint8Array.of(1, 2, 3),
    new Uint8Array(70_000).fill(5),
    noise(5000, 256),
    noise(5000, 3),
    Uint8Array.from({ length: 9000 }, (_, i) => [1, 0, 0, 7, 2, 0][i % 6]!),
    Uint8Array.from([...far, ...noise(50, 9), ...far.subarray(20, 70_000)]),
    Uint8Array.from({ length: 20_000 }, (_, i) => (i % 700 < 650 ? 0 : (i * 31) & 255)),
  ];
  for (const bytes of cases) {
    expect(unpackRepeats(packRepeats(bytes), bytes.length)).toEqual(bytes);
    expect(unpackPlane(packPlane(bytes, true), bytes.length)).toEqual(bytes);
  }
});

test('EVERY LENGTH AND EVERY DISTANCE there is a code for comes back', () => {
  for (const long of [3, 4, 5, 6, 7, 9, 10, 17, 18, 34, 66, 130, 511, 512, 513, 514, 600, 5000]) {
    for (const gap of [1, 2, 3, 4, 5, 7, 8, 12, 13, 255, 256, 257, 3000]) {
      const piece = noise(long, 256, long + 1);
      const bytes = Uint8Array.from([...piece, ...noise(gap, 256, gap + 77), ...piece]);
      expect(unpackRepeats(packRepeats(bytes), bytes.length)).toEqual(bytes);
    }
  }
});

test('A PATTERN COSTS NEXT TO NOTHING, and a plane is never longer for having tried', () => {
  const pattern = Uint8Array.from({ length: 30_000 }, (_, i) => (i % 300) & 255);
  expect(packPlane(pattern).length).toBeGreaterThan(20_000);
  expect(packPlane(pattern, true).length).toBeLessThan(700);
  for (const bytes of [noise(4000, 256), noise(4000, 5), new Uint8Array(4000)])
    expect(packPlane(bytes, true).length).toBeLessThanOrEqual(packPlane(bytes).length);
});

test('WHAT IS BROKEN IS REFUSED and read no farther than it goes', () => {
  const bytes = Uint8Array.from({ length: 3000 }, (_, i) => (i % 90) & 255);
  const packed = packRepeats(bytes);
  expect(() => unpackRepeats(packed.subarray(0, 40), 3000)).toThrow('inside its codes');
  expect(() => unpackRepeats(packed.subarray(0, packed.length - 3), 3000)).toThrow(/ends before/);
  expect(() => unpackRepeats(packed, 2000)).toThrow(/more than it has/);
  const next = chance(5);
  for (let i = 0; i < 300; i++) {
    const broken = packed.slice();
    broken[1 + Math.floor(next() * (broken.length - 1))] = Math.floor(next() * 256);
    try {
      expect(unpackRepeats(broken, 3000).length).toBe(3000);
    } catch (error) {
      expect((error as Error).message).toMatch(/^drft: a plane/);
    }
  }
});
