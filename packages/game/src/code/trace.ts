/**
 * Where in a game's own files something went wrong, out of the place in the bundle that a browser says.
 *
 * Only what a source map of one file after another needs is read, in forty lines, because the player that shows an error
 * has no other use for a reader of them.
 */
import type { CodeBundle } from './made.ts';

interface Section {
  readonly offset: { readonly line: number };
  readonly map: { readonly sources: readonly string[]; readonly mappings: string };
}

const DIGITS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

function numbersOf(segment: string): number[] {
  const out: number[] = [];
  let value = 0;
  let shift = 0;
  for (const letter of segment) {
    const digit = DIGITS.indexOf(letter);
    value |= (digit & 31) << shift;
    if ((digit & 32) !== 0) {
      shift += 5;
      continue;
    }
    out.push((value & 1) === 1 ? -(value >>> 1) : value >>> 1);
    value = 0;
    shift = 0;
  }
  return out;
}

/** A place in a game's own files, counted from 1. */
export interface CodePlace {
  readonly path: string;
  readonly line: number;
  readonly column: number;
}

/** A line and a column of the bundle, from 1, as they are in the file they came from. Null where they are its own. */
export function placeIn(bundle: CodeBundle, line: number, column: number): CodePlace | null {
  if (bundle.map === undefined) return null;
  const { sections } = JSON.parse(bundle.map) as { sections: readonly Section[] };
  const section = sections.filter((one) => one.offset.line < line).at(-1);
  if (section === undefined) return null;
  const wanted = line - 1 - section.offset.line;
  const rows = section.map.mappings.split(';');
  if (wanted >= rows.length) return null;
  let [sourceLine, sourceColumn] = [0, 0];
  let best: CodePlace | null = null;
  for (let row = 0; row <= wanted; row += 1) {
    let at = 0;
    for (const segment of (rows[row] as string).split(',')) {
      if (segment === '') continue;
      const [step = 0, , lines, columns] = numbersOf(segment);
      at += step;
      if (lines === undefined || columns === undefined) continue;
      sourceLine += lines;
      sourceColumn += columns;
      if (row === wanted && (best === null || at < column))
        best = {
          path: section.map.sources[0] as string,
          line: sourceLine + 1,
          column: sourceColumn + 1,
        };
    }
  }
  return best;
}

/** The first place in the game's own files that an error went through, or null where it went through none. */
export function placeOf(bundle: CodeBundle, error: unknown): CodePlace | null {
  if (!(error instanceof Error)) return null;
  for (const [, line, column] of (error.stack ?? '').matchAll(
    /(?:blob:|data:text\/javascript)[^\s)]*?:(\d+):(\d+)/g,
  )) {
    const place = placeIn(bundle, Number(line), Number(column));
    if (place !== null) return place;
  }
  return null;
}

/** An error in words: where in the game's own files, and what it says. */
export function sayError(bundle: CodeBundle | null, error: unknown): string {
  const said = error instanceof Error ? `${error.name}: ${error.message}` : String(error);
  const place = bundle === null ? null : placeOf(bundle, error);
  return place === null ? said : `${place.path}:${place.line}:${place.column} ${said}`;
}
