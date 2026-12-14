/** What the project is made of besides its scenes: pictures, models, sounds, prefabs and scripts. */
import { assetKind, idFrom, referencesIn, touches } from '@driftengine/game';
import type { AssetData, EntityData, ProjectData } from '@driftengine/game';
import type { Session } from '../session.ts';
import { fill, h, soon } from '../ui/dom.ts';
import { icon } from '../ui/icons.ts';
import type { IconName } from '../ui/icons.ts';
import { askName, confirmFirst, openMenu, tell, under } from '../ui/popover.ts';
import type { MenuEntry } from '../ui/popover.ts';

export const FILE_DRAG = 'application/x-drift-file';

const FACES: Readonly<Record<AssetData['kind'], IconName>> = {
  model: 'model',
  image: 'image',
  sound: 'music',
  font: 'text',
  light: 'light',
  other: 'file',
};

/** Past this a file is refused: a game a browser has to fetch is not one that holds films. */
const MOST = 100 * 1024 * 1024;

export const sizeSaid = (bytes: number): string =>
  bytes < 1024
    ? `${bytes} B`
    : bytes < 1024 * 1024
      ? `${(bytes / 1024).toFixed(0)} KB`
      : `${(bytes / 1024 / 1024).toFixed(1)} MB`;

/** Bring files in. Answers the names they were given. */
export async function bringIn(session: Session, files: Iterable<File>): Promise<string[]> {
  const paths: string[] = [];
  for (const file of files) {
    if (file.size > MOST) {
      tell(
        `${file.name} is over 100 MB, which is more than a page can ask somebody to wait for.`,
        'bad',
      );
      continue;
    }
    if (file.name.endsWith('.drs')) {
      const path = `scripts/${file.name}`;
      session.change({
        label: `Add ${file.name}`,
        edits: [{ set: ['scripts', path], to: await file.text() }],
      });
      paths.push(path);
      continue;
    }
    const kind = assetKind(file.name);
    paths.push(await session.addAsset(file.name, file, kind));
  }
  if (paths.length > 0)
    tell(
      paths.length === 1
        ? `${paths[0]?.replace('assets/', '')} is in the project.`
        : `${paths.length} files are in the project.`,
      'good',
    );
  return paths;
}

const ACCEPT: Readonly<Record<string, string>> = {
  model: '.glb,.gltf,.fbx,.obj,.drft,.bin,.mtl,.png,.jpg,.jpeg,.webp',
  image: '.png,.jpg,.jpeg,.webp,.gif,.avif,.svg,.hdr',
  sound: '.mp3,.ogg,.opus,.wav,.m4a,.flac',
  font: '.woff2,.woff,.ttf,.otf',
  light: '.ies',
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

/** How many places in the project name this. */
const usesOf = (project: ProjectData, name: string): number =>
  referencesIn(project).filter(
    (one) => one.value === name && (one.kind === 'asset' || one.kind === 'prefab'),
  ).length;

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
}

export function filesPanel(
  session: Session,
  openScript: (path: string) => void,
  put: (entity: EntityData) => void,
  make: () => void,
): FilesPanel {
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
    if (known?.blob === blob) return known.url;
    if (known !== undefined) URL.revokeObjectURL(known.url);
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
  ): HTMLElement =>
    h(
      'button',
      {
        class: 'file',
        title: name,
        role: 'listitem',
        attrs: { draggable: drag === null ? undefined : 'true' },
        on: {
          click: act,
          contextmenu: (event) => {
            event.preventDefault();
            openMenu({ x: event.clientX, y: event.clientY }, menu());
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

  const assetTile = (path: string, asset: AssetData): HTMLElement => {
    const name = path.replace('assets/', '');
    const url = asset.kind === 'image' ? pictureOf(path) : null;
    const face =
      url === null
        ? icon(FACES[asset.kind], 26)
        : h('img', { attrs: { src: url, alt: '', loading: 'lazy' } });
    const add = (): void => {
      const label = name.replace(/\.[^.]+$/, '');
      if (asset.kind === 'model')
        put({ name: label, components: { model: { file: path }, body: { shape: 'mesh' } } });
      else if (asset.kind === 'image')
        put({ name: label, components: { picture: { file: path } } });
      else if (asset.kind === 'sound') put({ name: label, components: { sound: { file: path } } });
      else tell('This kind of file is used by others and not put in a scene by itself.');
    };
    const listen = (): void => {
      const sound = new Audio(pictureOf(path) ?? '');
      void sound.play().catch(() => tell(`This browser cannot play ${name}.`, 'bad'));
      setTimeout(() => sound.pause(), 12_000);
    };
    return tile(
      path,
      name,
      sizeSaid(asset.size),
      face,
      asset.kind === 'sound' ? listen : add,
      () => [
        ...(['model', 'image', 'sound'].includes(asset.kind)
          ? [{ label: 'Put it in the scene', icon: 'add', act: add } satisfies MenuEntry]
          : []),
        ...(asset.kind === 'sound'
          ? [{ label: 'Listen', icon: 'play', act: listen } satisfies MenuEntry]
          : []),
        {
          label: 'Who made it…',
          icon: 'user',
          hint: asset.credit === undefined || asset.credit === '' ? 'Not said yet' : asset.credit,
          act: () =>
            void askName(
              'Who made it',
              'Name, where it is from, and its licence',
              asset.credit ?? '',
              'Keep',
            ).then(
              (credit) =>
                credit !== null &&
                session.change({
                  label: `Credit ${name}`,
                  edits: [{ set: ['assets', path, 'credit'], to: credit }],
                }),
            ),
        },
        {
          label: 'Save a copy',
          icon: 'download',
          act: () => saveFile(session.assets.get(path), name),
        },
        'line',
        {
          label: 'Delete',
          icon: 'delete',
          danger: true,
          act: () => {
            const uses = usesOf(session.project, path);
            const go = (): void => session.removeAsset(path);
            if (uses === 0) go();
            else
              void confirmFirst(
                `Delete ${name}?`,
                `It is used in ${uses === 1 ? 'one place' : `${uses} places`}, which will show nothing in its stead.`,
                'Delete',
              ).then((yes) => yes && go());
          },
        },
      ],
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
          () => [
            {
              label: 'Put one in the scene',
              icon: 'add',
              act: () => put({ name: prefab.name, components: { prefab: { prefab: id } } }),
            },
            { label: 'Open it', icon: 'boxes', act: open },
            {
              label: 'Rename…',
              icon: 'text',
              act: () =>
                void askName('Rename the prefab', 'Name', prefab.name, 'Rename').then(
                  (name) =>
                    name !== null &&
                    session.change({
                      label: `Rename ${prefab.name}`,
                      edits: [{ set: ['prefabs', id, 'name'], to: name }],
                    }),
                ),
            },
            'line',
            {
              label: 'Delete',
              icon: 'delete',
              danger: true,
              act: () => {
                const uses = usesOf(project, id);
                const go = (): void =>
                  void session.change({
                    label: `Delete ${prefab.name}`,
                    edits: [{ remove: ['prefabs', id] }],
                  });
                if (uses === 0) go();
                else
                  void confirmFirst(
                    `Delete ${prefab.name}?`,
                    `There are copies of it in ${uses === 1 ? 'one place' : `${uses} places`}, and they will be empty.`,
                    'Delete',
                  ).then((yes) => yes && go());
              },
            },
          ],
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
          () => openScript(path),
          () => [
            { label: 'Open', icon: 'script', act: () => openScript(path) },
            'line',
            {
              label: 'Delete',
              icon: 'delete',
              danger: true,
              act: () =>
                session.change({ label: `Delete ${name}`, edits: [{ remove: ['scripts', path] }] }),
            },
          ],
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
              'Drop models (GLB, FBX, OBJ), pictures and sounds anywhere on the page.',
            ),
          ),
    );
  };

  const add: HTMLButtonElement = h(
    'button',
    {
      class: 'button is-small',
      on: {
        click: () =>
          openMenu(under(add), [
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
              act: () => void newScript(session).then((path) => path !== null && openScript(path)),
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
          ]),
      },
    },
    icon('add', 13),
    'Add',
  );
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
        ['script', 'Scripts'],
      ] as const
    ).map(([value, label]) => h('option', { attrs: { value } }, label)),
  );

  const redraw = soon(draw, grid);
  session.on('assets', redraw);
  session.on('scripts', redraw);
  session.on(
    'change',
    (paths) =>
      (touches(paths, 'assets') || touches(paths, 'prefabs') || touches(paths, 'scripts')) &&
      redraw(),
  );
  draw();
  return { element: grid, tools: h('div', { class: 'tools' }, find, filter, add) };
}

export function saveFile(blob: Blob | undefined, name: string): void {
  if (blob === undefined) return;
  const url = URL.createObjectURL(blob);
  h('a', { attrs: { href: url, download: name } }).click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
