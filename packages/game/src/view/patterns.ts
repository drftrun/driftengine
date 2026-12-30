/** The surfaces a game's files name, each drawn once: see `surfacePattern` of `@driftengine/assets`. */
import { surfacePattern } from '@driftengine/assets';
import type { Pattern, PatternName } from '@driftengine/assets';

export type { Pattern } from '@driftengine/assets';

const made = new Map<string, Pattern>();

/** A pattern's pictures, drawn the first time they are asked for. */
export function patternOf(name: PatternName, size = 512): Pattern {
  const key = `${name}|${size}`;
  let known = made.get(key);
  if (known === undefined) made.set(key, (known = surfacePattern(name, { size })));
  return known;
}
