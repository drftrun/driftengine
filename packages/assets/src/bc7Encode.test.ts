import { expect, test } from 'vitest';
import { decodeBc } from './bcDecode.ts';
import { encodeBc7 } from './bc7Encode.ts';

/** How far a picture comes back from what went in: the root of the mean square, in steps of 255. */
function off(
  width: number,
  height: number,
  of: (x: number, y: number) => readonly number[],
): number {
  const rgba = new Uint8Array(width * height * 4);
  for (let y = 0; y < height; y += 1)
    for (let x = 0; x < width; x += 1) rgba.set(of(x, y), (y * width + x) * 4);
  const back = decodeBc('bc7', width, height, encodeBc7(rgba, width, height));
  let sum = 0;
  for (let i = 0; i < rgba.length; i += 1) sum += ((rgba[i] as number) - (back[i] as number)) ** 2;
  return Math.sqrt(sum / rgba.length);
}

test('A PICTURE COMES BACK AS IT WAS: one colour within a step, soft shade within one, and grain within three', () => {
  expect(off(16, 16, () => [201, 14, 77, 255])).toBeLessThan(1);
  expect(off(16, 16, () => [0, 0, 0, 0])).toBe(0);
  expect(off(64, 64, (x, y) => [x * 4, 128 + y, 255 - x * 2, 255])).toBeLessThan(1);
  const grain = (x: number, y: number): number => ((x * 73 + y * 151 + x * y * 7) % 61) - 30;
  expect(
    off(64, 64, (x, y) => [
      140 + grain(x, y),
      100 + grain(x, y) * 0.8,
      70 + grain(x, y) * 0.6,
      255,
    ]),
  ).toBeLessThan(3);
});

test('a hard edge between two colours is kept hard, whichever comes first, and alpha with it', () => {
  expect(off(16, 16, (x) => (x % 4 < 2 ? [250, 250, 250, 255] : [10, 40, 12, 0]))).toBeLessThan(
    1.5,
  );
  expect(off(16, 16, (x) => (x % 4 < 2 ? [10, 40, 12, 0] : [250, 250, 250, 255]))).toBeLessThan(
    1.5,
  );
});

test('a level smaller than a block, and one that is no multiple of four, are whole blocks', () => {
  expect(encodeBc7(new Uint8Array(4).fill(90), 1, 1).length).toBe(16);
  expect(off(1, 1, () => [90, 91, 92, 255])).toBeLessThan(1);
  /* Red across and green down is two ways at once, and a block has one line: this is what that costs, and why it is said. */
  expect(off(6, 5, (x, y) => [x * 4, y * 4, 40, 255])).toBeLessThan(2);
});
