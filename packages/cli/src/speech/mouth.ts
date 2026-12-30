/**
 * What a mouth does beside a recording, as `SpeechTrack` has it: five numbers fifty times a second.
 *
 * How far it is open, wide or round in a vowel is read from the voice, against the lowest and highest this speaker goes, since a child's resonances are where a man's never are. What shuts, bites or hisses is put over that where it is.
 * Lips that shut are all the way shut and for long enough to be seen: that is what everybody looks at, and a mouth that is half open in an M is a dubbed film.
 */
import { speechTrack } from '@driftengine/animation';
import type { SpeechTrack } from '@driftengine/animation';
import { align, byEar } from './aligned.ts';
import type { Aligned, Span } from './aligned.ts';
import { HEARS, hear } from './heard.ts';
import type { Heard } from './heard.ts';
import { unitsOf } from './letters.ts';

const RATE = 50;
const [OPEN, WIDE, ROUND, BITE, SHUT] = [0, 1, 2, 3, 4] as const;
const clamp = (x: number): number => Math.max(0, Math.min(1, x));

export interface MouthGiven {
  /** What is said. Without it lips are shut by ear, which misses some and finds a few that are none. */
  readonly text?: string;
  readonly language?: string;
}
export interface MouthFound extends Aligned {
  readonly track: SpeechTrack;
  readonly heard: Heard;
}

export function mouthOf(
  samples: Float32Array,
  rate: number,
  { text, language }: MouthGiven = {},
): MouthFound {
  const heard = hear(samples, rate);
  const said = text === undefined ? null : align(heard, unitsOf(text, language));
  /* A text that cannot be laid along it at all, five words in a tenth of a second, is as good as none. */
  const spans = said === null || said.spans.length === 0 ? byEar(heard) : said.spans;
  return {
    track: speechTrack({ rate: RATE, mouth: shaped(heard, spans) }),
    heard,
    spans,
    misfit: said?.misfit ?? 0,
  };
}

/** The value that so much of a list is under. */
function under(values: number[], share: number): number {
  values.sort((a, b) => a - b);
  return values[Math.floor((values.length - 1) * share)] ?? 0;
}

function shaped(heard: Heard, spans: readonly Span[]): Float32Array {
  const { count, first, second, loud, voiced } = heard;
  const inVowel: number[] = [];
  for (const { unit, from, to } of spans)
    if (unit.does === 'vowel')
      for (let m = from; m < to; m += 1) if (voiced[m]! > 0.6) inVowel.push(m);
  const of = (lane: Float32Array): number[] => inVowel.map((m) => lane[m]!);
  /* As far as this speaker goes, and within what people do: three words have no A and no I in them. */
  const low = Math.max(220, Math.min(380, under(of(first), 0.08)));
  const high = Math.max(620, Math.min(950, under(of(first), 0.95)));
  const back = Math.max(700, Math.min(1100, under(of(second), 0.06)));
  const front = Math.max(1850, Math.min(2600, under(of(second), 0.94)));
  const middle = Math.sqrt(back * front);
  const lanes = Array.from({ length: 5 }, () => new Float32Array(count)) as [
    Float32Array,
    Float32Array,
    Float32Array,
    Float32Array,
    Float32Array,
  ];
  const put = (m: number, open: number, wide: number, round: number, bite = 0, shut = 0): void => {
    [open, wide, round, bite, shut].forEach((x, k) => {
      lanes[k]![m] = x;
    });
  };
  for (const { unit, from, to } of spans)
    for (let m = from; m < to; m += 1) {
      const there = clamp((loud[m]! + 34) / 20);
      const [f1, f2] = [first[m]!, second[m]!];
      let open = clamp((f1 - low) / (high - low));
      let wide = clamp((f2 - middle) / (front - middle)) * (1 - 0.4 * open);
      let round = clamp((middle - f2) / (middle - back)) * clamp(1.35 - 1.2 * open);
      if (unit.like !== undefined) {
        /* The letters know which vowel it is and the voice how much of it: half of each. */
        const [a, b, c] = unit.like;
        [open, wide, round] = [(open + a) / 2, (wide + b) / 2, (round + c) / 2];
      }
      switch (unit.does) {
        case 'pause':
          put(m, 0, 0, 0);
          break;
        case 'shut':
          put(m, 0, 0, 0, 0, 1);
          break;
        case 'bite':
          put(m, 0.05, 0.1, 0, 1);
          break;
        case 'hiss':
          put(m, 0.08, 0.45, 0);
          break;
        case 'hush':
          put(m, 0.12, 0, 0.55);
          break;
        case 'round':
          put(m, 0.12, 0, 0.85);
          break;
        case 'tongue':
          put(m, Math.min(open, 0.3) * there, wide * 0.6 * there, round * 0.7 * there);
          break;
        case 'vowel':
          put(m, (0.12 + 0.88 * open) * there, wide * there, round * there);
      }
    }
  /* A mouth goes from one to the other and does not leap. Lips that shut have a clock of their own as they are played. */
  for (const lane of [OPEN, WIDE, ROUND]) lanes[lane] = blurred(lanes[lane], 3);
  lanes[BITE] = blurred(lanes[BITE], 1);
  const moments = Math.max(1, Math.ceil((count / HEARS) * RATE) + 1);
  const out = new Float32Array(moments * 5);
  const by = HEARS / RATE;
  for (let i = 0; i < moments; i += 1)
    for (let k = 0; k < 5; k += 1) {
      const m = Math.min(count - 1, i * by);
      if (i === moments - 1) continue;
      out[i * 5 + k] = lanes[k]![m]!;
    }
  /* Shut for three moments at the least, a P among them that is over in a twentieth of a second. */
  for (const { unit, from, to } of spans) {
    if (unit.does !== 'shut') continue;
    const at = Math.round((from + to) / 2 / by);
    for (let i = Math.max(0, at - 1); i <= Math.min(moments - 1, at + 1); i += 1)
      out[i * 5 + SHUT] = 1;
  }
  return out;
}

function blurred(lane: Float32Array, reach: number): Float32Array {
  const weights = Array.from({ length: reach * 2 + 1 }, (_, i) =>
    Math.exp(-(((i - reach) / (reach * 0.6)) ** 2)),
  );
  const all = weights.reduce((a, b) => a + b, 0);
  return lane.map((_, m) => {
    let sum = 0;
    for (let k = -reach; k <= reach; k += 1) sum += weights[k + reach]! * (lane[m + k] ?? 0);
    return sum / all;
  });
}
