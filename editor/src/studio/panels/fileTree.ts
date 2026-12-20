/** Every file of the project as it is on disk, beside the scene: open one, and whatever else can be done to it. */
import { mainOf, touches } from '@driftengine/game';
import type { ProjectData } from '@driftengine/game';
import type { Session } from '../session.ts';
import { LIB, LIST, librariesIn } from '../code/library.ts';
import { giveMenu } from '../ui/context.ts';
import { fill, h, soon } from '../ui/dom.ts';
import { icon, mark } from '../ui/icons.ts';
import type { IconName } from '../ui/icons.ts';
import type { MenuEntry } from '../ui/popover.ts';
import { fileMenu, libraryMenu, openFile } from './fileMenus.ts';
import type { FileCalls } from './fileMenus.ts';
import { openLibraries } from './libraries.ts';

/** What something dragged from here is, for the view and for whoever else takes files. */
const FILE_DRAG = 'application/x-drift-file';

export interface FileTreeCalls extends FileCalls {
  /** Everything that can be added, for the sign in the corner and the right button on nothing. */
  readonly entries: () => MenuEntry[];
  readonly add: (from: Element) => void;
  /** The file that is open in the middle, or null where that is the scene. */
  readonly current: () => string | null;
}

export interface FileTree {
  readonly element: HTMLElement;
  redraw(): void;
}

/** A file in the tree. A library is one, under its own name. */
interface Leaf {
  readonly path: string;
  readonly name: string;
  readonly face: IconName;
  /** What somebody called it, where its file is called something else. */
  readonly called?: string;
  readonly library?: string;
  readonly drag?: string;
}

/**
 * A file that the studio writes itself, from what is done in the view and beside it. It can be read and changed by hand like
 * any other, and it is another kind of thing than what somebody writes or brings: it is shown so.
 */
export const isOurs = (path: string): boolean =>
  path === 'game.json' ||
  path.startsWith(LIB) ||
  /^(scenes|prefabs|timelines|moves|screens|materials)(\/|$)/.test(path);

const OURS_SAID = 'The studio keeps this file, and writes it from what you do in the view';

const FACE: Readonly<Record<string, IconName>> = {
  scenes: 'layers',
  prefabs: 'boxes',
  timelines: 'animation',
  moves: 'zap',
  screens: 'monitor',
  materials: 'palette',
  scripts: 'script',
  code: 'braces',
  shaders: 'shader',
};
const KIND: Readonly<Record<string, IconName>> = {
  model: 'model',
  image: 'image',
  sound: 'music',
  font: 'text',
  light: 'light',
  capture: 'mountain',
};

/** The files of a project, in the order of the folders. Their names alone: nothing is written out to find them. */
export function filesIn(project: ProjectData): Leaf[] {
  const leaves: Leaf[] = [{ path: 'game.json', name: 'game.json', face: 'settings' }];
  for (const part of ['scenes', 'prefabs', 'timelines', 'moves', 'screens', 'materials'] as const)
    for (const [id, one] of Object.entries(project[part]))
      leaves.push({
        path: `${part}/${id}.json`,
        name: `${id}.json`,
        face: FACE[part] as IconName,
        ...(one.name.toLowerCase() === id ? {} : { called: one.name }),
        ...(part === 'prefabs' ? { drag: `prefab:${id}` } : {}),
      });
  /* A library is one thing however many files it is. One that was put there by hand is in no list, and is its files. */
  const libraries = Object.entries(librariesIn(project.code));
  const listed = libraries.map(([name]) => `${LIB}${name}/`);
  for (const path of [project.scripts, project.code, project.shaders].flatMap(
    Object.keys,
  ) as string[])
    if (!path.startsWith(LIB) || (path !== LIST && !listed.some((one) => path.startsWith(one))))
      leaves.push({
        path,
        name: path.slice(path.lastIndexOf('/') + 1),
        face: FACE[path.slice(0, path.indexOf('/'))] as IconName,
      });
  for (const [name, one] of libraries)
    leaves.push({ path: `${LIB}${name}`, name, face: 'boxes', called: one.version, library: name });
  for (const [path, one] of Object.entries(project.assets))
    leaves.push({
      path,
      name: path.slice(path.lastIndexOf('/') + 1),
      face: KIND[one.kind] ?? 'file',
      drag: path,
    });
  return leaves;
}

const folderOf = (leaf: Leaf): string =>
  leaf.library === undefined
    ? leaf.path.slice(0, Math.max(0, leaf.path.lastIndexOf('/')))
    : 'code/lib';
/** As the project is put together, and whatever is in them by name. */
const ORDER = [
  'scenes',
  'prefabs',
  'timelines',
  'moves',
  'screens',
  'materials',
  'scripts',
  'code',
  'shaders',
  'assets',
];

export function fileTree(session: Session, calls: FileTreeCalls): FileTree {
  const list = h('div', {
    class: 'tree',
    role: 'tree',
    tabindex: 0,
    attrs: { 'aria-label': 'Files of the project' },
  });
  const find = h('input', {
    class: 'find',
    attrs: { type: 'search', placeholder: 'Find a file', 'aria-label': 'Find a file' },
    on: { input: () => draw() },
  });
  const closed = new Set<string>(['code/lib']);
  /** The row the keys are about. */
  let at: string | null = null;
  let rows: { readonly key: string; readonly leaf: Leaf | null; readonly row: HTMLElement }[] = [];

  const open = (leaf: Leaf): void => {
    if (leaf.library === undefined) openFile(session, leaf.path, calls);
    else void openLibraries(session);
  };
  const menuFor = (leaf: Leaf): MenuEntry[] =>
    leaf.library === undefined
      ? fileMenu(session, leaf.path, calls)
      : libraryMenu(session, leaf.library);
  const turn = (folder: string): void => {
    if (!closed.delete(folder)) closed.add(folder);
    draw();
  };

  const wrongIn = (): Set<string> =>
    new Set(
      [
        ...session.scripts.diagnostics.filter((one) => one.severity === 'error'),
        ...session.codeProblems.filter((one) => one.severity === 'error'),
        ...session.shaders.problems,
      ].map((one) => one.path),
    );

  const rowOf = (leaf: Leaf, depth: number, wrong: boolean, open_: boolean): HTMLElement => {
    const { project } = session;
    const starts =
      leaf.path === `scenes/${project.game.start}.json` || leaf.path === mainOf(project.code);
    const ours = isOurs(leaf.path);
    const row = h(
      'div',
      {
        class: `tree-row${open_ ? ' is-on' : ''}${wrong ? ' is-bad' : ''}${ours ? ' is-ours' : ''}`,
        role: 'treeitem',
        style: `--depth:${depth}`,
        title: ours ? `${leaf.path}\n${OURS_SAID}` : leaf.path,
        attrs: {
          draggable: leaf.drag === undefined ? undefined : 'true',
          'aria-selected': String(open_),
          'aria-level': depth + 1,
        },
        on: {
          click: () => {
            at = leaf.path;
            open(leaf);
            draw();
          },
          dragstart: (event) => {
            if (leaf.drag !== undefined) event.dataTransfer?.setData(FILE_DRAG, leaf.drag);
          },
        },
      },
      h('span', { class: 'twist is-none' }),
      icon(leaf.face, 15),
      h(
        'span',
        { class: 'tree-name' },
        leaf.name,
        leaf.called === undefined ? null : h('small', null, leaf.called),
      ),
      starts && project.game.custom !== true
        ? h('span', { class: 'tree-mark', title: 'It starts here' }, icon('flag', 12))
        : null,
      ours ? h('span', { class: 'tree-ours' }, mark(12)) : null,
    );
    return giveMenu(row, () => menuFor(leaf));
  };

  const draw = (): void => {
    const asked = find.value.trim().toLowerCase();
    const wrong = wrongIn();
    const { place, project } = session;
    const current = calls.current() ?? `${place[0]}/${place[1]}.json`;
    const all = filesIn(project);
    rows = [];
    const add = (leaf: Leaf, depth: number): void => {
      const row = rowOf(leaf, depth, wrong.has(leaf.path), leaf.path === current);
      rows.push({ key: leaf.path, leaf, row });
    };
    if (asked !== '') {
      for (const leaf of all)
        if (`${leaf.path} ${leaf.called ?? ''}`.toLowerCase().includes(asked)) add(leaf, 0);
    } else {
      const walk = (folder: string, depth: number): void => {
        const inside = all.filter((leaf) => folderOf(leaf) === folder);
        const below = new Set(
          all
            .map(folderOf)
            .filter((one) => one !== folder && (folder === '' || one.startsWith(`${folder}/`)))
            .map((one) => {
              const rest = folder === '' ? one : one.slice(folder.length + 1);
              return (folder === '' ? '' : `${folder}/`) + (rest.split('/')[0] as string);
            }),
        );
        const order = (one: string): number => (folder === '' ? ORDER.indexOf(one) : 0);
        for (const one of [...below].sort((a, b) => order(a) - order(b) || (a < b ? -1 : 1))) {
          const shut = closed.has(one);
          const row = h(
            'div',
            {
              class: `tree-row is-folder${isOurs(one) ? ' is-ours' : ''}`,
              role: 'treeitem',
              style: `--depth:${depth}`,
              attrs: { 'aria-expanded': String(!shut), 'aria-level': depth + 1 },
              on: { click: () => ((at = one), turn(one)) },
            },
            h('span', { class: `twist${shut ? '' : ' is-open'}` }, icon('right', 13)),
            icon('folder', 15),
            h('span', { class: 'tree-name' }, one.slice(one.lastIndexOf('/') + 1)),
            isOurs(one) ? h('span', { class: 'tree-ours', title: OURS_SAID }, mark(12)) : null,
          );
          rows.push({ key: one, leaf: null, row });
          if (!shut) walk(one, depth + 1);
        }
        for (const leaf of [...inside].sort((a, b) => (a.name < b.name ? -1 : 1))) add(leaf, depth);
      };
      walk('', 0);
    }
    for (const one of rows) one.row.classList.toggle('is-at', one.key === at);
    const top = list.scrollTop;
    fill(
      list,
      rows.length > 0
        ? rows.map((one) => one.row)
        : h('div', { class: 'blank' }, h('p', null, `No file is called “${find.value.trim()}”.`)),
    );
    list.scrollTop = top;
  };

  list.addEventListener('keydown', (event) => {
    const now = rows.findIndex((one) => one.key === at);
    const one = rows[now];
    const go = (next: number): void => {
      at = rows[Math.max(0, Math.min(rows.length - 1, next))]?.key ?? null;
      for (const each of rows) each.row.classList.toggle('is-at', each.key === at);
      rows.find((each) => each.key === at)?.row.scrollIntoView({ block: 'nearest' });
    };
    const called = { F2: 'Rename…', Delete: 'Delete', Backspace: 'Delete' }[event.key];
    if (event.key === 'ArrowDown') go(now + 1);
    else if (event.key === 'ArrowUp') go(now - 1);
    else if (one === undefined) return;
    else if (event.key === 'Enter') {
      if (one.leaf === null) turn(one.key);
      else open(one.leaf);
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      if (one.leaf === null && closed.has(one.key) === (event.key === 'ArrowRight')) turn(one.key);
    } else if (called !== undefined && one.leaf !== null) {
      for (const entry of menuFor(one.leaf))
        if (
          entry !== 'line' &&
          'label' in entry &&
          entry.label === called &&
          entry.disabled !== true
        )
          entry.act();
    } else return;
    event.preventDefault();
    event.stopPropagation();
  });
  giveMenu(list, calls.entries);

  const redraw = soon(draw, list);
  session.on('assets', redraw);
  session.on('scripts', redraw);
  session.on('code', redraw);
  session.on('shaders', redraw);
  session.on('place', redraw);
  session.on('change', (paths) => {
    /* What is inside a scene is none of its file's name. */
    if (
      paths.some((path) => path.length <= 3) ||
      touches(paths, 'assets') ||
      touches(paths, 'code') ||
      touches(paths, 'scripts') ||
      touches(paths, 'shaders')
    )
      redraw();
  });
  draw();

  const adding: HTMLButtonElement = h(
    'button',
    { class: 'tool', title: 'Add a file', on: { click: () => calls.add(adding) } },
    icon('add'),
  );
  const element = h(
    'section',
    { class: 'panel scene-panel', attrs: { 'aria-label': 'Files' } },
    h('header', { class: 'panel-head' }, find, adding),
    list,
  );
  return { element, redraw };
}
