import { describe, expect, it } from 'vitest';
import { fft2d } from './fft.ts';

describe('a fast Fourier transform', () => {
  it('TAKES A SINGLE POINT TO THE SAME VALUE EVERYWHERE, and back', () => {
    const n = 8;
    const re = new Float64Array(n * n);
    const im = new Float64Array(n * n);
    re[0] = 1;
    fft2d(re, im, n, false);
    for (let i = 0; i < n * n; i += 1) {
      expect(re[i]).toBeCloseTo(1, 12);
      expect(im[i]).toBeCloseTo(0, 12);
    }
    /* The inverse divides by the n squared points, so the round trip is the point again. */
    fft2d(re, im, n, true);
    expect(re[0]).toBeCloseTo(1, 12);
    for (let i = 1; i < n * n; i += 1) expect(Math.abs(re[i] as number)).toBeLessThan(1e-12);
  });

  it('FINDS ONE WAVE AT ITS OWN FREQUENCY AND NOWHERE ELSE', () => {
    /* cos(2 pi * 3x / 16) along x: half its energy at +3 and half at -3 (13), 16 * 16 / 2 = 128 each. */
    const n = 16;
    const re = new Float64Array(n * n);
    const im = new Float64Array(n * n);
    for (let y = 0; y < n; y += 1)
      for (let x = 0; x < n; x += 1) re[y * n + x] = Math.cos((2 * Math.PI * 3 * x) / n);
    fft2d(re, im, n, false);
    expect(re[3]).toBeCloseTo(128, 9);
    expect(re[13]).toBeCloseTo(128, 9);
    let elsewhere = 0;
    for (let i = 0; i < n * n; i += 1)
      if (i !== 3 && i !== 13)
        elsewhere = Math.max(elsewhere, Math.hypot(re[i] as number, im[i] as number));
    expect(elsewhere).toBeLessThan(1e-9);
  });
});
