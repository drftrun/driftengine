/**
 * The expressions of a surface, read from GLSL and said in WGSL, each with its type.
 *
 * The types are what the translation turns on: WGSL writes out what GLSL leaves to the reader, so `max(v, 0.0)` has to become
 * a vector of noughts, `vec3(w)` of a `vec4` its first three, and a comparison of vectors one answer. They are also what
 * makes an error of it, by its line, and not something a driver says later about a text nobody wrote.
 */
import { Reader, held, said, type Said } from './reader.ts';
import type { Token } from './tokens.ts';
import { kindFor, shapeOf, type Kind, type Shape } from './words.ts';

const LEVELS: Readonly<Record<string, number>> = {
  ...{ '||': 1, '^^': 2, '&&': 3, '|': 4, '^': 5, '&': 6, '==': 7, '!=': 7 },
  ...{
    '<': 8,
    '>': 8,
    '<=': 8,
    '>=': 8,
    '<<': 9,
    '>>': 9,
    '+': 10,
    '-': 10,
    '*': 11,
    '/': 11,
    '%': 11,
  },
};
const LETTERS = ['xyzw', 'rgba', 'stpq'];

/** Operators, letters and places. What is called and what is made of something is in `calls.ts`. */
export abstract class Expressions extends Reader {
  protected abstract called(name: Token): Said;
  protected abstract made(kind: Kind, given: readonly Said[], token: Token): Said;

  // ---------------------------------------------------------------- operators

  expression(): Said {
    const asked = this.next;
    const which = this.binary(1);
    if (!this.take('?')) return which;
    if (which.kind !== 'bool') this.wrong(`${which.kind} is no condition: it takes a bool.`, asked);
    const yes = this.expression();
    this.need(':');
    const no = this.expression();
    if (yes.kind !== no.kind)
      this.wrong(`the two it chooses between are ${yes.kind} and ${no.kind}.`, asked);
    return said(`select(${no.text}, ${yes.text}, ${which.text})`, yes.kind);
  }

  private binary(least: number): Said {
    let left = this.unary();
    for (;;) {
      const { text, is } = this.next;
      const level = is === 'mark' ? LEVELS[text] : undefined;
      if (level === undefined || level < least) return left;
      const token = this.next;
      this.at += 1;
      left = this.joined(text, left, this.binary(level + 1), token);
    }
  }

  /** Two with an operator between them. */
  protected joined(op: string, a: Said, b: Said, token: Token): Said {
    const [x, y] = [shapeOf(a.kind), shapeOf(b.kind)];
    const cannot = (): never =>
      this.wrong(
        `${a.kind} ${op} ${b.kind} is nothing GLSL knows.` +
          (x?.element !== y?.element
            ? ' An int and a float do not mix: write 2.0, or float(i).'
            : ''),
        token,
      );
    if (x === null || y === null) return cannot();
    if (op === '&&' || op === '||' || op === '^^') {
      if (a.kind !== 'bool' || b.kind !== 'bool') cannot();
      return said(`(${a.text} ${op === '^^' ? '!=' : op} ${b.text})`, 'bool');
    }
    if (op === '==' || op === '!=') {
      if (a.kind !== b.kind || x.columns > 0) cannot();
      const asked = `(${held(a, 1)} ${op} ${held(b, 1)})`;
      return said(x.size === 1 ? asked : `${op === '==' ? 'all' : 'any'}${asked}`, 'bool');
    }
    if (x.element !== y.element || x.element === 'bool') cannot();
    if (/[<>]/.test(op) && op !== '<<' && op !== '>>') {
      if (x.size > 1 || y.size > 1) cannot();
      return said(`(${a.text} ${op} ${b.text})`, 'bool');
    }
    if ('+-*/'.includes(op)) return this.sum(op, a, b, x, y) ?? cannot();
    /* What is left is for whole numbers alone. */
    if (x.element === 'float')
      this.wrong(
        op === '%'
          ? '% is for whole numbers: mod(a, b) is the same for a float.'
          : `${op} is for whole numbers.`,
        token,
      );
    if (x.size !== y.size) cannot();
    if (op === '%') return { text: `${held(a, 2)} % ${held(b, 3)}`, kind: a.kind, level: 2 };
    const right =
      op === '<<' || op === '>>' ? this.made(kindFor('uint', y.size), [b], token).text : b.text;
    return said(`(${held(a, 3)} ${op} ${op.length > 1 ? right : held(b, 3)})`, a.kind);
  }

  private sum(op: string, a: Said, b: Said, x: Shape, y: Shape): Said | null {
    const level = op === '*' || op === '/' ? 2 : 1;
    const text = `${held(a, level)} ${op} ${held(b, level + 1)}`;
    const one = (kind: Kind): Said => ({ text, kind, level });
    if (x.columns === 0 && y.columns === 0) {
      if (x.size !== y.size && x.size !== 1 && y.size !== 1) return null;
      return one(x.size >= y.size ? a.kind : b.kind);
    }
    if (op === '*') {
      if (y.size === 1) return one(a.kind);
      if (x.size === 1) return one(b.kind);
      if (x.size !== y.size) return null;
      return one(x.columns > 0 && y.columns > 0 ? a.kind : kindFor('float', x.size));
    }
    return op !== '/' && a.kind === b.kind ? one(a.kind) : null;
  }

  private unary(): Said {
    const token = this.next;
    const op = ['-', '+', '!', '~'].find((one) => this.has(one));
    if (op === undefined) {
      const one = this.has('++') || this.has('--') ? null : this.after(this.primary());
      if (one === null || this.has('++') || this.has('--'))
        this.wrong(
          `${this.next.text} changes something in the middle of an expression. Give it a line of its own.`,
        );
      return one;
    }
    this.at += 1;
    const one = this.unary();
    const { element } = shapeOf(one.kind) ?? { element: null };
    const wants =
      op === '!'
        ? one.kind === 'bool'
        : op === '~'
          ? element === 'int' || element === 'uint'
          : element !== null && element !== 'bool';
    if (!wants) this.wrong(`${op} of a ${one.kind} is nothing GLSL knows.`, token);
    return op === '+' ? one : said(`(${op}${held(one, 3)})`, one.kind);
  }

  // ---------------------------------------------------------------- names, parts and calls

  /** Whatever follows a thing: the letters of a vector, or a place in it. */
  protected after(one: Said): Said {
    let it = one;
    for (;;) {
      const token = this.next;
      if (this.take('.')) it = this.part(it, this.word(), token);
      else if (this.take('[')) {
        const where = this.expression();
        this.need(']');
        it = this.indexed(it, where, token);
      } else return it;
    }
  }

  private part(one: Said, name: string, token: Token): Said {
    const shape = shapeOf(one.kind);
    const set = LETTERS.find((letters) => [...name].every((letter) => letters.includes(letter)));
    const at = [...name].map((letter) => (set ?? '').indexOf(letter));
    if (
      shape === null ||
      shape.size === 1 ||
      shape.columns > 0 ||
      set === undefined ||
      name.length > 4 ||
      at.some((i) => i >= shape.size)
    )
      return this.wrong(`a ${one.kind} has no .${name}.`, token);
    const letters = at.map((i) => 'xyzw'[i]).join('');
    const { place } = one;
    const kind = kindFor(shape.element, letters.length);
    if (place === undefined) return said(`${held(one, 3)}.${letters}`, kind);
    /* Letters of letters are letters of the whole, so that `p.yx.x` can be written to as `p.y`. */
    const whole = place.letters === '' ? letters : at.map((i) => place.letters[i]).join('');
    return { ...said(`${place.text}.${whole}`, kind), place: { ...place, letters: whole } };
  }

  private indexed(one: Said, where: Said, token: Token): Said {
    const shape = shapeOf(one.kind);
    if (shape === null || shape.size === 1)
      return this.wrong(`a ${one.kind} has no places in it.`, token);
    if (where.kind !== 'int' && where.kind !== 'uint')
      this.wrong(`a place is a whole number, and this is a ${where.kind}.`, token);
    const text = `${held(one, 3)}[${where.text}]`;
    const kind = shape.columns > 0 ? kindFor('float', shape.size) : shape.element;
    const { place } = one;
    return place === undefined || place.letters !== ''
      ? said(text, kind)
      : { ...said(text, kind), place: { ...place, text } };
  }

  protected primary(): Said {
    const token = this.next;
    this.at += 1;
    if (token.is === 'number') return said(token.text.replace(/f$/i, ''), 'float');
    if (token.is === 'whole')
      return said(token.text.toLowerCase(), /u$/i.test(token.text) ? 'uint' : 'int');
    if (token.text === '(') {
      const one = this.expression();
      this.need(')');
      return one.level === 3 ? one : said(`(${one.text})`, one.kind);
    }
    if (token.is !== 'word') this.wrong(`there is ${token.text} where a value should be.`, token);
    if (token.text === 'true' || token.text === 'false') return said(token.text, 'bool');
    if (!this.has('(')) {
      this.at -= 1;
      const named = this.find(token.text);
      this.at += 1;
      return { ...said(named.text, named.kind), place: { named, text: named.text, letters: '' } };
    }
    return this.called(token);
  }
}
