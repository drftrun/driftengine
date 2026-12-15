/**
 * A run as it was at a step, to be put back: what playing on from a guess needs, for the moment the guess was wrong.
 *
 * Everything that can be reached from a run is gone over, whatever it belongs to, and what it held is kept beside it.
 * Putting it back writes into the same objects, so whoever holds one of them still holds the right one. Nobody has to say
 * what their state is, and nothing new can be forgotten.
 *
 * **What it cannot see is what a function keeps to itself**: a variable of a game's own code outside any object it hands
 * over. A game with code of its own says what that is, or is played without guessing.
 */
import type { Play } from './play.ts';

type Copy =
  | { readonly of: object; readonly keys: readonly string[]; readonly values: readonly unknown[] }
  | { readonly of: unknown[]; readonly list: readonly unknown[] }
  | { readonly of: Map<unknown, unknown>; readonly pairs: readonly (readonly [unknown, unknown])[] }
  | { readonly of: Set<unknown>; readonly all: readonly unknown[] }
  | { readonly of: Numbers; readonly numbers: Numbers };

type Numbers = Float32Array | Float64Array | Int32Array | Uint32Array | Uint8Array;

/** Written by whoever draws the run, and not by the run: it goes on from where it is. */
const DRAWN = new Set(['acting', 'modelAt', 'sounding', 'roams']);

/** Never changes while a scene is played, and some of it is large. */
const FIXED = new Set([
  'project',
  'scene',
  'online',
  'mould',
  'inputs',
  'roads',
  'grounds',
  'source',
  'carried',
]);

/** Past this it takes longer to remember a step than to play it, and nothing is guessed. */
const MOST = 14_000;

/** A moment of a run, kept to go back to: everything in it that a step can change. */
export class Memento {
  private constructor(
    private readonly play: Play,
    private readonly copies: readonly Copy[],
    private readonly own: { readonly of: unknown } | null,
    readonly tick: number,
  ) {}

  /** Whether all that a run is can be brought back. Code of a game's own has to say how, or it cannot. */
  static can(play: Play): boolean {
    return play.keepScripts() !== null && Memento.of(play).size < MOST;
  }

  static of(play: Play): Memento {
    const copies: Copy[] = [];
    const seen = new Set<object>();
    const queue: object[] = [play];
    seen.add(play);
    const look = (value: unknown): void => {
      if (typeof value !== 'object' || value === null || seen.has(value)) return;
      seen.add(value);
      queue.push(value);
    };
    for (let i = 0; i < queue.length; i += 1) {
      const one = queue[i] as object;
      if (ArrayBuffer.isView(one)) {
        copies.push({ of: one as Numbers, numbers: (one as Numbers).slice() as Numbers });
      } else if (Array.isArray(one)) {
        copies.push({ of: one as unknown[], list: one.slice() as unknown[] });
        for (const each of one) look(each);
      } else if (one instanceof Map) {
        copies.push({ of: one, pairs: [...one] });
        for (const [key, value] of one) {
          look(key);
          if (!DRAWN.has(key as string)) look(value);
        }
      } else if (one instanceof Set) {
        copies.push({ of: one, all: [...one] });
        for (const each of one) look(each);
      } else if (!Object.isFrozen(one)) {
        const keys = Object.keys(one);
        const values = keys.map((key) => (one as Record<string, unknown>)[key]);
        copies.push({ of: one, keys, values });
        keys.forEach((key, k) => {
          if (!FIXED.has(key)) look(values[k]);
        });
      }
    }
    return new Memento(play, copies, play.keepScripts(), play.tick);
  }

  /** Make the run what it was. It can be put back more than once. */
  restore(): void {
    const { play } = this;
    const census = play.census;
    for (const copy of this.copies) {
      if ('numbers' in copy) (copy.of as Float64Array).set(copy.numbers as Float64Array);
      else if ('list' in copy) {
        copy.of.length = copy.list.length;
        for (let i = 0; i < copy.list.length; i += 1) copy.of[i] = copy.list[i];
      } else if ('pairs' in copy) {
        const drawn = [...copy.of].filter(([key]) => DRAWN.has(key as string));
        copy.of.clear();
        for (const [key, value] of copy.pairs)
          if (!DRAWN.has(key as string)) copy.of.set(key, value);
        for (const [key, value] of drawn) copy.of.set(key, value);
      } else if ('all' in copy) {
        copy.of.clear();
        for (const one of copy.all) copy.of.add(one);
      } else {
        const of = copy.of as Record<string, unknown>;
        for (const key of Object.keys(of)) if (!copy.keys.includes(key)) delete of[key];
        copy.keys.forEach((key, i) => {
          if (key !== 'carried' && of[key] !== copy.values[i]) of[key] = copy.values[i];
        });
      }
    }
    if (this.own !== null) play.restoreScripts(this.own.of);
    /* Whoever made a list of what is here made it of another run. */
    play.census = Math.max(census, play.census) + 1;
  }

  /** How much is kept, for whoever wonders what it costs. */
  get size(): number {
    return this.copies.length;
  }
}
