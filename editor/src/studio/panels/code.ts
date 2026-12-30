/**
 * The code editor: the project's scripts, and any of its files as the text they are on disk.
 *
 * A script is compiled a moment after it is typed, by the compiler that ships, and what it says is drawn under the
 * words it is about. A scene or the game itself opens as JSON; what is typed there is taken once it can be read.
 */
import { autocompletion } from '@codemirror/autocomplete';
import { redo, redoDepth, selectAll, toggleComment, undo, undoDepth } from '@codemirror/commands';
import { setDiagnostics } from '@codemirror/lint';
import type { Diagnostic } from '@codemirror/lint';
import { openSearchPanel } from '@codemirror/search';
import { Compartment, EditorState } from '@codemirror/state';
import { EditorView, hoverTooltip, keymap } from '@codemirror/view';
import { fromFiles, isShader, toFiles } from '@driftengine/game';
import type { Session } from '../session.ts';
import { keysSaid } from '../commands.ts';
import { copyEntry, pasteWords } from '../ui/context.ts';
import { mark } from '../ui/icons.ts';
import { isOurs } from './fileTree.ts';
import { h } from '../ui/dom.ts';
import { askName, tell } from '../ui/popover.ts';
import type { MenuEntry } from '../ui/popover.ts';
import { applyText } from '../code/text.ts';
import { become, writing } from '../code/base.ts';
import { typeScript } from '../code/typescript.ts';
import { glsl } from '../shading/glsl.ts';
import { completions, driftScript, json, languageFacts } from './language.ts';
import type { ProjectNames } from './language.ts';
import { tagsIn } from './fieldControl.ts';

export interface CodeEditor {
  readonly element: HTMLElement;
  readonly path: string;
  /** A line, counted from 1, or a place in letters. */
  goTo(place: number | { readonly from: number }): void;
  /** What the right button offers over the code. */
  menu(): MenuEntry[];
  /** Of a script that is seen as nodes: whether it is just now, so that a game that is started is played beside them and not in their place. */
  isDrawn?(): boolean;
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
  session.project.scripts[path] ??
  session.project.code[path] ??
  session.project.shaders[path] ??
  toFiles(session.project).get(path) ??
  '';

/** Whether the project still has that file. */
export const isThere = (session: Session, path: string): boolean =>
  path.startsWith('scripts/')
    ? session.project.scripts[path] !== undefined
    : path.startsWith('code/')
      ? session.project.code[path] !== undefined
      : path.startsWith('shaders/')
        ? session.project.shaders[path] !== undefined
        : session.project.assets[path] !== undefined || toFiles(session.project).has(path);

/** What an editor asks of the studio around it. */
export interface CodeCalls {
  /** Open a file of the project, at a place in it. */
  readonly open: (path: string, at?: { readonly from: number }) => void;
}

export function codeEditor(session: Session, path: string, calls: CodeCalls): CodeEditor {
  const script = path.endsWith('.drs');
  /* Both are kept as they are typed, where a scene is taken once it can be read. */
  const shader = isShader(path);
  const own = path.startsWith('code/') || shader;
  const typed = own && !shader && /\.(ts|js)$/.test(path);
  const part = script ? 'scripts' : shader ? 'shaders' : 'code';
  const language = new Compartment();
  const still = new Compartment();
  const element = h('div', { class: 'code' });
  let mine = false;
  let waiting: ReturnType<typeof setTimeout> | undefined;

  const marks = (): Diagnostic[] => {
    const { doc } = view.state;
    const { length } = doc;
    if (shader)
      return session.shaders.problems
        .filter((one) => one.path === path)
        .map((one) => {
          /* A compiler says which line and no more, so it is the words of that line. */
          const line = doc.line(Math.max(1, Math.min(doc.lines, one.line)));
          const from = line.from + (/^\s*/.exec(line.text)?.[0].length ?? 0);
          return {
            from: Math.min(from, line.to),
            to: line.to,
            severity: 'error',
            message: one.message,
            source: one.by === 'webgpu' ? 'WebGPU' : one.by === 'webgl2' ? 'WebGL2' : undefined,
          };
        });
    return (script ? session.scripts.diagnostics : session.codeProblems)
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
    /* What is open of a file somebody deleted must not bring it back. */
    if (!isThere(session, path) || session.locked) return;
    const text = view.state.doc.toString();
    if (script || own) {
      if (text === session.project[part][path]) return;
      mine = true;
      session.change({
        label: `Edit ${path.replace(/^(scripts|code|shaders)\//, '')}`,
        edits: [{ set: [part, path], to: text }],
        merge: `${part}/${path}`,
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
        ...writing(script ? '    ' : '  '),
        still.of(EditorState.readOnly.of(session.locked)),
        language.of(shader ? glsl : script || (own && !path.endsWith('.json')) ? [] : json),
        keymap.of(
          typed
            ? [
                { key: 'F12', run: () => (void goToDefinition(), true) },
                { key: 'F2', run: () => (void renameHere(), true) },
                { key: 'Shift-Alt-f', run: () => (void tidy(), true) },
              ]
            : [],
        ),
        EditorView.updateListener.of((update) => {
          if (!update.docChanged || mine) return;
          clearTimeout(waiting);
          waiting = setTimeout(take, script || own ? 180 : 700);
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

  /** The compiler is told what is here now, with the other files as the project has them. */
  const current = (): Promise<unknown> =>
    session.coder.update({ ...session.project.code, [path]: view.state.doc.toString() });

  const goToDefinition = async (at = view.state.selection.main.head): Promise<void> => {
    await current();
    const place = await session.coder.definition(path, at);
    if (place === null)
      tell('It is not made in this game’s own files. Rest on it to read about it.');
    else calls.open(place.path, { from: place.from });
  };

  const renameHere = async (): Promise<void> => {
    if (session.locked) return;
    const at = view.state.selection.main.head;
    await current();
    const places = await session.coder.uses(path, at);
    const [first] = places ?? [];
    if (places === null || first === undefined) {
      tell('Only a name this game’s own code made can be changed.');
      return;
    }
    const was = textOf(session, first.path).slice(first.from, first.to);
    const said = await askName('Rename it everywhere', 'Name', was, 'Rename');
    if (said === null || said === was) return;
    if (!/^[A-Za-z_$][\w$]*$/.test(said)) {
      tell('A name is letters, digits and _, and begins with a letter.', 'bad');
      return;
    }
    take();
    const files = new Set(places.map((one) => one.path));
    session.change({
      label: `Rename ${was} to ${said}`,
      edits: [...files].map((file) => ({
        set: ['code', file],
        to: applyText(
          textOf(session, file),
          places.filter((one) => one.path === file).map((one) => ({ ...one, insert: said })),
        ),
      })),
    });
  };

  const tidy = async (): Promise<void> => {
    if (session.locked) return;
    await current();
    const edits = await session.coder.format(path);
    if (edits.length > 0)
      view.dispatch({ changes: edits.map(({ from, to, insert }) => ({ from, to, insert })) });
  };

  if (typed) {
    view.dispatch({
      effects: language.reconfigure(typeScript({ path, coder: session.coder, current })),
    });
    view.dispatch(setDiagnostics(view.state, marks()));
  }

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
    session.on('locked', (locked) => {
      view.dispatch({ effects: still.reconfigure(EditorState.readOnly.of(locked)) });
    }),
    session.on('scripts', () => script && view.dispatch(setDiagnostics(view.state, marks()))),
    session.on('code', () => own && !shader && view.dispatch(setDiagnostics(view.state, marks()))),
    session.on('shaders', () => shader && view.dispatch(setDiagnostics(view.state, marks()))),
    session.on('change', () => {
      if (mine || (view.hasFocus && !script && !own)) return;
      const text = textOf(session, path);
      const now = view.state.doc.toString();
      if (text === now) return;
      mine = true;
      become(view, text);
      mine = false;
    }),
  ];

  /* Read by many and written by hand by few: whoever opens one is told whose it is. */
  if (isOurs(path))
    element.prepend(
      h(
        'p',
        { class: 'ours-said' },
        mark(14),
        h(
          'span',
          null,
          'The studio keeps this file and writes it from what you do in the view. What you change here is taken as soon as it can be read.',
        ),
      ),
    );

  return {
    element,
    path,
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
      const write = (words: string): void => {
        if (session.locked) return;
        view.dispatch(view.state.replaceSelection(words));
        view.focus();
      };
      const run = (command: (view: EditorView) => boolean) => (): void => {
        view.focus();
        command(view);
      };
      const chosen = view.state.sliceDoc(from, to);
      const copied = copyEntry('Copy', () => chosen);
      return [
        {
          label: 'Cut',
          icon: 'cut',
          keys: keysSaid('Mod X'),
          disabled: from === to || session.locked,
          act: () => (copied.act(), write('')),
        },
        { ...copied, keys: keysSaid('Mod C'), disabled: from === to },
        {
          label: 'Paste',
          icon: 'paste',
          keys: keysSaid('Mod V'),
          disabled: session.locked,
          act: () => void pasteWords(write),
        },
        'line',
        {
          label: 'Undo',
          icon: 'undo',
          keys: keysSaid('Mod Z'),
          disabled: undoDepth(view.state) === 0,
          act: run(undo),
        },
        {
          label: 'Redo',
          icon: 'redo',
          keys: keysSaid('Mod Shift Z'),
          disabled: redoDepth(view.state) === 0,
          act: run(redo),
        },
        'line',
        {
          label: 'Find and replace',
          icon: 'search',
          keys: keysSaid('Mod F'),
          act: run(openSearchPanel),
        },
        ...(typed
          ? ([
              {
                label: 'Go to where it is made',
                icon: 'link',
                keys: keysSaid('F12'),
                act: () => void goToDefinition(),
              },
              {
                label: 'Rename it everywhere…',
                icon: 'text',
                keys: keysSaid('F2'),
                act: () => void renameHere(),
              },
              {
                label: 'Tidy the file',
                icon: 'code',
                keys: keysSaid('Shift Alt F'),
                act: () => void tidy(),
              },
            ] satisfies MenuEntry[])
          : []),
        ...(script || typed
          ? [
              {
                label: 'Comment these lines',
                icon: 'code',
                keys: keysSaid('Mod /'),
                act: run(toggleComment),
              } satisfies MenuEntry,
            ]
          : []),
        { label: 'Select all', icon: 'select', keys: keysSaid('Mod A'), act: run(selectAll) },
      ];
    },
    dispose: () => {
      clearTimeout(waiting);
      take();
      for (const drop of drops) drop();
      view.destroy();
    },
  };
}
