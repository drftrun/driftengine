/** What a new game, scene and entity start as. */
import type { EntityData, GameData, InputAction, ProjectData, SceneData } from './types.ts';

/**
 * The inputs every game starts with: two sticks and three buttons. Keys, a pad and a thumb alike, and a screen shows the
 * ones the game asks for.
 */
export function defaultInput(): Record<string, InputAction> {
  return {
    move: {
      kind: 'stick',
      stick: 'left',
      up: ['KeyW', 'ArrowUp'],
      down: ['KeyS', 'ArrowDown'],
      left: ['KeyA', 'ArrowLeft'],
      right: ['KeyD', 'ArrowRight'],
      touch: 'stick',
      label: 'Move',
    },
    look: { kind: 'stick', stick: 'right', touch: 'none', label: 'Look' },
    jump: {
      kind: 'button',
      keys: ['Space'],
      buttons: ['faceDown'],
      touch: 'button',
      label: 'Jump',
    },
    use: {
      kind: 'button',
      keys: ['KeyE', 'Enter'],
      buttons: ['faceLeft'],
      touch: 'button',
      label: 'Use',
    },
    fire: {
      kind: 'button',
      keys: ['KeyF', 'Mouse0'],
      buttons: ['r2'],
      touch: 'button',
      label: 'Fire',
    },
  };
}

/** The settings of a new game: its name, its buttons and where it starts. */
export function createGame(name = 'My game'): GameData {
  return {
    format: 1,
    id: idFrom(name, new Set()),
    name,
    version: '1.0.0',
    description: '',
    author: '',
    start: 'main',
    variables: { score: 0 },
    saved: [],
    input: defaultInput(),
    settings: {},
  };
}

/** A scene with a sky, a sun and nothing in it. */
export function createScene(name = 'Main'): SceneData {
  return { name, world: {}, entities: {}, hud: {}, rules: [] };
}

/** A project that plays: a floor, somebody who can walk, run and jump, and a camera behind them. */
export function createProject(name = 'My game'): ProjectData {
  const scene = createScene();
  scene.entities = {
    ground: {
      name: 'Ground',
      position: [0, -0.5, 0],
      components: { shape: { size: [40, 1, 40], color: '#7c9a63' }, body: {} },
    },
    player: {
      name: 'Player',
      position: [0, 0, 0],
      tags: ['player'],
      components: { person: {}, character: {} },
    },
    camera: { name: 'Camera', position: [0, 5, 9], components: { camera: {} } },
  };
  return {
    game: createGame(name),
    scenes: { main: scene },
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
}

/**
 * An id from a name: lower case, words joined by `-`, and a number after it where the name is taken.
 *
 * The id is what files and rules hold and the name is what a person reads, so renaming a thing never breaks a
 * rule that names it.
 */
export function idFrom(
  name: string,
  taken: ReadonlySet<string> | Readonly<Record<string, unknown>>,
): string {
  const has = (id: string): boolean =>
    taken instanceof Set ? taken.has(id) : Object.hasOwn(taken, id);
  const base =
    name
      .normalize('NFKD')
      .replace(/[̀-ͯ]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 40) || 'thing';
  if (!has(base)) return base;
  const stem = base.replace(/-\d+$/, '');
  for (let n = 2; ; n += 1) if (!has(`${stem}-${n}`)) return `${stem}-${n}`;
}

/** The ids of an entity and of everything that hangs from it, the entity first. */
export function branchOf(entities: Readonly<Record<string, EntityData>>, root: string): string[] {
  const found = [root];
  for (let i = 0; i < found.length; i += 1) {
    for (const [id, one] of Object.entries(entities)) {
      if (one.parent === found[i] && !found.includes(id)) found.push(id);
    }
  }
  return found;
}

/** The parts of a project that are a list each, by id or by path. */
const PARTS = [
  'scenes',
  'prefabs',
  'timelines',
  'moves',
  'screens',
  'materials',
  'animations',
  'scripts',
  'code',
  'shaders',
  'assets',
] as const;

/**
 * A project with every part it can have, as an empty one where it has none: a game published or kept before a part existed
 * is played by a player that has it. Answers the same object where nothing is missing.
 */
export function completeProject(project: ProjectData): ProjectData {
  const missing = PARTS.filter((part) => project[part] === undefined || project[part] === null);
  if (missing.length === 0) return project;
  return { ...project, ...Object.fromEntries(missing.map((part) => [part, {}])) };
}
