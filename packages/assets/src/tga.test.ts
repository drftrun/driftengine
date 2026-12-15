import { describe, expect, it } from 'vitest';
import { looksLikeTga, readTga } from './tga.ts';

/** A header: image type, width, height, bits a pixel, descriptor, and a colour map where there is one. */
const header = (
  type: number,
  width: number,
  height: number,
  depth: number,
  descriptor: number,
  map: readonly [first: number, length: number, depth: number] | null = null,
): number[] => [
  0,
  map === null ? 0 : 1,
  type,
  ...(map === null ? [0, 0, 0, 0, 0] : [map[0], 0, map[1], 0, map[2]]),
  0,
  0,
  0,
  0,
  width,
  0,
  height,
  0,
  depth,
  descriptor,
];

const pixels = (image: { data: Uint8ClampedArray }): number[][] => {
  const out: number[][] = [];
  for (let i = 0; i < image.data.length; i += 4) out.push([...image.data.subarray(i, i + 4)]);
  return out;
};

describe('a TGA image', () => {
  it('IS READ FROM THE BOTTOM UP WHERE IT SAYS SO, blue first, into rows from the top', () => {
    /* Two by two at 24 bits from the bottom left: the bottom row is blue, green; the top is red, white. */
    const bottomUp = [255, 0, 0, 0, 255, 0, 0, 0, 255, 255, 255, 255];
    const image = readTga(new Uint8Array([...header(2, 2, 2, 24, 0), ...bottomUp]));
    expect([image.width, image.height]).toEqual([2, 2]);
    expect(pixels(image)).toEqual([
      [255, 0, 0, 255],
      [255, 255, 255, 255],
      [0, 0, 255, 255],
      [0, 255, 0, 255],
    ]);
  });

  it('REPEATS A RUN AND COPIES A RAW PACKET, with its alpha, from the top', () => {
    /* Three by one at 32 bits with eight alpha bits, from the top: a run of two red at half, then one raw blue. */
    const packets = [0x81, 0, 0, 255, 128, 0x00, 255, 0, 0, 255];
    const image = readTga(new Uint8Array([...header(10, 3, 1, 32, 0x28), ...packets]));
    expect(pixels(image)).toEqual([
      [255, 0, 0, 128],
      [255, 0, 0, 128],
      [0, 0, 255, 255],
    ]);
  });

  it('LOOKS COLOURS UP IN ITS MAP, and keeps a picture with no alpha bits opaque', () => {
    /* A map of two 24-bit colours, green then yellow, and a 32-bit pixel whose alpha is 0 in a file that says it has none. */
    const map = [0, 255, 0, 0, 255, 255];
    const mapped = readTga(new Uint8Array([...header(1, 2, 1, 8, 0x20, [0, 2, 24]), ...map, 1, 0]));
    expect(pixels(mapped)).toEqual([
      [255, 255, 0, 255],
      [0, 255, 0, 255],
    ]);
    const unsaid = readTga(new Uint8Array([...header(2, 1, 1, 32, 0x20), 10, 20, 30, 0]));
    expect(pixels(unsaid)).toEqual([[30, 20, 10, 255]]);
  });

  it('reads grey in runs and refuses what is not one', () => {
    const grey = readTga(new Uint8Array([...header(11, 3, 1, 8, 0x20), 0x82, 90]));
    expect(pixels(grey)).toEqual([
      [90, 90, 90, 255],
      [90, 90, 90, 255],
      [90, 90, 90, 255],
    ]);
    expect(looksLikeTga(new TextEncoder().encode('\x89PNG\r\n\x1a\n.........'))).toBe(false);
    expect(() => readTga(new Uint8Array([...header(10, 4, 1, 24, 0x20), 0x83, 1, 2]))).toThrow(
      /ends before/,
    );
  });
});
