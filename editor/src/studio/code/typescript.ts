/** TypeScript for the code editor: its colours, and what the compiler says about what is being written. */
import { autocompletion } from '@codemirror/autocomplete';
import type { Completion, CompletionContext, CompletionResult } from '@codemirror/autocomplete';
import { javascript } from '@codemirror/lang-javascript';
import { StateEffect, StateField } from '@codemirror/state';
import type { EditorState, Extension } from '@codemirror/state';
import { EditorView, ViewPlugin, hoverTooltip, showTooltip } from '@codemirror/view';
import type { Tooltip, ViewUpdate } from '@codemirror/view';
import { h } from '../ui/dom.ts';
import type { CodeAsks } from './compiler.ts';
import type { Said } from './service.ts';

/** The compiler's word for what something is, as the editor's picture of it. */
const KINDS: Readonly<Record<string, string>> = {
  method: 'method',
  function: 'function',
  'local function': 'function',
  property: 'property',
  getter: 'property',
  setter: 'property',
  const: 'constant',
  let: 'variable',
  var: 'variable',
  parameter: 'variable',
  class: 'class',
  interface: 'interface',
  type: 'type',
  enum: 'enum',
  'enum member': 'constant',
  keyword: 'keyword',
  module: 'namespace',
  alias: 'namespace',
};

export interface CodeContext {
  readonly path: string;
  readonly coder: CodeAsks;
  /** The compiler is given what is in the editor now, and not what was there when it was last asked. */
  readonly current: () => Promise<unknown>;
}

/** As much of a comment as is read in passing: its first paragraphs, each as one, and not why it was decided so. */
function inShort(doc: string): string[] {
  const parts = doc
    .split(/\n{2,}/)
    .map((part) =>
      part
        .replace(/\*\*|`/g, '')
        .replace(/\s*\n\s*/g, ' ')
        .trim(),
    )
    .filter((part) => part !== '');
  let left = 480;
  return parts.filter((part, i) => {
    const fits = i === 0 || part.length <= left;
    left = fits ? left - part.length : 0;
    return fits;
  });
}

const helpFor = ({ signature, doc }: Said): HTMLElement =>
  h(
    'div',
    { class: 'code-help' },
    h('code', null, signature.replace(/^\(alias\) /, '').replace(/\n(export|import) .*$/, '')),
    ...inShort(doc).map((part) => h('p', null, part)),
  );

function suggestions({ path, coder, current }: CodeContext) {
  return async (context: CompletionContext): Promise<CompletionResult | null> => {
    const word = context.matchBefore(/[\w$]*$/);
    const before = context.state.sliceDoc(Math.max(0, context.pos - 1), context.pos);
    const asked = context.explicit || (word !== null && word.to > word.from);
    if (!asked && !/[.'"/]/.test(before)) return null;
    await current();
    if (context.aborted) return null;
    const { pos } = context;
    const found = await coder.complete(path, pos);
    if (context.aborted || found.length === 0) return null;
    return {
      from: word?.from ?? pos,
      validFor: /^[\w$]*$/,
      options: found.map((one): Completion => {
        const { label, source } = one;
        return {
          label,
          type: KINDS[one.kind] ?? 'text',
          ...(source === undefined ? {} : { detail: source }),
          boost: -Number.parseInt(one.sort, 10) || 0,
          info: async () => {
            const about = await coder.about(path, pos, label, source);
            return about === null ? null : helpFor(about);
          },
          apply: (view, _, from, to) => {
            const insert = one.insert ?? label;
            view.dispatch({
              changes: { from, to, insert },
              selection: { anchor: from + insert.length },
            });
            /* Its import goes in above once it is known, and whatever was typed since has moved with the text. */
            if (source !== undefined) void bringImport(view, pos, label, source);
          },
        };
      }),
    };
  };

  async function bringImport(
    view: EditorView,
    pos: number,
    label: string,
    source: string,
  ): Promise<void> {
    const edits = (await coder.about(path, pos, label, source))?.edits ?? [];
    if (edits.some((one) => one.to > view.state.doc.length)) return;
    view.dispatch({ changes: edits.map(({ from, to, insert }) => ({ from, to, insert })) });
  }
}

const setCalling = StateEffect.define<Tooltip | null>();
const calling = StateField.define<Tooltip | null>({
  create: () => null,
  update: (now, change) => {
    for (const one of change.effects) if (one.is(setCalling)) return one.value;
    return now === null || !change.docChanged
      ? now
      : { ...now, pos: change.changes.mapPos(now.pos) };
  },
  provide: (field) => showTooltip.from(field),
});

/** Whether the caret is somewhere after an opening bracket of its line, near enough to ask. */
const inCall = (state: EditorState): boolean => {
  const { head } = state.selection.main;
  const line = state.doc.lineAt(head);
  const text = line.text.slice(0, head - line.from);
  return (text.match(/\(/g)?.length ?? 0) > (text.match(/\)/g)?.length ?? 0);
};

/** While a call is written, what it takes and which of it is next. */
const callHelp = ({ path, coder, current }: CodeContext): Extension => [
  calling,
  ViewPlugin.define((view) => {
    let turn = 0;
    const clear = (): void => {
      if (view.state.field(calling) !== null)
        queueMicrotask(() => view.dispatch({ effects: setCalling.of(null) }));
    };
    return {
      update: (update: ViewUpdate) => {
        if (!update.docChanged && !update.selectionSet) return;
        const mine = (turn += 1);
        if (!view.hasFocus || !inCall(update.state)) {
          clear();
          return;
        }
        setTimeout(() => {
          if (mine !== turn) return;
          const at = view.state.selection.main.head;
          void current()
            .then(() => coder.calling(path, at))
            .then((said) => {
              if (mine !== turn) return;
              if (said === null) {
                clear();
                return;
              }
              const create = (): { dom: HTMLElement } => ({
                dom: h(
                  'div',
                  { class: 'code-help is-call' },
                  h('code', null, ...marked(said.signature, said.next)),
                  ...inShort(said.doc)
                    .slice(0, 1)
                    .map((part) => h('p', null, part)),
                ),
              });
              view.dispatch({ effects: setCalling.of({ pos: at, above: true, create }) });
            })
            .catch(() => undefined);
        }, 120);
      },
      destroy: () => {
        turn += 1;
      },
    };
  }),
];

/** The whole of a call with the value that is being written made to stand out. */
function marked(signature: string, next: string): (string | HTMLElement)[] {
  const at = next === '' ? -1 : signature.indexOf(next);
  return at < 0
    ? [signature]
    : [signature.slice(0, at), h('strong', null, next), signature.slice(at + next.length)];
}

export const typeScript = (context: CodeContext): Extension => [
  javascript({ typescript: true }),
  autocompletion({ override: [suggestions(context)] }),
  callHelp(context),
  hoverTooltip(async (view, at) => {
    await context.current();
    const said = await context.coder.hover(context.path, at);
    if (said === null || said.to > view.state.doc.length) return null;
    return { pos: said.from, end: said.to, above: true, create: () => ({ dom: helpFor(said) }) };
  }),
];
