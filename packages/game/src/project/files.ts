/**
 * A project as the files of a folder, and back.
 *
 * **One file a scene and stable key order**, so a change in the editor is a small change in version control, and
 * two people who work on two scenes do not meet in one file. Parsing never throws: a file that cannot be read is
 * said by name and left out, because a project with one broken scene still opens and can be repaired.
 */
import { isShader } from '../shading/read.ts';
import { createGame, createScene } from './create.ts';
import type {
  AssetData,
  GameData,
  MaterialData,
  AnimationData,
  MovesData,
  PrefabData,
  ProjectData,
  SceneData,
  ScreenData,
  TimelineData,
  DrawingNotes,
} from './types.ts';

/** A file that could not be read into a project, and why. */
export interface FileProblem {
  readonly path: string;
  readonly message: string;
}

const KINDS: readonly (readonly [AssetData['kind'], RegExp])[] = [
  ['model', /\.(glb|gltf|drft|fbx|obj|stl|usdz|3mf|blend)$/i],
  ['image', /\.(png|jpe?g|webp|gif|avif|svg|hdr|exr|tga|dds|ktx2)$/i],
  ['sound', /\.(mp3|ogg|opus|wav|m4a|flac)$/i],
  ['font', /\.(ttf|otf|woff2?)$/i],
  ['light', /\.ies$/i],
  /* A photographed place as Gaussian splats: what a capture tool writes. */
  ['capture', /\.(splat|ply|sog)$/i],
];

/** What a file is for, from its ending. */
export function assetKind(path: string): AssetData['kind'] {
  return KINDS.find(([, pattern]) => pattern.test(path))?.[0] ?? 'other';
}

/** Indented, with a place or a size on one line: that is how a person reads one, and a moved thing is then one line changed. */
const json = (value: unknown): string =>
  `${JSON.stringify(value, null, 2).replace(/\[\s+(-?[\d.e+-]+(?:,\s+-?[\d.e+-]+)*)\s+\]/g, (_, inner: string) => `[${inner.replace(/\s+/g, ' ')}]`)}\n`;

/** Every text file of a project, by its path. Assets are bytes, and stay where they are. */
export function toFiles(project: ProjectData): Map<string, string> {
  const files = new Map<string, string>();
  const credits = Object.fromEntries(
    Object.entries(project.assets)
      .filter(([, one]) => one.credit !== undefined && one.credit !== '')
      .map(([path, one]) => [path, one.credit]),
  );
  files.set('game.json', json(project.game));
  for (const [id, one] of Object.entries(project.scenes)) files.set(`scenes/${id}.json`, json(one));
  for (const [id, one] of Object.entries(project.prefabs))
    files.set(`prefabs/${id}.json`, json(one));
  for (const [id, one] of Object.entries(project.timelines))
    files.set(`timelines/${id}.json`, json(one));
  for (const [id, one] of Object.entries(project.moves)) files.set(`moves/${id}.json`, json(one));
  for (const [id, one] of Object.entries(project.screens))
    files.set(`screens/${id}.json`, json(one));
  for (const [id, one] of Object.entries(project.materials))
    files.set(`materials/${id}.json`, json(one));
  for (const [id, one] of Object.entries(project.animations))
    files.set(`animations/${id}.json`, json(one));
  for (const [path, source] of Object.entries(project.scripts)) files.set(path, source);
  for (const [path, notes] of Object.entries(project.drawings ?? {}))
    if (
      (project.scripts[path] ?? project.shaders[path]) !== undefined &&
      (notes.loose.length > 0 || Object.keys(notes.at).length > 0)
    )
      files.set(path.replace(/\.(drs|glsl)$/, '.drawing.json'), json(notes));
  for (const [path, source] of Object.entries(project.code)) files.set(path, source);
  for (const [path, source] of Object.entries(project.shaders)) files.set(path, source);
  if (Object.keys(credits).length > 0) files.set('assets/credits.json', json(credits));
  return files;
}

const ID = /^[a-z0-9][a-z0-9-]*$/;
/** A file of the game's own code: a program, or words it imports. */
export const CODE = /^code\/(?!.*(^|\/)\.)[\w./-]+\.(ts|js|json|wgsl|glsl|css|txt|md)$/;

/** A project out of a folder's files. `text` answers a text file, and `size` how large any file is. */
export function fromFiles(
  paths: Iterable<string>,
  text: (path: string) => string | undefined,
  size: (path: string) => number,
): { project: ProjectData; problems: FileProblem[] } {
  const problems: FileProblem[] = [];
  const project: ProjectData = {
    game: createGame(),
    scenes: {},
    prefabs: {},
    timelines: {},
    moves: {},
    screens: {},
    materials: {},
    animations: {},
    scripts: {},
    code: {},
    shaders: {},
    assets: {},
  };
  let credits: Record<string, string> = {};

  const read = <T>(path: string): T | undefined => {
    try {
      const value = JSON.parse(text(path) ?? '') as unknown;
      if (typeof value === 'object' && value !== null && !Array.isArray(value)) return value as T;
      problems.push({ path, message: 'holds something other than an object' });
    } catch (error) {
      problems.push({
        path,
        message: `is not JSON: ${error instanceof Error ? error.message : String(error)}`,
      });
    }
    return undefined;
  };

  let found = false;
  for (const path of [...paths].sort()) {
    const name = /^(scenes|prefabs|timelines|moves|screens|materials|animations)\/(.+)\.json$/.exec(
      path,
    );
    if (path === 'game.json') {
      const game = read<Partial<GameData>>(path);
      if (game !== undefined) {
        project.game = { ...project.game, ...game };
        found = true;
      }
    } else if (path === 'assets/credits.json') {
      credits = read<Record<string, string>>(path) ?? {};
    } else if (name !== null) {
      const [, folder, id] = name as unknown as [
        string,
        'scenes' | 'prefabs' | 'timelines' | 'moves' | 'screens' | 'materials' | 'animations',
        string,
      ];
      if (!ID.test(id)) {
        problems.push({ path, message: 'is named with something other than a to z, 0 to 9 and -' });
        continue;
      }
      if (folder === 'scenes') {
        const one = read<Partial<SceneData>>(path);
        if (one !== undefined) project.scenes[id] = { ...createScene(id), ...one };
      } else if (folder === 'prefabs') {
        const one = read<PrefabData>(path);
        if (one !== undefined) project.prefabs[id] = { ...one, entities: one.entities ?? {} };
      } else if (folder === 'moves') {
        const one = read<Partial<MovesData>>(path);
        if (one !== undefined) project.moves[id] = { name: one.name ?? id, moves: one.moves ?? {} };
      } else if (folder === 'screens') {
        const one = read<Partial<ScreenData>>(path);
        if (one !== undefined)
          project.screens[id] = {
            ...one,
            name: one.name ?? id,
            root: one.root ?? { type: 'column' },
          };
      } else if (folder === 'animations') {
        const one = read<Partial<AnimationData>>(path);
        if (one !== undefined)
          project.animations[id] = {
            ...one,
            name: one.name ?? id,
            length: typeof one.length === 'number' ? one.length : 1,
            skeleton: one.skeleton ?? 'person',
            bones: one.bones ?? {},
          };
      } else if (folder === 'materials') {
        const one = read<Partial<MaterialData>>(path);
        if (one !== undefined)
          project.materials[id] = { name: one.name ?? id, surface: one.surface ?? {} };
      } else {
        const one = read<TimelineData>(path);
        if (one !== undefined) project.timelines[id] = { ...one, tracks: one.tracks ?? [] };
      }
    } else if (/^scripts\/.+\.drs$/.test(path)) {
      project.scripts[path] = text(path) ?? '';
    } else if (/^(scripts|shaders)\/.+\.drawing\.json$/.test(path)) {
      const notes = read<Partial<DrawingNotes>>(path);
      if (notes !== undefined)
        (project.drawings ??= {})[
          path.replace(/\.drawing\.json$/, path.startsWith('shaders/') ? '.glsl' : '.drs')
        ] = {
          at: notes.at ?? {},
          loose: notes.loose ?? [],
        };
    } else if (CODE.test(path)) {
      project.code[path] = text(path) ?? '';
    } else if (isShader(path)) {
      project.shaders[path] = text(path) ?? '';
    } else if (path.startsWith('assets/')) {
      project.assets[path] = { kind: assetKind(path), size: size(path) };
    }
  }
  for (const [path, credit] of Object.entries(credits)) {
    const asset = project.assets[path];
    if (asset !== undefined) asset.credit = String(credit);
  }
  if (!found)
    problems.push({ path: 'game.json', message: 'is missing, so this folder is not a game' });
  if (Object.keys(project.scenes).length === 0 && project.game.custom !== true)
    project.scenes[project.game.start] = createScene();
  return { project, problems };
}
