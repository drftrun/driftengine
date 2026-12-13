import { existsSync, readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';

import { wordsOf } from './docs.ts';

/**
 * What the installed engine exports: each name's declaration and the comment above it, out of the
 * `.d.ts` files of the packages in the project's own `node_modules`.
 *
 * **Read as text.** A declaration file is one declaration after another, each with its comment, and the
 * compiler would take seconds and a megabyte of dependency to say what is written there. What it gives up
 * is following a type through its aliases: what is shown is what was declared, and the names in it can be
 * asked for in their turn.
 */
export interface Declaration {
  readonly name: string;
  /** The package that exports it, without the scope. */
  readonly from: string;
  readonly kind: string;
  /** The comment above it, without its stars, or empty. */
  readonly doc: string;
  readonly text: string;
  /** Whether a game can import it: a package's barrel names it, under this name. */
  readonly exported: boolean;
}

export interface Member {
  readonly of: Declaration;
  readonly name: string;
  readonly doc: string;
  readonly text: string;
}

const DECLARED =
  /^export (?:default )?(?:declare )?(?:abstract )?(function|class|interface|type|const|enum|let|var) ([\w$]+)/gm;

/** The end of the declaration that starts at `from`: its semicolon, or the brace that closes it. */
export function endOf(text: string, from: number, braced: boolean): number {
  let depth = 0;
  for (let i = from; i < text.length; i++) {
    const two = text.slice(i, i + 2);
    if (two === '/*') i = text.indexOf('*/', i) + 1;
    else if (two === '//') i = text.indexOf('\n', i);
    else if (text[i] === "'" || text[i] === '"' || text[i] === '`') {
      const quote = text[i];
      for (i++; i < text.length && text[i] !== quote; i++) if (text[i] === '\\') i++;
    } else if ('{(['.includes(text[i] as string)) depth++;
    else if ('})]'.includes(text[i] as string)) {
      depth--;
      if (depth === 0 && braced && text[i] === '}') return i + 1;
    } else if (text[i] === ';' && depth === 0) return i + 1;
    if (i < from) return text.length;
  }
  return text.length;
}

/** The comment that ends right before `at`, as prose, or empty. */
export function docBefore(text: string, at: number): string {
  const before = text.slice(0, at).trimEnd();
  if (!before.endsWith('*/')) return '';
  const start = before.lastIndexOf('/**');
  if (start === -1) return '';
  return before
    .slice(start + 3, -2)
    .split('\n')
    .map((line) => line.replace(/^\s*\* ?/, ''))
    .join('\n')
    .trim();
}

/** The names a barrel exports, each with what it was declared as: `export { A as B } from …`. */
export function exportsOf(barrel: string): Map<string, string> {
  const names = new Map<string, string>();
  for (const [, list] of barrel.matchAll(/export (?:type )?\{([^}]*)\}/g)) {
    for (const item of (list as string).split(',')) {
      const found = /^(?:type )?([\w$]+)(?: as ([\w$]+))?$/.exec(item.trim());
      if (found !== null) names.set(found[2] ?? (found[1] as string), found[1] as string);
    }
  }
  for (const [, , name] of barrel.matchAll(DECLARED)) names.set(name as string, name as string);
  return names;
}

function declarationFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return declarationFiles(full);
    return entry.name.endsWith('.d.ts') ? [full] : [];
  });
}

/** A class's, an interface's or an object type's members, each with its comment. Not what is private. */
export function membersOf(declaration: Declaration): Member[] {
  const { text } = declaration;
  const out: Member[] = [];
  let depth = 0;
  for (let i = 0; i < text.length; i++) {
    if (text.startsWith('/*', i)) {
      i = text.indexOf('*/', i) + 1;
      continue;
    }
    if (text[i] === '(' || text[i] === '[') depth++;
    else if (text[i] === ')' || text[i] === ']') depth--;
    if (text[i] !== '{' || depth !== 0) continue;
    const close = endOf(text, i, true);
    let at = i + 1;
    while (at < close - 1) {
      const start = skipBlank(text, at);
      if (start >= close - 1) break;
      const end = Math.min(endOf(text, start, false), close - 1);
      const said = text.slice(start, end).trim();
      const name = /^(?:(?:readonly|static|abstract|protected|get|set) )*([\w$]+)/.exec(said)?.[1];
      if (name !== undefined && !/^(?:private|#)/.test(said)) {
        out.push({ of: declaration, name, doc: docBefore(text, start), text: said });
      }
      at = end;
    }
    i = close - 1;
  }
  return out;
}

/** Past white space and comments: where the next thing is said. */
function skipBlank(text: string, from: number): number {
  let at = from;
  for (;;) {
    while (/\s/.test(text[at] ?? 'x')) at++;
    if (text.startsWith('/*', at)) at = text.indexOf('*/', at) + 2;
    else if (text.startsWith('//', at)) at = text.indexOf('\n', at) + 1;
    else return at;
  }
}

/**
 * What a game calls a class whose instances it never names: `createRenderer` answers a `RendererApi`,
 * which is declared as everything public about the WebGL2 renderer, and its methods are read there.
 */
const HELD_AS: Readonly<Record<string, string>> = { WebGL2Renderer: 'RendererApi' };
export const heldAs = (name: string): string => HELD_AS[name] ?? name;

export class Api {
  readonly declarations: Declaration[] = [];
  /** Packages installed with no declarations to read, which is a checkout nobody has built. */
  readonly unbuilt: string[] = [];

  constructor(packages: readonly { readonly name: string; readonly dir: string }[]) {
    for (const { name: from, dir } of packages) {
      const dist = path.join(dir, 'dist');
      const barrelFile = path.join(dist, 'index.d.ts');
      if (!existsSync(barrelFile)) {
        this.unbuilt.push(from);
        continue;
      }
      const barrel = exportsOf(readFileSync(barrelFile, 'utf8'));
      const named = new Map<string, string[]>();
      for (const [shown, own] of barrel) named.set(own, [...(named.get(own) ?? []), shown]);
      for (const file of declarationFiles(dist)) {
        const text = readFileSync(file, 'utf8');
        const seen = new Set<string>();
        for (const match of text.matchAll(DECLARED)) {
          const [, kind, own] = match as unknown as [string, string, string];
          if (seen.has(own)) continue;
          seen.add(own);
          const braced = kind === 'class' || kind === 'interface' || kind === 'enum';
          let end = endOf(text, match.index, braced);
          /* Every way a function may be called, one after another. */
          while (kind === 'function') {
            const next = skipBlank(text, end);
            if (
              !new RegExp(`^export declare function ${own}\\b`).test(text.slice(next, next + 200))
            )
              break;
            end = endOf(text, next, false);
          }
          const doc = docBefore(text, match.index);
          const said = text.slice(match.index, end).replace(/^export (?:declare )?/, '');
          const names = named.get(own) ?? [own];
          for (const name of names) {
            this.declarations.push({ name, from, kind, doc, text: said, exported: named.has(own) });
          }
        }
      }
    }
  }

  /** What is declared under exactly this name, what a game can import first. */
  named(name: string): Declaration[] {
    return this.declarations
      .filter((each) => each.name === name)
      .sort((a, b) => Number(b.exported) - Number(a.exported));
  }

  /** The members a type has from the class it is declared as the public half of, by name. */
  behind(name: string): string[] {
    const [type] = this.named(name);
    const own = Object.keys(HELD_AS).find((each) => HELD_AS[each] === name);
    if (type === undefined || own === undefined) return [];
    const said = new Set(membersOf(type).map((member) => member.name));
    const all = this.named(own).flatMap((each) => membersOf(each).map((member) => member.name));
    return [...new Set(all)].filter((each) => !said.has(each) && each !== 'constructor');
  }

  /** The members called `name` of `owner`, or of anything where it is null, importable owners first. */
  members(name: string, owner: string | null): Member[] {
    return this.declarations
      .filter((each) =>
        owner === null ? /class|interface|type/.test(each.kind) : each.name === owner,
      )
      .filter((each) => each.text.includes(name))
      .flatMap((each) => membersOf(each).filter((member) => member.name === name))
      .sort(
        (a, b) =>
          Number(b.of.exported) - Number(a.of.exported) ||
          Number(b.doc !== '') - Number(a.doc !== ''),
      );
  }

  /**
   * What a game can reach that has something of `query` in its name, the nearest first: what a package
   * exports, and the methods of those classes and interfaces that are made of methods.
   */
  like(query: string, limit: number): Near[] {
    const asked = new Set(wordsOf(query));
    const whole = query.toLowerCase().replace(/[^a-z0-9]/g, '');
    const best = new Map<string, Near & { readonly score: number }>();
    const offer = (name: string, near: Near): void => {
      const words = new Set(wordsOf(name));
      const shared = [...words].filter((word) => asked.has(word)).length;
      const within = name.toLowerCase().includes(whole) ? 0.5 : 0;
      const score = shared / (asked.size + words.size - shared) + within;
      const had = best.get(name);
      if (score > 0 && (had === undefined || (near.doc !== '' && had.doc === ''))) {
        best.set(name, { ...near, score });
      }
    };
    for (const each of this.declarations) {
      if (!each.exported) continue;
      offer(each.name, { name: each.name, what: each.kind, from: each.from, doc: each.doc });
      if (each.kind !== 'class' && each.kind !== 'interface') continue;
      for (const { name, text, doc } of membersOf(each)) {
        if (!/^[\w$]+(?:<[^(]*>)?\(/.test(text) || name === 'constructor') continue;
        offer(name, { name: `${heldAs(each.name)}.${name}`, what: 'method', from: each.from, doc });
      }
    }
    return [...best.values()]
      .sort((a, b) => b.score - a.score || a.name.length - b.name.length)
      .slice(0, limit);
  }
}

export interface Near {
  readonly name: string;
  readonly what: string;
  readonly from: string;
  readonly doc: string;
}

/** A declaration as it is shown: whole where it is short, and otherwise its members without their docs. */
export function shown(declaration: Declaration, most = 7000): string {
  if (declaration.text.length <= most) return declaration.text;
  const members = membersOf(declaration);
  const head = declaration.text.slice(0, declaration.text.indexOf('{') + 1);
  const brief = members.map(({ text }) =>
    text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s+/g, ' '),
  );
  const list = brief.map((each) => `  ${each}`).join('\n');
  const body =
    list.length <= most * 2
      ? list
      : `  ${[...new Set(members.map(({ name }) => name))].join(', ')}`;
  return `${head}\n${body}\n}\n\n(${members.length} members, without their comments: look one up as ${declaration.name}.${members[0]?.name ?? 'member'})`;
}
