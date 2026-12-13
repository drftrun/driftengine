import { ATTACK_SEC, attackOf } from './attack.ts';
import { ORDER, deepEndOf, lowEndOf, newSoundAt, turningOf } from './lowEnd.ts';
import { onsetCurveOf } from './onsetCurve.ts';
import {
  levelAt,
  levelOf,
  lowPass,
  peaksOf,
  slidingMax,
  slidingMedian,
  sumOfSquares,
  there,
} from './signal.ts';

/**
 * Where the kicks of a whole mix are, and when each of them starts.
 *
 * **Loud low end is not a kick.** In music led by a held 808 the energy down there is the bass as often
 * as the drum, and a detector that reads energy calls the bass a kick, misses the kick under it, and
 * answers to the clap whose body reaches the same octave. So this asks two other questions.
 *
 * 1. **Did something start down there?** Each low bin of a short spectrum is predicted from the two
 *    before it, the same level and the same turn of phase (Bello, Duxbury, Davies and Sandler, 2004). A
 *    held note is predicted well and a new one is not, however loud either is, and a clap or a hat barely
 *    reaches these bins. What stands out of that curve is a candidate.
 * 2. **When, exactly?** Each sample of the low band about the candidate is compared with what the 29 ms
 *    before it predict (`attackOf`). A ringing tail goes on as predicted and a new hit does
 *    not, so the largest surprise is the attack, to a millisecond or two, under a held note as well as out
 *    of silence. Walking back along the loudness, as this did, stops at the dip where two tails cancel:
 *    it was right about a kick over another's tail and 40 ms late with it, which counts as a kick missed
 *    and a kick invented.
 *
 * 3. **What did it bring?** What was ringing before the attack is carried on past it and taken away
 *    (`newSoundAt`), which leaves the hit alone. A drum is short and falls in pitch; a bass note does
 *    neither, whatever each of them was played over.
 *
 * `TERMS` then says how sure all that makes it a kick.
 *
 * Signal processing and one sum, with no model to fetch; deterministic; about 3 ms for a second of audio,
 * half a second for a song. What it gives up: two kicks within 60 ms are one, and a kick with nothing
 * under 170 Hz is not found. What would make it wrong is music unlike what `TERMS` was fitted on.
 */

/** What is measured of a candidate at its attack. `TERMS` weighs them. */
export const MEASURES = [
  /** The low end's peak in the tenth of a second after, against the loudest within two seconds. */
  'body',
  /** The onset curve here against its peak within two seconds, and the log of it against its median. */
  'stands',
  'novel',
  /** Seconds until the low end is under half its peak: a note holds and a drum does not. */
  'hold',
  /** How many times faster the first 25 ms turns than what follows: a kick's pitch falls. */
  'sweep',
  /** How loud the low end was just before, against the loudest near. */
  'before',
  /** The attack's surprise against the largest within two seconds. */
  'surprise',
  /* And of the new sound alone, with what was ringing taken away (`newSoundAt`): how much of the body is
     its own, and how far its pitch falls. */
  'own',
  'falls',
  /** And how much of it is left after 70 ms. */
  'lasts',
] as const;
export type Measure = (typeof MEASURES)[number];

export interface KickCandidate {
  /** When it starts, in seconds. */
  readonly at: number;
  readonly measures: readonly number[];
  /** It is a note beginning, by `NOTE`. */
  readonly note: boolean;
}

export interface Kicks {
  /** Seconds, ascending. */
  readonly beats: number[];
  /** 0 to 1: how sure, and how loud against the loudest near. */
  readonly strength: number[];
}

/**
 * What a candidate's measures are worth: each term a weight and the measures it multiplies.
 *
 * A logistic regression, fitted once, on eight drum-machine beats whose every kick is known, from house
 * to rock to dembow; on twelve songs, most of them led by an 808, whose kicks were read from their
 * separated drums; and, for less, on 160 random beats over every kind of bass. A track weighs the same
 * however many candidates it has. The terms are what a search kept of every measure and every pair of
 * them, for finding more kicks in tracks left out of the fit; an eighth added nothing.
 *
 * **Scored on tracks left out**, a kick found being one within 35 ms of a real one, each used once, and F
 * the harmonic mean of how many reported are real and how many real are reported: 0.97 on the beats,
 * 0.86 on the songs and 0.89 on 80 random beats, with the attack 1 ms from the hit in the median. The
 * detector this replaces, which read the low end's rise, had 0.24 and 0.06, mostly for being 30 ms late
 * and for taking the bass for the drum. What is left is dense rolls under a held 808, where four kicks in
 * ten are missed.
 */
const TERMS: readonly (readonly [number, ...Measure[]])[] = [
  [3.4117, 'body'],
  [2.266, 'stands'],
  [-1.1147, 'before', 'stands'],
  [3.4621, 'stands', 'falls'],
  [0.8153, 'novel', 'surprise'],
  [-1.8293, 'hold', 'lasts'],
  [0.8924, 'hold', 'sweep'],
];
const BIAS = -7.057;
/** How sure a candidate has to be. From 0.6 to 0.8 the score on tracks left out moves by a hundredth. */
const KEEP = 0.7;
/**
 * What starts out of quiet, holds this long and turns no slower after than at first is a note, however it
 * scores: a bass line coming in. Out of quiet, because a kick over a bass already held leaves the bass
 * holding after it.
 */
const NOTE = { holdSec: 0.5, sweep: 1.1, before: 0.25 } as const;
/** Two kicks nearer than this are one, the surer. */
const SAME_KICK_SEC = 0.06;

export function detectKicks(samples: Float32Array, sampleRate: number): Kicks {
  const kept: { at: number; sure: number; body: number }[] = [];
  for (const { at, measures, note } of kickCandidates(samples, sampleRate)) {
    let sum = BIAS;
    for (const [weight, ...of] of TERMS) {
      let term = weight;
      for (const measure of of) term *= measures[MEASURES.indexOf(measure)] as number;
      sum += term;
    }
    const sure = 1 / (1 + Math.exp(-sum));
    if (sure < KEEP || note) continue;
    const kick = { at, sure, body: measures[0] as number };
    const last = kept[kept.length - 1];
    if (last === undefined || at - last.at >= SAME_KICK_SEC) kept.push(kick);
    else if (sure > last.sure) kept[kept.length - 1] = kick;
  }
  return {
    beats: kept.map(({ at }) => at),
    strength: kept.map(({ sure, body }) => Math.min(1, sure * Math.min(1, body))),
  };
}

/** How near two candidates may be, and how far one stands out of the curve around it. */
const CANDIDATE_GAP_SEC = 0.05;
const OVER_MEDIAN = 1.5;
const OVER_PEAK = 0.08;
/** The least share of what sounds down there that is new: a steady drone is off by rounding alone. */
const NEW_SHARE = 0.05;
/** The least share of the energy after it that is under 120 Hz: a hat has under a fiftieth. */
const LOW_SHARE = 0.08;

/** Everything in the low end that might be a kick, in order, each measured as `MEASURES` says. */
export function kickCandidates(samples: Float32Array, sampleRate: number): KickCandidate[] {
  const low = lowEndOf(samples, sampleRate);
  const deep = deepEndOf(low);
  if (low.samples.length < low.rate) return [];
  const curve = onsetCurveOf(low);
  const median = slidingMedian(curve.values, Math.round(2 * curve.perSecond));
  const highest = slidingMax(curve.values, Math.round(4 * curve.perSecond));
  const peaks = peaksOf(curve.values, Math.round(CANDIDATE_GAP_SEC * curve.perSecond)).filter(
    (i) =>
      (curve.values[i] as number) >= OVER_MEDIAN * (median[i] as number) + 1e-12 &&
      (curve.values[i] as number) >= OVER_PEAK * (highest[i] as number) &&
      (curve.share[i] as number) >= NEW_SHARE,
  );
  if (peaks.length === 0) return [];

  const size = Math.ceil((ATTACK_SEC[1] - ATTACK_SEC[0]) * low.rate) + 2;
  const work = [
    new Float64Array(ORDER * (ORDER + 1)),
    new Float64Array(ORDER * (ORDER + 1)),
    new Float64Array(ORDER),
    new Float64Array(size),
  ];
  const found = peaks
    .map((peak) => ({ peak, ...attackOf(low, curve.timeOf(peak), work) }))
    .sort((a, b) => a.at - b.at);
  /* Two peaks of the curve that lead to one attack are that attack, as the larger of them saw it. */
  const onsets = found.filter((one, i) => {
    const near = (other: (typeof found)[number] | undefined): boolean =>
      other !== undefined && Math.abs(other.at - one.at) < 0.03;
    const better = (other: (typeof found)[number]): boolean =>
      (curve.values[other.peak] as number) > (curve.values[one.peak] as number);
    const [before, after] = [found[i - 1], found[i + 1]];
    return !(
      (near(before) && better(before as (typeof found)[number])) ||
      (near(after) && better(after as (typeof found)[number]))
    );
  });

  const body = there(lowPass(120, low.rate), low.samples);
  const wide = Float64Array.from(samples);
  const energy = {
    body: { sums: sumOfSquares(body), rate: low.rate },
    wide: { sums: sumOfSquares(wide), rate: sampleRate },
  };
  /* The low end's loudness over 30 ms, every two milliseconds, which is what a body is seen in. */
  const envelope = envelopeOf(body, low.rate);
  const loudest = slidingMax(envelope, Math.round(4 / ENVELOPE_SEC));
  const surprises = onsets.map(({ surprise }) => surprise);

  const out: KickCandidate[] = [];
  onsets.forEach(({ peak, at, surprise }, which) => {
    const share =
      (levelOf(energy.body, at, at + 0.05) / (levelOf(energy.wide, at, at + 0.05) + 1e-12)) ** 2;
    if (share < LOW_SHARE) return;
    const start = Math.min(envelope.length - 1, Math.max(0, Math.round(at / ENVELOPE_SEC)));
    const near = (loudest[start] as number) + 1e-12;
    let top = start;
    for (let i = start; i < envelope.length && i <= start + 0.1 / ENVELOPE_SEC; i++) {
      if ((envelope[i] as number) > (envelope[top] as number)) top = i;
    }
    let held = top;
    while (
      held < envelope.length - 1 &&
      (held - top) * ENVELOPE_SEC < 0.8 &&
      (envelope[held] as number) >= 0.5 * (envelope[top] as number)
    ) {
      held++;
    }
    let before = 0;
    const first = Math.max(0, start - Math.round(0.06 / ENVELOPE_SEC));
    /* Short of the attack by half the envelope's own window, which would otherwise see it. */
    const last = Math.max(first, start - Math.round(0.015 / ENVELOPE_SEC));
    for (let i = first; i < last; i++) before += (envelope[i] as number) / (last - first);

    const stands = (curve.values[peak] as number) / ((highest[peak] as number) + 1e-12);
    const novel = Math.log((curve.values[peak] as number) / ((median[peak] as number) + 1e-12));
    let largest = 0;
    for (let i = which; i >= 0 && at - (onsets[i] as { at: number }).at <= 2; i--) {
      largest = Math.max(largest, surprises[i] as number);
    }
    for (let i = which; i < onsets.length && (onsets[i] as { at: number }).at - at <= 2; i++) {
      largest = Math.max(largest, surprises[i] as number);
    }
    const quiet = before / near;
    const hold = (held - top) * ENVELOPE_SEC;
    const sweep = Math.min(3, sweepOf(body, low.rate, at));
    const loud = (envelope[top] as number) / near;
    const own = newSoundAt(deep, at, work);
    const early = Math.round(0.04 * deep.rate);
    const ownLevel = levelAt(sumOfSquares(own.subarray(0, early)), 0, early);
    const wholeLevel = levelAt(deep.sums, Math.round(at * deep.rate) - 1, early);
    const falls =
      turningOf(own, deep.rate, 0.001, 0.03) / Math.max(40, turningOf(own, deep.rate, 0.04, 0.1));
    const tail = own.subarray(Math.round(0.07 * deep.rate));
    const lasts = levelAt(sumOfSquares(tail), 0, tail.length) / (ownLevel + 1e-9);
    out.push({
      at,
      note: hold >= NOTE.holdSec && sweep < NOTE.sweep && quiet < NOTE.before,
      measures: [
        loud,
        stands,
        Math.min(6, novel),
        hold,
        sweep,
        quiet,
        surprise / (largest + 1e-12),
        Math.min(1.5, (ownLevel / (wholeLevel + 1e-9)) * loud),
        Math.min(3, falls),
        Math.min(2, lasts),
      ],
    });
  });
  return out;
}

/** Zero crossings a second in the first 25 ms against those from 40 to 80 ms in. */
function sweepOf(body: Float64Array, rate: number, at: number): number {
  const turning = (from: number, to: number): number => {
    const first = Math.max(1, Math.round((at + from) * rate));
    const last = Math.min(body.length, Math.round((at + to) * rate));
    let turns = 0;
    for (let i = first; i < last; i++) {
      if ((body[i] as number) < 0 !== (body[i - 1] as number) < 0) turns++;
    }
    return turns / (to - from);
  };
  return turning(0, 0.025) / Math.max(12, turning(0.04, 0.08));
}

const ENVELOPE_SEC = 0.002;

function envelopeOf(signal: Float64Array, rate: number): Float64Array {
  const energy = { sums: sumOfSquares(signal), rate };
  const out = new Float64Array(Math.max(1, Math.floor(signal.length / rate / ENVELOPE_SEC)));
  for (let i = 0; i < out.length; i++) {
    out[i] = levelOf(energy, i * ENVELOPE_SEC - 0.015, i * ENVELOPE_SEC + 0.015);
  }
  return out;
}
