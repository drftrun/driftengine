/**
 * Whether something is a project at all, before anybody trusts it to be one.
 *
 * `validate` says what is wrong with a game. This says what is not a game: it looks at data that came from outside,
 * from an agent, an upload or a file edited by hand, and nothing past it has to ask whether `entities` is an object.
 * Small things left out are filled in, because `{"components": {}}` is a thing with no name and not a mistake.
 */
import { isShader } from '../shading/read.ts';
import { createGame } from './create.ts';
import { CODE } from './files.ts';
import type {
  EntityData,
  GameData,
  MaterialData,
  AnimationData,
  RestData,
  BoneKey,
  Triple,
  MoveData,
  MovesData,
  ProjectData,
  Rule,
  RuleStep,
  SceneData,
  ScreenData,
  ScreenNode,
} from './types.ts';

type Loose = Record<string, unknown>;

const isObject = (value: unknown): value is Loose =>
  typeof value === 'object' && value !== null && !Array.isArray(value);
const isTriple = (value: unknown): boolean =>
  Array.isArray(value) &&
  value.length === 3 &&
  value.every((one) => typeof one === 'number' && Number.isFinite(one));

/**
 * More than this of anything is a mistake or an attack, and not a game. Far over what a large one has: how much a computer
 * can carry is its owner's to find out, and a place that keeps games for others has limits of its own in bytes.
 */
const MOST = {
  scenes: 5000,
  prefabs: 20_000,
  timelines: 20_000,
  moves: 5000,
  screens: 2000,
  nodes: 5000,
  deep: 40,
  materials: 20_000,
  animations: 20_000,
  bones: 1000,
  scripts: 5000,
  code: 5000,
  shaders: 1000,
  assets: 50_000,
  entities: 200_000,
  rules: 50_000,
  keys: 100_000,
} as const;

const ID = /^[A-Za-z0-9_][A-Za-z0-9_.~-]{0,79}$/;

class Misshapen extends Error {}
const refuse = (where: string, why: string): never => {
  throw new Misshapen(`${where} ${why}.`);
};

function object(value: unknown, where: string): Loose {
  return isObject(value) ? value : refuse(where, 'has to be an object');
}

function words(value: unknown, where: string, most = 200): string {
  if (typeof value !== 'string') return refuse(where, 'has to be text');
  return value.length <= most ? value : refuse(where, `is longer than ${most} letters`);
}

function data(value: unknown, where: string): Record<string, never> {
  for (const [key, one] of Object.entries(object(value, where))) {
    const plain = one === null || ['number', 'string', 'boolean'].includes(typeof one);
    const row =
      Array.isArray(one) &&
      one.length <= MOST.keys &&
      one.every((each) => typeof each === 'number' || isTriple(each));
    if (!plain && !row)
      refuse(`${where}.${key}`, 'has to be a number, text, true, false, or a list of numbers');
    if (typeof one === 'number' && !Number.isFinite(one))
      refuse(`${where}.${key}`, 'has to be a number that ends');
    if (typeof one === 'string' && one.length > 20_000) refuse(`${where}.${key}`, 'is too long');
  }
  return value as Record<string, never>;
}

const EASES = new Set(['linear', 'in', 'out', 'both', 'hold']);

/** A finite number. */
function finite(value: unknown, where: string): number {
  return typeof value === 'number' && Number.isFinite(value)
    ? value
    : refuse(where, 'has to be a number that ends');
}

/** The keys of one bone's turn or move: a time, three numbers, and how it goes on. */
function boneKeys(value: unknown, where: string): BoneKey[] {
  if (!Array.isArray(value)) return refuse(where, 'has to be a list');
  if (value.length > MOST.keys) refuse(where, `has more than ${MOST.keys} keys`);
  return value.map((one, i) => {
    const at = `${where}.${i}`;
    const key = object(one, at);
    if (!isTriple(key['value'])) refuse(`${at}.value`, 'has to be three numbers');
    if (key['ease'] !== undefined && !EASES.has(String(key['ease'])))
      refuse(`${at}.ease`, 'has to be linear, in, out, both or hold');
    return {
      at: finite(key['at'], `${at}.at`),
      value: key['value'] as Triple,
      ...(key['ease'] === undefined ? {} : { ease: key['ease'] as BoneKey['ease'] }),
    } as BoneKey;
  });
}

function rest(held: unknown, at: string): RestData {
  const made = object(held, at);
  const { hand, on, fingers } = made;
  if (hand !== 'left' && hand !== 'right') refuse(`${at}.hand`, 'has to be left or right');
  if (!Array.isArray(on) || on.length === 0)
    refuse(`${at}.on`, 'has to be a list of bones it rests on');
  if (fingers !== undefined && !isTriple(fingers))
    refuse(`${at}.fingers`, 'has to be three numbers');
  return {
    hand: hand as RestData['hand'],
    on: (on as unknown[]).map((bone, i) => words(bone, `${at}.on.${i}`)),
    from: finite(made['from'], `${at}.from`),
    to: finite(made['to'], `${at}.to`),
    ...(fingers === undefined ? {} : { fingers: fingers as Triple }),
  };
}

function animation(held: unknown, at: string, id: string): AnimationData {
  const made = object(held, at);
  const bones = object(made['bones'] ?? {}, `${at}.bones`);
  if (Object.keys(bones).length > MOST.bones) refuse(`${at}.bones`, `has more than ${MOST.bones}`);
  const events = made['events'];
  if (events !== undefined && !Array.isArray(events)) refuse(`${at}.events`, 'has to be a list');
  const free = made['free'];
  if (free !== undefined && !Array.isArray(free)) refuse(`${at}.free`, 'has to be a list of bones');
  const rests = made['rests'];
  if (rests !== undefined && !Array.isArray(rests)) refuse(`${at}.rests`, 'has to be a list');
  const morphs = object(made['morphs'] ?? {}, `${at}.morphs`);
  const poses = object(made['poses'] ?? {}, `${at}.poses`);
  return {
    name: made['name'] === undefined ? id : words(made['name'], `${at}.name`),
    length: Math.max(0.01, finite(made['length'] ?? 1, `${at}.length`)),
    ...(made['loop'] === undefined ? {} : { loop: made['loop'] === true }),
    ...(made['lands'] === undefined ? {} : { lands: finite(made['lands'], `${at}.lands`) }),
    ...(free === undefined
      ? {}
      : { free: (free as unknown[]).map((bone, i) => words(bone, `${at}.free.${i}`)) }),
    ...(rests === undefined
      ? {}
      : { rests: (rests as unknown[]).map((one, i) => rest(one, `${at}.rests.${i}`)) }),
    skeleton: words(made['skeleton'] ?? 'person', `${at}.skeleton`, 400),
    bones: Object.fromEntries(
      Object.entries(bones).map(([bone, track]) => {
        const where = `${at}.bones.${bone}`;
        const both = object(track, where);
        return [
          words(bone, where),
          {
            ...(both['turn'] === undefined
              ? {}
              : { turn: boneKeys(both['turn'], `${where}.turn`) }),
            ...(both['move'] === undefined
              ? {}
              : { move: boneKeys(both['move'], `${where}.move`) }),
          },
        ];
      }),
    ),
    ...(Object.keys(morphs).length === 0
      ? {}
      : {
          morphs: Object.fromEntries(
            Object.entries(morphs).map(([name, keys]) => {
              const where = `${at}.morphs.${name}`;
              if (!Array.isArray(keys)) refuse(where, 'has to be a list');
              return [
                words(name, where),
                (keys as unknown[]).map((one, i) => {
                  const key = object(one, `${where}.${i}`);
                  if (key['ease'] !== undefined && !EASES.has(String(key['ease'])))
                    refuse(`${where}.${i}.ease`, 'has to be linear, in, out, both or hold');
                  return {
                    at: finite(key['at'], `${where}.${i}.at`),
                    value: finite(key['value'], `${where}.${i}.value`),
                    ...(key['ease'] === undefined ? {} : { ease: key['ease'] as BoneKey['ease'] }),
                  };
                }),
              ];
            }),
          ),
        }),
    ...(events === undefined
      ? {}
      : {
          events: (events as unknown[]).map((one, i) => {
            const event = object(one, `${at}.events.${i}`);
            return {
              at: finite(event['at'], `${at}.events.${i}.at`),
              message: words(event['message'], `${at}.events.${i}.message`),
            };
          }),
        }),
    ...(Object.keys(poses).length === 0
      ? {}
      : {
          poses: Object.fromEntries(
            Object.entries(poses).map(([name, turns]) => [
              words(name, `${at}.poses`),
              Object.fromEntries(
                Object.entries(object(turns, `${at}.poses.${name}`)).map(([bone, turn]) => {
                  if (!isTriple(turn))
                    refuse(`${at}.poses.${name}.${bone}`, 'has to be three numbers');
                  return [bone, turn as Triple];
                }),
              ),
            ]),
          ),
        }),
  };
}

function step(value: unknown, where: string): void {
  words(data(value, where)['type'], `${where}.type`);
}

function steps(value: unknown, where: string): RuleStep[] {
  if (!Array.isArray(value)) return refuse(where, 'has to be a list');
  if (value.length > MOST.rules) refuse(where, `has more than ${MOST.rules} steps`);
  value.forEach((one, i) => step(one, `${where}.${i}`));
  return value as RuleStep[];
}

/** A part of a screen and all that is in it. `left` is how many more there may be. */
function screenNode(value: unknown, where: string, deep: number, left: { n: number }): ScreenNode {
  const { children, if: checks, do: acts, ...rest } = object(value, where);
  step(rest, where);
  left.n -= 1;
  if (left.n < 0) refuse(where, `is one of more than ${MOST.nodes} parts of one screen`);
  if (deep > MOST.deep) refuse(where, `is more than ${MOST.deep} parts deep`);
  if (children !== undefined && !Array.isArray(children))
    refuse(`${where}.children`, 'has to be a list');
  return {
    ...rest,
    ...(checks === undefined ? {} : { if: steps(checks, `${where}.if`) }),
    ...(acts === undefined ? {} : { do: steps(acts, `${where}.do`) }),
    ...(children === undefined
      ? {}
      : {
          children: (children as unknown[]).map((one, i) =>
            screenNode(one, `${where}.children.${i}`, deep + 1, left),
          ),
        }),
  } as ScreenNode;
}

function screen(held: unknown, at: string, id: string): ScreenData {
  const { name, theme, root, ...shows } = object(held, at);
  return {
    name: name === undefined ? id : words(name, `${at}.name`),
    ...data(shows, at),
    ...(theme === undefined ? {} : { theme: data(theme, `${at}.theme`) }),
    root: screenNode(root ?? { type: 'column' }, `${at}.root`, 0, { n: MOST.nodes }),
  };
}

function rules(value: unknown, where: string): Rule[] {
  if (value === undefined) return [];
  if (!Array.isArray(value)) return refuse(where, 'has to be a list');
  if (value.length > MOST.rules) refuse(where, `has more than ${MOST.rules} rules`);
  return value.map((one, i) => {
    const at = `${where}.${i}`;
    const rule = object(one, at);
    step(rule['when'], `${at}.when`);
    for (const part of ['if', 'do'] as const) {
      const steps = rule[part] ?? [];
      if (!Array.isArray(steps)) return refuse(`${at}.${part}`, 'has to be a list');
      steps.forEach((each, k) => step(each, `${at}.${part}.${k}`));
    }
    return { ...rule, do: rule['do'] ?? [] } as unknown as Rule;
  });
}

function entities(value: unknown, where: string): Record<string, EntityData> {
  const all = object(value ?? {}, where);
  const ids = Object.keys(all);
  if (ids.length > MOST.entities) refuse(where, `has more than ${MOST.entities} things`);
  return Object.fromEntries(
    ids.map((id) => {
      const at = `${where}.${id}`;
      if (!ID.test(id))
        refuse(at, 'has an id with something other than letters, numbers, - and _ in it');
      const one = object(all[id], at);
      for (const key of ['position', 'rotation', 'scale'] as const)
        if (one[key] !== undefined && !isTriple(one[key]))
          refuse(`${at}.${key}`, 'has to be three numbers, [x, y, z]');
      if (one['parent'] !== undefined) words(one['parent'], `${at}.parent`);
      const tags = one['tags'] ?? [];
      if (!Array.isArray(tags) || tags.some((tag) => typeof tag !== 'string'))
        refuse(`${at}.tags`, 'has to be a list of words');
      for (const [type, held] of Object.entries(
        object(one['components'] ?? {}, `${at}.components`),
      ))
        data(held, `${at}.components.${type}`);
      const made = {
        ...one,
        name: one['name'] === undefined ? id : words(one['name'], `${at}.name`),
      } as Loose;
      if (one['rules'] !== undefined) made['rules'] = rules(one['rules'], `${at}.rules`);
      return [id, made as unknown as EntityData];
    }),
  );
}

/** A parent of a parent that is itself has no top, and everything that walks up would walk for ever. */
function circles(all: Readonly<Record<string, EntityData>>, where: string): void {
  for (const id of Object.keys(all)) {
    let up = all[id]?.parent;
    for (let n = 0; up !== undefined; n += 1) {
      if (up === id || n > 1000) refuse(`${where}.${id}`, 'hangs from itself');
      up = all[up]?.parent;
    }
  }
}

function each<T>(
  value: unknown,
  where: string,
  most: number,
  make: (one: unknown, at: string, id: string) => T,
): Record<string, T> {
  const all = object(value ?? {}, where);
  if (Object.keys(all).length > most) refuse(where, `has more than ${most}`);
  return Object.fromEntries(
    Object.entries(all).map(([id, one]) => [id, make(one, `${where}.${id}`, id)]),
  );
}

function game(value: unknown): GameData {
  const one = { ...createGame(), ...object(value, 'game') } as Loose;
  for (const key of ['id', 'name', 'version', 'author', 'start']) words(one[key], `game.${key}`);
  words(one['description'], 'game.description', 10_000);
  for (const [name, held] of Object.entries(object(one['variables'], 'game.variables')))
    if (!['number', 'string', 'boolean'].includes(typeof held))
      refuse(`game.variables.${name}`, 'has to be a number, text, true or false');
  if (!Array.isArray(one['saved']) || one['saved'].some((name) => typeof name !== 'string'))
    refuse('game.saved', 'has to be a list of names');
  for (const [name, held] of Object.entries(object(one['input'], 'game.input'))) {
    const action = object(held, `game.input.${name}`);
    if (action['kind'] !== 'button' && action['kind'] !== 'stick')
      refuse(`game.input.${name}.kind`, 'has to be button or stick');
    for (const key of ['keys', 'buttons', 'up', 'down', 'left', 'right'])
      if (
        action[key] !== undefined &&
        (!Array.isArray(action[key]) ||
          (action[key] as unknown[]).some((code) => typeof code !== 'string'))
      )
        refuse(`game.input.${name}.${key}`, 'has to be a list of names');
  }
  data(one['settings'], 'game.settings');
  if (one['theme'] !== undefined) data(one['theme'], 'game.theme');
  if (one['custom'] !== undefined && typeof one['custom'] !== 'boolean')
    refuse('game.custom', 'has to be true or false');
  if (one['online'] !== undefined) {
    const { each: own, ...rest } = object(one['online'], 'game.online');
    data(rest, 'game.online');
    if (own !== undefined && (!Array.isArray(own) || own.some((name) => typeof name !== 'string')))
      refuse('game.online.each', 'has to be a list of names');
  }
  return one as unknown as GameData;
}

/** A project out of something that may be one, with what was left out filled in, or why it is not, in words. */
export function shaped(
  value: unknown,
): { readonly project: ProjectData } | { readonly why: string } {
  try {
    const one = object(value, 'The project');
    const project: ProjectData = {
      game: game(one['game']),
      scenes: each(one['scenes'], 'scenes', MOST.scenes, (held, at, id): SceneData => {
        const scene = object(held, at);
        const made = entities(scene['entities'], `${at}.entities`);
        circles(made, `${at}.entities`);
        return {
          name: scene['name'] === undefined ? id : words(scene['name'], `${at}.name`),
          world: data(scene['world'] ?? {}, `${at}.world`),
          entities: made,
          hud: each(scene['hud'], `${at}.hud`, 200, (item, where) => {
            step(item, where);
            return item as SceneData['hud'][string];
          }),
          rules: rules(scene['rules'], `${at}.rules`),
        };
      }),
      prefabs: each(one['prefabs'], 'prefabs', MOST.prefabs, (held, at, id) => {
        const prefab = object(held, at);
        const made = entities(prefab['entities'], `${at}.entities`);
        circles(made, `${at}.entities`);
        const root =
          prefab['root'] === undefined
            ? (Object.keys(made)[0] ?? '')
            : typeof prefab['root'] === 'string'
              ? prefab['root']
              : refuse(
                  `${at}.root`,
                  'has to be text: the id, under entities, of the thing the others hang from',
                );
        if (made[root] === undefined)
          refuse(`${at}.root`, 'has to be the id of one of its entities');
        return {
          name: prefab['name'] === undefined ? id : words(prefab['name'], `${at}.name`),
          root,
          entities: made,
        };
      }),
      timelines: each(one['timelines'], 'timelines', MOST.timelines, (held, at, id) => {
        const line = object(held, at);
        const { length } = line;
        if (typeof length !== 'number' || !(length > 0) || length > 3600)
          return refuse(`${at}.length`, 'has to be seconds, over 0');
        const tracks = line['tracks'] ?? [];
        if (!Array.isArray(tracks)) return refuse(`${at}.tracks`, 'has to be a list');
        for (const [i, track] of tracks.entries()) {
          const where = `${at}.tracks.${i}`;
          const held = object(track, where);
          words(held['target'], `${where}.target`);
          words(held['property'], `${where}.property`);
          if (!Array.isArray(held['keys']) || held['keys'].length > MOST.keys)
            return refuse(`${where}.keys`, 'has to be a list');
          held['keys'].forEach((key, k) => {
            if (typeof object(key, `${where}.keys.${k}`)['at'] !== 'number')
              refuse(`${where}.keys.${k}.at`, 'has to be seconds');
          });
        }
        return {
          ...line,
          name: line['name'] === undefined ? id : words(line['name'], `${at}.name`),
          length,
          tracks,
        } as ProjectData['timelines'][string];
      }),
      moves: each(one['moves'], 'moves', MOST.moves, (held, at, id): MovesData => {
        const set = object(held, at);
        return {
          name: set['name'] === undefined ? id : words(set['name'], `${at}.name`),
          moves: each(set['moves'], `${at}.moves`, 400, (one, where, key): MoveData => {
            const move = object(one, where);
            const next = move['next'] ?? [];
            if (!Array.isArray(next) || next.length > 40)
              return refuse(`${where}.next`, 'has to be a list');
            return {
              name: move['name'] === undefined ? key : words(move['name'], `${where}.name`),
              data: data(move['data'] ?? {}, `${where}.data`),
              ...(next.length === 0
                ? {}
                : { next: next.map((each, i) => data(each, `${where}.next.${i}`)) }),
            };
          }),
        };
      }),
      screens: each(one['screens'], 'screens', MOST.screens, screen),
      materials: each(
        one['materials'],
        'materials',
        MOST.materials,
        (held, at, id): MaterialData => {
          const made = object(held, at);
          return {
            name: made['name'] === undefined ? id : words(made['name'], `${at}.name`),
            surface: data(made['surface'] ?? {}, `${at}.surface`),
          };
        },
      ),
      animations: each(one['animations'], 'animations', MOST.animations, animation),
      scripts: each(one['scripts'], 'scripts', MOST.scripts, (held, at) =>
        words(held, at, 200_000),
      ),
      code: each(one['code'], 'code', MOST.code, (held, at, path) => {
        if (!CODE.test(path) || path.split('/').includes('..'))
          refuse(at, 'has to be a .ts, .js, .json, .wgsl, .glsl, .css or .txt under code/');
        /* As much as all of it may be: a game that is a program of its own is one file. */
        return words(held, at, 6 * 1024 * 1024);
      }),
      shaders: each(one['shaders'], 'shaders', MOST.shaders, (held, at, path) => {
        if (!isShader(path)) refuse(at, 'has to be a .glsl right under shaders/');
        return words(held, at, 100_000);
      }),
      assets: each(one['assets'], 'assets', MOST.assets, (held, at, path) => {
        const asset = object(held, at);
        if (!/^assets\/[^\\]+$/.test(path) || path.split('/').includes('..'))
          refuse(at, 'has to be under assets/');
        if (typeof asset['size'] !== 'number') refuse(`${at}.size`, 'has to be a number');
        words(asset['kind'], `${at}.kind`);
        return asset as unknown as ProjectData['assets'][string];
      }),
    };
    if (Object.keys(project.scenes).length === 0 && project.game.custom !== true)
      refuse('scenes', 'has to hold a scene');
    return { project };
  } catch (error) {
    if (error instanceof Misshapen) return { why: error.message };
    throw error;
  }
}
