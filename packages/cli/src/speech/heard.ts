/**
 * What there is to hear in a recording of somebody who speaks, a hundred times a second: how loud, whether the voice is in it, where its two lowest resonances are, and how much of it is hiss.
 *
 * Those are what a mouth can be told from. How far the jaw is open is the lowest resonance of the mouth, how far the lips are drawn back or together is the next one, and lips that are shut leave a hum and nothing over it. What it
 * gives up is everything a tongue does behind closed teeth. What would make it wrong is a voice with music under it: a recording is of one person and dry.
 */

/** Moments a second. */
export const HEARS = 100;
/** Samples a second that speech is looked at in: over it there is nothing a mouth is told from but hiss, of which there is enough under it. */
const RATE = 12_000;
const WINDOW = 360;
const POLES = 13;

export interface Heard {
  readonly count: number;
  /** In decibels under the loudest of the recording: 0 is that. */
  readonly loud: Float32Array;
  /** How far under the loudest within an eighth of a second of it, in decibels: what tells a hum with the lips shut from a quiet vowel. */
  readonly dip: Float32Array;
  /** How sure it is that there is a voice in it, 0 to 1. */
  readonly voiced: Float32Array;
  /** The two lowest resonances, in hertz, carried over where there is no voice to have any. */
  readonly first: Float32Array;
  readonly second: Float32Array;
  /** The second as each moment had it by itself, 0 where there was none to have: where a voice sets out from as something opens. */
  readonly bare: Float32Array;
  /** How much of its power is over 3,500 Hz, and how much under 450, each from 0 to 1. */
  readonly hiss: Float32Array;
  readonly hum: Float32Array;
}

/** Any rate into the one that is looked at, with what would fold back left out. */
export function resampled(samples: Float32Array, rate: number): Float32Array {
  if (rate === RATE) return samples;
  const by = rate / RATE;
  const out = new Float32Array(Math.floor(samples.length / by));
  const cut = Math.min(1, 1 / by) * 0.94;
  const reach = Math.ceil(12 / cut);
  for (let i = 0; i < out.length; i += 1) {
    const at = i * by;
    const middle = Math.floor(at);
    let sum = 0;
    for (let k = middle - reach + 1; k <= middle + reach; k += 1) {
      if (k < 0 || k >= samples.length) continue;
      const x = (at - k) * cut;
      const w = (at - k) / reach;
      const sinc = Math.abs(x) < 1e-9 ? 1 : Math.sin(Math.PI * x) / (Math.PI * x);
      sum += samples[k]! * sinc * (0.5 + 0.5 * Math.cos(Math.PI * w));
    }
    out[i] = sum * cut;
  }
  return out;
}

export function hear(told: Float32Array, rate: number): Heard {
  const samples = resampled(told, rate);
  const hop = RATE / HEARS;
  const count = Math.max(1, Math.floor(samples.length / hop));
  const lanes = Array.from({ length: 7 }, () => new Float32Array(count)) as [
    Float32Array,
    Float32Array,
    Float32Array,
    Float32Array,
    Float32Array,
    Float32Array,
    Float32Array,
  ];
  const [loud, voiced, first, second, hiss, hum, bare] = lanes;
  const window = Float64Array.from(
    { length: WINDOW },
    (_, i) => 0.54 - 0.46 * Math.cos((2 * Math.PI * i) / (WINDOW - 1)),
  );
  const frame = new Float64Array(WINDOW);
  const raw = new Float64Array(WINDOW);
  let most = -Infinity;
  let [f1, f2] = [500, 1500];
  for (let m = 0; m < count; m += 1) {
    const from = Math.round((m + 0.5) * hop - WINDOW / 2);
    let mean = 0;
    for (let i = 0; i < WINDOW; i += 1) mean += raw[i] = samples[from + i] ?? 0;
    mean /= WINDOW;
    let power = 0;
    for (let i = 0; i < WINDOW; i += 1) {
      raw[i]! -= mean;
      /* Lifted toward the top, as a voice falls off that way: what is left is the mouth and not the throat. */
      frame[i] = (raw[i]! - 0.94 * (i > 0 ? raw[i - 1]! : 0)) * window[i]!;
      power += raw[i]! * raw[i]!;
    }
    loud[m] = 10 * Math.log10(power / WINDOW + 1e-12);
    most = Math.max(most, loud[m]!);
    voiced[m] = pitched(raw);
    const [low, high, all] = bands(raw, window);
    hum[m] = low / all;
    hiss[m] = high / all;
    const found = resonances(frame);
    if (found !== null && voiced[m]! > 0.35) {
      [f1, f2] = found;
      bare[m] = f2;
    }
    first[m] = f1;
    second[m] = f2;
  }
  for (let m = 0; m < count; m += 1) loud[m]! -= most;
  const dip = loud.map((x, m) => {
    let near = x;
    for (let k = Math.max(0, m - 12); k <= Math.min(count - 1, m + 12); k += 1)
      near = Math.max(near, loud[k]!);
    return near - x;
  });
  return {
    count,
    loud,
    dip,
    voiced,
    first: evened(first),
    second: evened(second),
    bare,
    hiss,
    hum,
  };
}

/** How like itself a frame is one beat of a voice later: the best of what a throat can do, 70 to 400 a second. */
function pitched(frame: Float64Array): number {
  let best = 0;
  const n = WINDOW - Math.floor(RATE / 70);
  let own = 1e-9;
  for (let i = 0; i < n; i += 1) own += frame[i]! * frame[i]!;
  for (let lag = Math.floor(RATE / 400); lag <= RATE / 70; lag += 1) {
    let [sum, other] = [0, 1e-9];
    for (let i = 0; i < n; i += 1) {
      sum += frame[i]! * frame[i + lag]!;
      other += frame[i + lag]! * frame[i + lag]!;
    }
    best = Math.max(best, sum / Math.sqrt(own * other));
  }
  return Math.max(0, best);
}

/** Power under 450 Hz, over 3,500 and all of it. */
function bands(
  frame: Float64Array,
  window: Float64Array,
): readonly [low: number, high: number, all: number] {
  let [low, high, all] = [0, 0, 1e-12];
  /* As many notes as say it: 100 Hz apart. */
  for (let f = 100; f < RATE / 2; f += 100) {
    const turn = 2 * Math.cos((2 * Math.PI * f) / RATE);
    let [a, b] = [0, 0];
    for (let i = 0; i < WINDOW; i += 1) [a, b] = [frame[i]! * window[i]! + turn * a - b, a];
    const power = a * a + b * b - turn * a * b;
    all += power;
    if (f < 450) low += power;
    if (f > 3500) high += power;
  }
  return [low, high, all];
}

/** The first two peaks of what a mouth lets through, by the all-pole filter that fits the frame best. */
function resonances(frame: Float64Array): readonly [number, number] | null {
  const r = new Float64Array(POLES + 1);
  for (let k = 0; k <= POLES; k += 1)
    for (let i = k; i < WINDOW; i += 1) r[k]! += frame[i]! * frame[i - k]!;
  if (r[0]! < 1e-10) return null;
  let a = new Float64Array(POLES + 1);
  a[0] = 1;
  let error = r[0]! * 1.0001;
  for (let k = 1; k <= POLES; k += 1) {
    let sum = r[k]!;
    for (let i = 1; i < k; i += 1) sum += a[i]! * r[k - i]!;
    const reflects = -sum / error;
    const next = a.slice();
    for (let i = 1; i < k; i += 1) next[i] = a[i]! + reflects * a[k - i]!;
    next[k] = reflects;
    a = next;
    error *= 1 - reflects * reflects;
  }
  const step = 20;
  const gain: number[] = [];
  for (let f = 0; f <= 3400; f += step) {
    let [re, im] = [0, 0];
    for (let k = 0; k <= POLES; k += 1) {
      const w = (2 * Math.PI * f * k) / RATE;
      re += a[k]! * Math.cos(w);
      im -= a[k]! * Math.sin(w);
    }
    gain.push(-Math.log(re * re + im * im + 1e-12));
  }
  const peaks: number[] = [];
  for (let i = 1; i < gain.length - 1; i += 1) {
    if (!(gain[i]! > gain[i - 1]! && gain[i]! >= gain[i + 1]!)) continue;
    const bent = gain[i - 1]! - 2 * gain[i]! + gain[i + 1]!;
    peaks.push((i + (bent === 0 ? 0 : (0.5 * (gain[i - 1]! - gain[i + 1]!)) / bent)) * step);
  }
  const f1 = peaks.find((f) => f > 180 && f < 1050);
  if (f1 === undefined) return null;
  const f2 = peaks.find((f) => f > Math.max(f1 + 180, 600) && f < 2900);
  return [f1, f2 ?? Math.max(f1 + 300, 1200)];
}

/** The middle one of five, and then a little of the ones beside: a resonance that leaps for one moment was another one. */
function evened(from: Float32Array): Float32Array {
  const middle = from.map((_, i) => {
    const near = [-2, -1, 0, 1, 2]
      .map((k) => from[Math.max(0, Math.min(from.length - 1, i + k))]!)
      .sort((a, b) => a - b);
    return near[2]!;
  });
  return middle.map(
    (x, i) => (middle[Math.max(0, i - 1)]! + 2 * x + middle[Math.min(from.length - 1, i + 1)]!) / 4,
  );
}
