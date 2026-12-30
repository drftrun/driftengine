/**
 * How loud a sound is to an ear, how high it goes and what is wrong with it. Loudness as broadcasters measure it, ITU-R BS.1770: what
 * the head does to a sound, then its power in stretches of four tenths of a second, without those too quiet to count.
 */
export interface Heard {
  /** In LUFS: -23 is a broadcast, -14 a song on the web, -70 as good as nothing. */
  readonly loudness: number;
  /** The loudest four tenths of a second: what a short sound is as loud as. */
  readonly loudest: number;
  /** The highest sample, 1 for as high as there is. */
  readonly peak: number;
  /** How many samples stand at the top one after another: cut off as it was recorded. */
  readonly clipped: number;
  /** Where something is heard, in samples. */
  readonly from: number;
  readonly to: number;
  /** Leaps from one sample to the next that nothing around them does: a click. In seconds. */
  readonly clicks: readonly number[];
}

/** One filter over a sound: two back, two ahead. */
function filtered(
  from: Float32Array,
  [b0, b1, b2, a1, a2]: readonly [number, number, number, number, number],
): Float32Array {
  const out = new Float32Array(from.length);
  let [x1, x2, y1, y2] = [0, 0, 0, 0];
  for (let i = 0; i < from.length; i++) {
    const x = from[i]!;
    const y = b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
    [x2, x1, y2, y1] = [x1, x, y1, y];
    out[i] = y;
  }
  return out;
}
/** The head's shelf and the low cut, for any number of samples a second. */
function weighted(samples: Float32Array, rate: number): Float32Array {
  const shelf = (): readonly [number, number, number, number, number] => {
    const [f, g, q] = [1681.974450955533, 3.999843853973347, 0.7071752369554196];
    const k = Math.tan((Math.PI * f) / rate);
    const vh = 10 ** (g / 20);
    const vb = vh ** 0.4996667741545416;
    const a0 = 1 + k / q + k * k;
    return [
      (vh + (vb * k) / q + k * k) / a0,
      (2 * (k * k - vh)) / a0,
      (vh - (vb * k) / q + k * k) / a0,
      (2 * (k * k - 1)) / a0,
      (1 - k / q + k * k) / a0,
    ];
  };
  const cut = (): readonly [number, number, number, number, number] => {
    const [f, q] = [38.13547087602444, 0.5003270373238773];
    const k = Math.tan((Math.PI * f) / rate);
    const a0 = 1 + k / q + k * k;
    return [1, -2, 1, (2 * (k * k - 1)) / a0, (1 - k / q + k * k) / a0];
  };
  return filtered(filtered(samples, shelf()), cut());
}

const lufs = (power: number): number => (power <= 0 ? -120 : -0.691 + 10 * Math.log10(power));

/**
 * Whether something begins here. What comes after a hit is louder than what was before it, or leaps as far again and again as a snare does;
 * a click leaps once, and then everything is as it was.
 */
function begins(samples: Float32Array, at: number, rate: number): boolean {
  const loud = (from: number, to: number): number => {
    let [sum, count] = [0, 0];
    for (let i = Math.max(0, from); i < Math.min(samples.length, to); i++) {
      sum += samples[i]! ** 2;
      count += 1;
    }
    return Math.sqrt(sum / Math.max(1, count));
  };
  const span = Math.round(rate * 0.005);
  const leap = Math.abs(samples[at]! - (samples[at - 1] ?? 0));
  for (let i = at + 3; i < Math.min(samples.length, at + Math.round(rate * 0.0015)); i++)
    if (Math.abs(samples[i]! - samples[i - 1]!) > leap * 0.5) return true;
  return loud(at + Math.round(rate * 0.001), at + span) > loud(at - span, at - 1) * 3 + 0.01;
}

export function measured(channels: readonly Float32Array[], rate: number): Heard {
  const length = channels[0]?.length ?? 0;
  const heard = channels.map((one) => weighted(one, rate));
  const block = Math.min(Math.max(1, length), Math.round(rate * 0.4));
  const hop = Math.max(1, Math.round(rate * 0.1));
  const powers: number[] = [];
  for (let at = 0; at === 0 || at + block <= length; at += hop) {
    let sum = 0;
    for (const one of heard)
      for (let i = at; i < Math.min(length, at + block); i++) sum += one[i]! ** 2;
    powers.push(sum / block);
  }
  const mean = (list: readonly number[]): number =>
    list.reduce((sum, x) => sum + x, 0) / Math.max(1, list.length);
  const audible = powers.filter((power) => lufs(power) > -70);
  const gate = lufs(mean(audible)) - 10;
  let [peak, clipped, from, to] = [0, 0, length, 0];
  const clicks: number[] = [];
  for (const one of channels) {
    let run = 0;
    let [before, usual] = [0, 0];
    for (let i = 0; i < length; i++) {
      const high = Math.abs(one[i]!);
      if (high > peak) peak = high;
      run = high > 0.997 ? run + 1 : 0;
      if (run >= 3) clipped += run === 3 ? 3 : 1;
      if (high > 0.0012) {
        if (i < from) from = i;
        if (i > to) to = i;
      }
      const leap = Math.abs(one[i]! - before);
      if (
        leap > 0.12 &&
        leap > usual * 14 &&
        (clicks.length === 0 || i / rate - clicks.at(-1)! > 0.02) &&
        !begins(one, i, rate)
      )
        clicks.push(i / rate);
      usual += (leap - usual) * 0.004;
      before = one[i]!;
    }
  }
  return {
    loudness: lufs(mean(audible.filter((power) => lufs(power) > gate))),
    loudest: lufs(Math.max(0, ...powers)),
    peak,
    clipped,
    from: Math.min(from, to),
    to,
    clicks,
  };
}
