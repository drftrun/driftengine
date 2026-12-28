/**
 * Saves that follow whoever plays from one device to another, where the page a game is on keeps them.
 *
 * A game in a frame has no way to know who is playing and none to keep a thing for them. The page round it may have both,
 * so this side only says what there is and does what it is told: which of two saves is the newer, whose they are and what
 * is sent when are all decided there. A game learns nothing about anybody from it.
 *
 * **Every write is on the device first**, in the same moment and under the same key as `store` would have it. So nothing
 * is lost where there is no network or the page is closed at once, a save from before there was this is found, and a game
 * played anywhere else keeps its saves as it always did.
 *
 * What it costs is one short wait before a game begins, for a page that said it would answer. What would make it wrong is
 * a game that has to know that a save arrived elsewhere before it goes on: nothing here says so.
 */
import type { KeyValueStore } from '@driftengine/core';
import { OURS } from '../online/rooms.ts';
import { MOST_KEYS, MOST_SAVED, savesFit } from './values.ts';
import type { SavedValues, SavesAsk, SavesTold } from './values.ts';

/** The page round a game. */
export interface SavesHolder {
  say(asked: SavesAsk): void;
  /** Answers how to stop. */
  listen(hear: (told: SavesTold) => void): () => void;
}

/** What `savesFor` may be told: how long it waits, and by which clock a save is dated. */
export interface SavesOptions {
  /** How long the page may take to say whether there is anything, in milliseconds. */
  readonly patience?: number;
  readonly now?: () => number;
}

/** Somebody may be asked which of two to go on with, and thinks about it. */
const THINKS = 10 * 60_000;

interface Index {
  readonly keys: readonly string[];
  readonly at: number;
}

/**
 * Where a game keeps what follows whoever plays it: `device` itself where there is no page to keep it, and otherwise the
 * same with the account's already in it. Wait for it before the game begins, since a game reads its save as it starts.
 */
export async function savesFor(
  game: { readonly id: string; readonly version: string },
  holder: SavesHolder | null,
  device: KeyValueStore,
  // platform: browser default — a caller with another clock gives it as `now`
  { patience = 5000, now = Date.now }: SavesOptions = {},
): Promise<KeyValueStore> {
  if (holder === null) return device;
  const saves = new Following(game, holder, device, now);
  const has = await answerTo(holder, { ask: 'open' }, patience, (told) =>
    'has' in told ? told.has : undefined,
  );
  if (has == null) return saves;
  const told = await answerTo(holder, saves.meeting(has), THINKS, (one) =>
    'use' in one ? one : undefined,
  );
  if (told != null && told.use !== null) saves.take(told.use, told.at);
  return saves;
}

/** The first answer `read` makes something of, or undefined where none came in time. */
function answerTo<T>(
  holder: SavesHolder,
  asked: SavesAsk,
  patience: number,
  read: (told: SavesTold) => T | undefined,
): Promise<T | undefined> {
  return new Promise((resolve) => {
    const done = (answer: T | undefined): void => {
      clearTimeout(timer);
      stop();
      resolve(answer);
    };
    const stop = holder.listen((told) => {
      const answer = read(told);
      if (answer !== undefined) done(answer);
    });
    const timer = setTimeout(() => done(undefined), patience);
    holder.say(asked);
  });
}

class Following implements KeyValueStore {
  private readonly keys: Set<string>;
  private at: number;
  private readonly indexKey: string;
  private warned = false;

  constructor(
    private readonly game: { readonly id: string; readonly version: string },
    private readonly holder: SavesHolder,
    private readonly device: KeyValueStore,
    private readonly now: () => number,
  ) {
    this.indexKey = `driftgame:saves:${game.id}`;
    const { keys, at } = readIndex(device.read(this.indexKey));
    this.keys = new Set(keys);
    this.at = at;
  }

  /** What there is here, of those that followed them before and of those the account has. */
  meeting(has: readonly string[]): SavesAsk {
    for (const key of has) if (this.device.read(key) !== null) this.keys.add(key);
    return { ask: 'meet', here: this.values(), at: this.at, version: this.game.version };
  }

  /** The account's, in place of what the device had. */
  take(values: SavedValues, at: number): void {
    for (const key of this.keys) if (!Object.hasOwn(values, key)) this.device.remove(key);
    this.keys.clear();
    for (const [key, value] of Object.entries(values)) {
      this.device.write(key, value);
      this.keys.add(key);
    }
    this.at = at;
    this.index();
  }

  read(key: string): string | null {
    const value = this.device.read(key);
    /* Kept before anything followed anybody. From the first time it is read it does. */
    if (value !== null && !this.keys.has(key)) {
      this.keys.add(key);
      this.changed();
    }
    return value;
  }

  write(key: string, value: string): void {
    const same = this.keys.has(key) && this.device.read(key) === value;
    this.device.write(key, value);
    if (same) return;
    this.keys.add(key);
    this.changed();
  }

  remove(key: string): void {
    const had = this.device.read(key) !== null;
    this.device.remove(key);
    if (!this.keys.delete(key) && !had) return;
    this.changed();
  }

  private values(): SavedValues {
    const values: Record<string, string> = {};
    for (const key of this.keys) {
      const value = this.device.read(key);
      if (value !== null) values[key] = value;
    }
    return values;
  }

  private changed(): void {
    this.at = Math.max(this.now(), this.at + 1);
    this.index();
    const here = this.values();
    if (!this.warned && !savesFit(here)) {
      this.warned = true;
      console.warn(
        `[driftengine] what this game saves is more than ${MOST_SAVED / 1024} KB in all, or under more than ${MOST_KEYS} ` +
          'keys, so it stays on this device and does not follow whoever plays.',
      );
    }
    this.holder.say({ ask: 'keep', here, at: this.at, version: this.game.version });
  }

  private index(): void {
    this.device.write(
      this.indexKey,
      JSON.stringify({ keys: [...this.keys], at: this.at } satisfies Index),
    );
  }
}

/** What was written down of it before, and nothing where that cannot be read. */
function readIndex(said: string | null): Index {
  try {
    const { keys, at } = JSON.parse(said ?? '') as Partial<Index>;
    if (Array.isArray(keys) && typeof at === 'number')
      return { keys: keys.filter((one): one is string => typeof one === 'string'), at };
  } catch {
    /* Said below. */
  }
  return { keys: [], at: 0 };
}

/**
 * The origin of the page that said it keeps saves for the game at this address, `?saves=https://…`, or null. Only one of
 * ours is believed: whoever is told what a game saved can also say what it goes on with.
 */
export function holderAt(href: string): string | null {
  const said = new URL(href).searchParams.get('saves');
  return said !== null && OURS.test(`${said}/`) ? new URL(said).origin : null;
}

/** The page round this one, where it keeps saves. */
export function savesHolder(): SavesHolder | null {
  const origin = holderAt(location.href);
  // platform: browser default — a game with no page round it is given its saves by whoever opens it
  const { parent } = globalThis as unknown as Window;
  if (origin === null || parent === (globalThis as unknown as Window)) return null;
  return {
    say: (asked) => parent.postMessage({ drift: 'saves', ...asked }, origin),
    listen: (hear) => {
      const heard = ({ source, origin: from, data }: MessageEvent): void => {
        const told = data as ({ readonly drift?: unknown } & SavesTold) | null;
        if (source === parent && from === origin && told?.drift === 'saves') hear(told);
      };
      addEventListener('message', heard);
      return () => removeEventListener('message', heard);
    },
  };
}
