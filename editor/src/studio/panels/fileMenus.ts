/**
 * What can be done to each file of a project, whoever shows it: the tiles at the foot of the window, and the tree of every
 * file beside the scene.
 */
import {
  idFrom,
  mainOf,
  referencesIn,
  renamePart,
  renameShader,
  shaderType,
  toFiles,
} from '@driftengine/game';
import type { EntityData, Part, Place, ProjectData } from '@driftengine/game';
import type { Session } from '../session.ts';
import { librariesIn } from '../code/library.ts';
import { keysSaid } from '../commands.ts';
import { h } from '../ui/dom.ts';
import { askName, confirmFirst, tell } from '../ui/popover.ts';
import type { MenuEntry } from '../ui/popover.ts';
import { openLibraries } from './libraries.ts';

/** What a menu of files asks of the studio around it. */
export interface FileCalls {
  /** Open a file as the text it is. */
  readonly text: (path: string) => void;
  /** Look at a file that was brought in: a picture, words to read, or what there is to say of it. */
  readonly look: (path: string) => void;
  /** Work on a scene or a prefab in the view. */
  readonly place: (place: Place) => void;
  /** Put a thing in the scene. */
  readonly put: (entity: EntityData) => void;
  /** A model downloaded as GLB or `.drft`, with the animations made here that it can do. */
  readonly export?: (path: string, as: 'glb' | 'drft') => void;
  /** Work on a model by itself: its parts, surfaces and shapes. */
  readonly model?: (path: string) => void;
  readonly newModel?: () => void;
  /** Show a timeline, the moves of a fighter, a screen or a material where they are worked on. */
  readonly panel: (
    part: 'timelines' | 'moves' | 'screens' | 'materials' | 'animations',
    id: string,
  ) => void;
  /** Ask whether the game is to be a program of its own, and make it one. `gone` is what its scenes lose by it. */
  readonly custom: (why: string) => void;
}

/** Make a model the engine's own file, and say what came of it. */
export async function makeDrft(session: Session, path: string): Promise<void> {
  tell('Making it a .drft…');
  try {
    const { asDrft, saysOf } = await import('./asDrft.ts');
    const made = await asDrft(session, path);
    if (made !== null) tell(saysOf(made), 'good');
  } catch (error) {
    tell(error instanceof Error ? error.message : String(error), 'bad');
  }
}

export function saveFile(blob: Blob | undefined, name: string): void {
  if (blob === undefined) return;
  const url = URL.createObjectURL(blob);
  h('a', { attrs: { href: url, download: name } }).click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

const textFile = (session: Session, path: string): Blob =>
  new Blob([toFiles(session.project).get(path) ?? '']);

/** How many places in the project name this. */
const usesOf = (project: ProjectData, name: string): number =>
  referencesIn(project).filter(
    (one) => one.value === name && (one.kind === 'asset' || one.kind === 'prefab'),
  ).length;

/** How many things in the project do what a script says. */
function followersOf(session: Session, path: string): number {
  const names = session.scripts.components
    .filter((one) => one.path === path)
    .map((one) => one.name);
  return [...Object.values(session.project.scenes), ...Object.values(session.project.prefabs)]
    .flatMap((one) => Object.values(one.entities))
    .filter((one) => names.some((name) => one.components?.[name] !== undefined)).length;
}

/** What a file of somebody's own is used as when it is put in a scene, or null where it is not used by itself. */
export function entityOf(project: ProjectData, path: string): EntityData | null {
  const name = path.replace('assets/', '').replace(/\.[^.]+$/, '');
  const kind = project.assets[path]?.kind;
  if (kind === 'model')
    return { name, components: { model: { file: path }, body: { shape: 'mesh' } } };
  if (kind === 'image') return { name, components: { picture: { file: path } } };
  if (kind === 'sound') return { name, components: { sound: { file: path } } };
  if (kind === 'capture') return { name, components: { capture: { file: path } } };
  return null;
}

/** Put it there, or say that it is not for that. */
export function putAsset(session: Session, path: string, calls: FileCalls): void {
  const entity = entityOf(session.project, path);
  if (entity === null)
    tell('This kind of file is used by others and not put in a scene by itself.');
  else calls.put(entity);
}

export function listenTo(session: Session, path: string): void {
  const blob = session.assets.get(path);
  if (blob === undefined) return;
  const url = URL.createObjectURL(blob);
  const sound = new Audio(url);
  void sound
    .play()
    .catch(() => tell(`This browser cannot play ${path.replace('assets/', '')}.`, 'bad'));
  setTimeout(() => {
    sound.pause();
    URL.revokeObjectURL(url);
  }, 12_000);
}

function assetMenu(session: Session, path: string, calls: FileCalls): MenuEntry[] {
  const asset = session.project.assets[path];
  if (asset === undefined) return [];
  const name = path.replace('assets/', '');
  const add = (): void => putAsset(session, path, calls);
  const listen = (): void => listenTo(session, path);
  return [
    ...(['model', 'image', 'sound'].includes(asset.kind)
      ? [{ label: 'Put it in the scene', icon: 'add', act: add } satisfies MenuEntry]
      : []),
    asset.kind === 'sound'
      ? { label: 'Listen', icon: 'play', act: listen }
      : asset.kind === 'model' && calls.model !== undefined
        ? {
            label: 'Work on it…',
            icon: 'model',
            hint: 'Its parts, shapes, surfaces, light and movements',
            act: () => calls.model?.(path),
          }
        : { label: 'Open', icon: 'eye', act: () => calls.look(path) },
    {
      label: 'Rename…',
      icon: 'text',
      keys: 'F2',
      act: () => {
        const dot = name.lastIndexOf('.');
        const [stem, ending] = dot > 0 ? [name.slice(0, dot), name.slice(dot)] : [name, ''];
        void askName('Rename the file', 'Name', stem, 'Rename').then((said) =>
          said === null || said === stem
            ? undefined
            : session.renameAsset(path, `${said}${ending}`),
        );
      },
    },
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
    ...(asset.kind !== 'model' || /\.drft$/i.test(path)
      ? []
      : ([
          {
            label: 'Make it a .drft',
            icon: 'boxes',
            hint: 'Smaller, and sooner there',
            act: () => void makeDrft(session, path),
          },
        ] satisfies MenuEntry[])),
    ...(asset.kind !== 'model' || calls.export === undefined
      ? []
      : ([
          {
            label: 'Download as GLB, with its animations',
            icon: 'download',
            hint: 'For any other tool',
            act: () => calls.export?.(path, 'glb'),
          },
          {
            label: 'Download as .drft, with its animations',
            icon: 'download',
            act: () => calls.export?.(path, 'drft'),
          },
        ] satisfies MenuEntry[])),
    'line',
    {
      label: 'Delete',
      icon: 'delete',
      keys: keysSaid('Delete'),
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
  ];
}

function scriptMenu(session: Session, path: string, calls: FileCalls): MenuEntry[] {
  const name = path.replace('scripts/', '');
  return [
    { label: 'Open', icon: 'script', act: () => calls.text(path) },
    {
      label: 'Rename…',
      icon: 'text',
      keys: 'F2',
      act: () =>
        void askName('Rename the script', 'Name', name.replace(/\.drs$/, ''), 'Rename').then(
          (said) => said !== null && session.renameScript(path, said),
        ),
    },
    {
      label: 'Save a copy',
      icon: 'download',
      act: () => saveFile(new Blob([session.project.scripts[path] ?? '']), name),
    },
    'line',
    {
      label: 'Delete',
      icon: 'delete',
      keys: keysSaid('Delete'),
      danger: true,
      act: () => {
        const uses = followersOf(session, path);
        const go = (): void =>
          void session.change({
            label: `Delete ${name}`,
            edits: [
              { remove: ['scripts', path] },
              ...(session.project.drawings?.[path] === undefined
                ? []
                : [{ remove: ['drawings', path] }]),
            ],
          });
        if (uses === 0) go();
        else
          void confirmFirst(
            `Delete ${name}?`,
            `${uses === 1 ? 'One thing does' : `${uses} things do`} what it says, and will do nothing in its stead.`,
            'Delete',
          ).then((yes) => yes && go());
      },
    },
  ];
}

function codeMenu(session: Session, path: string, calls: FileCalls): MenuEntry[] {
  const { project } = session;
  const name = path.replace('code/', '');
  const remove = (): void =>
    void session.change({ label: `Delete ${name}`, edits: [{ remove: ['code', path] }] });
  return [
    { label: 'Open', icon: 'braces', act: () => calls.text(path) },
    {
      label: 'Rename…',
      icon: 'text',
      keys: 'F2',
      hint: 'What imports it follows',
      act: () =>
        void askName('Rename the file', 'Name', name, 'Rename').then((said) => {
          if (said === null || said === name) return;
          const to = `code/${said.replace(/^code\//, '').replace(/[^\w./-]+/g, '-')}`;
          if (project.code[to] !== undefined) tell(`There is a ${said} already.`, 'bad');
          else void session.renameCode(path, to);
        }),
    },
    {
      label: 'Save a copy',
      icon: 'download',
      act: () => saveFile(new Blob([session.project.code[path] ?? '']), name),
    },
    'line',
    {
      label: 'Delete',
      icon: 'delete',
      keys: keysSaid('Delete'),
      danger: true,
      act: () => {
        if (path !== mainOf(project.code)) remove();
        else
          void confirmFirst(
            `Delete ${name}?`,
            'The code of this game starts in it, and none of it will run without it.',
            'Delete',
          ).then((yes) => yes && remove());
      },
    },
  ];
}

/** How many things in the project wear a shader. */
const wearing = (project: ProjectData, type: string): number =>
  [...Object.values(project.scenes), ...Object.values(project.prefabs)]
    .flatMap((one) => Object.values(one.entities))
    .filter((one) => one.components?.[type] !== undefined).length;

function shaderMenu(session: Session, path: string, calls: FileCalls): MenuEntry[] {
  const name = path.replace('shaders/', '');
  const type = shaderType(path);
  const text = (): string => session.project.shaders[path] ?? '';
  return [
    { label: 'Open', icon: 'shader', act: () => calls.text(path) },
    {
      label: 'Rename…',
      icon: 'text',
      keys: 'F2',
      hint: 'What wears it follows',
      act: () =>
        void askName('Rename the shader', 'Name', name.replace(/\.glsl$/, ''), 'Rename').then(
          (said) => {
            if (said === null) return;
            const to = `shaders/${idFrom(said, {})}.glsl`;
            if (to === path) return;
            if (session.project.shaders[to] !== undefined)
              tell(`There is a ${said} already.`, 'bad');
            else session.change(renameShader(session.project, path, to));
          },
        ),
    },
    {
      label: 'Duplicate',
      icon: 'copy',
      act: () => {
        const taken = Object.fromEntries(
          Object.keys(session.project.shaders).map((one) => [one.slice(8, -5), true]),
        );
        const to = `shaders/${idFrom(`${name.replace(/\.glsl$/, '')} 2`, taken)}.glsl`;
        session.change({
          label: `Duplicate ${name}`,
          edits: [{ set: ['shaders', to], to: text() }],
        });
        calls.text(to);
      },
    },
    { label: 'Save a copy', icon: 'download', act: () => saveFile(new Blob([text()]), name) },
    'line',
    {
      label: 'Delete',
      icon: 'delete',
      keys: keysSaid('Delete'),
      danger: true,
      act: () => {
        const uses = wearing(session.project, type);
        const go = (): void =>
          void session.change({
            label: `Delete ${name}`,
            edits: [
              { remove: ['shaders', path] },
              ...(session.project.drawings?.[path] === undefined
                ? []
                : [{ remove: ['drawings', path] }]),
            ],
          });
        if (uses === 0) go();
        else
          void confirmFirst(
            `Delete ${name}?`,
            `${uses === 1 ? 'One thing wears' : `${uses} things wear`} it, and will look as it would without.`,
            'Delete',
          ).then((yes) => yes && go());
      },
    },
  ];
}

export function libraryMenu(session: Session, name: string): MenuEntry[] {
  const one = librariesIn(session.project.code)[name];
  if (one === undefined) return [];
  return [
    { label: 'Libraries…', icon: 'boxes', act: () => void openLibraries(session) },
    {
      label: 'Its licence',
      icon: 'text',
      hint: one.license,
      act: () => window.open(`https://www.npmjs.com/package/${name}`, '_blank', 'noopener'),
    },
  ];
}

const CALLED: Readonly<Record<Part, string>> = {
  scenes: 'scene',
  prefabs: 'prefab',
  timelines: 'timeline',
  moves: 'set of moves',
  screens: 'screen',
  materials: 'material',
  animations: 'animation',
};

/** How many places name one of those. A scene the game starts in is named there too. */
function namingIt(project: ProjectData, part: Part, id: string): number {
  const kind = {
    scenes: 'scene',
    prefabs: 'prefab',
    timelines: 'timeline',
    moves: 'moves',
    screens: 'screen',
    materials: 'material',
    animations: 'motion',
  }[part];
  return (
    referencesIn(project).filter((one) => one.kind === kind && one.value === id).length +
    (part === 'scenes' && project.game.start === id ? 1 : 0)
  );
}

/** A scene, a prefab, a timeline, moves or a material: what is kept in a file of its own by an id. */
export function partMenu(session: Session, part: Part, id: string, calls: FileCalls): MenuEntry[] {
  const { project } = session;
  const held = project[part][id];
  if (held === undefined) return [];
  const path = `${part}/${id}.json`;
  const remove = (): void =>
    void session.change({ label: `Delete ${held.name}`, edits: [{ remove: [part, id] }] });
  return [
    ...(part === 'prefabs'
      ? [
          {
            label: 'Put one in the scene',
            icon: 'add',
            act: () => calls.put({ name: held.name, components: { prefab: { prefab: id } } }),
          } satisfies MenuEntry,
        ]
      : []),
    { label: 'Open it', icon: 'eye', act: () => openPart(part, id, calls) },
    { label: 'Open as text', icon: 'braces', act: () => calls.text(path) },
    {
      label: 'Rename…',
      icon: 'text',
      keys: 'F2',
      hint: 'Everything that names it follows',
      act: () =>
        void askName(`Rename the ${CALLED[part]}`, 'Name', held.name, 'Rename').then((name) => {
          if (name === null || name === held.name) return;
          const made = renamePart(session.project, part, id, name);
          if (made === null) return;
          const here = session.place[0] === part && session.place[1] === id;
          session.change(made);
          if (here) session.open([part, made.id] as Place);
        }),
    },
    {
      label: 'Duplicate',
      icon: 'copy',
      act: () => {
        const name = `${held.name} 2`;
        session.change({
          label: `Duplicate ${held.name}`,
          edits: [
            { set: [part, idFrom(name, project[part])], to: { ...structuredClone(held), name } },
          ],
        });
      },
    },
    ...(part === 'scenes'
      ? [
          {
            label: 'Start the game here',
            icon: 'flag',
            disabled: project.game.start === id,
            act: () =>
              void session.change({
                label: `Start in ${held.name}`,
                edits: [{ set: ['game', 'start'], to: id }],
              }),
          } satisfies MenuEntry,
        ]
      : []),
    {
      label: 'Save a copy',
      icon: 'download',
      act: () => saveFile(textFile(session, path), `${id}.json`),
    },
    'line',
    {
      label: 'Delete',
      icon: 'delete',
      keys: keysSaid('Delete'),
      danger: true,
      act: () => {
        const others = Object.keys(project.scenes).filter((one) => one !== id);
        if (part === 'scenes' && project.game.custom !== true) {
          if (others.length === 0) {
            calls.custom(`${held.name} is the only scene there is.`);
            return;
          }
          if (project.game.start === id) {
            tell('The game starts in this scene. Start it in another one first.', 'bad');
            return;
          }
        }
        const uses = namingIt(project, part, id);
        if (uses === 0) remove();
        else
          void confirmFirst(
            `Delete ${held.name}?`,
            `It is named in ${uses === 1 ? 'one place' : `${uses} places`}, which will find nothing there.`,
            'Delete',
          ).then((yes) => yes && remove());
      },
    },
  ];
}

function openPart(part: Part, id: string, calls: FileCalls): void {
  if (part === 'scenes' || part === 'prefabs') calls.place([part, id]);
  else calls.panel(part, id);
}

function gameMenu(session: Session, calls: FileCalls): MenuEntry[] {
  return [
    { label: 'Open as text', icon: 'braces', act: () => calls.text('game.json') },
    {
      label: 'Save a copy',
      icon: 'download',
      act: () => saveFile(textFile(session, 'game.json'), 'game.json'),
    },
    'line',
    {
      label: 'Delete',
      icon: 'delete',
      keys: keysSaid('Delete'),
      danger: true,
      disabled: session.project.game.custom === true,
      hint:
        session.project.game.custom === true
          ? 'A custom game still has its name and its version in it'
          : undefined,
      act: () => calls.custom('game.json is what makes this a game the editor can show.'),
    },
  ];
}

const PART = /^(scenes|prefabs|timelines|moves|screens|materials)\/(.+)\.json$/;

/** Everything that can be done to a file, by its path as it is on disk. */
export function fileMenu(session: Session, path: string, calls: FileCalls): MenuEntry[] {
  const [, part, id] = PART.exec(path) ?? [];
  if (part !== undefined && id !== undefined) return partMenu(session, part as Part, id, calls);
  if (path === 'game.json') return gameMenu(session, calls);
  if (path.startsWith('scripts/')) return scriptMenu(session, path, calls);
  if (path.startsWith('code/')) return codeMenu(session, path, calls);
  if (path.startsWith('shaders/')) return shaderMenu(session, path, calls);
  return assetMenu(session, path, calls);
}

/** What a press on a file does: work on it where it is worked on, or read it. */
export function openFile(session: Session, path: string, calls: FileCalls): void {
  const [, part, id] = PART.exec(path) ?? [];
  if (part !== undefined && id !== undefined) return openPart(part as Part, id, calls);
  if (!path.startsWith('assets/')) return calls.text(path);
  if (session.project.assets[path]?.kind === 'sound') listenTo(session, path);
  else if (session.project.assets[path]?.kind === 'model' && calls.model !== undefined)
    calls.model(path);
  else calls.look(path);
}
