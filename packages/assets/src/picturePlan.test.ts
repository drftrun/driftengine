import { expect, test } from 'vitest';
import { pictureBytes, planHalvings } from './picturePlan.ts';

const square = (side: number, bytesPerTexel = 1) => ({ width: side, height: side, bytesPerTexel });

test('THE LARGEST GIVES WAY FIRST, and no further than it has to', () => {
  /* 2048² is 4 Mi texels, with its chain 5,592,406 bytes; 1024² a quarter of that. */
  expect(pictureBytes(square(2048), 0)).toBe(5_592_406);
  expect(planHalvings([square(2048), square(512)], 6_000_000)).toEqual([0, 0]);
  expect(planHalvings([square(2048), square(512)], 5_900_000)).toEqual([1, 0]);
  expect(planHalvings([square(2048), square(2048), square(256)], 7_200_000)).toEqual([1, 0, 0]);
  expect(planHalvings([square(2048), square(2048), square(256)], 3_000_000)).toEqual([1, 1, 0]);
});

test('what is packed keeps more of its size than what is not', () => {
  expect(planHalvings([square(2048, 4)], 6_000_000)).toEqual([1]);
  expect(planHalvings([square(2048, 1)], 6_000_000)).toEqual([0]);
});

test('no side longer than asked, and none made so short that nothing is saved', () => {
  expect(planHalvings([{ ...square(4096), mostSide: 1024 }], Infinity)).toEqual([2]);
  expect(planHalvings([square(256), square(100)], 0)).toEqual([2, 0]);
  expect(planHalvings([], 0)).toEqual([]);
});
