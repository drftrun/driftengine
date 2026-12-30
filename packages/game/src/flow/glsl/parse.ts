/**
 * GLSL as a game's own shaders are written in it, read into a tree with where each part stands: enough of the language to show it, and what it does not
 * know is kept as words. The two compilers say whether a shader is right; this never does.
 */
import type { Words } from '../types.ts';

export type GExpr = Words &
  (
    | { readonly kind: 'number'; readonly text: string }
    | { readonly kind: 'flag' }
    | { readonly kind: 'name'; readonly name: string }
    | { readonly kind: 'call'; readonly name: string; readonly args: readonly GExpr[] }
    | { readonly kind: 'member'; readonly of: GExpr; readonly name: string }
    | { readonly kind: 'index'; readonly of: GExpr; readonly by: GExpr }
    | { readonly kind: 'unary'; readonly op: string; readonly on: GExpr }
    | { readonly kind: 'binary'; readonly op: string; readonly left: GExpr; readonly right: GExpr }
    | { readonly kind: 'choose'; readonly asked: GExpr; readonly yes: GExpr; readonly no: GExpr }
  );

/** A body of steps, and where new ones go in it. */
export interface GBody {
  readonly steps: readonly GStep[];
  readonly room: Words;
  /** It is one step with no braces round it. */
  readonly isBare: boolean;
}

export type GStep = Words &
  (
    | { readonly kind: 'let'; readonly type: string; readonly name: string; readonly value: GExpr }
    | { readonly kind: 'set'; readonly to: GExpr; readonly op: string; readonly value: GExpr }
    | { readonly kind: 'if'; readonly asked: GExpr; readonly yes: GBody; readonly no: GBody | null }
    | {
        readonly kind: 'again';
        readonly head: string;
        readonly name: string | null;
        readonly type: string;
        readonly body: GBody;
      }
    | { readonly kind: 'give'; readonly value: GExpr | null }
    | { readonly kind: 'jump'; readonly word: string }
    | { readonly kind: 'words' }
  );

export interface GFunction extends Words {
  readonly name: string;
  readonly gives: string;
  readonly takes: readonly { readonly type: string; readonly name: string }[];
  readonly body: GBody;
}

export interface GTree {
  readonly functions: readonly GFunction[];
  readonly settings: readonly { readonly type: string; readonly name: string }[];
  /** Constants at the top, by their names. */
  readonly constants: readonly { readonly type: string; readonly name: string }[];
}

interface Token extends Words {
  readonly text: string;
}

/** Why it could not be read, and where. */
export class NotRead extends Error {
  constructor(
    message: string,
    readonly at: number,
  ) {
    super(message);
  }
}

const TOKEN =
  /\s+|\/\/[^\n]*|\/\*[\s\S]*?\*\/|#[^\n]*|((?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?[uUfF]?|[A-Za-z_]\w*|<<=|>>=|\+\+|--|&&|\|\||\^\^|<<|>>|[-+*/%<>=!&|^]=|[-+*/%<>=!&|^~?:;,.()[\]{}])/y;

function tokens(source: string): Token[] {
  const all: Token[] = [];
  TOKEN.lastIndex = 0;
  while (TOKEN.lastIndex < source.length) {
    const start = TOKEN.lastIndex;
    const found = TOKEN.exec(source);
    if (found === null) throw new NotRead(`\`${source[start]}\` is nothing GLSL has.`, start);
    if (found[1] !== undefined) all.push({ text: found[1], start, end: start + found[1].length });
  }
  return all;
}

const isName = (text: string): boolean => /^[A-Za-z_]\w*$/.test(text);
/** How tightly each holds, from the loosest. */
const HOLDS: readonly (readonly string[])[] = [
  ['||'],
  ['^^'],
  ['&&'],
  ['|'],
  ['^'],
  ['&'],
  ['==', '!='],
  ['<', '>', '<=', '>='],
  ['<<', '>>'],
  ['+', '-'],
  ['*', '/', '%'],
];
const SETS = new Set(['=', '+=', '-=', '*=', '/=', '%=']);
const WORDS = new Set([
  'if',
  'else',
  'for',
  'while',
  'do',
  'return',
  'discard',
  'break',
  'continue',
  'switch',
  'const',
  'struct',
]);

class Parser {
  private at = 0;
  private readonly all: readonly Token[];

  constructor(private readonly source: string) {
    this.all = tokens(source);
  }

  private peek(ahead = 0): string {
    return this.all[this.at + ahead]?.text ?? '';
  }
  private get here(): number {
    return this.all[this.at]?.start ?? this.source.length;
  }
  /** Where what was taken last ends. */
  private get past(): number {
    return this.all[this.at - 1]?.end ?? 0;
  }
  private take(text?: string): Token {
    const one = this.all[this.at];
    if (one === undefined || (text !== undefined && one.text !== text))
      throw new NotRead(
        one === undefined
          ? `${text === undefined ? 'Something' : `\`${text}\``} is missing at the end.`
          : `\`${text}\` is expected here, and not \`${one.text}\`.`,
        this.here,
      );
    this.at += 1;
    return one;
  }
  private is(text: string): boolean {
    if (this.peek() !== text) return false;
    this.at += 1;
    return true;
  }

  // ---------------------------------------------------------------- what is worked out

  expression(): GExpr {
    const asked = this.level(0);
    if (!this.is('?')) return asked;
    const yes = this.expression();
    this.take(':');
    const no = this.expression();
    return { kind: 'choose', asked, yes, no, start: asked.start, end: this.past };
  }

  private level(k: number): GExpr {
    const ops = HOLDS[k];
    if (ops === undefined) return this.unary();
    let left = this.level(k + 1);
    while (ops.includes(this.peek())) {
      const op = this.take().text;
      const right = this.level(k + 1);
      left = { kind: 'binary', op, left, right, start: left.start, end: this.past };
    }
    return left;
  }

  private unary(): GExpr {
    const start = this.here;
    if (['-', '+', '!', '~'].includes(this.peek())) {
      const op = this.take().text;
      const on = this.unary();
      return { kind: 'unary', op, on, start, end: this.past };
    }
    return this.after(this.first());
  }

  private first(): GExpr {
    const start = this.here;
    if (this.is('(')) {
      const inside = this.expression();
      this.take(')');
      /* With its brackets, so that what is put in its place is put in the place of all of it. */
      return { ...inside, start, end: this.past };
    }
    const one = this.take();
    const at = { start, end: one.end };
    if (/^[\d.]/.test(one.text) && one.text !== '.')
      return { kind: 'number', text: one.text, ...at };
    if (one.text === 'true' || one.text === 'false') return { kind: 'flag', ...at };
    if (!isName(one.text) || WORDS.has(one.text))
      throw new NotRead(`\`${one.text}\` cannot stand here.`, start);
    if (this.peek() !== '(') return { kind: 'name', name: one.text, ...at };
    this.take('(');
    const args: GExpr[] = [];
    while (this.peek() !== ')') {
      args.push(this.expression());
      if (!this.is(',')) break;
    }
    this.take(')');
    return { kind: 'call', name: one.text, args, start, end: this.past };
  }

  private after(first: GExpr): GExpr {
    let of = first;
    for (;;) {
      if (this.is('.')) {
        const name = this.take().text;
        if (!isName(name)) throw new NotRead('A name is expected after the point.', this.past);
        of = { kind: 'member', of, name, start: of.start, end: this.past };
      } else if (this.is('[')) {
        const by = this.expression();
        this.take(']');
        of = { kind: 'index', of, by, start: of.start, end: this.past };
      } else return of;
    }
  }

  // ---------------------------------------------------------------- what is done

  /** Past a statement nobody has a picture for: to its `;`, or to the end of its braces. */
  private skip(): void {
    let deep = 0;
    const isDo = this.peek() === 'do';
    for (;;) {
      const { text } = this.take();
      if (text === '{' || text === '(' || text === '[') deep += 1;
      else if (text === '}' || text === ')' || text === ']') {
        deep -= 1;
        if (deep === 0 && text === '}' && !isDo) return;
      } else if (text === ';' && deep === 0) return;
    }
  }

  body(): GBody {
    if (this.peek() !== '{') {
      const one = this.step();
      return { steps: [one], room: { start: one.start, end: one.end }, isBare: true };
    }
    const { end: start } = this.take('{');
    const steps: GStep[] = [];
    while (this.peek() !== '}') steps.push(this.step());
    const { start: end } = this.take('}');
    return { steps, room: { start, end }, isBare: false };
  }

  /** The steps of a text that has no braces round it. */
  steps(): GStep[] {
    const all: GStep[] = [];
    while (this.at < this.all.length) all.push(this.step());
    return all;
  }

  step(): GStep {
    const from = this.at;
    const start = this.here;
    try {
      return this.known(start);
    } catch (error) {
      if (!(error instanceof NotRead)) throw error;
      this.at = from;
      this.skip();
      return { kind: 'words', start, end: this.past };
    }
  }

  private known(start: number): GStep {
    const word = this.peek();
    if (word === '{') throw new NotRead('', start);
    if (this.is('if')) {
      this.take('(');
      const asked = this.expression();
      this.take(')');
      const yes = this.body();
      const no = this.is('else') ? this.body() : null;
      return { kind: 'if', asked, yes, no, start, end: this.past };
    }
    if (word === 'for' || word === 'while') {
      this.take();
      const { end } = this.take('(');
      const isCounted = isName(this.peek()) && isName(this.peek(1)) && this.peek(2) === '=';
      const [type, name] = isCounted ? [this.peek(), this.peek(1)] : ['', null];
      for (let deep = 1; deep > 0;) {
        const { text } = this.take();
        deep += text === '(' ? 1 : text === ')' ? -1 : 0;
      }
      const head = this.source.slice(end, this.past - 1).trim();
      const body = this.body();
      return { kind: 'again', head, name, type, body, start, end: this.past };
    }
    if (this.is('return')) {
      const value = this.peek() === ';' ? null : this.expression();
      this.take(';');
      return { kind: 'give', value, start, end: this.past };
    }
    if (word === 'discard' || word === 'break' || word === 'continue') {
      this.take();
      this.take(';');
      return { kind: 'jump', word, start, end: this.past };
    }
    const isConst = this.is('const');
    if (isName(this.peek()) && isName(this.peek(1)) && this.peek(2) === '=') {
      const [type, name] = [this.take().text, this.take().text];
      this.take('=');
      const value = this.expression();
      this.take(';');
      return { kind: 'let', type, name, value, start, end: this.past };
    }
    if (isConst) throw new NotRead('', start);
    const to = this.after(this.first());
    const op = this.take().text;
    if (!SETS.has(op)) throw new NotRead('', start);
    const value = this.expression();
    this.take(';');
    return { kind: 'set', to, op, value, start, end: this.past };
  }

  // ---------------------------------------------------------------- the file

  tree(): GTree {
    const functions: GFunction[] = [];
    const [settings, constants]: { type: string; name: string }[][] = [[], []];
    while (this.at < this.all.length) {
      const start = this.here;
      if (this.is('uniform')) {
        while (['lowp', 'mediump', 'highp'].includes(this.peek())) this.take();
        settings!.push({ type: this.take().text, name: this.take().text });
        this.take(';');
        continue;
      }
      if (this.peek() === 'const') {
        constants!.push({ type: this.peek(1), name: this.peek(2) });
        this.skip();
        continue;
      }
      if (this.peek() === 'struct' || this.peek() === 'precision') {
        this.skip();
        this.is(';');
        continue;
      }
      const [gives, name] = [this.take().text, this.take().text];
      this.take('(');
      const takes: { type: string; name: string }[] = [];
      while (this.peek() !== ')') {
        while (['in', 'out', 'inout', 'const', 'lowp', 'mediump', 'highp'].includes(this.peek()))
          this.take();
        if (this.peek() === 'void') {
          this.take();
          break;
        }
        takes.push({ type: this.take().text, name: this.take().text });
        if (!this.is(',')) break;
      }
      this.take(')');
      if (this.is(';')) continue;
      functions.push({ name, gives, takes, body: this.body(), start, end: this.past });
    }
    return { functions, settings: settings!, constants: constants! };
  }

  end(): void {
    if (this.at < this.all.length) throw new NotRead(`\`${this.peek()}\` is left over.`, this.here);
  }
}

export const parseShader = (source: string): GTree => new Parser(source).tree();
/** Steps with no function round them. */
export const parseSteps = (source: string): readonly GStep[] => new Parser(source).steps();
/** One thing that is worked out, and nothing after it. */
export function parseValue(source: string): GExpr {
  const parser = new Parser(source);
  const value = parser.expression();
  parser.end();
  return value;
}
