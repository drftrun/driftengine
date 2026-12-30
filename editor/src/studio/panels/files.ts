/** What the project is made of besides its scenes: pictures, models, sounds, prefabs and scripts. */
import { showsAsItIs, viewable } from '../ui/preview.ts';
import {
  DRAWN_CODE,
  FIRST_CODE,
  PAGE_CODE,
  SCREEN_CODE,
  assetKind,
  idFrom,
  mainOf,
  touches,
} from '@driftengine/game';
import type { AssetData } from '@driftengine/game';
import type { Session } from '../session.ts';
import { LIB, homeOf, librariesIn } from '../code/library.ts';
import { fileMenu, libraryMenu, listenTo, partMenu, putAsset } from './fileMenus.ts';
import type { FileCalls } from './fileMenus.ts';
import { newShader } from '../shading/new.ts';
import { openLibraries } from './libraries.ts';
import { smallerModel } from './smaller.ts';
import { giveMenu } from '../ui/context.ts';
import { fill, h, soon } from '../ui/dom.ts';
import { icon } from '../ui/icons.ts';
import type { IconName } from '../ui/icons.ts';
import { askName, openDialog, openMenu, tell, under } from '../ui/popover.ts';
import type { MenuEntry } from '../ui/popover.ts';

export const FILE_DRAG = 'application/x-drift-file';

const FACES: Readonly<Record<AssetData['kind'], IconName>> = {
  model: 'model',
  image: 'image',
  sound: 'music',
  font: 'text',
  light: 'light',
  capture: 'mountain',
  other: 'file',
};

export const sizeSaid = (bytes: number): string =>
  bytes < 1024
    ? `${bytes} B`
    : bytes < 1024 * 1024
      ? `${(bytes / 1024).toFixed(0)} KB`
      : bytes < 1024 ** 3
        ? `${(bytes / 1024 / 1024).toFixed(1)} MB`
        : `${(bytes / 1024 ** 3).toFixed(1)} GB`;

/** Bring files in. Answers the names they were given. */
export async function bringIn(session: Session, files: Iterable<File>): Promise<string[]> {
  const paths: string[] = [];
  /* What was done to the one model brought in, for the line that says it is here. */
  let made = '';
  for (const file of files) {
    if (file.name.endsWith('.drs')) {
      const path = `scripts/${file.name}`;
      session.change({
        label: `Add ${file.name}`,
        edits: [{ set: ['scripts', path], to: await file.text() }],
      });
      paths.push(path);
      continue;
    }
    if (CODE_FILE.test(file.name)) {
      const path = `code/${file.name.replace(/[^\w.-]+/g, '-')}`;
      const text = await file.text();
      session.change({ label: `Add ${file.name}`, edits: [{ set: ['code', path], to: text }] });
      paths.push(path);
      continue;
    }
    const kind = assetKind(file.name);
    try {
      const kept = await smallerModel(file);
      if (kept !== file) {
        made = ` It was ${sizeSaid(file.size)} and is ${sizeSaid(kept.size)} now.`;
      }
      paths.push(await session.addAsset(file.name, kept, kind));
    } catch (error) {
      tell(error instanceof Error ? error.message : String(error), 'bad');
      break;
    }
  }
  if (paths.length > 0)
    tell(
      paths.length === 1
        ? `${paths[0]?.replace('assets/', '')} is in the project.${made}`
        : `${paths.length} files are in the project.`,
      'good',
    );
  return paths;
}

const ACCEPT: Readonly<Record<string, string>> = {
  model:
    '.drft,.glb,.gltf,.fbx,.obj,.stl,.usdz,.usda,.3mf,.blend,.bin,.mtl,.png,.jpg,.jpeg,.webp,.tga,.dds,.ktx2',
  image: '.png,.jpg,.jpeg,.webp,.gif,.avif,.svg,.hdr,.exr,.tga,.dds,.ktx2',
  sound: '.mp3,.ogg,.opus,.wav,.m4a,.flac',
  font: '.woff2,.woff,.ttf,.otf',
  light: '.ies',
  capture: '.splat,.ply,.sog',
  any: '',
};

/** Ask the computer for files. */
export function chooseFiles(kind: keyof typeof ACCEPT | string, many = true): Promise<File[]> {
  return new Promise((resolve) => {
    const input = h('input', {
      attrs: { type: 'file', multiple: many, accept: ACCEPT[kind] ?? '' },
    });
    input.addEventListener('change', () => resolve([...(input.files ?? [])]));
    input.addEventListener('cancel', () => resolve([]));
    input.click();
  });
}

const CODE_FILE = /\.(ts|js|wgsl|glsl)$/i;

/** What a first file can be. Each runs as it is, and is there to be changed. */
const STARTS = [
  {
    label: 'A component',
    about:
      'Something things can do that nothing here does. It comes into the Add list with its fields.',
    icon: 'boxes',
    code: FIRST_CODE,
  },
  {
    label: 'Something to draw',
    about: 'A mesh made from numbers, with its shadow, and words on the screen.',
    icon: 'model',
    code: DRAWN_CODE,
  },
  {
    label: 'Your own screens',
    about: 'The first screen, the pause, the end: drawn by you in place of ours.',
    icon: 'monitor',
    code: SCREEN_CODE,
  },
  {
    label: 'The whole page',
    about: 'An empty canvas and nothing else of ours. The game is the program you write.',
    icon: 'braces',
    code: PAGE_CODE,
  },
] as const satisfies readonly Start[];

interface Start {
  readonly label: string;
  readonly about: string;
  readonly icon: IconName;
  readonly code: string;
}

/** Ask what to begin with. Null where nothing was. */
const chooseStart = (starts: readonly Start[]): Promise<string | null> =>
  new Promise((resolve) => {
    let answer: string | null = null;
    const open = openDialog(
      'Code of its own',
      [
        h(
          'p',
          null,
          'TypeScript with the whole engine in its hands. Pick what to begin with: all four can be in one file later.',
        ),
        h(
          'div',
          { class: 'starts' },
          starts.map((one) =>
            h(
              'button',
              { class: 'start', on: { click: () => ((answer = one.code), open.close()) } },
              icon(one.icon, 20),
              h('span', null, h('b', null, one.label), h('small', null, one.about)),
            ),
          ),
        ),
      ],
      { closed: () => resolve(answer) },
    );
  });

/** A file of code that runs as it is: the first one, or one beside it that the others can import. Answers its path. */
export async function newCode(session: Session): Promise<string | null> {
  const { code } = session.project;
  if (!session.hasCode) {
    const start = await chooseStart(STARTS);
    if (start === null) return null;
    session.change({
      label: 'Add code of its own',
      edits: [{ set: ['code', 'code/main.ts'], to: start }],
    });
    return 'code/main.ts';
  }
  const said = await askName('New file of code', 'Name', 'enemies.ts');
  if (said === null) return null;
  const path = `code/${said
    .trim()
    .replace(/^code\//, '')
    .replace(/[^\w./-]+/g, '-')}`;
  const whole = /\.(ts|js|json|wgsl|glsl|css|txt|md)$/.test(path) ? path : `${path}.ts`;
  if (code[whole] !== undefined) return whole;
  const name = whole.slice(whole.lastIndexOf('/') + 1).replace(/\.ts$/, '');
  session.change({
    label: `Add ${whole}`,
    edits: [
      {
        set: ['code', whole],
        to: whole.endsWith('.ts')
          ? `/** What is in here is used with: import { … } from './${name}'; */\nexport {};\n`
          : whole.endsWith('.json')
            ? '{}\n'
            : '',
      },
    ],
  });
  return whole;
}

const NEW_SCRIPT = (name: string): string => `import { pressed, sound } from "drift/game"

component Place from host {
    x: f32
    y: f32
    z: f32
    turn: f32
}

// Put this on a thing from the inspector, and change its numbers there.
component ${name} {
    speed: f32 = 1
}

system ${name}Moves {
    reads ${name}
    writes Place
    update {
        for e in query<${name}, Place>() {
            e.Place.turn = e.Place.turn + e.${name}.speed
            if game.pressed("use") {
                game.sound("click", 0.5)
            }
        }
    }
}
`;

/** A script that runs as it is, named for what somebody called it. Answers its path. */
export async function newScript(session: Session): Promise<string | null> {
  const said = await askName('New script', 'What it is about', 'Spinner');
  if (said === null) return null;
  const name =
    said
      .normalize('NFKD')
      .replace(/[^A-Za-z0-9 ]+/g, '')
      .split(/\s+/)
      .map((word) => (word[0]?.toUpperCase() ?? '') + word.slice(1))
      .join('')
      .replace(/^\d+/, '') || 'Script';
  const taken = Object.fromEntries(
    Object.keys(session.project.scripts).map((path) => [path.slice(8, -4), true]),
  );
  const path = `scripts/${idFrom(said, taken)}.drs`;
  session.change({
    label: `Add ${path}`,
    edits: [{ set: ['scripts', path], to: NEW_SCRIPT(name) }],
  });
  return path;
}

export interface FilesPanel {
  readonly element: HTMLElement;
  readonly tools: HTMLElement;
  /** Everything that can be added to the project. */
  readonly entries: () => MenuEntry[];
}

export function filesPanel(session: Session, calls: FileCalls, make: () => void): FilesPanel {
  const grid = h('div', { class: 'files', role: 'list' });
  const pictures = new Map<string, { readonly blob: Blob; readonly url: string }>();
  const find = h('input', {
    class: 'find',
    attrs: { type: 'search', placeholder: 'Find a file', 'aria-label': 'Find a file' },
    on: { input: () => draw() },
  });
  let shown: 'all' | AssetData['kind'] | 'prefab' | 'script' = 'all';

  const pictureOf = (path: string): string | null => {
    const blob = session.assets.get(path);
    if (blob === undefined) return null;
    const known = pictures.get(path);
    if (known?.blob === blob) return known.url === '' ? null : known.url;
    if (known !== undefined && known.url !== '') URL.revokeObjectURL(known.url);
    if (!showsAsItIs(path)) {
      /* Made once, while the tile shows what kind it is, and shown when it is ready. */
      pictures.set(path, { blob, url: '' });
      void viewable(path, blob, 256).then(
        (made) => {
          if (pictures.get(path)?.blob !== blob) return;
          pictures.set(path, { blob, url: URL.createObjectURL(made) });
          draw();
        },
        () => undefined,
      );
      return null;
    }
    const url = URL.createObjectURL(
      path.endsWith('.svg') ? new Blob([blob], { type: 'image/svg+xml' }) : blob,
    );
    pictures.set(path, { blob, url });
    return url;
  };

  const tile = (
    key: string,
    name: string,
    small: string,
    face: Node,
    act: () => void,
    menu: () => MenuEntry[],
    drag: string | null,
  ): HTMLElement => {
    const made = h(
      'button',
      {
        class: 'file',
        title: name,
        role: 'listitem',
        attrs: { draggable: drag === null ? undefined : 'true' },
        on: {
          click: act,
          /* The file that has the focus is what its keys are about, and not what is selected in the scene. */
          keydown: (event) => {
            const wanted =
              event.key === 'F2'
                ? 'Rename…'
                : event.key === 'Delete' || event.key === 'Backspace'
                  ? 'Delete'
                  : null;
            if (wanted === null) return;
            event.preventDefault();
            for (const one of menu())
              if (one !== 'line' && 'label' in one && one.label === wanted) one.act();
          },
          dragstart: (event) => {
            if (drag !== null) event.dataTransfer?.setData(FILE_DRAG, drag);
          },
        },
        data: { key },
      },
      h('span', { class: 'file-face' }, face),
      h('span', { class: 'file-name' }, name),
      h('small', null, small),
    );
    return giveMenu(made, menu);
  };

  const assetTile = (path: string, asset: AssetData): HTMLElement => {
    const name = path.replace('assets/', '');
    const url = asset.kind === 'image' ? pictureOf(path) : null;
    const face =
      url === null
        ? icon(FACES[asset.kind], 26)
        : h('img', { attrs: { src: url, alt: '', loading: 'lazy' } });
    return tile(
      path,
      name,
      sizeSaid(asset.size),
      face,
      () => (asset.kind === 'sound' ? listenTo(session, path) : putAsset(session, path, calls)),
      () => fileMenu(session, path, calls),
      path,
    );
  };

  const draw = (): void => {
    const asked = find.value.trim().toLowerCase();
    const { project } = session;
    const fits = (name: string, kind: string): boolean =>
      (shown === 'all' || shown === kind) && name.toLowerCase().includes(asked);
    const tiles: HTMLElement[] = [];
    for (const [id, prefab] of Object.entries(project.prefabs)) {
      if (!fits(prefab.name, 'prefab')) continue;
      const open = (): void => session.open(['prefabs', id]);
      tiles.push(
        tile(
          id,
          prefab.name,
          'prefab',
          icon('boxes', 26),
          open,
          () => partMenu(session, 'prefabs', id, calls),
          `prefab:${id}`,
        ),
      );
    }
    for (const path of Object.keys(project.scripts)) {
      const name = path.replace('scripts/', '');
      if (!fits(name, 'script')) continue;
      const wrong = session.scripts.diagnostics.filter(
        (one) => one.path === path && one.severity === 'error',
      ).length;
      tiles.push(
        tile(
          path,
          name,
          wrong > 0 ? `${wrong} ${wrong === 1 ? 'mistake' : 'mistakes'}` : 'script',
          icon('script', 26),
          () => calls.text(path),
          () => fileMenu(session, path, calls),
          null,
        ),
      );
    }
    for (const [name, one] of Object.entries(librariesIn(project.code)))
      if (fits(name, 'script'))
        tiles.push(
          tile(
            homeOf(name),
            name,
            `library, ${one.version}`,
            icon('boxes', 26),
            () => void openLibraries(session),
            () => libraryMenu(session, name),
            null,
          ),
        );
    for (const path of Object.keys(project.code).sort()) {
      const name = path.replace('code/', '');
      if (path.startsWith(LIB) || !fits(name, 'script')) continue;
      const wrong = session.codeProblems.filter(
        (one) => one.path === path && one.severity === 'error',
      ).length;
      tiles.push(
        tile(
          path,
          name,
          wrong > 0
            ? `${wrong} ${wrong === 1 ? 'mistake' : 'mistakes'}`
            : path === mainOf(project.code)
              ? 'where the code starts'
              : 'code',
          icon('braces', 26),
          () => calls.text(path),
          () => fileMenu(session, path, calls),
          null,
        ),
      );
    }
    for (const path of Object.keys(project.shaders).sort()) {
      const name = path.replace('shaders/', '');
      if (!fits(name, 'script')) continue;
      const wrong = session.shaders.problems.filter((one) => one.path === path).length;
      tiles.push(
        tile(
          path,
          name,
          wrong > 0 ? `${wrong} ${wrong === 1 ? 'mistake' : 'mistakes'}` : 'shader',
          icon('shader', 26),
          () => calls.text(path),
          () => fileMenu(session, path, calls),
          null,
        ),
      );
    }
    for (const [path, asset] of Object.entries(project.assets))
      if (fits(path, asset.kind)) tiles.push(assetTile(path, asset));
    fill(
      grid,
      tiles.length > 0
        ? tiles
        : h(
            'div',
            { class: 'blank' },
            h(
              'p',
              null,
              asked === '' && shown === 'all' ? 'No files yet.' : 'Nothing like that here.',
            ),
            h(
              'p',
              { class: 'empty' },
              'Drop models (DRFT, GLB, glTF, FBX, OBJ, STL, USDZ, 3MF), pictures and sounds anywhere on the page.',
            ),
          ),
    );
  };

  const add: HTMLButtonElement = h(
    'button',
    {
      class: 'button is-small',
      on: {
        click: () => openMenu(under(add), addEntries()),
      },
    },
    icon('add', 13),
    'Add',
  );
  const addEntries = (): MenuEntry[] => [
    {
      label: 'Files from this computer…',
      icon: 'upload',
      hint: 'Models, pictures, sounds, fonts',
      act: () => void chooseFiles('any').then((files) => bringIn(session, files)),
    },
    {
      label: 'Make with words…',
      icon: 'sparkles',
      hint: 'A character, a model, a picture, a sound',
      act: make,
    },
    {
      label: 'New script…',
      icon: 'script',
      hint: 'DriftScript, for what rules cannot say',
      act: () => void newScript(session).then((path) => path !== null && calls.text(path)),
    },
    {
      label: 'New code…',
      icon: 'braces',
      hint: 'TypeScript, with the whole engine',
      act: () => void newCode(session).then((path) => path !== null && calls.text(path)),
    },
    {
      label: 'New shader…',
      icon: 'shader',
      hint: 'What something is made of, over the whole screen, or a sky',
      act: () => void newShader(session).then((path) => path !== null && calls.text(path)),
    },
    ...(calls.newModel === undefined
      ? []
      : [
          {
            label: 'New model…',
            icon: 'model',
            hint: 'Made here, out of shapes, cuts and surfaces',
            act: calls.newModel,
          } satisfies MenuEntry,
        ]),
    {
      label: 'Library from npm…',
      icon: 'boxes',
      hint: 'Anything a browser can run, for your code',
      act: () => void openLibraries(session),
    },
    {
      label: 'New prefab…',
      icon: 'boxes',
      act: () =>
        void askName('New prefab', 'Name', 'Bullet').then((name) => {
          if (name === null) return;
          const id = idFrom(name, session.project.prefabs);
          session.change({
            label: `Add ${name}`,
            edits: [
              {
                set: ['prefabs', id],
                to: {
                  name,
                  root: 'root',
                  entities: {
                    root: {
                      name,
                      components: { shape: { kind: 'sphere', size: [0.3, 0.3, 0.3] } },
                    },
                  },
                },
              },
            ],
          });
          session.open(['prefabs', id]);
        }),
    },
  ];
  giveMenu(grid, addEntries);
  const filter = h(
    'select',
    {
      class: 'field is-small',
      attrs: { 'aria-label': 'Which files' },
      on: {
        change: (event) => (
          (shown = (event.target as HTMLSelectElement).value as typeof shown),
          draw()
        ),
      },
    },
    (
      [
        ['all', 'Everything'],
        ['model', 'Models'],
        ['image', 'Pictures'],
        ['sound', 'Sounds'],
        ['prefab', 'Prefabs'],
        ['script', 'Scripts and code'],
      ] as const
    ).map(([value, label]) => h('option', { attrs: { value } }, label)),
  );

  const redraw = soon(draw, grid);
  session.on('assets', redraw);
  session.on('scripts', redraw);
  session.on('code', redraw);
  session.on('shaders', redraw);
  session.on(
    'change',
    (paths) =>
      (touches(paths, 'assets') ||
        touches(paths, 'prefabs') ||
        touches(paths, 'scripts') ||
        touches(paths, 'code') ||
        touches(paths, 'shaders')) &&
      redraw(),
  );
  draw();
  return {
    element: grid,
    tools: h('div', { class: 'tools' }, find, filter, add),
    entries: addEntries,
  };
}
