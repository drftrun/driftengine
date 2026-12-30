/**
 * A text laid along a recording: when each thing a mouth has to do for it is done.
 *
 * Every hundredth of a second says how well it would do for each of them, a hum with nothing over it for lips that shut, a hiss for an S, a voice for a vowel, and the way through all of them in the order of the text that does best on
 * the whole is where they are. So one that is hard to hear is between two that are not. Without a text it is the same with any order, and lips are told from a tongue by what the voice does as they part.
 *
 * What it gives up is a sound that was not in the text, a laugh or a word more, which goes to whatever is beside it. What would make it wrong is another text altogether, and `fit` is what says so.
 */
import { HEARS } from './heard.ts';
import type { Heard } from './heard.ts';
import type { Does, Unit } from './letters.ts';

export interface Span {
  readonly unit: Unit;
  /** In moments of `HEARS`, the last one not in it. */
  readonly from: number;
  readonly to: number;
}
export interface Aligned {
  readonly spans: readonly Span[];
  /** How badly the text fits, by moment, without its pauses: under 1 is this text, and over 2 another. */
  readonly misfit: number;
}

const over = (x: number, from: number): number => (x > from ? x - from : 0);

/** How badly a moment does for each thing, from 0 for one that could not do better. */
export function costOf(does: Does, h: Heard, m: number): number {
  const [q, v, hiss, hum, f2, dip] = [
    h.loud[m]!,
    h.voiced[m]!,
    h.hiss[m]!,
    h.hum[m]!,
    h.second[m]!,
    h.dip[m]!,
  ];
  const still = over(q, -27) / 5;
  /* A hum through the nose: a voice, low, and well under what is beside it. */
  const murmur = over(0.85, v) * 1.5 + over(0.62, hum) * 7 + over(7, dip) / 2.5 + over(-34, q) / 6;
  switch (does) {
    case 'pause':
      return over(q, -36) / 5;
    case 'shut':
      return Math.min(murmur, still + 0.25);
    case 'tongue':
      return Math.min(
        murmur + 0.3,
        still + 0.3,
        0.55 + over(-26, q) / 6 + hiss * 0.6 + over(q, -4) / 5,
      );
    case 'bite':
      return Math.min(
        0.2 + v * 0.6 + over(q, -12) / 5 + over(0.1, hiss) * 6 + over(hiss, 0.8) * 2,
        0.45 + over(q, -9) / 5 + over(0.8, v) * 2 + over(0.35, hum) * 3,
      );
    case 'hiss':
      return over(0.5, hiss) * 7 + v * 0.2 + over(-40, q) / 6;
    case 'hush':
      return over(0.3, hiss) * 8 + v * 0.3 + over(-40, q) / 6;
    case 'round':
      return 0.15 + over(0.7, v) * 3 + over(0.3, hum) * 3 + over(f2, 1300) / 350 + over(-26, q) / 5;
    case 'vowel':
      return over(0.72, v) * 3 + over(-20, q) / 4 + hiss * 3 + over(dip, 8) / 3;
  }
}
/** The shortest and the longest each is, in moments, and from where on it is a long one. */
const LASTS: Readonly<Record<Does, readonly [least: number, most: number, long: number]>> = {
  pause: [2, 0, 0],
  shut: [4, 24, 14],
  bite: [4, 24, 15],
  hiss: [4, 34, 18],
  hush: [4, 30, 16],
  tongue: [2, 20, 10],
  round: [3, 24, 14],
  vowel: [4, 60, 28],
};
/** What it costs to leave one out that may be. */
const GOES = 0.6;

/** Where each of `units` is. */
export function align(heard: Heard, units: readonly Unit[]): Aligned {
  const n = heard.count;
  const none = 1e9;
  const costs = new Map<Does, Float64Array>();
  /* Each summed from the beginning, so that a stretch of it is one less another. */
  const sumOf = (does: Does): Float64Array => {
    let sum = costs.get(does);
    if (sum === undefined) {
      sum = new Float64Array(n + 1);
      for (let m = 0; m < n; m += 1) sum[m + 1] = sum[m]! + costOf(does, heard, m);
      costs.set(does, sum);
    }
    return sum;
  };
  let before = new Float64Array(n + 1).fill(none);
  before[0] = 0;
  const begins: Int32Array[] = [];
  for (const { does, mayGo } of units) {
    const sum = sumOf(does);
    const [least, most, long] = LASTS[does];
    const now = new Float64Array(n + 1).fill(none);
    const from = new Int32Array(n + 1).fill(-1);
    if (most === 0) {
      /* A pause is as long as it is. */
      let [best, at] = [none, -1];
      for (let m = least; m <= n; m += 1) {
        const enter = before[m - least]! - sum[m - least]!;
        if (enter < best) [best, at] = [enter, m - least];
        if (at >= 0) {
          now[m] = best + sum[m]!;
          from[m] = at;
        }
      }
      /* None at all, at the ends of a recording that was cut to its words. */
      for (let m = 0; m <= n; m += 1)
        if (before[m]! + 0.3 < now[m]!) [now[m], from[m]] = [before[m]! + 0.3, m];
    } else
      for (let m = least; m <= n; m += 1)
        for (let d = least; d <= Math.min(most, m); d += 1) {
          if (before[m - d]! >= none) continue;
          const cost = before[m - d]! + sum[m]! - sum[m - d]! + over(d, long) * 0.12;
          if (cost < now[m]!) [now[m], from[m]] = [cost, m - d];
        }
    if (mayGo === true)
      for (let m = 0; m <= n; m += 1)
        if (before[m]! + GOES < now[m]!) [now[m], from[m]] = [before[m]! + GOES, m];
    begins.push(from);
    before = now;
  }
  if (before[n]! >= none) return { spans: [], misfit: Infinity };
  const spans: Span[] = [];
  let at = n;
  for (let i = units.length - 1; i >= 0; i -= 1) {
    const from = begins[i]![at]!;
    if (from < at) spans.push({ unit: units[i]!, from, to: at });
    at = from;
  }
  spans.reverse();
  let [cost, moments] = [0, 0];
  for (const { unit, from, to } of spans) {
    if (unit.does === 'pause') {
      /* A voice where the text has none is a text that has too few words. */
      cost += sumOf('pause')[to]! - sumOf('pause')[from]!;
      continue;
    }
    cost += sumOf(unit.does)[to]! - sumOf(unit.does)[from]!;
    moments += to - from;
  }
  return { spans, misfit: moments === 0 ? Infinity : cost / moments };
}

const ANY: readonly Does[] = ['pause', 'shut', 'hiss', 'vowel'];
/** Going from one to another: what keeps a flicker from being a sound. */
const TURNS = 2.4;

/** The same with nobody saying what was said: what each stretch is by ear alone. Whether it was lips or a tongue that shut is told by the voice as it comes out of it, lower and going up behind lips. */
export function byEar(heard: Heard): readonly Span[] {
  const n = heard.count;
  let best = ANY.map(() => 0);
  const came = Array.from({ length: n }, () => new Int8Array(ANY.length));
  for (let m = 0; m < n; m += 1) {
    const least = Math.min(...best) + TURNS;
    const from = best.indexOf(Math.min(...best));
    best = ANY.map((does, k) => {
      const stays = best[k]!;
      came[m]![k] = stays <= least ? k : from;
      return Math.min(stays, least) + costOf(does, heard, m);
    });
  }
  const spans: { does: Does; from: number; to: number }[] = [];
  let k = best.indexOf(Math.min(...best));
  for (let m = n - 1; m >= 0; m -= 1) {
    const does = ANY[k]!;
    if (spans[0]?.does === does) spans[0].from = m;
    else spans.unshift({ does, from: m, to: m + 1 });
    k = came[m]![k]!;
  }
  /* A gap between two words is a closure if it is short and there is a voice on both sides. */
  return spans.map(({ does, from, to }, i) => {
    const isGap = does === 'pause' && i > 0 && i < spans.length - 1 && to - from <= 14;
    if (does !== 'shut' && !isGap) return { unit: { does }, from, to };
    return { unit: { does: isLips(heard, from, to) ? 'shut' : 'tongue' }, from, to };
  });
}
/**
 * Whether it was lips that shut. As something opens, the second resonance sets out from where whatever shut it has it, and goes to the vowel: from low behind lips, wherever it goes, and from about 1,800 Hz behind a tongue. So the
 * way it goes says which, going in and coming out, and most clearly beside a vowel that is far from both.
 */
function isLips(heard: Heard, from: number, to: number): boolean {
  const { hum } = heard;
  const side = (edge: number, way: 1 | -1): number => {
    const near = resonanceAt(heard, edge, way, 0, 2);
    const vowel = resonanceAt(heard, edge, way, 6, 10);
    if (near === 0 || vowel === 0) return 0;
    const [lips, tongue] = [0.86 * vowel + 90, 0.42 * vowel + 1050];
    return (Math.abs(near - tongue) - Math.abs(near - lips)) / 300;
  };
  let murmurs = 0;
  for (let m = from; m < to; m += 1) murmurs += hum[m]! / (to - from);
  /*
   * Asked for a good deal, since lips that shut where nobody shuts them are worse than lips that did not. Held against a real voice whose text is known it finds a third of them, and as many again that are none: what is said is the
   * only thing that knows.
   */
  return murmurs > 0.8 && side(to, 1) + side(from - 1, -1) + (murmurs - 0.8) * 0.5 > 0.8;
}
/** The middle one of what there is of it so many moments off, or 0 where there is no voice. */
function resonanceAt(
  { bare, dip, count }: Heard,
  edge: number,
  way: 1 | -1,
  least: number,
  most: number,
): number {
  const found: number[] = [];
  for (let k = least; k <= most + 3 && found.length <= most - least; k += 1) {
    const m = edge + way * k;
    if (m >= 0 && m < count && bare[m]! > 0 && dip[m]! < 9) found.push(bare[m]!);
  }
  found.sort((a, b) => a - b);
  return found[found.length >> 1] ?? 0;
}

export const secondsOf = (moments: number): number => moments / HEARS;
