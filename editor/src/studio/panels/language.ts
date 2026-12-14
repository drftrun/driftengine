/**
 * DriftScript and JSON for the code editor: their colours, what can come next, and what a name means.
 *
 * The words come from the compiler's own list and the functions from the engine's own description of itself, so a
 * function added to the engine completes here the day it lands.
 */
import { StreamLanguage, indentService } from '@codemirror/language';
import type { StreamParser } from '@codemirror/language';
import type { Completion, CompletionContext, CompletionResult } from '@codemirror/autocomplete';
import type { EditorView } from '@codemirror/view';
import { tags } from '@lezer/highlight';
import { GAME_MODULES, HOST_COMPONENTS } from '@driftengine/game';

interface Capability {
  readonly module: string;
  readonly name: string;
  readonly signature: string;
  readonly doc: string;
}

/** What the compiler knows, fetched with it: somebody who writes no scripts never downloads either. */
export interface LanguageFacts {
  readonly keywords: ReadonlySet<string>;
  readonly types: ReadonlySet<string>;
  readonly functions: readonly Capability[];
}

/* Apart, so that no tool reading this file takes a line of somebody's script for an import of ours. */
const FROM = 'from';
const IMPORTING = new RegExp(`^import .*${FROM} "([^"]*)$`);

let facts: Promise<LanguageFacts> | undefined;

export function languageFacts(): Promise<LanguageFacts> {
  facts ??= Promise.all([import('driftscript/compiler'), import('@driftengine/script')]).then(
    ([{ KEYWORDS, PRIMITIVES }, { engineRegistry }]) => {
      return {
        keywords: new Set<string>(KEYWORDS),
        types: new Set<string>([...PRIMITIVES, 'String', 'Entity']),
        functions: engineRegistry()
          .all()
          .filter((one) => GAME_MODULES.includes(one.module) || one.module.startsWith('std/')),
      };
    },
  );
  return facts;
}

export function driftScript(known: LanguageFacts): StreamLanguage<{ comment: boolean }> {
  const parser: StreamParser<{ comment: boolean }> = {
    name: 'driftscript',
    startState: () => ({ comment: false }),
    token(stream, state) {
      if (state.comment) {
        if (stream.skipTo('*/')) {
          stream.match('*/');
          state.comment = false;
        } else stream.skipToEnd();
        return 'comment';
      }
      if (stream.eatSpace()) return null;
      if (stream.match('//')) {
        stream.skipToEnd();
        return 'comment';
      }
      if (stream.match('/*')) {
        state.comment = true;
        return 'comment';
      }
      if (stream.match(/^"(?:[^"\\]|\\.)*"?/)) return 'string';
      if (stream.match(/^@[a-z_]\w*/i)) return 'meta';
      if (stream.match(/^\d[\d_]*(?:\.\d+)?[a-z%]*/i)) return 'number';
      if (stream.match(/^[A-Za-z_]\w*/)) {
        const word = stream.current();
        if (known.types.has(word)) return 'typeName';
        if (known.keywords.has(word)) return 'keyword';
        if (stream.peek() === '(') return 'functionName';
        return /^[A-Z]/.test(word) ? 'className' : 'variableName';
      }
      stream.next();
      return 'operator';
    },
    languageData: {
      commentTokens: { line: '//', block: { open: '/*', close: '*/' } },
      closeBrackets: { brackets: ['(', '[', '{', '"'] },
      indentOnInput: /^\s*\}$/,
    },
    tokenTable: { functionName: tags.function(tags.variableName) },
  };
  return StreamLanguage.define(parser);
}

/** A new line starts where the one above did, and further in after a bracket. */
export const indentation = indentService.of((context, at) => {
  const { doc } = context.state;
  const line = doc.lineAt(at);
  const above = context.lineAt(at, -1).text;
  const after = line.text.slice(at - line.from);
  const before = /^\s*/.exec(above)?.[0].length ?? 0;
  return Math.max(
    0,
    before +
      (/[{(]\s*$/.test(above) ? context.unit : 0) -
      (/^\s*[})]/.test(after) ? context.unit : 0),
  );
});

export const json = StreamLanguage.define({
  name: 'json',
  token(stream) {
    if (stream.eatSpace()) return null;
    if (stream.match(/^"(?:[^"\\]|\\.)*"?/))
      return /^\s*:/.test(stream.string.slice(stream.pos)) ? 'propertyName' : 'string';
    if (stream.match(/^-?\d+(?:\.\d+)?(?:e[+-]?\d+)?/i)) return 'number';
    if (stream.match(/^(?:true|false|null)\b/)) return 'keyword';
    stream.next();
    return 'punctuation';
  },
  languageData: { closeBrackets: { brackets: ['[', '{', '"'] } },
});

/** Names the project has that a script may say in quotes. */
export interface ProjectNames {
  readonly ids: readonly string[];
  readonly tags: readonly string[];
  readonly variables: readonly string[];
  readonly actions: readonly string[];
  readonly prefabs: readonly string[];
  readonly components: readonly string[];
}

const HOSTS: Readonly<Record<string, string>> = Object.fromEntries(
  Object.entries(HOST_COMPONENTS).map(([name, fields]) => [
    name,
    `component ${name} from host {\n${Object.entries(fields as Record<string, unknown>)
      .map(([field, type]) => `    ${field}: ${typeof type === 'string' ? type : 'f32'}`)
      .join('\n')}\n}\n`,
  ]),
);

/** Write a function's name where it was asked for, and bring it in at the top of the file where it is not yet. */
function useFunction(
  view: EditorView,
  one: Capability,
  said: string,
  from: number,
  to: number,
): void {
  const text = view.state.doc.toString();
  const line = new RegExp(`^import \\{([^}]*)\\} ${FROM} "${one.module}"`, 'm').exec(text);
  const names = (line?.[1] ?? '').split(',').map((name) => name.trim());
  const changes: { from: number; to?: number; insert: string }[] = [{ from, to, insert: said }];
  if (line === null)
    changes.unshift({ from: 0, insert: `import { ${one.name} } ${FROM} "${one.module}"\n` });
  else if (!names.includes(one.name))
    changes.unshift({
      from: line.index + 'import {'.length,
      insert: ` ${one.name},`,
    });
  const moved = (changes[0]?.insert.length ?? 0) * (changes.length - 1);
  view.dispatch({ changes, selection: { anchor: from + moved + said.length } });
}

export function completions(
  known: LanguageFacts,
  names: () => ProjectNames,
): (context: CompletionContext) => CompletionResult | null {
  const modules = [...new Set(known.functions.map((one) => one.module))];
  const option = (one: Capability, said = one.name): Completion => ({
    apply: (view, _completion, from, to) => useFunction(view, one, said, from, to),
    label: said,
    type: 'function',
    detail: one.signature.replace(/^fn/, ''),
    info: `${one.doc}\n\n${one.module}`,
  });
  return (context) => {
    const line = context.state.doc.lineAt(context.pos);
    const before = line.text.slice(0, context.pos - line.from);
    const from = IMPORTING.exec(before);
    if (from !== null)
      return {
        from: context.pos - (from[1] as string).length,
        options: modules.map((label) => ({ label, type: 'namespace' })),
      };
    const said = /"([^"]*)$/.exec(before);
    if (said !== null && (before.match(/"/g)?.length ?? 0) % 2 === 1) {
      const all = names();
      const group = (labels: readonly string[], detail: string): Completion[] =>
        labels.map((label) => ({ label, detail, type: 'text' }));
      const call = /(\w+)\([^()]*"[^"]*$/.exec(before)?.[1] ?? '';
      const wanted = ['first', 'count', 'has', 'addTag', 'dropTag', 'touching'].includes(call)
        ? group(all.tags, 'tag')
        : ['number', 'setNumber', 'word', 'setWord'].includes(call)
          ? group(all.variables, 'variable')
          : ['pressed', 'held', 'stickX', 'stickY'].includes(call)
            ? group(all.actions, 'input')
            : call === 'make'
              ? group(all.prefabs, 'prefab')
              : call === 'find'
                ? group(all.ids, 'thing')
                : [
                    ...group(all.ids, 'thing'),
                    ...group(all.tags, 'tag'),
                    ...group(all.variables, 'variable'),
                  ];
      return { from: context.pos - (said[1] as string).length, options: wanted };
    }
    const dotted = /\b([a-z]\w*)\.(\w*)$/.exec(before);
    if (dotted !== null) {
      const inside = known.functions.filter((one) => one.module.endsWith(`/${dotted[1]}`));
      if (inside.length > 0)
        return {
          from: context.pos - (dotted[2] as string).length,
          options: inside.map((one) => option(one)),
        };
    }
    const word = context.matchBefore(/\w+/);
    if (word === null && !context.explicit) return null;
    return {
      from: word?.from ?? context.pos,
      options: [
        ...[...known.keywords].map((label): Completion => ({
          label,
          type: known.types.has(label) ? 'type' : 'keyword',
        })),
        ...names().components.map((label): Completion => ({ label, type: 'class' })),
        ...Object.entries(HOSTS).map(([label, apply]): Completion => ({
          label: `component ${label} from host`,
          apply,
          type: 'class',
          detail: 'what the game holds',
          boost: -1,
        })),
        ...known.functions
          .filter((one) => one.module === 'drift/game')
          .map((one) => option(one, `game.${one.name}`)),
      ],
    };
  };
}
