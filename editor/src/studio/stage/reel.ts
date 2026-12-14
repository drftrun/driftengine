/**
 * What the first page shows and when: an idea types itself, each word brings what it names, and then it plays.
 *
 * Only time is worked out here, and nothing is drawn, so the words keep the same pace whether the engine shows the game
 * or a picture of it does.
 */

/** How the things of a cue come into the picture. */
export type Way = 'rise' | 'drop' | 'pop';

/** What a word brings. It starts once the last letter of `after` is typed. */
export interface Cue {
  /** Words of the sentence, exactly as they are in it. */
  readonly after: string;
  /** Ids of things, or the beginning of several with a star after it. */
  readonly things?: readonly string[];
  readonly way?: Way;
  /** Seconds from the first of them to the last. */
  readonly over?: number;
  /** How long each takes. */
  readonly long?: number;
  /** What the air changes to: the hour, the fog. */
  readonly world?: Readonly<Record<string, number>>;
}

export interface Act {
  /** The starter it is, which can be opened. */
  readonly id: string;
  readonly words: string;
  readonly cues: readonly Cue[];
}

/** Letters a second, and what is given to the moment before the first and to the game once it is all there. */
export const LETTERS = 27;
export const BEFORE = 0.55;
export const PLAYS = 9;
/** How long the picture takes to go before the next one comes. */
export const LEAVES = 0.55;

export const typed = (act: Act): number => act.words.length / LETTERS;
export const lasts = (act: Act): number => BEFORE + typed(act) + PLAYS + LEAVES;

/** How much of the sentence is there. */
export const wordsAt = (act: Act, seconds: number): string =>
  act.words.slice(0, Math.max(0, Math.floor((seconds - BEFORE) * LETTERS)));

/** When a cue's last letter lands. A cue whose words are not in the sentence is a mistake in the act, and says so. */
export function beginsAt(act: Act, cue: Cue): number {
  const from = act.words.indexOf(cue.after);
  if (from === -1) throw new Error(`“${cue.after}” is not in “${act.words}”`);
  return BEFORE + (from + cue.after.length) / LETTERS;
}

/** Quick to arrive and slow to settle, from 0 to 1. */
export const settle = (part: number): number =>
  part <= 0 ? 0 : part >= 1 ? 1 : (1 - 2 ** (-9 * part)) / (1 - 2 ** -9);

/** From one value to another and gently at both ends. */
export const eased = (part: number): number => {
  const t = Math.max(0, Math.min(1, part));
  return t * t * (3 - 2 * t);
};

/** The ids a cue names, out of all there are and in their order. */
export function namedBy(cue: Cue, ids: readonly string[]): string[] {
  return (cue.things ?? []).flatMap((name) =>
    name.endsWith('*')
      ? ids.filter((id) => id.startsWith(name.slice(0, -1)))
      : ids.filter((id) => id === name),
  );
}

export interface Arrival {
  readonly id: string;
  readonly way: Way;
  readonly at: number;
  readonly long: number;
}

/** When each thing comes, and how. What no cue names has no arrival: it is there from the start. */
export function arrivalsOf(act: Act, ids: readonly string[]): Arrival[] {
  return act.cues.flatMap((cue) => {
    const named = namedBy(cue, ids);
    const at = beginsAt(act, cue);
    const step = named.length < 2 ? 0 : (cue.over ?? 0.5) / (named.length - 1);
    return named.map((id, i) => ({
      id,
      way: cue.way ?? 'rise',
      at: at + i * step,
      long: cue.long ?? 0.9,
    }));
  });
}

/**
 * What an arrival does to where a thing stands, as a matrix before its own. `foot` is the height it stands on.
 *
 * One that rises grows out of the ground, one that drops falls the last metres, and one that pops swells from a point.
 */
export function arriving(
  way: Way,
  part: number,
  place: ArrayLike<number>,
  foot: number,
  out: Float32Array,
): Float32Array {
  const e = settle(part);
  const s = way === 'drop' ? 1 : Math.max(0.0001, e);
  const flat = way === 'pop' ? s : 1;
  const [x, y, z] = [place[12] as number, place[13] as number, place[14] as number];
  const about = way === 'rise' ? foot : y;
  for (let c = 0; c < 3; c += 1) {
    out[c * 4] = (place[c * 4] as number) * flat;
    out[c * 4 + 1] = (place[c * 4 + 1] as number) * s;
    out[c * 4 + 2] = (place[c * 4 + 2] as number) * flat;
    out[c * 4 + 3] = 0;
  }
  out[12] = x;
  out[13] = way === 'drop' ? y + (1 - e) * 7 : about + (y - about) * s;
  out[14] = z;
  out[15] = 1;
  return out;
}
