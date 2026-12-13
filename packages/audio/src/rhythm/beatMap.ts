import { RHYTHM_BANDS, createBandEnergies } from './bands.ts';
import type { BandEnergies } from './bands.ts';
import { detectKicks } from './kicks.ts';

/**
 * Offline rhythm analysis: where the kicks are in a whole track.
 *
 * Computed once, ahead of time, from decoded samples. That is the important
 * difference from a live detector, and it buys three things a live one cannot:
 *
 *   1. **Cuts land on the beat.** A real-time detector necessarily fires
 *      *after* the transient it is detecting, and by a varying amount. Offline
 *      we can look ahead — pick the peak of the onset curve and then walk back
 *      to where the transient actually began, which is a fixed reference rather
 *      than "whenever the level happened to cross a threshold".
 *   2. **Determinism.** Two people watching the same shared run see the same
 *      edit, and the same run watched twice is identical. Nothing here reads a
 *      clock or `Math.random`.
 *   3. **Structure.** Choosing where to spend the best shot needs to see the
 *      whole track. Real-time analysis by definition cannot.
 *
 * What is a kick, and when it starts, is `kicks.ts`'s. This adds what a whole track says around them: its
 * tempo, and how loud it is as it goes.
 */
export interface BeatMap {
  /**
   * Detected kick onsets in seconds, ascending. These are the hits the
   * analyser is *sure* about — deliberately not every beat in the track.
   */
  readonly beats: Float32Array;
  /** 0–1 per detected beat, for weighting cuts and flashes. */
  readonly strength: Float32Array;
  readonly bpm: number;
  /** 0–1. Low means the hits are real but irregular — a rubato passage. */
  readonly bpmConfidence: number;
  /** Coarse loudness envelope, for finding drops and quiet passages. */
  readonly energy: Float32Array;
  readonly energyHz: number;
  readonly durationSec: number;
}

/**
 * Analysis hop. 5 ms is a fifth of the placement tolerance and coarse enough
 * that a three-minute track is under a tenth of a second of work.
 */
const HOP_SEC = 0.005;
/** Energy envelope resolution, for structure rather than for timing. */
const ENERGY_HZ = 10;
/** Plausible tempo range. Outside it the estimate is a harmonic, not a tempo. */
const MIN_BPM = 60;
const MAX_BPM = 200;

/** A map with no beats in it, for when there is no music to analyse. */
export function emptyBeatMap(durationSec = 0): BeatMap {
  return {
    beats: new Float32Array(0),
    strength: new Float32Array(0),
    bpm: 0,
    bpmConfidence: 0,
    energy: new Float32Array(0),
    energyHz: ENERGY_HZ,
    durationSec,
  };
}

export function analyseTrack(samples: Float32Array, sampleRate: number): BeatMap {
  const durationSec = samples.length / sampleRate;
  const { beats, strength } = detectKicks(samples, sampleRate);
  const { bpm, confidence } = estimateTempo(beats);

  return {
    beats: Float32Array.from(beats),
    strength: Float32Array.from(strength),
    bpm,
    bpmConfidence: confidence,
    energy: loudnessOf(samples, sampleRate),
    energyHz: ENERGY_HZ,
    durationSec,
  };
}

/** The bands' levels summed, `ENERGY_HZ` times a second. */
function loudnessOf(samples: Float32Array, sampleRate: number): Float32Array {
  const hopSamples = Math.max(1, Math.round(sampleRate * HOP_SEC));
  const hops = Math.max(1, Math.floor(samples.length / hopSamples));
  const hopsEach = Math.max(1, Math.round(1 / (ENERGY_HZ * HOP_SEC)));
  const energy = new Float32Array(Math.max(1, Math.ceil(hops / hopsEach)));
  const filters = createBandFilters(sampleRate);
  const bands = createBandEnergies();
  for (let hop = 0; hop < hops; hop++) {
    measureBands(samples, hop * hopSamples, hopSamples, filters, bands);
    const at = Math.floor(hop / hopsEach);
    const count = Math.min(hopsEach, hops - at * hopsEach);
    const { sub, punch, bassline, mud, lowMid, high } = bands;
    energy[at] = (energy[at] as number) + (sub + punch + bassline + mud + lowMid + high) / count;
  }
  return energy;
}

/**
 * The most beats a gap between two reported ones may span, and how near a whole
 * number of beats it has to land to count as one.
 */
const MAX_SPANNED_BEATS = 4;
const SPAN_TOLERANCE = 0.12;

/**
 * How many beats an interval spans, or 0 when it is not a whole number of them.
 *
 * The analyser reports the hits it is sure of, so a gap between two of them is
 * one beat or several, and deciding which is a single question asked in one
 * place: the tempo estimate folds an interval down by this number, and the
 * confidence count tests regularity with it. Two copies of the rule would agree
 * until the first time either was tuned.
 */
function spannedBeats(interval: number, beat: number): number {
  const ratio = interval / beat;
  const nearest = Math.round(ratio);
  if (nearest < 1 || nearest > MAX_SPANNED_BEATS) return 0;
  return Math.abs(ratio - nearest) <= SPAN_TOLERANCE ? nearest : 0;
}

/**
 * Tempo from the gaps between the beats that were reported.
 *
 * The reported beats are the hits the analyser is sure of and deliberately not
 * every beat in the track, so a gap between two of them is a whole number of
 * beats rather than one. Both steps below follow from that: the beat is chosen
 * as the gap that accounts for the most others, and every gap is then folded
 * down to a single beat before the median is taken.
 *
 * A statistic over the raw gaps cannot work however it is chosen, and a mean is
 * not the only thing this rules out. The gaps form one cluster per number of
 * beats skipped, so a mean sits between clusters and a median sits at the edge
 * of one — neither lands on a beat, and the error grows with the share of
 * beats missed rather than staying small.
 *
 * Confidence is the share of gaps that are a whole number of beats. Low
 * confidence means the hits are real but do not lie on one pulse, which is a
 * signal a caller should use rather than an error — and it is also the honest
 * reading when the track has no single tempo.
 *
 * **What this cannot do**: separate a track counted at every other kick from
 * one played at half the speed. Their gaps are identical, so nothing here can
 * tell them apart, and such a track is reported at half its tempo with full
 * confidence. It takes alternate kicks about 15 dB down to reach that state.
 * The evidence that would settle it is not in the beat list and is not usably
 * in the onset curve either — measured, the missing kick sits below the floor
 * that would report it; `docs/IMPROVEMENTS.md` carries both numbers.
 */
function estimateTempo(beats: readonly number[]): { bpm: number; confidence: number } {
  if (beats.length < 3) return { bpm: 0, confidence: 0 };

  const intervals: number[] = [];
  for (let i = 1; i < beats.length; i++) {
    intervals.push((beats[i] ?? 0) - (beats[i - 1] ?? 0));
  }
  const sorted = [...intervals].sort((a, b) => a - b);

  /*
   * The beat is the gap that accounts for the most other gaps.
   *
   * Taking the middle of the set instead is what this replaces, and it is wrong
   * for a reason no amount of tuning reaches: every interval is a whole number
   * of beats, so the set has one cluster per number of beats skipped, and its
   * middle falls at the top of one cluster or the foot of the next rather than
   * on a beat. Measured on synthetic tracks whose kicks are two in three, that
   * put four tempos of six at *exactly half* their true value, and a fully
   * detected 140 counted 2.6% slow.
   *
   * Scoring every observed gap as a candidate is what makes it robust rather
   * than merely better placed. A single unrepresentative gap — a ghost hit
   * close behind a real one, or one straddling a tempo change — explains
   * nothing but itself and loses; picking a fixed quantile cannot tell the two
   * apart, and a 128 read that way came out at 112 off one gap of 1.14 beats.
   *
   * Ties go to the longer candidate: within one cluster the choice moves the
   * base by less than the tolerance and the median below settles the value.
   *
   * The cost is a pass over the gaps per gap. This runs once per track, off the
   * frame loop, and a ten-minute track at 174 counts under two million steps.
   * What would make it wrong is calling it per frame, which is what the live
   * detector exists for.
   */
  let base = 0;
  let explainedByBase = -1;
  for (const candidate of sorted) {
    if (candidate <= 0) continue;
    let explained = 0;
    for (const interval of intervals) {
      if (spannedBeats(interval, candidate) > 0) explained++;
    }
    if (explained >= explainedByBase) {
      explainedByBase = explained;
      base = candidate;
    }
  }
  if (base <= 0) return { bpm: 0, confidence: 0 };

  /*
   * The base decides only how the gaps group; the median of what they fold to
   * decides the tempo, so a base a hop or two off its cluster costs nothing.
   */
  const folded: number[] = [];
  for (const interval of intervals) {
    const spanned = spannedBeats(interval, base);
    if (spanned > 0) folded.push(interval / spanned);
  }
  folded.sort((a, b) => a - b);
  const median = folded[folded.length >> 1] ?? base;
  if (median <= 0) return { bpm: 0, confidence: 0 };

  let bpm = 60 / median;
  // Fold octave errors back into a plausible range: catching every other kick
  // reads as half tempo, and catching both hits of a double reads as twice it.
  while (bpm < MIN_BPM) bpm *= 2;
  while (bpm > MAX_BPM) bpm /= 2;

  /*
   * Confidence counts intervals that are a whole multiple of the median, not
   * only ones equal to it. A detector that misses the occasional quiet kick
   * leaves a double-length gap, and that is still perfectly regular — treating
   * it as disagreement would report a steady track as rubato.
   */
  let regular = 0;
  for (const interval of intervals) {
    if (spannedBeats(interval, median) > 0) regular++;
  }

  return { bpm, confidence: regular / intervals.length };
}

/**
 * A one-pole band-pass follower per band.
 *
 * A filter bank rather than an FFT. The detector only ever reads seven band
 * energies, so a transform producing hundreds of bins computes — and then
 * discards — the wrong shape of answer at several times the cost.
 */
interface BandFilter {
  /** Two low-pass coefficients bracketing the band; the difference is the band. */
  readonly lowA: number;
  readonly highA: number;
  low: number;
  high: number;
}

interface BandFilters {
  readonly sub: BandFilter;
  readonly punch: BandFilter;
  readonly sweet: BandFilter;
  readonly bassline: BandFilter;
  readonly mud: BandFilter;
  readonly lowMid: BandFilter;
  readonly high: BandFilter;
}

function onePole(cutoffHz: number, sampleRate: number): number {
  // Clamped below Nyquist so a high band on a low sample rate degrades to a
  // pass-through instead of going unstable.
  const x = Math.exp((-2 * Math.PI * Math.min(cutoffHz, sampleRate * 0.49)) / sampleRate);
  return 1 - x;
}

function makeFilter(lowHz: number, highHz: number, sampleRate: number): BandFilter {
  return {
    lowA: onePole(highHz, sampleRate),
    highA: onePole(lowHz, sampleRate),
    low: 0,
    high: 0,
  };
}

function createBandFilters(sampleRate: number): BandFilters {
  const b = RHYTHM_BANDS;
  return {
    sub: makeFilter(b.sub.lowHz, b.sub.highHz, sampleRate),
    punch: makeFilter(b.punch.lowHz, b.punch.highHz, sampleRate),
    sweet: makeFilter(b.sweet.lowHz, b.sweet.highHz, sampleRate),
    bassline: makeFilter(b.bassline.lowHz, b.bassline.highHz, sampleRate),
    mud: makeFilter(b.mud.lowHz, b.mud.highHz, sampleRate),
    lowMid: makeFilter(b.lowMid.lowHz, b.lowMid.highHz, sampleRate),
    high: makeFilter(b.high.lowHz, b.high.highHz, sampleRate),
  };
}

/** RMS in each band over one hop, written into a caller-owned record. */
function measureBands(
  samples: Float32Array,
  start: number,
  count: number,
  filters: BandFilters,
  out: BandEnergies,
): void {
  let sub = 0;
  let punch = 0;
  let sweet = 0;
  let bassline = 0;
  let mud = 0;
  let lowMid = 0;
  let high = 0;

  const end = Math.min(start + count, samples.length);
  for (let i = start; i < end; i++) {
    const x = samples[i] ?? 0;
    sub += step(filters.sub, x);
    punch += step(filters.punch, x);
    sweet += step(filters.sweet, x);
    bassline += step(filters.bassline, x);
    mud += step(filters.mud, x);
    lowMid += step(filters.lowMid, x);
    high += step(filters.high, x);
  }

  const inv = 1 / Math.max(1, end - start);
  out.sub = Math.sqrt(sub * inv);
  out.punch = Math.sqrt(punch * inv);
  out.sweet = Math.sqrt(sweet * inv);
  out.bassline = Math.sqrt(bassline * inv);
  out.mud = Math.sqrt(mud * inv);
  out.lowMid = Math.sqrt(lowMid * inv);
  out.high = Math.sqrt(high * inv);
}

/** Advance one filter by one sample and return that sample's squared output. */
function step(filter: BandFilter, x: number): number {
  filter.low += (x - filter.low) * filter.lowA;
  filter.high += (x - filter.high) * filter.highA;
  const band = filter.low - filter.high;
  return band * band;
}
