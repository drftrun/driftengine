import { clamp, lowPass, sumOfSquares, through } from './signal.ts';

/**
 * The low end of a mix, at rates that fit it, and what it would have done by itself.
 *
 * Everything a kick is told by is under a few hundred hertz, so it is kept at about 2,756 samples a
 * second. And what was ringing can be told from what is new by asking the past: a drum's tail, a held 808
 * and a bass line all go on in a way a short prediction of them gets right, until something is struck.
 */
/** About the rate everything under 600 Hz is read at. */
export const LOW_RATE = 2756;

export interface LowEnd {
  readonly samples: Float64Array;
  readonly rate: number;
  /** `sumOfSquares` of the samples, which any stretch's loudness is read from. */
  readonly sums: Float64Array;
}

export function lowEndOf(samples: Float32Array, sampleRate: number): LowEnd {
  const step = Math.max(1, Math.floor(sampleRate / LOW_RATE));
  const rate = sampleRate / step;
  const filtered = through(lowPass(rate * 0.22, sampleRate), Float64Array.from(samples));
  const out = new Float64Array(Math.floor(samples.length / step));
  for (let i = 0; i < out.length; i++) out[i] = filtered[i * step] as number;
  return { samples: out, rate, sums: sumOfSquares(out) };
}

/** The prediction's order: three notes ringing at once, each taking two. */
export const ORDER = 6;

/**
 * Add (`sign` 1) or take back (-1) what sample `m` says of how the six before it predict it: the normal
 * equations, upper half, whose last column is what they are solved for.
 */
export function countIn(
  sums: Float64Array,
  value: (i: number) => number,
  m: number,
  sign: 1 | -1,
): void {
  const width = ORDER + 1;
  for (let i = 0; i < ORDER; i++) {
    const one = sign * value(m - 1 - i);
    for (let j = i; j < ORDER; j++) {
      sums[i * width + j] = (sums[i * width + j] as number) + one * value(m - 1 - j);
    }
    sums[i * width + ORDER] = (sums[i * width + ORDER] as number) + one * value(m);
  }
}

/** The weights that predict best over everything counted in. */
export function weigh(sums: Float64Array, table: Float64Array, weights: Float64Array): void {
  const width = ORDER + 1;
  let trace = 0;
  for (let i = 0; i < ORDER; i++) {
    for (let j = i; j <= ORDER; j++) {
      table[i * width + j] = sums[i * width + j] as number;
      if (j < ORDER) table[j * width + i] = sums[i * width + j] as number;
    }
    trace += sums[i * width + i] as number;
  }
  /* A breath of noise, or silence and a pure tone have no one answer. */
  for (let i = 0; i < ORDER; i++) {
    table[i * width + i] = (table[i * width + i] as number) + 1e-7 * trace + 1e-14;
  }
  solve(table, weights);
}

/** Gaussian elimination in place: positive definite, so no row has to be exchanged. */
function solve(table: Float64Array, out: Float64Array): void {
  const width = ORDER + 1;
  for (let c = 0; c < ORDER; c++) {
    for (let r = c + 1; r < ORDER; r++) {
      const factor = (table[r * width + c] as number) / (table[c * width + c] as number);
      for (let k = c; k < width; k++) {
        table[r * width + k] =
          (table[r * width + k] as number) - factor * (table[c * width + k] as number);
      }
    }
  }
  for (let r = ORDER - 1; r >= 0; r--) {
    let sum = table[r * width + ORDER] as number;
    for (let k = r + 1; k < ORDER; k++)
      sum -= (table[r * width + k] as number) * (out[k] as number);
    out[r] = sum / (table[r * width + r] as number);
  }
}

/** How much of the past is carried on past an attack, and how far. */
const RINGING_SEC = 0.08;
const NEW_SEC = 0.12;
/**
 * The rate that is done at, about 690 a second. At the low end's own, a 55 Hz note changes so little from
 * one sample to the next that the fit cannot see its pitch: carried on it was off by 62 percent of itself
 * in the median, over two hundred tones with harmonics and noise, and here by 4.
 */
export const DEEP_STEP = 4;

/** The low end under 250 Hz, at the rate its ringing is carried on at. */
export function deepEndOf({ samples, rate }: LowEnd): LowEnd {
  const filtered = through(lowPass(250, rate), samples);
  const out = new Float64Array(Math.floor(samples.length / DEEP_STEP));
  for (let i = 0; i < out.length; i++) out[i] = filtered[i * DEEP_STEP] as number;
  return { samples: out, rate: rate / DEEP_STEP, sums: sumOfSquares(out) };
}

/**
 * The low end from `at` with what was ringing before it taken away: what the hit itself brought.
 *
 * The prediction that places an attack is fitted to the 80 ms before it and then run on its own answers
 * for the next 120, which is the ringing going on as it was; the difference is the new sound. A drum
 * struck under a held bass is then a drum alone, short and falling, and a bass note over a drum's tail is
 * a note alone. Run on its own answers a fit may also grow, so it is held to the loudest it was.
 */
export function newSoundAt(
  { samples, rate }: LowEnd,
  at: number,
  work: Float64Array[],
): Float64Array {
  const [sums, table, weights] = work as [Float64Array, Float64Array, Float64Array];
  /* One sample early: the attack's own first sample is already part of it. */
  const start = Math.round(at * rate) - 1;
  const size = Math.round(RINGING_SEC * rate);
  const value = (i: number): number => (i < 0 ? 0 : (samples[i] ?? 0));
  sums.fill(0);
  for (let m = start - size; m < start; m++) countIn(sums, value, m, 1);
  weigh(sums, table, weights);
  let loudest = 0;
  for (let i = start - size; i < start; i++) loudest = Math.max(loudest, Math.abs(value(i)));
  const out = new Float64Array(Math.round(NEW_SEC * rate));
  const ringing = new Float64Array(ORDER + out.length);
  for (let i = 0; i < ORDER; i++) ringing[i] = value(start - ORDER + i);
  for (let n = 0; n < out.length; n++) {
    let goesOn = 0;
    for (let i = 0; i < ORDER; i++) {
      goesOn += (weights[i] as number) * (ringing[ORDER + n - 1 - i] as number);
    }
    ringing[ORDER + n] = clamp(goesOn, -loudest, loudest);
    out[n] = value(start + n) - (ringing[ORDER + n] as number);
  }
  return out;
}

/** How fast `sound` turns between two times, in hertz, from where it crosses zero; 0 where it does not. */
export function turningOf(sound: Float64Array, rate: number, from: number, to: number): number {
  const last = Math.min(sound.length, Math.round(to * rate));
  let first = 0;
  let latest = 0;
  let count = 0;
  for (let i = Math.max(1, Math.round(from * rate)); i < last; i++) {
    const [was, is] = [sound[i - 1] as number, sound[i] as number];
    if (is < 0 === was < 0) continue;
    latest = i - is / (is - was);
    if (count === 0) first = latest;
    count++;
  }
  return count > 1 ? ((count - 1) / (latest - first)) * rate : 0;
}
