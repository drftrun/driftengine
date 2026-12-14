import { describe, expect, it } from 'vitest';

import {
  BLOOM_LEVELS,
  BLOOM_RESPONSE_FLOATS,
  bloomThresholdFor,
  defaultBloomResponse,
  resolveBloomResponse,
} from './bloomChain.ts';

describe('the bloom response', () => {
  /* Every frame before 4.8.6 subtracted the threshold and added every octave in white. */
  it('IS THE SUBTRACTION AND WHITE WHEN NOTHING IS ASKED, SO NO FRAME MOVES', () => {
    const out = defaultBloomResponse();
    expect(out).toHaveLength(1 + BLOOM_LEVELS * 3);
    expect(Array.from(out)).toEqual([0, ...Array.from({ length: BLOOM_LEVELS * 3 }, () => 1)]);
  });

  it('carries a ramp, and a tint a level finest first, white past the last one named', () => {
    const out = new Float32Array(BLOOM_RESPONSE_FLOATS);
    resolveBloomResponse({ ramp: 2, tints: [0.5, 0.25, 0, 2, 2, 2] }, out);
    expect(out[0]).toBe(2);
    expect(Array.from(out.subarray(1, 7))).toEqual([0.5, 0.25, 0, 2, 2, 2]);
    expect(Array.from(out.subarray(7))).toEqual(Array.from({ length: 12 }, () => 1));
  });

  it('reads a ramp that is not a positive number as the subtraction, and a bad channel as none', () => {
    const out = new Float32Array(BLOOM_RESPONSE_FLOATS);
    resolveBloomResponse({ ramp: -1, tints: [Number.NaN, -3, 1] }, out);
    expect(out[0]).toBe(0);
    expect(Array.from(out.subarray(1, 4))).toEqual([0, 0, 1]);
  });

  it('refuses tints that are not whole colours, or more levels than the pyramid has', () => {
    const out = new Float32Array(BLOOM_RESPONSE_FLOATS);
    expect(() => resolveBloomResponse({ tints: [1, 1] }, out)).toThrow(/whole colours/);
    expect(() =>
      resolveBloomResponse({ tints: new Array((BLOOM_LEVELS + 1) * 3).fill(1) }, out),
    ).toThrow(/whole colours/);
  });

  it('goes back to the subtraction and white on null', () => {
    const out = new Float32Array(BLOOM_RESPONSE_FLOATS);
    resolveBloomResponse({ ramp: 3, tints: [0, 0, 0] }, out);
    resolveBloomResponse(null, out);
    expect(Array.from(out)).toEqual(Array.from(defaultBloomResponse()));
  });
});

describe('a threshold for the light there is', () => {
  const light = (sun: number[], sky: number[]) => ({ directionalColor: sun, ambient: sky });

  it('NOTHING THAT IS LIT GETS OVER IT, AT ANY HOUR: a white wall that faces the sun stays under', () => {
    /* The late sun a valley was lit by when its clouds and a car's pale stripe shone like lamps. */
    for (const env of [
      light([5, 3.99, 2.78], [0.23, 0.41, 0.83]),
      light([1.8, 1.58, 1.29], [0.42, 0.44, 0.45]),
      light([0.2, 0.2, 4], [0, 0, 1]),
    ]) {
      const white = Math.max(
        ...[0, 1, 2].map((c) => (env.directionalColor[c] ?? 0) + (env.ambient[c] ?? 0)),
      );
      expect(bloomThresholdFor(env)).toBeGreaterThan(white);
      expect(bloomThresholdFor(env)).toBeLessThan(white * 1.2 + 0.2);
    }
  });

  it('is what was asked for under a light of 1 or less, so that a night keeps its lamps', () => {
    expect(bloomThresholdFor(light([0.03, 0.04, 0.06], [0.04, 0.06, 0.1]))).toBe(1.2);
    expect(bloomThresholdFor(light([0.5, 0.5, 0.5], [0.5, 0.5, 0.5]), 1.5)).toBe(1.5);
  });
});
