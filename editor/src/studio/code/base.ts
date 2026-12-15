/**
 * What every code editor of the studio is made of, whatever is written in it.
 *
 * **A number can be dragged**: hold Alt over one and move sideways, and it is another number, as it is in the inspector.
 */
import { closeBrackets, closeBracketsKeymap, completionKeymap } from '@codemirror/autocomplete';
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
import { lintGutter } from '@codemirror/lint';
import { highlightSelectionMatches, searchKeymap } from '@codemirror/search';
import { EditorState } from '@codemirror/state';
import type { Extension } from '@codemirror/state';
import {
  EditorView,
  drawSelection,
  highlightActiveLine,
  highlightActiveLineGutter,
  keymap,
  lineNumbers,
} from '@codemirror/view';
import { tags } from '@lezer/highlight';
import { indentation } from '../panels/language.ts';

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

const NUMBER = /-?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?/gi;

/** The number of a line that is at a place in it, or null. Digits of a name or of a colour are none. */
export function numberAt(
  line: string,
  at: number,
): { readonly from: number; readonly to: number; readonly text: string } | null {
  for (const found of line.matchAll(NUMBER)) {
    const [from, to] = [found.index, found.index + found[0].length];
    if (at < from || at > to) continue;
    const before = line[from - 1] ?? '';
    const minus =
      found[0].startsWith('-') && /[\w)\]]/.test(line.slice(0, from).trimEnd().slice(-1));
    if (/[\w#$.]/.test(before) || /[\w$]/.test(line[to] ?? '')) return null;
    /* `a - 1` takes one from a, and `-1` by itself is a number below nothing. */
    return minus ? { from: from + 1, to, text: found[0].slice(1) } : { from, to, text: found[0] };
  }
  return null;
}

/** A number some steps of a drag on, written with as many places as it had, and one more where it had few. */
export function dragged(text: string, steps: number): string {
  const places = text.split(/e/i)[0]?.split('.')[1]?.length ?? 0;
  const size = Math.abs(Number(text));
  /* A hundredth of what it is, and never finer than it was written. */
  const step = Math.max(10 ** -places, size < 1 ? 0 : 10 ** Math.floor(Math.log10(size) - 1));
  return (Math.round((Number(text) + steps * step) / 10 ** -places) * 10 ** -places).toFixed(
    places,
  );
}

/** `done` is called as a drag ends, for an editor that keeps a file only when it is told to. */
const dragNumbers = (done?: () => void): Extension =>
  EditorView.domEventHandlers({
    pointerdown: (event, view) => {
      if (!event.altKey || event.button !== 0) return false;
      const at = view.posAtCoords({ x: event.clientX, y: event.clientY });
      if (at === null) return false;
      const line = view.state.doc.lineAt(at);
      const found = numberAt(line.text, at - line.from);
      if (found === null) return false;
      event.preventDefault();
      const from = line.from + found.from;
      let length = found.text.length;
      const move = (next: PointerEvent): void => {
        const steps = Math.round((next.clientX - event.clientX) / (next.shiftKey ? 1 : 6));
        const insert = dragged(found.text, steps);
        view.dispatch({ changes: { from, to: from + length, insert } });
        length = insert.length;
      };
      const end = (): void => {
        window.removeEventListener('pointermove', move);
        document.documentElement.classList.remove('is-dragging-number');
        done?.();
      };
      document.documentElement.classList.add('is-dragging-number');
      window.addEventListener('pointermove', move);
      window.addEventListener('pointerup', end, { once: true });
      window.addEventListener('pointercancel', end, { once: true });
      return true;
    },
  });

/** Everything but the language: the keys, the colours, the gutters and the marks. */
/** What the editor's own bars say, in the words of the rest of the Studio. */
const WORDS = EditorState.phrases.of({
  Find: 'Find',
  Replace: 'Replace with',
  next: 'Next',
  previous: 'Previous',
  all: 'Select all',
  'match case': 'Match case',
  regexp: 'Pattern',
  'by word': 'Whole words',
  replace: 'Replace',
  'replace all': 'Replace all',
  close: 'Close',
  'Go to line': 'Go to line',
  go: 'Go',
});

export const writing = (unit: string, dragDone?: () => void): Extension[] => [
  lineNumbers(),
  foldGutter(),
  lintGutter(),
  highlightActiveLine(),
  highlightActiveLineGutter(),
  drawSelection(),
  history(),
  indentOnInput(),
  indentation,
  indentUnit.of(unit),
  bracketMatching(),
  closeBrackets(),
  highlightSelectionMatches(),
  syntaxHighlighting(COLOURS),
  THEME,
  WORDS,
  dragNumbers(dragDone),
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
];

/** Make what is in an editor another text, and change only the middle that differs: the caret and the scroll stay. */
export function become(view: EditorView, text: string): void {
  const now = view.state.doc.toString();
  if (text === now) return;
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
}
