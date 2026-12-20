/** What a surface does, one thing after another, read from GLSL and said in WGSL. */
import { Calls } from './calls.ts';
import type { Said } from './reader.ts';
import type { Token } from './tokens.ts';
import { kindInWgsl, shapeOf, type Kind } from './words.ts';

/** A statement, and whether whatever stands after it is never reached: WGSL wants every way through to answer. */
interface Done {
  readonly text: string;
  readonly ends: boolean;
}
const on = (text: string): Done => ({ text, ends: false });

export class Statements extends Calls {
  /** What the function being read answers. */
  protected gives: Kind = 'void';

  /** The words in front of a type, of which only `const` says anything here. */
  protected worded(): boolean {
    let constant = false;
    while (/^(const|highp|mediump|lowp|in)$/.test(this.next.text))
      constant = this.word() === 'const' || constant;
    return constant;
  }

  protected kind(orNothing = false): Kind {
    const token = this.next;
    const name = this.word();
    if (shapeOf(name) === null && !(orNothing && name === 'void'))
      this.wrong(`${name} is no type a surface has.`, token);
    if (this.has('[')) this.wrong('an array is not translated.');
    return name;
  }

  /** One or several of a type, each with what it begins as. */
  protected declared(kind: Kind, constant: boolean, top: boolean, alone = false): string {
    if (kind === 'void') this.wrong('a variable of void is nothing.');
    const out: string[] = [];
    do {
      const token = this.next;
      const name = this.word();
      if (this.has('[')) this.wrong('an array is not translated.');
      let begins = '';
      if (this.take('=')) {
        const one = this.expression();
        if (one.kind !== kind)
          this.wrong(`${name} is a ${kind}, and this is a ${one.kind}.`, token);
        begins = ` = ${one.text}`;
      } else if (constant) this.wrong(`${name} is a const, and is nothing yet.`, token);
      const word = constant ? (top ? 'const' : 'let') : top ? 'var<private>' : 'var';
      out.push(`${word} ${name}_: ${kindInWgsl(kind)}${begins};`);
      this.scopes.at(-1)?.set(name, {
        ...{ name, kind, text: `${name}_`, constant, written: false },
        address: top || constant ? null : `&${name}_`,
      });
    } while (this.take(','));
    if (alone && out.length > 1)
      this.wrong('a for begins one variable. Declare the others before it.');
    this.need(';');
    return out.join(' ');
  }

  protected block(): Done {
    this.need('{');
    this.scopes.push(new Map());
    const out: Done[] = [];
    while (!this.take('}')) {
      if (this.next.is === 'end') this.wrong('a { is never closed.');
      out.push(this.statement());
    }
    this.scopes.pop();
    return {
      text: out
        .map((one) => one.text)
        .filter((one) => one !== '')
        .join('\n'),
      ends: out.some((one) => one.ends),
    };
  }

  /** What an `if` or a `for` does, which WGSL wants braces round whatever it is. */
  private body(): Done {
    if (this.has('{')) return this.block();
    this.scopes.push(new Map());
    const one = this.statement();
    this.scopes.pop();
    return one;
  }

  private condition(): string {
    const token = this.next;
    const one = this.expression();
    if (one.kind !== 'bool') this.wrong(`${one.kind} is no condition: it takes a bool.`, token);
    return one.text;
  }

  private statement(): Done {
    const token = this.next;
    if (token.text === '{') {
      const inside = this.block();
      return { ...inside, text: `{\n${inside.text}\n}` };
    }
    if (this.take(';')) return on('');
    if (this.take('if')) return this.either();
    if (this.take('for')) return this.repeated();
    if (this.take('while')) {
      this.need('(');
      const asked = this.condition();
      this.need(')');
      return on(`while (${asked}) {\n${this.body().text}\n}`);
    }
    if (this.take('return')) return this.answered(token);
    if (/^(discard|break|continue)$/.test(token.text)) {
      this.at += 1;
      this.need(';');
      return on(`${token.text};`);
    }
    if (/^(do|switch|struct)$/.test(token.text)) this.wrong(`${token.text} is not translated.`);
    const declares = this.worded();
    if (declares || (shapeOf(this.next.text) !== null && this.peek(1).text !== '('))
      return on(this.declared(this.kind(), declares, false));
    const text = this.simple(false);
    this.need(';');
    return on(text.endsWith('}') ? text : `${text};`);
  }

  private either(): Done {
    this.need('(');
    const asked = this.condition();
    this.need(')');
    const yes = this.body();
    if (!this.take('else')) return on(`if (${asked}) {\n${yes.text}\n}`);
    const no = this.take('if') ? this.either() : this.body();
    return {
      text: `if (${asked}) {\n${yes.text}\n} else {\n${no.text}\n}`,
      ends: yes.ends && no.ends,
    };
  }

  private repeated(): Done {
    this.need('(');
    this.scopes.push(new Map());
    let begins = ';';
    if (!this.take(';')) {
      const constant = this.worded();
      if (shapeOf(this.next.text) !== null)
        begins = this.declared(this.kind(), constant, false, true);
      else {
        begins = `${this.simple(true)};`;
        this.need(';');
      }
    }
    const asked = this.has(';') ? '' : this.condition();
    this.need(';');
    const goes = this.has(')') ? '' : this.simple(true);
    if (this.has(','))
      this.wrong('a for takes one step at a time. Put the other at the end of what it does.');
    this.need(')');
    const inside = this.body();
    this.scopes.pop();
    return on(`for (${begins} ${asked}; ${goes}) {\n${inside.text}\n}`);
  }

  private answered(token: Token): Done {
    if (this.take(';')) {
      if (this.gives !== 'void')
        this.wrong(`it answers a ${this.gives}, and this is nothing.`, token);
      return { text: 'return;', ends: true };
    }
    const one = this.expression();
    if (one.kind !== this.gives)
      this.wrong(`it answers a ${this.gives}, and this is a ${one.kind}.`, token);
    this.need(';');
    return { text: `return ${one.text};`, ends: true };
  }

  /** What changes something, or a call by itself. `tight` is a place with room for one statement, as in a `for`. */
  private simple(tight: boolean): string {
    const token = this.next;
    const before = this.take('++') ? '+' : this.take('--') ? '-' : null;
    const to = this.after(this.primary());
    const after = this.take('++') ? '+' : this.take('--') ? '-' : null;
    const step = before ?? after;
    if (step !== null)
      return this.put(
        to,
        step,
        {
          text: shapeOf(to.kind)?.element === 'float' ? '1.0' : '1',
          kind: shapeOf(to.kind)?.element ?? 'int',
          level: 3,
        },
        token,
        tight,
      );
    const { text } = this.next;
    if (!/^([-+*/%&|^]?)=$/.test(text)) {
      if (to.place !== undefined)
        this.wrong(`there is ${text} where something should be done with ${token.text}.`);
      return to.kind === 'void' ? to.text : `_ = ${to.text}`;
    }
    this.at += 1;
    const one = this.expression();
    if (this.has('=')) this.wrong('one = at a time.');
    return this.put(to, text.slice(0, -1), one, token, tight);
  }

  private put(to: Said, op: string, by: Said, token: Token, tight: boolean): string {
    const { place } = to;
    if (place === undefined) return this.wrong('this cannot be written to.', token);
    this.writes(place.named, token);
    const made = op === '' ? by : this.joined(op, to, by, token);
    if (made.kind !== to.kind)
      this.wrong(`this is a ${to.kind}, and is given a ${made.kind}.`, token);
    const { letters, text } = place;
    if (letters.length < 2) return `${text}${letters === '' ? '' : `.${letters}`} = ${made.text}`;
    /* WGSL writes one letter of a vector at a time, all of them from what stood there before. */
    if (new Set(letters).size < letters.length)
      this.wrong(`.${letters} says one of them twice.`, token);
    if (tight) this.wrong(`.${letters} is written to in a statement of its own.`, token);
    const each = [...letters].map((letter, i) => `${text}.${letter} = put.${'xyzw'[i]};`);
    return `{ let put = ${made.text}; ${each.join(' ')} }`;
  }
}
