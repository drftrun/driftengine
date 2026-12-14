/**
 * The code editor: the project's scripts, and any of its files as the text they are on disk.
 *
 * A script is compiled a moment after it is typed, by the compiler that ships, and what it says is drawn under the
 * words it is about. A scene or the game itself opens as JSON; what is typed there is taken once it can be read.
 */
import {
  autocompletion,
  closeBrackets,
  closeBracketsKeymap,
  completionKeymap,
} from '@codemirror/autocomplete';
import {
  defaultKeymap,
  history,
  historyKeymap,
  indentWithTab,
  toggleComment,
} from '@codemirror/commands';
import {
  HighlightStyle,
  bracketMatching,
  foldGutter,
  foldKeymap,
  indentOnInput,
  indentUnit,
  syntaxHighlighting,
} from '@codemirror/language';
import { lintGutter, setDiagnostics } from '@codemirror/lint';
import type { Diagnostic } from '@codemirror/lint';
import { highlightSelectionMatches, searchKeymap } from '@codemirror/search';
import { Compartment, EditorState } from '@codemirror/state';
import {
  EditorView,
  drawSelection,
  highlightActiveLine,
  highlightActiveLineGutter,
  hoverTooltip,
  keymap,
  lineNumbers,
} from '@codemirror/view';
import { tags } from '@lezer/highlight';
import { fromFiles, toFiles } from '@driftengine/game';
import type { Session } from '../session.ts';
import { h } from '../ui/dom.ts';
import { completions, driftScript, indentation, json, languageFacts } from './language.ts';
import type { ProjectNames } from './language.ts';
import { tagsIn } from './fieldControl.ts';

const COLOURS = HighlightStyle.define([
  { tag: tags.comment, color: 'var(--code-comment)', fontStyle: 'italic' },
  { tag: tags.keyword, color: 'var(--code-keyword)' },
  { tag: [tags.typeName, tags.className], color: 'var(--code-type)' },
  { tag: tags.function(tags.variableName), color: 'var(--code-call)' },
  { tag: tags.string, color: 'var(--code-string)' },
  { tag: tags.number, color: 'var(--code-number)' },
  { tag: tags.propertyName, color: 'var(--code-call)' },
  { tag: tags.meta, color: 'var(--code-keyword)' },
  { tag: [tags.operator, tags.punctuation], color: 'var(--dim)' },
]);

const THEME = EditorView.theme({
  '&': { height: '100%', fontSize: '13px', backgroundColor: 'transparent', color: 'var(--ink)' },
  '.cm-scroller': { fontFamily: 'var(--mono)', lineHeight: '1.6' },
  '.cm-gutters': { backgroundColor: 'transparent', color: 'var(--faint)', border: 'none' },
  '.cm-activeLine, .cm-activeLineGutter': { backgroundColor: 'var(--hover)' },
  '&.cm-focused': { outline: 'none' },
  '&.cm-focused .cm-selectionBackground, .cm-selectionBackground': {
    backgroundColor: 'var(--selection) !important',
  },
  '.cm-cursor': { borderLeftColor: 'var(--accent)' },
  '.cm-tooltip': {
    backgroundColor: 'var(--raised)',
    border: '1px solid var(--rule)',
    borderRadius: '6px',
    color: 'var(--ink)',
    boxShadow: 'var(--lift)',
  },
  '.cm-tooltip-autocomplete ul li[aria-selected]': {
    backgroundColor: 'var(--fill)',
    color: 'var(--on-fill)',
  },
  '.cm-completionInfo': {
    maxWidth: '360px',
    whiteSpace: 'pre-wrap',
    fontFamily: 'var(--sans)',
    padding: '8px 10px',
  },
  '.cm-panels': {
    backgroundColor: 'var(--surface)',
    color: 'var(--ink)',
    borderColor: 'var(--rule)',
  },
  '.cm-matchingBracket': { backgroundColor: 'var(--selection)', outline: 'none' },
  '.cm-foldPlaceholder': { backgroundColor: 'var(--hover)', border: 'none', color: 'var(--dim)' },
});

export interface CodeEditor {
  readonly element: HTMLElement;
  readonly path: string;
  goTo(line: number): void;
  dispose(): void;
}

function namesOf(session: Session): ProjectNames {
  const { project } = session;
  return {
    ids: [
      ...new Set(Object.values(project.scenes).flatMap((scene) => Object.keys(scene.entities))),
    ],
    tags: tagsIn(session),
    variables: Object.keys(project.game.variables),
    actions: Object.keys(project.game.input),
    prefabs: Object.keys(project.prefabs),
    components: session.scripts.components.map((one) => one.name),
  };
}

const textOf = (session: Session, path: string): string =>
  session.project.scripts[path] ?? toFiles(session.project).get(path) ?? '';

export function codeEditor(session: Session, path: string): CodeEditor {
  const script = path.endsWith('.drs');
  const language = new Compartment();
  const element = h('div', { class: 'code' });
  let mine = false;
  let waiting: ReturnType<typeof setTimeout> | undefined;

  const marks = (): Diagnostic[] => {
    const length = view.state.doc.length;
    return session.scripts.diagnostics
      .filter((one) => one.path === path)
      .map((one) => ({
        from: Math.min(one.from, length),
        to: Math.min(Math.max(one.to, one.from), length),
        severity: one.severity,
        message: one.message,
        source: one.code,
      }));
  };

  /** Take what was typed, or say what is in the way. */
  const take = (): void => {
    const text = view.state.doc.toString();
    if (script) {
      if (text === session.project.scripts[path]) return;
      mine = true;
      session.change({
        label: `Edit ${path.replace('scripts/', '')}`,
        edits: [{ set: ['scripts', path], to: text }],
        merge: `script/${path}`,
      });
      mine = false;
      return;
    }
    const files = toFiles(session.project);
    if (files.get(path) === text) return;
    files.set(path, text);
    const assets = Object.keys(session.project.assets);
    const read = fromFiles(
      [...files.keys(), ...assets],
      (one) => files.get(one),
      (one) => session.project.assets[one]?.size ?? 0,
    );
    const problems = read.problems.filter((one) => one.path === path || one.path.startsWith(path));
    view.dispatch(
      setDiagnostics(
        view.state,
        problems.map((one) => ({
          from: 0,
          to: Math.min(1, view.state.doc.length),
          severity: 'error',
          message: one.message,
        })),
      ),
    );
    if (problems.length > 0) return;
    mine = true;
    void session.adopt(read.project, new Map());
    mine = false;
  };

  const view: EditorView = new EditorView({
    parent: element,
    state: EditorState.create({
      doc: textOf(session, path),
      extensions: [
        lineNumbers(),
        foldGutter(),
        lintGutter(),
        highlightActiveLine(),
        highlightActiveLineGutter(),
        drawSelection(),
        history(),
        indentOnInput(),
        indentation,
        indentUnit.of(script ? '    ' : '  '),
        bracketMatching(),
        closeBrackets(),
        highlightSelectionMatches(),
        syntaxHighlighting(COLOURS),
        THEME,
        language.of(script ? [] : json),
        keymap.of([
          indentWithTab,
          { key: 'Mod-/', run: toggleComment },
          ...closeBracketsKeymap,
          ...defaultKeymap,
          ...searchKeymap,
          ...historyKeymap,
          ...foldKeymap,
          ...completionKeymap,
        ]),
        EditorView.updateListener.of((update) => {
          if (!update.docChanged || mine) return;
          clearTimeout(waiting);
          waiting = setTimeout(take, script ? 180 : 700);
        }),
        EditorView.domEventHandlers({
          blur: () => {
            clearTimeout(waiting);
            take();
            session.doc.seal();
          },
        }),
        EditorView.contentAttributes.of({ 'aria-label': path }),
      ],
    }),
  });

  if (script)
    void languageFacts().then((known) => {
      view.dispatch({
        effects: language.reconfigure([
          driftScript(known),
          autocompletion({ override: [completions(known, () => namesOf(session))] }),
          hoverTooltip((editor, at) => {
            const word = editor.state.wordAt(at);
            if (word === null) return null;
            const name = editor.state.sliceDoc(word.from, word.to);
            const found = known.functions.filter((one) => one.name === name);
            const one = found.find((each) => each.module === 'drift/game') ?? found[0];
            if (one === undefined) return null;
            return {
              pos: word.from,
              end: word.to,
              above: true,
              create: () => ({
                dom: h(
                  'div',
                  { class: 'code-help' },
                  h('code', null, `${one.name}${one.signature.replace(/^fn/, '')}`),
                  h('p', null, one.doc),
                  h('small', null, one.module),
                ),
              }),
            };
          }),
        ]),
      });
      view.dispatch(setDiagnostics(view.state, marks()));
    });

  const drops = [
    session.on('scripts', () => script && view.dispatch(setDiagnostics(view.state, marks()))),
    session.on('change', () => {
      if (mine || (view.hasFocus && !script)) return;
      const text = textOf(session, path);
      const now = view.state.doc.toString();
      if (text === now) return;
      mine = true;
      /* Change only the middle that differs, so the caret and the scroll stay where they are. */
      let from = 0;
      while (from < text.length && from < now.length && text[from] === now[from]) from += 1;
      let end = 0;
      while (
        end < text.length - from &&
        end < now.length - from &&
        text[text.length - 1 - end] === now[now.length - 1 - end]
      )
        end += 1;
      view.dispatch({
        changes: { from, to: now.length - end, insert: text.slice(from, text.length - end) },
      });
      mine = false;
    }),
  ];

  return {
    element,
    path,
    goTo: (line) => {
      const at = view.state.doc.line(Math.max(1, Math.min(line, view.state.doc.lines)));
      view.dispatch({
        selection: { anchor: at.from },
        effects: EditorView.scrollIntoView(at.from, { y: 'center' }),
      });
      view.focus();
    },
    dispose: () => {
      clearTimeout(waiting);
      take();
      for (const drop of drops) drop();
      view.destroy();
    },
  };
}
