/** Where between a script's braces the steps of a branch, a loop or a system go. The tree says where each step is and not where the room for one that is not there would be. */
import type { Room, Words } from './types.ts';

/** The next place at or after `from` that is no part of a comment or a text, or the end. */
function skip(source: string, from: number): number {
  let at = from;
  for (;;) {
    if (source.startsWith('//', at)) at = endOf(source, '\n', at);
    else if (source.startsWith('/*', at)) at = endOf(source, '*/', at) + 2;
    else if (source[at] === '"') {
      at += 1;
      while (at < source.length && source[at] !== '"') at += source[at] === '\\' ? 2 : 1;
      at += 1;
    } else return Math.min(at, source.length);
  }
}
const endOf = (source: string, what: string, from: number): number => {
  const at = source.indexOf(what, from);
  return at < 0 ? source.length : at;
};

/** The inside of the first pair of braces from a place on. */
export function roomFrom(source: string, from: number): Room | null {
  let [at, deep, start] = [skip(source, from), 0, -1];
  while (at < source.length) {
    if (source[at] === '{') {
      if (deep === 0) start = at + 1;
      deep += 1;
    } else if (source[at] === '}') {
      deep -= 1;
      if (deep === 0) return { start, end: at };
    }
    at = skip(source, at + 1);
  }
  return null;
}

/** Past what is no word: blanks, lines and comments. */
function pastBlanks(source: string, from: number): number {
  let at = skip(source, from);
  while (at < source.length && /\s/.test(source[at] as string)) at = skip(source, at + 1);
  return at;
}

/** The other side of an `if` whose one side ends at `closed`, past its brace: its own braces, another `if` that stands there without any, or where it would begin. */
export function elseRoom(source: string, closed: number): Room {
  const at = pastBlanks(source, closed);
  if (!/^else\b/.test(source.slice(at, at + 5))) return { start: closed, end: closed, isNew: true };
  const next = pastBlanks(source, at + 4);
  if (source[next] === '{') return roomFrom(source, next) ?? { start: next, end: next };
  const last = roomFrom(source, next);
  let end = last === null ? next : last.end + 1;
  /* As far as the chain of them goes: `else if a { } else if b { } else { }`. */
  for (;;) {
    const more = elseRoom(source, end);
    if (more.isNew === true) break;
    end = more.isBare === true ? more.end : more.end + 1;
  }
  return { start: next, end, isBare: true };
}

/**
 * Words with the brackets they have one half of. The tree keeps none, so where it says `a * (b + 1)` ends is at the 1, and what is put in the place of that would leave a bracket standing.
 */
export function whole(source: string, words: Words): Words {
  let [deep, least] = [0, 0];
  for (let at = skip(source, words.start); at < words.end; at = skip(source, at + 1)) {
    if (source[at] === '(') deep += 1;
    else if (source[at] === ')') least = Math.min(least, (deep -= 1));
  }
  let { start, end } = words;
  for (let k = least; k < 0; k += 1) start = source.lastIndexOf('(', start - 1);
  for (let k = deep - least; k > 0; k -= 1) end = source.indexOf(')', end) + 1;
  return start < 0 || end <= 0 ? words : { start, end };
}

/** Where a system's steps are: after its `update`, whatever is said of how often. */
export function updateRoom(source: string, from: number): Room | null {
  let at = skip(source, from);
  while (at < source.length) {
    if (/^update\b/.test(source.slice(at, at + 7)) && !/\w/.test(source[at - 1] ?? ' '))
      return roomFrom(source, at);
    at = skip(source, at + 1);
  }
  return null;
}
