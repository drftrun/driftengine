/**
 * Values a game lets somebody turn while it runs: a jump's height, the pull of gravity, how long a hit is held.
 *
 * The object is the game's own and is changed in place, so there is nothing to read back and nothing to subscribe to: the
 * next step uses the new number. The studio shows each group beside the running game, and where the values came out of a JSON
 * file of the project it can write them back to it.
 *
 * **What it costs a player is one entry in a map**, so it can stay where it is written. What it gives up is a say in when: a
 * value changes between two frames, so a game whose runs have to be the same every time should copy its values at the start
 * of a match.
 */

/** A value that can be turned: a number, a switch, a word, or up to four numbers. */
export type Tunable = number | boolean | string | readonly number[];

/** How a value is best turned, and what it is for. */
export interface TunableAbout {
  readonly min?: number;
  readonly max?: number;
  readonly step?: number;
  readonly help?: string;
}

/** What is known of a group beside its values. */
export interface TunableOptions<T> {
  readonly about?: { readonly [K in keyof T]?: TunableAbout };
  /** The JSON file the values are from, from the root of the project: `src/data/jump.json`. */
  readonly file?: string;
}

/** Everything that was named, by its name. Under a symbol, so that a page with two copies of this package has one. */
interface Named {
  readonly values: object;
  readonly about?: object | undefined;
  readonly file?: string | undefined;
}

const KEY = Symbol.for('driftengine.tunable');

const named = (): Map<string, Named> => {
  const page = globalThis as { [KEY]?: Map<string, Named> };
  return (page[KEY] ??= new Map());
};

/**
 * Give a group of values a name, and answer the same object. Named again, it is the newer one, which is what a module that
 * was replaced while the game ran wants.
 *
 * ```ts
 * const JUMP = tunable('Jump', { height: 2.4, coyote: 0.1 }, { about: { height: { min: 0, max: 8 } } });
 * ```
 */
export function tunable<T extends object>(
  name: string,
  values: T,
  options: TunableOptions<T> = {},
): T {
  named().set(name, { values, about: options.about, file: options.file });
  return values;
}

/** Take a group out again. */
export const untunable = (name: string): boolean => named().delete(name);
