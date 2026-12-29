/**
 * What a mouth does beside a recorded sound: five numbers many times a second, and what they are at any moment.
 *
 * How they are got out of a recording is a tool's, outside of a game: something that hears which sound is spoken when, or somebody by hand. What it
 * writes is small and is plain JSON, a third of a kilobyte for a second at fifty moments, in a form every language writes with one line: a byte for
 * each number, five to a moment, as base64. It is read as it is, so nothing is unpacked as a line begins and nothing is made anew in a picture.
 *
 * What it gives up is a tongue and teeth, and what a byte cannot say: a number is right to a two hundred and fiftieth. What would make it wrong is a
 * mouth that has to be told apart by more than five things, as somebody who reads lips would.
 */

/** What a mouth does to speak, in the order a track has it: jaw open, corners back, lips round, lower lip under the teeth, lips shut. */
export const MOUTH = ['open', 'wide', 'round', 'bite', 'shut'] as const;
/** One of those. */
export type MouthMove = (typeof MOUTH)[number];

/** A mouth beside a sound, as a file has it. `speechTrack` makes one, and looks through one that was read. */
export interface SpeechTrack {
  /** How many moments there are in a second. The first is where the sound begins. Fifty are enough for anybody. */
  readonly rate: number;
  /** The five of `MOUTH` for each moment, one after the other: a byte each, 0 for none of it and 255 for all, as base64. */
  readonly mouth: string;
  /** How long before a sound a mouth sets out for it and how long it takes to leave it, in seconds, where this line has its own: see `SpeakingOptions`. */
  readonly lead?: number;
  readonly lag?: number;
}

const MOVES = MOUTH.length;
const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
/** What each letter counts, by its code. */
const COUNTS = new Uint8Array(128);
for (let i = 0; i < LETTERS.length; i += 1) COUNTS[LETTERS.charCodeAt(i)] = i;

/**
 * A track out of numbers from 0 to 1, five to a moment, or out of one that a file had. Whatever is wrong with it is said here, as a game loads: a
 * track nobody looked through is read as well as it goes, which for a text that is none is a mouth that says nothing.
 */
export function speechTrack(
  told: Omit<SpeechTrack, 'mouth'> & { readonly mouth: string | ArrayLike<number> },
): SpeechTrack {
  const { rate, mouth, lead, lag } = told;
  if (!(rate > 0 && rate < Infinity))
    throw new Error(`speechTrack: rate is ${rate}; it is how many moments there are in a second`);
  isShort('speechTrack: lead', lead);
  isShort('speechTrack: lag', lag);
  const text = typeof mouth === 'string' ? mouth : asText(mouth);
  if (!/^[A-Za-z0-9+/]*={0,2}$/.test(text))
    throw new Error('speechTrack: mouth is no base64, which has letters, digits, + and / alone');
  const numbers = bytesIn(text);
  if (numbers === 0 || numbers % MOVES !== 0)
    throw new Error(
      `speechTrack: mouth has ${numbers} numbers; expected ${MOVES} to a moment: ${MOUTH.join(', ')}`,
    );
  return {
    rate,
    mouth: text,
    ...(lead === undefined ? {} : { lead }),
    ...(lag === undefined ? {} : { lag }),
  };
}

/** What the mouth does so many seconds into its sound, into the first five of `out` in the order of `MOUTH`: between two moments as far from one to the other as it is, and nothing before the first or after the last. */
export function mouthAt(track: SpeechTrack, seconds: number, out: { [k: number]: number }): void {
  const at = seconds * track.rate;
  const last = momentsOf(track) - 1;
  const isSaid = at >= 0 && at <= last;
  const i = isSaid ? Math.floor(at) : 0;
  const along = isSaid ? at - i : 0;
  for (let k = 0; k < MOVES; k += 1) {
    const from = isSaid ? momentAt(track, i, k) : 0;
    const to = isSaid && i < last ? momentAt(track, i + 1, k) : from;
    out[k] = from + (to - from) * along;
  }
}

/** Refuses what is no part of a second, or none at all, which is what somebody writes who counts in thousandths. */
export function isShort(what: string, seconds: number | undefined): void {
  if (seconds === undefined || (seconds >= 0 && seconds <= 1)) return;
  throw new Error(`${what} is ${seconds}; it is in seconds, from 0 to 1`);
}

/** How many moments a track has. */
export const momentsOf = ({ mouth }: SpeechTrack): number => Math.floor(bytesIn(mouth) / MOVES);

/** One of the five at one moment, 0 to 1. */
export function momentAt({ mouth }: SpeechTrack, moment: number, move: number): number {
  /* Six bits to a letter, so a byte is in two of them that stand together. */
  const bit = (moment * MOVES + move) * 8;
  const letter = Math.floor(bit / 6);
  const two = (counts(mouth, letter) << 6) | counts(mouth, letter + 1);
  return ((two >> (4 - (bit % 6))) & 255) / 255;
}

const counts = (text: string, i: number): number => COUNTS[text.charCodeAt(i)] ?? 0;

/** How many bytes a base64 text has, by its letters: the marks it may end with are none. */
function bytesIn(text: string): number {
  let long = text.length;
  while (long > 0 && text.charCodeAt(long - 1) === 61) long -= 1;
  return Math.floor((long * 6) / 8);
}

/** Numbers from 0 to 1 as bytes in base64. */
function asText(numbers: ArrayLike<number>): string {
  let text = '';
  let bits = 0;
  let held = 0;
  for (let i = 0; i < numbers.length; i += 1) {
    const each = numbers[i] as number;
    /* As much over as smoothing leaves, and no more: numbers up to 255 would be a mouth that is open all the time. */
    if (!(each >= -0.01 && each <= 1.01))
      throw new Error(
        `speechTrack: ${each} for ${MOUTH[i % MOVES]} at moment ${Math.floor(i / MOVES)}; each is from 0 to 1`,
      );
    held = (held << 8) | Math.round(Math.min(1, Math.max(0, each)) * 255);
    bits += 8;
    while (bits >= 6) {
      bits -= 6;
      text += LETTERS[(held >> bits) & 63];
    }
    held &= (1 << bits) - 1;
  }
  if (bits > 0) text += LETTERS[(held << (6 - bits)) & 63];
  return text.padEnd(Math.ceil(text.length / 4) * 4, '=');
}
