/**
 * One open file of a project that is a program, as what it is: words to write in, a picture, a sound, or a fact about it.
 *
 * Words are kept when they are saved and not as they are typed, since a development server starts the game again at every
 * file that is written.
 */
import { showsAsItIs, viewable } from '../ui/preview.ts';
import { setDiagnostics } from '@codemirror/lint';
import { Compartment, EditorState } from '@codemirror/state';
import { EditorView, keymap } from '@codemirror/view';
import type { CodeProblem } from '@driftengine/game';
import { become, writing } from '../code/base.ts';
import type { CodeAsks } from '../code/compiler.ts';
import { applyText } from '../code/text.ts';
import { typeScript } from '../code/typescript.ts';
import { copyEntry, pasteWords } from '../ui/context.ts';
import { fill, h } from '../ui/dom.ts';
import { askName, tell } from '../ui/popover.ts';
import type { MenuEntry } from '../ui/popover.ts';
import { driftScript, json, languageFacts } from '../panels/language.ts';
import { sizeSaid } from '../panels/files.ts';
import { WORDS } from './files.ts';
import type { Files } from './files.ts';

/** What the project around a document has and does. */
export interface Around {
  readonly files: Files;
  readonly coder: CodeAsks;
  /** The text of a file as it is open here, or as it is in the folder. */
  text(path: string): Promise<string | null>;
  /** The compiler is told what is in the editor now. */
  current(path: string, text: string): Promise<unknown>;
  problems(path: string): readonly CodeProblem[];
  open(path: string, at?: { readonly from: number }): void;
  /** Write files, and have everything that shows them follow. */
  save(files: ReadonlyMap<string, string>): Promise<void>;
  /** Whether there is something in this one that the folder does not have. */
  changed(path: string, yes: boolean): void;
}

export interface Document {
  readonly path: string;
  readonly element: HTMLElement;
  readonly unsaved: boolean;
  /** What is written in it, or null for a file that is no words. */
  readonly text: string | null;
  save(): Promise<void>;
  /** Somebody else wrote the file: show what it is now, unless something here would be lost. */
  follow(): Promise<void>;
  mark(): void;
  goTo(place: number | { readonly from: number }): void;
  menu(): MenuEntry[];
  dispose(): void;
}

const CODE = /\.[cm]?[jt]sx?$/;

export async function openDocument(path: string, around: Around): Promise<Document> {
  const file = await around.files.file(path);
  if (file === null) throw new Error(`${path} could not be read.`);
  return WORDS.test(path) && file.size < 4 * 1024 * 1024
    ? words(path, await file.text(), around)
    : shown(path, around);
}

/** A file that is no words: looked at, listened to, or only told of. */
function shown(path: string, around: Around): Document {
  const element = h('div', { class: 'look-at' });
  let url = '';
  const draw = async (): Promise<void> => {
    const file = await around.files.file(path);
    if (file === null)
      return fill(element, h('p', { class: 'empty' }, 'It is not there any more.'));
    URL.revokeObjectURL(url);
    url = URL.createObjectURL(
      showsAsItIs(path) ? file : await viewable(path, file, 4096).catch(() => file),
    );
    const about = h('p', { class: 'empty' }, `${path}, ${sizeSaid(file.size)}`);
    if (/\.(png|jpe?g|webp|gif|avif|bmp|ico|tga|dds|exr|ktx2)$/i.test(path)) {
      const image = h('img', { attrs: { src: url, alt: path } });
      image.addEventListener('load', () => {
        about.textContent = `${image.naturalWidth} × ${image.naturalHeight}, ${sizeSaid(file.size)}`;
      });
      fill(element, image, about);
    } else if (/\.(mp3|ogg|opus|wav|m4a|flac)$/i.test(path))
      fill(element, h('audio', { attrs: { src: url, controls: true } }), about);
    else if (/\.(mp4|webm)$/i.test(path))
      fill(element, h('video', { attrs: { src: url, controls: true } }), about);
    else if (/\.(woff2?|ttf|otf)$/i.test(path)) {
      const face = new FontFace('looked-at', `url(${url})`);
      void face.load().then((made) => document.fonts.add(made));
      fill(element, h('p', { class: 'look-font' }, 'Hamburgefonstiv 0123456789'), about);
    } else fill(element, h('p', null, 'This is nothing a page can show.'), about);
  };
  void draw();
  return {
    path,
    element,
    unsaved: false,
    text: null,
    save: () => Promise.resolve(),
    follow: draw,
    mark: () => undefined,
    goTo: () => undefined,
    menu: () => [],
    dispose: () => URL.revokeObjectURL(url),
  };
}

function words(path: string, first: string, around: Around): Document {
  let kept = first;
  const typed = CODE.test(path);
  const element = h('div', { class: 'code' });
  const language = new Compartment();
  const now = (): string => view.state.doc.toString();
  const unsaved = (): boolean => now() !== kept;
  let waiting: ReturnType<typeof setTimeout> | undefined;

  const save = async (): Promise<void> => {
    const text = now();
    const was = kept;
    if (text === was) return;
    /* Before it is written, so that the file that is then found to be newer is known to be this one. */
    kept = text;
    try {
      await around.save(new Map([[path, text]]));
    } catch (error) {
      kept = was;
      throw error;
    }
    around.changed(path, unsaved());
  };
  const keep = (): void =>
    void save().catch((error: unknown) =>
      tell(
        `${path} was not saved: ${error instanceof Error ? error.message : String(error)}`,
        'bad',
      ),
    );
  const current = (): Promise<unknown> => around.current(path, now());

  const goToDefinition = async (at = view.state.selection.main.head): Promise<void> => {
    await current();
    const place = await around.coder.definition(path, at);
    if (place === null) tell('It is not made in this project. Rest on it to read about it.');
    else around.open(place.path, { from: place.from });
  };
  const renameHere = async (): Promise<void> => {
    await current();
    const places = await around.coder.uses(path, view.state.selection.main.head);
    const [one] = places ?? [];
    if (places === null || one === undefined) {
      tell('Only a name this project made can be changed.');
      return;
    }
    const was = ((await around.text(one.path)) ?? '').slice(one.from, one.to);
    const said = await askName('Rename it everywhere', 'Name', was, 'Rename and save');
    if (said === null || said === was) return;
    if (!/^[A-Za-z_$][\w$]*$/.test(said)) {
      tell('A name is letters, digits and _, and begins with a letter.', 'bad');
      return;
    }
    const files = new Map<string, string>();
    for (const file of new Set(places.map((each) => each.path)))
      files.set(
        file,
        applyText(
          (await around.text(file)) ?? '',
          places.filter((each) => each.path === file).map((each) => ({ ...each, insert: said })),
        ),
      );
    await around.save(files);
    tell(`${was} is ${said} in ${files.size === 1 ? 'one file' : `${files.size} files`}.`, 'good');
  };

  const view: EditorView = new EditorView({
    parent: element,
    state: EditorState.create({
      doc: first,
      extensions: [
        ...writing(
          /^\t/m.test(first)
            ? '\t'
            : /^ {4}\S/m.test(first) && !/^ {2}\S/m.test(first)
              ? '    '
              : '  ',
          keep,
        ),
        language.of([]),
        keymap.of([
          { key: 'Mod-s', run: () => (keep(), true), preventDefault: true },
          ...(typed
            ? [
                { key: 'F12', run: () => (void goToDefinition(), true) },
                { key: 'F2', run: () => (void renameHere(), true) },
              ]
            : []),
        ]),
        EditorView.updateListener.of((update) => {
          if (!update.docChanged) return;
          around.changed(path, unsaved());
          if (!typed) return;
          clearTimeout(waiting);
          waiting = setTimeout(() => void current(), 250);
        }),
        EditorView.domEventHandlers({
          mousedown: (event, editor) => {
            if (!typed || !(event.ctrlKey || event.metaKey)) return false;
            const at = editor.posAtCoords({ x: event.clientX, y: event.clientY });
            if (at === null) return false;
            event.preventDefault();
            void goToDefinition(at);
            return true;
          },
        }),
        EditorView.contentAttributes.of({ 'aria-label': path }),
      ],
    }),
  });
  const speak = (extension: Parameters<Compartment['reconfigure']>[0]): void =>
    view.dispatch({ effects: language.reconfigure(extension) });
  if (typed) speak(typeScript({ path, coder: around.coder, current }));
  else if (path.endsWith('.json')) speak(json);
  else if (path.endsWith('.drs')) void languageFacts().then((known) => speak(driftScript(known)));

  const mark = (): void => {
    const { length } = view.state.doc;
    view.dispatch(
      setDiagnostics(
        view.state,
        around.problems(path).map((one) => ({
          from: Math.min(one.from, length),
          to: Math.min(Math.max(one.to, one.from), length),
          severity: one.severity,
          message: one.message,
          source: one.code,
        })),
      ),
    );
  };
  mark();

  return {
    path,
    element,
    get unsaved() {
      return unsaved();
    },
    get text() {
      return now();
    },
    save,
    follow: async () => {
      const text = await around.files.text(path);
      if (text === null || text === kept) return;
      if (unsaved()) {
        tell(
          `${path} was changed in the folder as well. What is here stays until you save it or close it.`,
        );
        return;
      }
      kept = text;
      become(view, text);
      around.changed(path, false);
    },
    mark,
    goTo: (place) => {
      const { doc } = view.state;
      const at =
        typeof place === 'number'
          ? doc.line(Math.max(1, Math.min(place, doc.lines))).from
          : Math.min(place.from, doc.length);
      view.dispatch({
        selection: { anchor: at },
        effects: EditorView.scrollIntoView(at, { y: 'center' }),
      });
      view.focus();
    },
    menu: () => {
      const { from, to } = view.state.selection.main;
      const chosen = view.state.sliceDoc(from, to);
      return [
        { label: 'Save', icon: 'check', disabled: !unsaved(), act: keep },
        'line',
        { ...copyEntry('Copy', () => chosen), disabled: from === to },
        {
          label: 'Paste',
          icon: 'paste',
          act: () =>
            void pasteWords((text) => {
              view.dispatch(view.state.replaceSelection(text));
              view.focus();
            }),
        },
        ...(typed
          ? ([
              'line',
              { label: 'Go to where it is made', icon: 'link', act: () => void goToDefinition() },
              { label: 'Rename it everywhere…', icon: 'text', act: () => void renameHere() },
            ] satisfies MenuEntry[])
          : []),
      ];
    },
    dispose: () => {
      clearTimeout(waiting);
      view.destroy();
    },
  };
}
