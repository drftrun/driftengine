import { inflateSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { storedPng } from './png.ts';

describe('a PNG made at once', () => {
  it('HOLDS THE PIXELS IT WAS GIVEN, row by row, as a PNG reader reads them', () => {
    const rgba = Uint8Array.from({ length: 3 * 2 * 4 }, (_, i) => (i * 37) & 255);
    const png = storedPng(3, 2, rgba);
    expect([...png.subarray(1, 4)]).toEqual([0x50, 0x4e, 0x47]);
    const view = new DataView(png.buffer);
    const length = view.getUint32(33);
    expect(new TextDecoder().decode(png.subarray(37, 41))).toBe('IDAT');
    const raw = inflateSync(png.subarray(41, 41 + length));
    expect([...raw.subarray(1, 13)]).toEqual([...rgba.subarray(0, 12)]);
    expect([...raw.subarray(14, 26)]).toEqual([...rgba.subarray(12, 24)]);
    expect([raw[0], raw[13]]).toEqual([0, 0]);
  });
});
