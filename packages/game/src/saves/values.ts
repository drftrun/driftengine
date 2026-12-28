/**
 * What a game keeps for whoever plays it, how much of it may follow them, and what a game and the page round it say about it.
 *
 * Apart from `following.ts`, which is the game's side: the page and its server read this too, and have no use for the rest.
 */

/** What a game keeps, by its keys. */
export type SavedValues = Readonly<Record<string, string>>;

/** The most of it that is kept anywhere but on the device: a browser sends no more than this from a page it is closing. */
export const MOST_SAVED = 64 * 1024;
export const MOST_KEYS = 64;
const MOST_KEY = 120;

/** Whether they are small enough to follow anybody. */
export function savesFit(values: SavedValues): boolean {
  const all = Object.entries(values);
  if (all.length > MOST_KEYS || all.some(([key]) => key.length > MOST_KEY)) return false;
  const text = new TextEncoder();
  let size = 0;
  for (const [key, value] of all) size += text.encode(key).length + text.encode(value).length;
  return size <= MOST_SAVED;
}

/** What a game says to the page round it. `at` is when the last of it was saved, in milliseconds, or 0 where nobody knows. */
export type SavesAsk =
  | { readonly ask: 'open' }
  /** What this device has, of what the account has too and of what followed them before. */
  | {
      readonly ask: 'meet';
      readonly here: SavedValues;
      readonly at: number;
      readonly version: string;
    }
  /** All of it, after a write. */
  | {
      readonly ask: 'keep';
      readonly here: SavedValues;
      readonly at: number;
      readonly version: string;
    };

/** What the page answers: to `open` the keys their account has, or null for nobody's; to `meet` what to go on with. */
export type SavesTold =
  | { readonly has: readonly string[] | null }
  /** Null is what the device has. */
  | { readonly use: SavedValues | null; readonly at: number };
