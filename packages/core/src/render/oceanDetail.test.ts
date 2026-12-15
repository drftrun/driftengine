import { describe, expect, it } from 'vitest';
import { makeOceanDetail, mipChain } from './oceanDetail.ts';

const slope = (byte: number): number => (byte - 127.5) / 127.5;

describe("a sea's fine waves", () => {
  it('ARE LEVEL ON AVERAGE AND SPREAD AS FAR AS THEY WERE SCALED TO', () => {
    const { size, levels } = makeOceanDetail(64, 9, 6, 3);
    const top = levels[0] as Uint8Array;
    let [mx, mz, m2] = [0, 0, 0];
    for (let i = 0; i < size * size; i += 1) {
      const [x, z] = [slope(top[i * 4] as number), slope(top[i * 4 + 1] as number)];
      mx += x;
      mz += z;
      m2 += x * x + z * z;
    }
    /* A sea leans no way on the whole, and each slope component spreads a quarter of its range: 2 * (1/4)^2 = 0.125. */
    expect(Math.abs(mx / (size * size))).toBeLessThan(0.01);
    expect(Math.abs(mz / (size * size))).toBeLessThan(0.01);
    expect(m2 / (size * size)).toBeCloseTo(0.125, 2);
  });

  it('TILE: the slope across the seam is no greater than across any other pair of texels', () => {
    const { size, levels } = makeOceanDetail(64, 9, 6, 3);
    const top = levels[0] as Uint8Array;
    const at = (i: number, j: number): number =>
      slope(top[(((j + size) % size) * size + ((i + size) % size)) * 4] as number);
    let [seam, inside] = [0, 0];
    for (let j = 0; j < size; j += 1) {
      seam = Math.max(seam, Math.abs(at(0, j) - at(-1, j)));
      for (let i = 1; i < size; i += 1)
        inside = Math.max(inside, Math.abs(at(i, j) - at(i - 1, j)));
    }
    expect(seam).toBeLessThanOrEqual(inside);
  });

  it('KEEP, AT EVERY LEVEL, THE MEAN OF WHAT THEY COVER: the last texel is the mean of all of the first', () => {
    const top = new Uint8Array([
      0, 0, 0, 255, 255, 255, 255, 255, 10, 20, 30, 255, 30, 20, 10, 255,
    ]);
    const levels = mipChain(top, 2);
    expect(levels).toHaveLength(2);
    /* Each channel's four: (0 + 255 + 10 + 30) / 4, (0 + 255 + 20 + 20) / 4 and (0 + 255 + 30 + 10) / 4 are all 73.75. */
    expect([...(levels[1] as Uint8Array)]).toEqual([74, 74, 74, 255]);
  });
});
