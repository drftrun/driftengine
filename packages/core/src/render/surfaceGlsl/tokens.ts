/** A text cut into its words, each with the line it stands on, and the one way of saying what is wrong with it. */

export interface Token {
  /** `number` has a point or an exponent in it, `whole` has none, and `end` is after the last. */
  readonly is: 'number' | 'whole' | 'word' | 'mark' | 'end';
  readonly text: string;
  /** Counted from 1, as an editor does. */
  readonly line: number;
}

/** Throws what is wrong and where, with the line itself, since a text inside a program has no line numbers to look at. */
export function refuse(source: string, line: number, what: string): never {
  const said = source.split('\n')[line - 1]?.trim() ?? '';
  throw new Error(`surfaceFromGlsl: line ${line}: ${what}${said === '' ? '' : `\n  ${said}`}`);
}

const WORDS =
  /(\s+|\/\/[^\n]*|\/\*[\s\S]*?\*\/)|((?:\d+\.\d*|\.\d+)(?:[eE][+-]?\d+)?[fF]?|\d+[eE][+-]?\d+[fF]?)|(0[xX][\da-fA-F]+[uU]?|\d+[uU]?)|([A-Za-z_]\w*)|([-+*/%&|^<>=!]=|\+\+|--|&&|\|\||\^\^|<<|>>|[-+*/%&|^~!<>=?:;,.(){}[\]])/y;

export function tokensOf(source: string): Token[] {
  const out: Token[] = [];
  let line = 1;
  let at = 0;
  while (at < source.length) {
    WORDS.lastIndex = at;
    const found = WORDS.exec(source);
    if (found === null)
      refuse(
        source,
        line,
        source[at] === '#'
          ? 'a line that begins with # is for a preprocessor, and WGSL has none. Write a `const` or a function.'
          : `${source[at]} is not GLSL.`,
      );
    const [text, gap, number, whole, word] = found;
    if (gap === undefined) {
      const is =
        number !== undefined
          ? 'number'
          : whole !== undefined
            ? 'whole'
            : word !== undefined
              ? 'word'
              : 'mark';
      out.push({ is, text, line });
    }
    line += text.split('\n').length - 1;
    at += text.length;
  }
  out.push({ is: 'end', text: 'the end', line });
  return out;
}
