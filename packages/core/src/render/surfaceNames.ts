/**
 * The names a surface of the caller's brings along, made its own: every function, constant, structure and `#define` at the top of either text gets
 * `own_` in front, wherever it is used.
 *
 * The text lands in the middle of the lit stage, which has a few hundred names of its own. A surface that called its function `hash` or `noise` was
 * refused by the driver, in one of the two languages or in both, with a line of a shader the caller had never seen, and what was free in one release was
 * taken in the next. So nobody has to know them. A program has one such surface, so one prefix is enough for all.
 *
 * It reads words and not the language: a name is what is declared outside every brace, and what follows a dot is a field and stays. What it gives up is
 * a driver's own message, which says `own_noise` where the caller wrote `noise`. What would make it wrong is a text that reads a name of the lit stage's which it
 * declares as well, which no driver took before either.
 */

const PREFIX = 'own_';
/** What the lit stage calls it by. */
const KEPT = new Set(['surfaceCode']);

/** Comments, whole lines of the preprocessor's, words, numbers and single marks: everything but space. */
const TOKENS =
  /\/\/[^\n]*|\/\*[\s\S]*?\*\/|#[^\n]*|[A-Za-z_]\w*|\.?\d[\w.]*(?:(?<=[eE])[+-]\d+)?|[^\s]/g;

interface Token {
  readonly text: string;
  readonly at: number;
  readonly isWord: boolean;
  /** How many braces, brackets and rounds are open before it. */
  readonly braces: number;
  readonly inner: number;
}

function read(text: string): Token[] {
  const tokens: Token[] = [];
  let [braces, inner] = [0, 0];
  for (const found of text.matchAll(TOKENS)) {
    const one = found[0];
    if (one === '}') braces -= 1;
    if (one === ')' || one === ']') inner -= 1;
    tokens.push({ text: one, at: found.index, isWord: /^[A-Za-z_]/.test(one), braces, inner });
    if (one === '{') braces += 1;
    if (one === '(' || one === '[') inner += 1;
  }
  return tokens;
}

const isComment = ({ text }: Token): boolean => text.startsWith('//') || text.startsWith('/*');

const GLSL_BEFORE = /^(const|highp|mediump|lowp|precision|flat|smooth|invariant)$/;
const WGSL_DECLARES = /^(fn|struct|alias|const|override|var|let)$/;

/** Every name declared outside all braces. */
function declared(tokens: readonly Token[], language: 'glsl' | 'wgsl'): Set<string> {
  const names = new Set<string>();
  /* Where in a declaration of GLSL's this is: before its type, before its first name, or after one. */
  let place: 'type' | 'name' | 'after' = 'type';
  let isMade = false;
  let angles = 0;
  for (const { text, isWord, braces, inner } of tokens) {
    const define = /^#\s*define\s+(\w+)/.exec(text);
    if (define !== null) names.add(define[1] as string);
    if (braces > 0 || inner > 0 || text.startsWith('#')) continue;
    if (language === 'wgsl') {
      if (isMade && text === '<') angles += 1;
      else if (isMade && text === '>') angles -= 1;
      else if (isWord && isMade && angles === 0) {
        names.add(text);
        isMade = false;
      } else if (WGSL_DECLARES.test(text)) isMade = true;
      continue;
    }
    if (text === ';' || text === '}') place = 'type';
    else if (text === ',') place = 'name';
    else if (!isWord || GLSL_BEFORE.test(text)) continue;
    else if (text === 'struct') place = 'name';
    else if (place === 'type') place = 'name';
    else if (place === 'name') {
      names.add(text);
      place = 'after';
    }
  }
  return names;
}

/** The same text with its own names made its own. */
export function ownNames(text: string, language: 'glsl' | 'wgsl'): string {
  const tokens = read(text).filter((one) => !isComment(one));
  const names = declared(tokens, language);
  for (const name of KEPT) names.delete(name);
  if (names.size === 0) return text;
  let out = '';
  let from = 0;
  let structure = -1;
  const put = (name: string, at: number): void => {
    out += `${text.slice(from, at)}${PREFIX}${name}`;
    from = at + name.length;
  };
  tokens.forEach((token, i) => {
    if (token.text === 'struct') structure = token.braces;
    else if (token.text === '}' && token.braces === structure) structure = -1;
    if (token.text.startsWith('#')) {
      /* A line of the preprocessor's is one token, and has words of its own. */
      for (const word of token.text.matchAll(/(?<![\w.])[A-Za-z_]\w*/g))
        if (names.has(word[0])) put(word[0], token.at + word.index);
      return;
    }
    if (!token.isWord || !names.has(token.text)) return;
    if (tokens[i - 1]?.text === '.') return;
    const next = tokens[i + 1]?.text ?? '';
    const isMember =
      structure !== -1 &&
      token.braces > structure &&
      (language === 'wgsl' ? ':' : ';,[').includes(next);
    if (!isMember || next === '') put(token.text, token.at);
  });
  return out + text.slice(from);
}
