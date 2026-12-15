/**
 * Music made from numbers: a few loops that suit a kind of scene each, for a game that has no files yet.
 *
 * A tune is a key, a pace, four or eight bars of chords and what plays them, and it is written out as samples once, when it is
 * first asked for. It ends where it begins, so nothing is heard of the join: whatever still sounds at the end is laid over the
 * start. **What it gives up** is being anybody's favourite. It is there so that a first game is not silent, and a file of
 * one's own goes in the same field.
 */
import { hashToUnit } from '@driftengine/core';
import type { TuneName } from '../project/soundNames.ts';

interface Tune {
  /** Beats a minute. */
  readonly pace: number;
  /** The lowest note of the first chord, in hertz. */
  readonly key: number;
  /** One chord a bar, in semitones over the key. */
  readonly chords: readonly (readonly number[])[];
  /** How loud each part is. None is left out. */
  readonly pad?: number;
  readonly pluck?: number;
  readonly bass?: number;
  readonly drums?: number;
  /** Notes to a beat that the pluck plays, and which of the chord's it takes in turn. */
  readonly steps?: number;
  readonly order?: readonly number[];
  /** A drum on every beat, and not on the first and the third. */
  readonly four?: boolean;
  /** From 0, dark and round, to 1, bright. */
  readonly bright?: number;
}

const MINOR = [0, 3, 7, 12];
const MAJOR = [0, 4, 7, 12];
const up = (chord: readonly number[], by: number): number[] => chord.map((note) => note + by);

const TUNES: Readonly<Record<TuneName, Tune>> = {
  calm: {
    pace: 76,
    key: 130.81,
    chords: [MAJOR, up(MINOR, 9), up(MAJOR, 5), up(MAJOR, 7)],
    pad: 0.5,
    pluck: 0.34,
    bass: 0.28,
    steps: 2,
    order: [0, 2, 3, 1, 2, 3, 1, 2],
    bright: 0.25,
  },
  wonder: {
    pace: 92,
    key: 146.83,
    chords: [MAJOR, up(MAJOR, 5), up(MINOR, 9), up(MAJOR, 7)],
    pad: 0.42,
    pluck: 0.42,
    bass: 0.26,
    steps: 4,
    order: [0, 1, 2, 3, 2, 1, 2, 3],
    bright: 0.55,
  },
  tense: {
    pace: 100,
    key: 98,
    chords: [MINOR, MINOR, up(MAJOR, 8), up(MAJOR, 7)],
    pad: 0.42,
    pluck: 0.2,
    bass: 0.46,
    drums: 0.3,
    steps: 2,
    order: [0, 0, 1, 0, 0, 0, 2, 1],
    bright: 0.2,
  },
  chase: {
    pace: 146,
    key: 110,
    chords: [MINOR, up(MAJOR, 8), up(MAJOR, 3), up(MAJOR, 10)],
    pad: 0.2,
    pluck: 0.36,
    bass: 0.5,
    drums: 0.62,
    steps: 4,
    order: [0, 2, 1, 3, 0, 2, 3, 1],
    four: true,
    bright: 0.6,
  },
  fight: {
    pace: 128,
    key: 82.41,
    chords: [MINOR, up(MAJOR, 3), up(MAJOR, 5), up(MINOR, 0)],
    pad: 0.18,
    pluck: 0.3,
    bass: 0.58,
    drums: 0.7,
    steps: 2,
    order: [0, 3, 0, 2, 0, 3, 1, 2],
    bright: 0.45,
  },
  arcade: {
    pace: 120,
    key: 164.81,
    chords: [MAJOR, up(MAJOR, 5), up(MAJOR, 7), up(MAJOR, 5)],
    pluck: 0.5,
    bass: 0.42,
    drums: 0.4,
    steps: 4,
    order: [0, 1, 2, 3, 0, 1, 3, 2],
    four: true,
    bright: 0.9,
  },
  night: {
    pace: 64,
    key: 110,
    chords: [up(MINOR, 0), up(MAJOR, 8), up(MINOR, 5), up(MAJOR, 7)],
    pad: 0.56,
    pluck: 0.18,
    bass: 0.24,
    steps: 1,
    order: [2, 3, 1, 3],
    bright: 0.15,
  },
};

/** Enough for anything these play, whose highest partial is under nine thousand. */
export const TUNE_RATE = 24_000;

/** A tune being written, which stops for a moment after every note so that a page can go on meanwhile. */
function* written(name: TuneName): Generator<undefined, Float32Array<ArrayBuffer>> {
  const tune = TUNES[name];
  const beat = 60 / tune.pace;
  const length = Math.round(beat * 4 * tune.chords.length * TUNE_RATE);
  const out = new Float32Array(length);
  const bright = tune.bright ?? 0.4;
  /** Lay a note down. What is left of it at the end of the loop is heard at its start. */
  const lay = (
    at: number,
    seconds: number,
    level: number,
    wave: (t: number) => number,
  ): undefined => {
    const from = Math.round(at * TUNE_RATE);
    const count = Math.round(seconds * TUNE_RATE);
    for (let i = 0; i < count; i += 1) {
      const k = (from + i) % length;
      out[k] = (out[k] as number) + wave(i / TUNE_RATE) * level;
    }
  };
  const hertz = (semitones: number): number => tune.key * 2 ** (semitones / 12);
  const turn = Math.PI * 2;

  for (const [bar, chord] of tune.chords.entries()) {
    const start = bar * 4 * beat;
    if (tune.pad !== undefined) {
      const lasts = 4 * beat + 0.9;
      for (const [n, note] of chord.entries()) {
        const f = hertz(note + (n === 0 ? 12 : 0));
        yield lay(start, lasts, (tune.pad * 0.2) / Math.sqrt(chord.length), (t) => {
          const swell = Math.min(1, t / 0.7) * Math.min(1, (lasts - t) / 0.9);
          /* Two of them a little apart, which is what makes one voice a few. */
          const a = Math.sin(turn * f * t) + Math.sin(turn * f * 1.0035 * t + n);
          const b = Math.sin(turn * f * 2 * t + 1) * bright * 0.5;
          return (a + b) * swell;
        });
      }
    }
    if (tune.bass !== undefined) {
      const f = hertz((chord[0] as number) - 12);
      for (const [at, lasts] of [
        [0, 1.4],
        [1.5, 0.45],
        [2, 1.3],
        [3.5, 0.45],
      ] as const)
        yield lay(
          start + at * beat,
          lasts * beat,
          tune.bass * 0.5,
          (t) =>
            (Math.sin(turn * f * t) + Math.sin(turn * f * 2 * t) * (0.18 + bright * 0.2)) *
            Math.min(1, t / 0.008) *
            Math.exp(-t * 2.4) *
            Math.min(1, (lasts * beat - t) / 0.02),
        );
    }
    if (tune.pluck !== undefined) {
      const steps = tune.steps ?? 2;
      const order = tune.order ?? [0, 1, 2, 3];
      for (let s = 0; s < steps * 4; s += 1) {
        const f = hertz((chord[(order[s % order.length] as number) % chord.length] as number) + 12);
        const strong = s % steps === 0 ? 1 : 0.72;
        yield lay(start + (s / steps) * beat, 1.1, tune.pluck * 0.24 * strong, (t) => {
          const body = Math.sin(turn * f * t) * Math.exp(-t * 5);
          const edge = Math.sin(turn * f * 2 * t) * Math.exp(-t * 9) * 0.5;
          const tip = Math.sin(turn * f * 4 * t) * Math.exp(-t * 22) * bright * 0.7;
          return (body + edge + tip) * Math.min(1, t / 0.003) * Math.min(1, (1.1 - t) / 0.05);
        });
      }
    }
    if (tune.drums !== undefined) {
      const kicks = tune.four === true ? [0, 1, 2, 3] : [0, 2, 2.5];
      for (const at of kicks)
        yield lay(
          start + at * beat,
          0.3,
          tune.drums * 0.62,
          (t) => Math.sin(turn * (48 * t + 3.4 * (1 - Math.exp(-t * 34)))) * Math.exp(-t * 11),
        );
      for (const at of [1, 3])
        yield lay(
          start + at * beat,
          0.18,
          tune.drums * 0.2,
          (t) => noise(t, 17) * Math.exp(-t * 24),
        );
      for (let s = 0; s < 8; s += 1)
        yield lay(
          start + (s / 2) * beat,
          0.05,
          tune.drums * 0.07 * (s % 2 === 0 ? 0.6 : 1),
          (t) => noise(t, 5) * Math.exp(-t * 90),
        );
    }
  }
  /* Every one as loud as the others, with room over it: rounded off where parts meet and not cut. */
  let most = 0;
  for (const one of out) most = Math.max(most, Math.abs(one));
  const gain = most === 0 ? 0 : 1.15 / most;
  for (let i = 0; i < length; i += 1) out[i] = Math.tanh((out[i] as number) * gain) * 0.82;
  return out;
}

/** A tune as samples, at `TUNE_RATE`. The same every time. */
export function tuneSamples(name: TuneName): Float32Array<ArrayBuffer> {
  const run = written(name);
  for (;;) {
    const step = run.next();
    if (step.done === true) return step.value;
  }
}

/** The same samples, resting after every note: a second of work at once would be a second of a game standing still. */
export async function tuneInPieces(
  name: TuneName,
  rest: () => Promise<void>,
): Promise<Float32Array<ArrayBuffer>> {
  const run = written(name);
  for (;;) {
    const step = run.next();
    if (step.done === true) return step.value;
    await rest();
  }
}

const noise = (t: number, seed: number): number =>
  hashToUnit(Math.imul(Math.round(t * TUNE_RATE) + 1, 374761393) ^ Math.imul(seed, 668265263)) * 2 -
  1;
