/**
 * A fast Fourier transform, square and a power of two on a side, in place: what a wave spectrum is turned into a surface
 * by. Radix two, iterative, on rows and then on columns; the inverse divides by the number of points.
 *
 * For tables made once, as a sea's fine waves are, and not for a frame: it allocates nothing, but at 256 on a side it is
 * tens of milliseconds of a CPU.
 */

/** Transform a square of `n` by `n` complex values, rows of `re` and `im` laid one after another, in place. */
export function fft2d(re: Float64Array, im: Float64Array, n: number, inverse: boolean): void {
  if ((n & (n - 1)) !== 0 || n < 2) throw new Error(`fft2d: ${n} is not a power of two`);
  for (let row = 0; row < n; row += 1) fft1d(re, im, row * n, 1, n, inverse);
  for (let column = 0; column < n; column += 1) fft1d(re, im, column, n, n, inverse);
  if (inverse) {
    const scale = 1 / (n * n);
    for (let i = 0; i < n * n; i += 1) {
      re[i] = (re[i] as number) * scale;
      im[i] = (im[i] as number) * scale;
    }
  }
}

/** One line of `n` values starting at `start`, `stride` apart. */
function fft1d(
  re: Float64Array,
  im: Float64Array,
  start: number,
  stride: number,
  n: number,
  inverse: boolean,
): void {
  /* Bit-reversed order. */
  for (let i = 1, j = 0; i < n; i += 1) {
    let bit = n >> 1;
    for (; (j & bit) !== 0; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      const a = start + i * stride;
      const b = start + j * stride;
      const [tr, ti] = [re[a] as number, im[a] as number];
      re[a] = re[b] as number;
      im[a] = im[b] as number;
      re[b] = tr;
      im[b] = ti;
    }
  }
  const sign = inverse ? 1 : -1;
  for (let size = 2; size <= n; size <<= 1) {
    const step = (sign * 2 * Math.PI) / size;
    const [wr, wi] = [Math.cos(step), Math.sin(step)];
    for (let first = 0; first < n; first += size) {
      let [cr, ci] = [1, 0];
      for (let k = 0; k < size / 2; k += 1) {
        const a = start + (first + k) * stride;
        const b = start + (first + k + size / 2) * stride;
        const tr = (re[b] as number) * cr - (im[b] as number) * ci;
        const ti = (re[b] as number) * ci + (im[b] as number) * cr;
        re[b] = (re[a] as number) - tr;
        im[b] = (im[a] as number) - ti;
        re[a] = (re[a] as number) + tr;
        im[a] = (im[a] as number) + ti;
        [cr, ci] = [cr * wr - ci * wi, cr * wi + ci * wr];
      }
    }
  }
}
