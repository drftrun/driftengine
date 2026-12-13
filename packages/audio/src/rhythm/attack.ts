import { ORDER, countIn, weigh, type LowEnd } from './lowEnd.ts';
import { levelAt } from './signal.ts';

/** How much of the past it is fitted to. */
const PAST_SEC = 0.029;
/** How long before and after a moment the low end is compared over, for what arrived at it. */
const ARRIVES_SEC = 0.02;
/** Where an attack can be about the middle of the frame that saw it. */
export const ATTACK_SEC = [-0.05, 0.03] as const;
/** An attack begins where the surprise is first this share of its largest, with no gap this long. */
const BEGINS = 0.3;
const GAP_SEC = 0.0044;

export interface Attack {
  readonly at: number;
  /** How far the signal was from its prediction, at the most, with what arrived with it. */
  readonly surprise: number;
}

/**
 * The attack nearest `middle`: where the low end stops being what the moment before it predicts.
 *
 * Each sample is predicted from the six before it, by the weights that predict best over the 29 ms that
 * lead to it, so a note that rings and fades is predicted whatever its pitch and however fast it fades.
 */
export function attackOf(low: LowEnd, middle: number, work: Float64Array[]): Attack {
  const { samples, rate, sums: energy } = low;
  const from = Math.max(0, Math.floor((middle + ATTACK_SEC[0]) * rate));
  const to = Math.min(samples.length, Math.ceil((middle + ATTACK_SEC[1]) * rate));
  const past = Math.round(PAST_SEC * rate);
  const about = Math.round(ARRIVES_SEC * rate);
  const [sums, table, weights, apart] = work as [
    Float64Array,
    Float64Array,
    Float64Array,
    Float64Array,
  ];
  const value = (i: number): number => (i < 0 ? 0 : (samples[i] as number));
  sums.fill(0);
  for (let m = from - past; m < from; m++) countIn(sums, value, m, 1);
  let top = from;
  for (let n = from; n < to; n++) {
    weigh(sums, table, weights);
    /* The past one sample on, for the next. */
    countIn(sums, value, n, 1);
    countIn(sums, value, n - past, -1);
    let missed = value(n);
    for (let i = 0; i < ORDER; i++) missed -= (weights[i] as number) * value(n - 1 - i);
    /*
     * As much as arrives with it. A distorted mix is a little surprising all the time, and a bass note
     * cut off to make room for a kick is as large a surprise as the kick; neither brings the low end up.
     */
    const arrives = levelAt(energy, n, about) - levelAt(energy, n - about, about);
    /* And no more than the sound itself: out of silence the prediction was fitted to nothing, and misses
       by many times what there is. */
    const most = Math.abs(value(n)) + Math.abs(value(n - 1));
    apart[n - from] = Math.min(Math.abs(missed), most) * Math.sqrt(Math.max(0, arrives));
    if ((apart[n - from] as number) > (apart[top - from] as number)) top = n;
  }
  const surprise = to > from ? (apart[top - from] as number) : 0;
  let at = top;
  const gap = Math.round(GAP_SEC * rate);
  for (let n = top; n >= from && at - n <= gap; n--) {
    if ((apart[n - from] as number) >= BEGINS * surprise) at = n;
  }
  return { at: at / rate, surprise };
}
