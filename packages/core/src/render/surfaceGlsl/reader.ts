/** Where a text has been read to, what its names stand for, and what an expression of it is once it is said in WGSL. */
import { refuse, tokensOf, type Token } from './tokens.ts';
import type { Kind } from './words.ts';

/** Something with a name: a variable, a constant, or what a function is given. */
export interface Named {
  readonly name: string;
  readonly kind: Kind;
  /** What stands for it in WGSL: its name, or what its pointer points at. */
  readonly text: string;
  /** What is handed to a function that writes it: its address. Null where it has none to give. */
  readonly address: string | null;
  readonly constant: boolean;
  /** Whether anything writes it, which what a function is given in WGSL does not allow. */
  written: boolean;
}

/** A function of the text's own. `out` and `inout` are one thing here: a pointer. */
export interface Own {
  readonly text: string;
  readonly gives: Kind;
  readonly takes: readonly { readonly kind: Kind; readonly written: boolean }[];
}

/** An expression in WGSL. `level` is how tightly it holds: 3 a name or a call, 2 a product, 1 a sum. */
export interface Said {
  readonly text: string;
  readonly kind: Kind;
  readonly level: number;
  /** Where it can be written to: what holds it, and the letters of it where it is a part of a vector. */
  readonly place?: { readonly named: Named; readonly text: string; readonly letters: string };
}

export const said = (text: string, kind: Kind): Said => ({ text, kind, level: 3 });
/** It again where something that holds as tightly as `level` stands next to it. */
export const held = (one: Said, level: number): string =>
  one.level >= level ? one.text : `(${one.text})`;

export class Reader {
  protected readonly tokens: readonly Token[];
  protected at = 0;
  protected readonly scopes: Map<string, Named>[] = [new Map()];

  protected readonly source: string;

  constructor(source: string) {
    this.source = source;
    this.tokens = tokensOf(source);
  }

  protected get next(): Token {
    return this.tokens[this.at] as Token;
  }

  protected peek(by: number): Token {
    return this.tokens[Math.min(this.at + by, this.tokens.length - 1)] as Token;
  }

  protected wrong(what: string, token = this.next): never {
    return refuse(this.source, token.line, what);
  }

  protected has(text: string): boolean {
    return this.next.text === text && this.next.is !== 'end';
  }

  protected take(text: string): boolean {
    if (!this.has(text)) return false;
    this.at += 1;
    return true;
  }

  protected need(text: string): void {
    if (!this.take(text)) this.wrong(`there is ${this.next.text} where ${text} should be.`);
  }

  protected word(): string {
    const { is, text } = this.next;
    if (is !== 'word') this.wrong(`there is ${text} where a name should be.`);
    this.at += 1;
    return text;
  }

  protected find(name: string): Named {
    for (let i = this.scopes.length - 1; i >= 0; i -= 1) {
      const found = this.scopes[i]?.get(name);
      if (found !== undefined) return found;
    }
    return this.wrong(
      `nothing here is called ${name}. A surface has what surfaceCode is given, customPicture, and what it declares itself.`,
    );
  }
}
