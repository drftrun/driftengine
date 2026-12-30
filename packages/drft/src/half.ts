/** Half floats: sixteen bits for light, which goes from a candle to the sun and needs no more than eleven of them to look right. */
const scratchFloat = new Float32Array(1);
const scratchWord = new Uint32Array(scratchFloat.buffer);

/** A float as IEEE half-precision bits, rounded to nearest, overflow to infinity. */
export function halfOf(value: number): number {
  scratchFloat[0] = value;
  const word = scratchWord[0] as number;
  const sign = (word >>> 16) & 0x8000;
  const exponent = ((word >>> 23) & 0xff) - 127 + 15;
  const mantissa = word & 0x7fffff;
  if (exponent >= 31)
    return sign | 0x7c00 | (((word >>> 23) & 0xff) === 0xff && mantissa ? 0x200 : 0);
  if (exponent <= 0) {
    if (exponent < -10) return sign;
    const full = mantissa | 0x800000;
    const shift = 14 - exponent;
    const rounded = (full + (1 << (shift - 1))) >> shift;
    return sign | rounded;
  }
  const rounded = (exponent << 10) + ((mantissa + 0x1000) >> 13);
  return sign | Math.min(rounded, 0x7c00);
}

/** IEEE half-precision bits as a float. */
export function floatOf(bits: number): number {
  const sign = bits & 0x8000 ? -1 : 1;
  const exponent = (bits >> 10) & 0x1f;
  const mantissa = bits & 0x3ff;
  if (exponent === 0) return sign * mantissa * 2 ** -24;
  if (exponent === 31) return mantissa ? Number.NaN : sign * Number.POSITIVE_INFINITY;
  return sign * (1 + mantissa / 1024) * 2 ** (exponent - 15);
}
