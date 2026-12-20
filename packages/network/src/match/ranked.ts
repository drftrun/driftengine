/** What a match that counts did to somebody's rank, and where everybody stands. */
import { asked } from './place.ts';
import type { OnlinePlace, PlayerPass } from './place.ts';

/** How somebody stands: in the whole game, or with one thing they play as. */
export interface Standing {
  /** What is shown. It does not go below a floor that was reached. */
  readonly rating: number;
  /** How sure that is: the rating is this far off at most, nineteen times in twenty. */
  readonly sure: number;
  readonly played: number;
  readonly won: number;
  /** Their place on the board, from 1, or null before they have played enough to have one. */
  readonly place: number | null;
}

/** What came of a match. */
export type Settled =
  | {
      readonly state: 'counted';
      readonly won: boolean | null;
      readonly before: Standing;
      readonly after: Standing;
      /** The same for what they played as, where the game keeps count of it. */
      readonly key?: { readonly name: string; readonly before: Standing; readonly after: Standing };
    }
  /** The two do not agree on who won, and others look at it. */
  | { readonly state: 'checking' }
  /** It counts for nobody, and why, in words. */
  | { readonly state: 'void'; readonly why: string };

/** What somebody says of how a match went. All who played say it, and it counts when they say the same. */
export interface Result {
  /** The seat of who won, or null where nobody did. */
  readonly winner: number | null;
  /**
   * Every confirmed input, as bytes that are the same at both ends. It is what another player's machine plays again where
   * the two do not agree, and it is kept for a month. One of more than 512 KB is not sent: the match counts where the two
   * agree, and for nobody where they do not.
   */
  readonly log: Uint8Array;
  /** The world it ended in: the digest of the last tick both are sure of. */
  readonly digest: string;
}

/** A match for somebody else to look at. */
export interface ToJudge {
  readonly made: string;
  /** What each seat played as. */
  readonly keys: readonly string[];
}

const CHUNK = 0x8000;
/** Bytes as letters, for a message that is made of those. */
export function toText(bytes: Uint8Array): string {
  let all = '';
  for (let at = 0; at < bytes.length; at += CHUNK)
    all += String.fromCharCode(...bytes.subarray(at, at + CHUNK));
  return btoa(all);
}
/** Bytes again from what `toText` made of them. */
export const fromText = (text: string): Uint8Array =>
  Uint8Array.from(atob(text), (one) => one.charCodeAt(0));

/** What a log is at most, in bytes, before it is packed: eight minutes of two who press ten bytes a tick. */
export const LONGEST_LOG = 512 * 1024;

const through = async (
  bytes: Uint8Array,
  by: { readonly readable: ReadableStream; readonly writable: WritableStream },
  most: number,
): Promise<Uint8Array> => {
  const writer = by.writable.getWriter();
  /* What goes wrong on the way in is said on the way out. */
  const written = writer.write(bytes.slice()).then(() => writer.close());
  written.catch(() => undefined);
  const parts: Uint8Array[] = [];
  let size = 0;
  for (const reader = by.readable.getReader(); ;) {
    const { done, value } = (await reader.read()) as ReadableStreamReadResult<Uint8Array>;
    if (done) break;
    size += value.length;
    if (size > most) {
      await reader.cancel();
      throw new Error(`more than ${most} bytes`);
    }
    parts.push(value);
  }
  const whole = new Uint8Array(size);
  let at = 0;
  for (const one of parts) {
    whole.set(one, at);
    at += one.length;
  }
  return whole;
};

/** A log made small: what two people press is nearly the same from one tick to the next, and packs to a tenth or less. */
export const packLog = (log: Uint8Array): Promise<Uint8Array> =>
  through(log, new CompressionStream('deflate'), Infinity);
/** A log as it was. Throws for what is none, and for one that is longer than a log may be. */
export const unpackLog = (packed: Uint8Array): Promise<Uint8Array> =>
  through(packed, new DecompressionStream('deflate'), LONGEST_LOG);

/** How often to ask again while the other has not said how it went. The service holds each question for a while. */
const TRIES = 4;

/** Say how a match went, and hear what came of it. Asking twice is one answer. */
export async function reportMatch(
  place: OnlinePlace,
  pass: PlayerPass,
  match: string,
  { winner, log, digest }: Result,
): Promise<Settled> {
  /* One that is too long to be kept is not sent: the two still say who won. */
  const kept = log.length > LONGEST_LOG ? new Uint8Array() : log;
  const body = { match, winner, digest, log: toText(await packLog(kept)) };
  for (let i = 0; ; i += 1) {
    const said = await asked<Settled | { readonly state: 'waiting' }>(
      place,
      `ranked/${encodeURIComponent(place.game)}/report`,
      body,
      pass,
    );
    if (said.state !== 'waiting') return said;
    if (i === TRIES) return { state: 'checking' };
  }
}

/** Somebody on a board. */
export interface Ranked extends Standing {
  readonly name: string;
  /** Their page on the Studio is at `/u/` and this. */
  readonly handle: string;
  /** How many of their matches they left before the end, from 0 to 1, or null before that says anything. */
  readonly left: number | null;
}

/** A page of a board, and what there is of it beside. */
export interface Board {
  readonly rows: readonly Ranked[];
  /** How many are on it. */
  readonly all: number;
  readonly page: number;
  readonly pages: number;
  /** The season it is of, from 1, and when that ends, in milliseconds, or null where it never does. */
  readonly season: number;
  readonly until: number | null;
  /** The things people play as that have a board of their own. */
  readonly keys: readonly string[];
}

/** Who stands where: in the whole game, or with one thing they play as. */
export function board(
  place: OnlinePlace,
  which: { readonly key?: string; readonly season?: number; readonly page?: number } = {},
): Promise<Board> {
  const search = new URLSearchParams();
  if (which.key !== undefined && which.key !== '') search.set('key', which.key);
  if (which.season !== undefined) search.set('season', String(which.season));
  if (which.page !== undefined) search.set('page', String(which.page));
  return asked(place, `ranked/${encodeURIComponent(place.game)}/board?${search.toString()}`);
}

/** How this player stands this season: in the whole game under an empty name, and with each thing they played as. */
export async function standing(
  place: OnlinePlace,
): Promise<Readonly<Record<string, Standing>> | null> {
  const pass = await place.pass();
  if (pass === null) return null;
  return asked(place, `ranked/${encodeURIComponent(place.game)}/me`, undefined, pass);
}
