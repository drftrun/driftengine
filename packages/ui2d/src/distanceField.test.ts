import { describe, expect, it } from 'vitest';
import { distanceField } from './distanceField.ts';

/** A square of full coverage, `from` to `to`, in a raster of 16 by 16. */
function square(from: number, to: number): Uint8Array {
  const made = new Uint8Array(256);
  for (let y = from; y < to; y += 1) for (let x = from; x < to; x += 1) made[y * 16 + x] = 255;
  return made;
}

describe('distanceField', () => {
  it('IS THE EDGE AT THE EDGE, and counts a texel for a texel either way of it', () => {
    const out = new Uint8Array(256);
    distanceField(square(5, 11), 16, 16, 4, out);
    const at = (x: number, y: number): number => out[y * 16 + x] as number;
    /* One texel out of the square is one texel from its nearest covered one: 128 - 127/4. */
    expect(at(4, 8)).toBe(96);
    expect(at(3, 8)).toBe(65);
    expect(at(5, 8)).toBe(160);
    /* Past the reach it stays where it ends. */
    expect(at(0, 8)).toBe(0);
    /* A corner is as far as it is across: one and one is 1.414. */
    expect(at(4, 4)).toBe(Math.round(128 - (Math.SQRT2 * 127) / 4));
  });

  it('reads a texel half covered as the edge itself', () => {
    const raster = square(5, 11);
    for (let y = 5; y < 11; y += 1) raster[y * 16 + 4] = 128;
    const out = new Uint8Array(256);
    distanceField(raster, 16, 16, 4, out);
    expect(Math.abs((out[8 * 16 + 4] as number) - 128)).toBeLessThanOrEqual(1);
  });

  it('leaves nothing of the last letter in the next, which is smaller', () => {
    const large = new Uint8Array(256);
    distanceField(square(2, 14), 16, 16, 4, large);
    const none = new Uint8Array(64);
    distanceField(new Uint8Array(64), 8, 8, 4, none);
    expect([...none].every((one) => one === 0)).toBe(true);
  });
});
