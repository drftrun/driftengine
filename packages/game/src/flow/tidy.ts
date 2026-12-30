/**
 * What a script says before it begins, kept true to what it does: the functions it imports, the components of the game it declares, and what each system reads and writes.
 *
 * Somebody who writes says these, and the compiler holds them to it. Somebody who draws would be told of a line they never saw, so a change made by drawing brings them along. What was there and is still
 * needed stays word for word, and what no change of this touched is left alone, a name that was imported and never used among it.
 */
import type { Module } from 'driftscript/compiler';
import { throughOf } from './pins.ts';
import type { Parse } from './read.ts';
import type { Callable } from './types.ts';

export interface TidyOptions {
  readonly parse: Parse;
  readonly calls: readonly Callable[];
  /** The components a game gives (`from host`), each with its fields. */
  readonly host: Readonly<Record<string, Readonly<Record<string, string>>>>;
}

type Node = { readonly kind?: string; readonly [key: string]: unknown };
type System = Extract<Module['decls'][number], { readonly kind: 'system' }>;

/** Every part of a tree, parents before what is in them. */
function* parts(of: unknown): Generator<Node> {
  if (Array.isArray(of)) {
    for (const one of of) yield* parts(one);
    return;
  }
  if (of === null || typeof of !== 'object') return;
  const node = of as Node;
  if (typeof node.kind === 'string') yield node;
  for (const [key, value] of Object.entries(node)) if (key !== 'span') yield* parts(value);
}

/** The functions a script calls through a module: `drift/game` with `pressed` and `send`. */
function calledIn(module: Module, calls: readonly Callable[]): Map<string, Set<string>> {
  const through = new Map(calls.map((one) => [`${throughOf(one.module)}.${one.name}`, one]));
  const found = new Map<string, Set<string>>();
  for (const node of parts(module.decls)) {
    const target = node['target'] as Node | undefined;
    if (node.kind !== 'member' || target?.kind !== 'ident') continue;
    const call = through.get(`${String(target['name'])}.${String(node['name'])}`);
    if (call === undefined) continue;
    const names = found.get(call.module) ?? new Set<string>();
    found.set(call.module, names.add(call.name));
  }
  return found;
}

/** Which components a system reaches on whom it goes through, and which of them it writes. */
function reachedIn(system: System): {
  readonly all: Set<string>;
  readonly written: Set<string>;
  readonly by: Map<string, Set<string>>;
} {
  const bindings = new Set<string>();
  for (const node of parts(system.body))
    if (node.kind === 'forQuery') bindings.add(String(node['binding']));
  const [all, written] = [new Set<string>(), new Set<string>()];
  const by = new Map<string, Set<string>>();
  const component = (node: Node | undefined): string | null => {
    const thing = node?.['target'] as Node | undefined;
    if (node?.kind !== 'member' || thing?.kind !== 'ident' || !bindings.has(String(thing['name'])))
      return null;
    by.set(
      String(thing['name']),
      (by.get(String(thing['name'])) ?? new Set()).add(String(node['name'])),
    );
    return String(node['name']);
  };
  for (const node of parts(system.body)) {
    const name = component(node);
    if (name !== null) all.add(name);
    /* Whoever is asked for by a component is read by it, used or not. */
    if (node.kind === 'forQuery')
      for (const one of (
        node['query'] as { readonly required: readonly { readonly name?: string }[] }
      ).required)
        if (one.name !== undefined) all.add(one.name);
    if (node.kind !== 'assign' && node.kind !== 'compoundAssign') continue;
    const set = component((node['target'] as Node)['target'] as Node | undefined);
    if (set !== null) written.add(set);
  }
  return { all, written, by };
}

interface Change {
  readonly start: number;
  readonly end: number;
  readonly text: string;
}
const lineFrom = (source: string, at: number): number => source.lastIndexOf('\n', at - 1) + 1;
/** The line a place is in, with the one that ends it. */
const lineOf = (source: string, at: number): Change => {
  const end = source.indexOf('\n', at);
  return { start: lineFrom(source, at), end: end < 0 ? source.length : end + 1, text: '' };
};

/** `source` with its heads as `body` needs them, where `before` is the script as it was before the change. */
export function tidied(source: string, before: string, options: TidyOptions): string {
  const read = options.parse(source);
  if (read.diagnostics.some(({ severity }) => severity === 'error')) return source;
  const { module } = read;
  const old = options.parse(before).module;
  const changes: Change[] = [];

  const [called, calledBefore] = [calledIn(module, options.calls), calledIn(old, options.calls)];
  for (const [name, needed] of called) {
    const has = module.imports.find((one) => one.module === name && one.alias === undefined);
    if (has === undefined) {
      const last = module.imports.at(-1);
      const at = last === undefined ? 0 : last.span.end;
      const text = `import { ${[...needed].sort().join(', ')} } from "${name}"`;
      changes.push({ start: at, end: at, text: last === undefined ? `${text}\n\n` : `\n${text}` });
      continue;
    }
    const gone = [...(calledBefore.get(name) ?? [])].filter((one) => !needed.has(one));
    const names = [
      ...new Set([...has.names.filter((one) => !gone.includes(one)), ...needed]),
    ].sort();
    if (names.join() !== [...has.names].sort().join())
      changes.push({
        start: has.span.start,
        end: has.span.end,
        text: `import { ${names.join(', ')} } from "${name}"`,
      });
  }
  for (const [name, was] of calledBefore) {
    const has = module.imports.find((one) => one.module === name && one.alias === undefined);
    if (has === undefined || called.has(name)) continue;
    const names = has.names.filter((one) => !was.has(one));
    if (names.length === 0) changes.push(lineOf(source, has.span.start));
    else if (names.length < has.names.length)
      changes.push({
        start: has.span.start,
        end: has.span.end,
        text: `import { ${names.join(', ')} } from "${name}"`,
      });
  }

  const declared = new Set(
    module.decls.flatMap((one) => (one.kind === 'component' ? [one.name] : [])),
  );
  const wanted = new Set<string>();
  for (const system of module.decls) {
    if (system.kind !== 'system') continue;
    const { all, written, by } = reachedIn(system);
    const twin = old.decls.find(
      (one): one is System => one.kind === 'system' && one.name === system.name,
    );
    const past = twin === undefined ? new Set<string>() : reachedIn(twin).all;
    for (const name of all) wanted.add(name);
    /* Who is gone through has what is asked of them. */
    for (const node of parts(system.body)) {
      if (node.kind !== 'forQuery') continue;
      const query = node['query'] as {
        readonly required: readonly {
          readonly name?: string;
          readonly span: { readonly end: number };
        }[];
        readonly with: readonly { readonly name?: string }[];
      };
      const lacks = [...(by.get(String(node['binding'])) ?? [])].filter(
        (name) => !query.required.some((one) => one.name === name),
      );
      const last = query.required.at(-1);
      if (lacks.length > 0 && last !== undefined)
        changes.push({
          start: last.span.end,
          end: last.span.end,
          text: lacks.map((one) => `, ${one}`).join(''),
        });
    }
    const add: string[] = [];
    for (const name of all) {
      const isWritten = written.has(name);
      const says = isWritten ? 'writes' : 'reads';
      const [reads, writes] = [
        system.reads.find((one) => one.name === name),
        system.writes.find((one) => one.name === name),
      ];
      if (writes !== undefined && isWritten) continue;
      if (!isWritten && (reads !== undefined || writes !== undefined)) continue;
      if (reads !== undefined && alone(source, reads.span))
        changes.push(lineOf(source, reads.span.start));
      add.push(`${says} ${name}`);
    }
    for (const list of [system.reads, system.writes])
      for (const one of list)
        if (past.has(one.name) && !all.has(one.name) && alone(source, one.span))
          changes.push(lineOf(source, one.span.start));
    if (add.length > 0) {
      const open = source.indexOf('{', system.span.start) + 1;
      changes.push({ start: open, end: open, text: add.map((one) => `\n    ${one}`).join('') });
    }
  }
  const missing = [...wanted].filter(
    (name) => !declared.has(name) && options.host[name] !== undefined,
  );
  if (missing.length > 0) {
    const last = module.imports.at(-1);
    const first = module.decls[0];
    const at = last?.span.end ?? first?.span.start ?? 0;
    const text = missing
      .map(
        (name) =>
          `component ${name} from host {\n${Object.entries(
            options.host[name] as Record<string, string>,
          )
            .map(([field, type]) => `    ${field}: ${type}`)
            .join('\n')}\n}`,
      )
      .join('\n\n');
    changes.push({ start: at, end: at, text: last === undefined ? `${text}\n\n` : `\n\n${text}` });
  }
  return changed(source, changes);
}

/** Whether a name in a system's head has its line to itself: `reads Keeper`, and not one of `reads Keeper, Lamp`. */
function alone(source: string, at: { readonly start: number; readonly end: number }): boolean {
  const line = lineOf(source, at.start);
  return /^\s*(reads|writes)\s+\w+\s*$/.test(source.slice(line.start, line.end));
}

/** All of the changes made at once, each where it was in the text before any of them. */
export function changed(source: string, changes: readonly Change[]): string {
  let out = source;
  /* From the last on, and of two at one place the later one first, so that they come out in the order they were said. */
  for (const { start, end, text } of changes
    .map((one, k) => ({ ...one, k }))
    .sort((a, b) => b.start - a.start || b.k - a.k))
    out = out.slice(0, start) + text + out.slice(end);
  return out;
}
