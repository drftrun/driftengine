import { describe, expect, it } from 'vitest';

import { detailOf } from './detail.ts';

describe('how many hairs are drawn', () => {
  it('ALL OF THEM NEAR BY, and fewer and as much wider as they are farther', () => {
    /* A tenth of a millimetre: all of them to where a pixel is 0.4545 mm, and half of them at twice that. */
    expect(detailOf(1e-4, 2e-4)).toEqual({ share: 1, wide: 1e-4 });
    const far = detailOf(1e-4, 1e-4 / 0.22 / 0.5);
    expect(far.share).toBeCloseTo(0.5, 6);
    expect(far.wide).toBeCloseTo(2e-4, 9);
    /* What they cover is the same at any distance. */
    for (const pixel of [1e-4, 7e-4, 3e-3, 0.02, 1]) {
      const { share, wide } = detailOf(1e-4, pixel);
      expect(share * wide).toBeCloseTo(1e-4, 10);
    }
  });

  it('never none, and never more than was asked for', () => {
    expect(detailOf(1e-4, 10).share).toBe(0.02);
    expect(detailOf(1e-4, 1e-5, 0.5).share).toBe(0.5);
    expect(detailOf(1e-4, 0).share).toBe(1);
  });
});
