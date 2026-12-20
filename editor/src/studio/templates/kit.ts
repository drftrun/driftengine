/** A short way to write a scene by hand, for the games the studio starts people with. */
import { createGame, createScene } from '@driftengine/game';
import type {
  ComponentData,
  EntityData,
  GameData,
  ProjectData,
  Rule,
  SceneData,
  Triple,
} from '@driftengine/game';

export interface Template {
  readonly id: string;
  readonly name: string;
  /** What it is, for somebody choosing. */
  readonly about: string;
  readonly genre: string;
  /** The most who can play it together, for one that is made for several. */
  readonly online?: number;
  readonly make: () => ProjectData;
}

type More = Partial<Omit<EntityData, 'name' | 'position'>>;

export function thing(
  name: string,
  position: Triple,
  components: Record<string, ComponentData>,
  more: More = {},
): EntityData {
  return { name, position, ...more, components };
}

/** A solid block, its place given by the middle of its top, which is where things stand. */
export function slab(
  name: string,
  top: Triple,
  size: Triple,
  color: string,
  shape: ComponentData = {},
  more: More = {},
  body: ComponentData = {},
): EntityData {
  return thing(
    name,
    [top[0], Math.round((top[1] - size[1] / 2) * 1000) / 1000, top[2]],
    { shape: { size, color, ...shape }, body },
    more,
  );
}

export const zone = (
  name: string,
  position: Triple,
  size: Triple,
  rules: Rule[],
  shape: ComponentData = { opacity: 0 },
): EntityData =>
  thing(
    name,
    position,
    { shape: { size, shadow: false, ...shape }, body: { kind: 'zone' } },
    { rules },
  );

/** Whoever is played: their feet on a place, in clothes of their own. */
export function player(
  position: Triple,
  look: ComponentData,
  more: Record<string, ComponentData> = {},
  extra: More = {},
): EntityData {
  return thing(
    'Player',
    position,
    { person: look, character: { height: Number(look['height'] ?? 1.75) }, ...more },
    { tags: ['player'], ...extra },
  );
}

export function many(
  prefix: string,
  places: readonly Triple[],
  make: (at: Triple, i: number) => EntityData,
): Record<string, EntityData> {
  return Object.fromEntries(places.map((at, i) => [`${prefix}-${i + 1}`, make(at, i)]));
}

export function project(
  game: Partial<GameData> & { readonly name: string },
  scenes: Record<string, Partial<SceneData>>,
  rest: Partial<ProjectData> = {},
): ProjectData {
  const made = createGame(game.name);
  return {
    game: { ...made, start: Object.keys(scenes)[0] ?? 'main', ...game },
    scenes: Object.fromEntries(
      Object.entries(scenes).map(([id, scene]) => [id, { ...createScene(id), ...scene }]),
    ),
    prefabs: {},
    moves: {},
    screens: {},
    materials: {},
    animations: {},
    timelines: {},
    scripts: {},
    code: {},
    shaders: {},
    assets: {},
    ...rest,
  };
}
