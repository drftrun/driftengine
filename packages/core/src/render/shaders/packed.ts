/**
 * The generated shaders as a package is published with them, and how they are read again.
 *
 * **Half of what core adds to a game's code was WGSL, most of it said more than once.** A minifier leaves a string as it is,
 * so eighty-seven shaders each brought their own copy of the same fog and the same curve, the lit one's table of bindings was
 * there for each of its twenty-two permutations, and its text said the same few hundred phrases over and over. So the build
 * keeps what several say once, in `SHARED`, and says the lit shader with a dictionary (`scripts/packShaders.mjs`, which reads
 * every shader back and compares before it lets a package go). The files in this repository stay as they are generated, to be
 * read and compared, and go through none of this.
 *
 * **Only the store of a permuted shader has a dictionary, because only that is spelled out when it is asked for.** Every other
 * shader is a constant, and a dictionary for those would be spelled out whole as the page starts: fifteen milliseconds of a
 * phone's, for shaders most games never draw with. What they share is put together instead, which costs nothing.
 */
import type { ShaderStore } from './storedShaders.ts';

/** What more than one shader has in it. Empty in this tree, and written here when the package is built. */
export const SHARED: readonly string[] = [];

/** One text out of `parts`, with `between` between them: a number is the piece of `shared` in that place. */
export function joined(
  between: string,
  shared: readonly string[],
  parts: readonly (number | string)[],
): string {
  let text = '';
  for (let i = 0; i < parts.length; i += 1) {
    const part = parts[i] as number | string;
    text += (i === 0 ? '' : between) + (typeof part === 'number' ? shared[part] : part);
  }
  return text;
}

/** What opens a code of two letters, as `scripts/wgsl/phrases.mjs` writes them: none of these is in WGSL. */
export const OPENERS = "$#?~'";
/** What closes one: every printable letter but those a string has to escape, and `{`, which makes `${` of a `$`. */
export const CLOSERS = Array.from({ length: 94 }, (_, i) => String.fromCharCode(33 + i))
  .filter((letter) => !'"\\`{'.includes(letter))
  .join('');

/** `text` with each code in it spelled out as the phrase of `words` it stands for. */
export function spelled(text: string, words: readonly string[]): string {
  return text.replace(/[$#?~'][^]/g, (code) => {
    const at = OPENERS.indexOf(code.charAt(0)) * CLOSERS.length + CLOSERS.indexOf(code.charAt(1));
    return words[at] as string;
  });
}

/** The whole numbers `text` lists, `3` one and `5-9` five. */
export function numbers(text: string): number[] {
  const out: number[] = [];
  for (const run of text.split(',')) {
    const [first = 0, last = first] = run.split('-').map(Number);
    for (let n = first; n <= last; n += 1) out.push(n);
  }
  return out;
}

/**
 * A store out of what the build made of it. `items` has a line for each: its name, its body as `need:pieces` for each run, and
 * what it calls as `need:names`, which is two thirds of the letters.
 *
 * **Each line is read when its function is first wanted, and most never are.** Every permutation has a `main` of its own, and
 * those are most of the text: all of them read at once were ten milliseconds of a desktop's before the first picture.
 */
export function unpackedStore(
  words: readonly string[],
  texts: readonly string[],
  needs: readonly string[],
  items: string,
): ShaderStore {
  /* Kept, because the next pipeline of a game wants most of the same ones. */
  const known: string[] = [];
  return {
    texts,
    needs,
    items: items.split('\n').map(itemOf),
    text: (at) => (known[at] ??= spelled(texts[at] as string, words)),
  };
}

function itemOf(line: string): ShaderStore['items'][number] {
  const [name = '', runs = '', called = ''] = line.split('|');
  let body: number[] | null = null;
  let calls: (number | string)[] | null = null;
  return {
    name,
    get body() {
      return (body ??= bodyOf(runs));
    },
    get calls() {
      return (calls ??= callsOf(called));
    },
  };
}

function bodyOf(runs: string): number[] {
  const body: number[] = [];
  for (const run of runs.split(' ')) {
    const [need, pieces = ''] = run.split(':');
    body.push(-1, Number(need));
    if (pieces !== '') body.push(...numbers(pieces));
  }
  return body;
}

function callsOf(called: string): (number | string)[] {
  const calls: (number | string)[] = [];
  for (const group of called === '' ? [] : called.split(' ')) {
    const [need, names = ''] = group.split(':');
    for (const one of names.split(',')) calls.push(Number(need), one);
  }
  return calls;
}
