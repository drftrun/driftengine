/**
 * What a project checks, one after another, and which of what they find is new. One responsibility: telling a fault that was there before from one that was not, and which check goes first.
 *
 * **A project that is worked on has faults it knows of**, and a run that stops at one of those says nothing, while one that goes on past all of them is read by nobody. So each is known by what it says without its numbers: a hand that leaps
 * by 48 millimetres today and by 51 tomorrow is the same fault. What would make it wrong is a fault that says nothing but a number.
 *
 * And the check that found something new the last time goes first, then the quickest: whoever waits is told soonest.
 */

import { stripVTControlCharacters } from 'node:util';

/** What of a project's checks is kept: for each by name what is known of it, as it said it. */
export type Known = Readonly<Record<string, readonly string[]>>;
/** How each went the last time. */
export type Went = Readonly<Record<string, { readonly seconds: number; readonly isNew: boolean }>>;

export interface Told {
  readonly isRight: boolean;
  readonly faults: readonly string[];
}

/** The same fault says the same without its numbers. */
export const without = (says: string): string =>
  says
    .replace(/-?\d+([.,:]\d+)*/g, '#')
    .replace(/\s+/g, ' ')
    .trim();

/** Of what was found what nobody knew of, and what was known and is gone. */
export function beside(
  faults: readonly string[],
  known: readonly string[] = [],
): { readonly fresh: string[]; readonly gone: string[] } {
  const [is, was] = [new Set(faults.map(without)), new Set(known.map(without))];
  const seen = new Set<string>();
  return {
    fresh: faults.filter((one) => {
      const key = without(one);
      return !was.has(key) && !seen.has(key) && seen.add(key) !== undefined;
    }),
    gone: known.filter((one) => !is.has(without(one))),
  };
}

/** Which goes first. */
export const inOrder = (names: readonly string[], went: Went): string[] =>
  names
    .map((name, i) => ({ name, i, ...(went[name] ?? { seconds: 0, isNew: false }) }))
    .sort((a, b) => Number(b.isNew) - Number(a.isNew) || a.seconds - b.seconds || a.i - b.i)
    .map(({ name }) => name);

/** What a task of ours says as JSON: every fault it lists, or that it is not right where it lists none. */
export function toldBy(json: unknown): Told {
  const said = (json ?? {}) as Record<string, unknown>;
  const isRight = said.ok !== false;
  const faults = ['found', 'wrong', 'changed', 'broken', 'stuck', 'faults'].flatMap((field) => {
    const all = said[field];
    return Array.isArray(all) ? all.map(sentence) : [];
  });
  /* One that could not be run says why, and that is what is wrong with it. */
  const refused = (said.error as { readonly what?: unknown } | undefined)?.what;
  if (typeof refused === 'string') return { isRight: false, faults: [refused] };
  return { isRight, faults: isRight || faults.length > 0 ? faults : ['it is not right'] };
}
function sentence(one: unknown): string {
  if (typeof one !== 'object' || one === null) return String(one);
  const { act, who, name, place, says, what } = one as Record<string, unknown>;
  const about = [act, who, place, name].filter((x) => typeof x === 'string').join(', ');
  const tells = [says, what].find((x) => typeof x === 'string');
  if (tells === undefined) return about === '' ? JSON.stringify(one) : about;
  return about === '' ? String(tells) : `${about}: ${String(tells)}`;
}

/** What any other command says: a line that begins as test runners begin theirs, or all it ended with. */
export function toldInLines(text: string, code: number, faults?: string): Told {
  const plain = stripVTControlCharacters(text);
  const lines = plain
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line !== '');
  const begins =
    faults === undefined ? /^(×|✗|✘|not ok\b|FAIL\b|fault:|error:)/i : new RegExp(faults);
  const own = lines.filter((line) => begins.test(line));
  if (code === 0) return { isRight: true, faults: faults === undefined ? [] : own };
  return {
    isRight: false,
    faults: own.length > 0 ? own : [lines.at(-1) ?? `it ended with ${code}`],
  };
}
