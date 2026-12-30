/**
 * What was typed, read by what a task says it takes. An option nobody declared is refused with the nearest one there is: a
 * misspelled `--max-texure` that is passed over in silence is a file ten times the size and nobody told.
 */
import { Refusal, type Given, type Option, type Options } from './task.ts';

/** How many letters have to change for one word to be the other. */
export function apart(a: string, b: string): number {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++)
      next.push(
        Math.min(
          (next[j - 1] as number) + 1,
          (row[j] as number) + 1,
          (row[j - 1] as number) + (a[i - 1] === b[j - 1] ? 0 : 1),
        ),
      );
    row = next;
  }
  return row[b.length] as number;
}

/** The one of `names` that `word` was most likely meant to be, or nothing if none is near. */
export function nearest(word: string, names: readonly string[]): string | undefined {
  const best = [...names].sort((a, b) => apart(word, a) - apart(word, b))[0];
  return best !== undefined && apart(word, best) <= Math.max(2, word.length / 3) ? best : undefined;
}

const numberFor = (
  name: string,
  option: Extract<Option, { kind: 'number' }>,
  text: string,
): number => {
  const value = Number(text);
  if (text.trim() === '' || !Number.isFinite(value))
    throw new Refusal(`--${name} takes a number and got "${text}"`);
  const { least, most } = option;
  if ((least !== undefined && value < least) || (most !== undefined && value > most))
    throw new Refusal(`--${name} ${text} is outside of what it takes`, {
      fix: `It is ${least === undefined ? '' : `${least} at least`}${least !== undefined && most !== undefined ? ' and ' : ''}${most === undefined ? '' : `${most} at most`}`,
    });
  return value;
};

/** One value as its option takes it, from text or from what a program sent. */
export function valueFor(name: string, option: Option, value: unknown): unknown {
  if (option.kind === 'flag') return value !== false && value !== 'false';
  if (option.kind === 'many') return Array.isArray(value) ? value.map(String) : [String(value)];
  if (value === true) {
    if ((option.kind === 'number' || option.kind === 'text') && option.bare === true) return true;
    throw new Refusal(
      `--${name} takes ${option.kind === 'choice' ? option.of.join(' or ') : `a ${option.kind}`} and got nothing`,
    );
  }
  if (option.kind === 'number') return numberFor(name, option, String(value));
  if (option.kind === 'choice' && !option.of.includes(String(value)))
    throw new Refusal(`--${name} takes ${option.of.join(' or ')} and got "${String(value)}"`);
  return String(value);
}

export interface Read<O extends Options> {
  readonly given: readonly string[];
  readonly options: Given<O>;
}

/** The words after a task's name, as what it was given and what it was told. */
export function readArgs<O extends Options>(words: readonly string[], options: O): Read<O> {
  const given: string[] = [];
  const told: Record<string, unknown> = {};
  const names = Object.keys(options);
  const byShort = new Map(
    names.flatMap((name) =>
      options[name]?.short === undefined ? [] : [[options[name].short, name] as const],
    ),
  );
  for (let i = 0; i < words.length; i++) {
    const word = words[i] as string;
    if (word === '--') {
      given.push(...words.slice(i + 1));
      break;
    }
    if (!/^--?[a-zA-Z]/.test(word)) {
      given.push(word);
      continue;
    }
    const [head, ...rest] = word.split('=');
    const inline = rest.length === 0 ? undefined : rest.join('=');
    const called = (head as string).replace(/^--?/, '');
    const name = (head as string).startsWith('--') ? called : byShort.get(called);
    const option = name === undefined ? undefined : options[name];
    if (name === undefined || option === undefined) {
      const near = nearest(called, names);
      throw new Refusal(`There is no ${head as string}`, {
        fix:
          near === undefined
            ? 'driftengine <task> --help lists what there is'
            : `Did you mean --${near}`,
      });
    }
    if (option.kind === 'flag') {
      told[name] = valueFor(name, option, inline ?? true);
      continue;
    }
    const next = words[i + 1];
    /* The next option is no value of this one, and a number below zero is. */
    const follows =
      next !== undefined &&
      (!/^--?[a-zA-Z]/.test(next) || (option.kind === 'choice' && option.of.includes(next)));
    const bare = (option.kind === 'number' || option.kind === 'text') && option.bare === true;
    let value: unknown = inline;
    if (
      inline === undefined &&
      follows &&
      !(bare && option.kind === 'number' && !Number.isFinite(Number(next)))
    ) {
      value = next;
      i += 1;
    }
    if (option.kind === 'many') {
      if (value === undefined) throw new Refusal(`--${name} takes one or more and got nothing`);
      /* A list goes on until the next option, or a `--` that ends it. What the task is given stands before it. */
      const list = [String(value)];
      while (
        inline === undefined &&
        words[i + 1] !== undefined &&
        !/^--?[a-zA-Z]|^--$/.test(words[i + 1] as string)
      )
        list.push(words[++i] as string);
      told[name] = [...((told[name] as string[] | undefined) ?? []), ...list];
      continue;
    }
    const read = valueFor(name, option, value ?? true);
    told[name] = read;
  }
  return { given, options: told as Given<O> };
}
