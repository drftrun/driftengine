/** A surface whole, read from GLSL and said in WGSL: its functions, what it keeps beside them, and the one the lit stage calls. */
import type { Named, Own } from './reader.ts';
import { Statements } from './statement.ts';
import type { Token } from './tokens.ts';
import { kindInWgsl, type Kind } from './words.ts';

/** What the lit stage calls, as it is called: six that are written and five that are read. */
const CALLED = 'surfaceCode';
const TAKES =
  'inout vec3 albedo, inout float roughness, inout float metal, inout vec3 normal, inout float alpha, ' +
  'inout vec3 glow, vec3 position, vec2 uv, vec3 toEye, vec4 values, vec4 more';
const WRITTEN = 6;

interface Given {
  readonly name: string;
  readonly kind: Kind;
  readonly written: boolean;
}

/**
 * Every name of the text's own ends in `_`, so that none is a word WGSL keeps for itself (`target`, `active`, `ref`) and
 * none is a function of the lit stage's.
 */
const called = (name: string): string => (name === CALLED ? name : `${name}_`);

export class Program extends Statements {
  constructor(source: string) {
    super(source);
    this.owns.set('customPicture', [
      { text: 'customPicture', gives: 'vec4', takes: [{ kind: 'vec2', written: false }] },
    ]);
    this.owns.set('customPictureOf', [
      {
        text: 'customPictureOf',
        gives: 'vec4',
        takes: [
          { kind: 'int', written: false },
          { kind: 'vec2', written: false },
          { kind: 'float', written: false },
        ],
      },
    ]);
  }

  whole(): string {
    const out: string[] = [];
    while (this.next.is !== 'end') out.push(this.top());
    const own = this.owns.get(CALLED)?.[0];
    const wants = TAKES.split(', ').map((one) => one.split(' ').at(-2));
    const right = own?.takes.every(
      ({ kind, written }, i) => kind === wants[i] && written === i < WRITTEN,
    );
    if (
      own === undefined ||
      own.takes.length !== wants.length ||
      right !== true ||
      own.gives !== 'void'
    )
      throw new Error(`surfaceFromGlsl: a surface is one function, void ${CALLED}(${TAKES}).`);
    for (const size of this.mods) {
      const kind = kindInWgsl(size === 1 ? 'float' : `vec${size}`);
      out.push(
        `fn surfaceMod${size}(a: ${kind}, b: ${kind}) -> ${kind} { return a - b * floor(a / b); }`,
      );
    }
    return out.filter((one) => one !== '').join('\n');
  }

  // ---------------------------------------------------------------- at the top

  private top(): string {
    if (this.take('precision')) {
      while (!this.has(';') && this.next.is !== 'end') this.at += 1;
      this.need(';');
      return '';
    }
    if (this.take(';')) return '';
    if (this.has('struct') || this.has('uniform') || this.has('layout'))
      this.wrong(
        `${this.next.text} is not translated. Give each thing a variable of its own, and numbers through the model's values.`,
      );
    const constant = this.worded();
    const kind = this.kind(true);
    if (this.peek(1).text === '(') return this.own(kind);
    return this.declared(kind, constant, true);
  }

  private own(gives: Kind): string {
    const token = this.next;
    const name = this.word();
    const given: Given[] = [];
    this.need('(');
    if (this.has('void') && this.peek(1).text === ')') this.at += 1;
    while (!this.take(')')) {
      if (given.length > 0) this.need(',');
      this.worded();
      const written = this.take('inout') || this.take('out');
      this.worded();
      const kind = this.kind();
      /* A name may be left out where it is only announced. */
      given.push({ name: this.next.is === 'word' ? this.word() : '', kind, written });
      if (this.has('[')) this.wrong('an array is not translated.');
    }
    const all = this.owns.get(name) ?? [];
    const alike = (one: Own): boolean =>
      one.takes.length === given.length &&
      one.takes.every(({ kind }, i) => kind === given[i]?.kind);
    let one = all.find(alike);
    if (one === undefined) {
      /* WGSL has one function to a name, and GLSL as many as take something else. */
      const text = all.length === 0 ? called(name) : `${name}_o${all.length}`;
      one = { text, gives, takes: given.map(({ kind, written }) => ({ kind, written })) };
      this.owns.set(name, [...all, one]);
    }
    if (this.take(';')) return '';
    return this.bodied(one, given, token);
  }

  private bodied(own: Own, given: readonly Given[], token: Token): string {
    const named = given.map(({ name, kind, written }): Named => {
      const text = written ? `(*${name}_)` : `${name}_`;
      return {
        name,
        kind,
        text,
        address: written ? `${name}_` : `&${name}_`,
        constant: false,
        written: false,
      };
    });
    this.gives = own.gives;
    this.scopes.push(new Map(named.map((one) => [one.name, one])));
    const body = this.block();
    this.scopes.pop();
    if (own.gives !== 'void' && !body.ends)
      this.wrong(`it can come to its end without a return, and answers a ${own.gives}.`, token);
    /* What it is given cannot be written to in WGSL: it is, in one of its own. */
    const copies = given.flatMap((one, i) =>
      !one.written && named[i]?.written === true
        ? [`var ${one.name}_: ${kindInWgsl(one.kind)} = ${one.name}_given;`]
        : [],
    );
    const takes = given.map((one, i) => {
      const kind = kindInWgsl(one.kind);
      if (one.written) return `${one.name}_: ptr<function, ${kind}>`;
      return `${one.name}_${named[i]?.written === true ? 'given' : ''}: ${kind}`;
    });
    const answers = own.gives === 'void' ? '' : ` -> ${kindInWgsl(own.gives)}`;
    return `fn ${own.text}(${takes.join(', ')})${answers} {\n${[...copies, body.text].join('\n')}\n}`;
  }
}
