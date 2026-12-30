/**
 * A whole game made of data, played by `@driftengine/game`: one of everything its player can draw and do.
 *
 * `?scene=` picks a yard (`yard`, the default), a drive, a valley by night. `?go=1` skips the first screen. The page's
 * `game` is the player, for whoever drives it from a console or a capture.
 */
import { createRenderer } from '@driftengine/core';
import { SHADER_SAMPLES, createProject, createScene } from '@driftengine/game';
import { GamePlayer, GameView, contentsOf, qualityFor } from '@driftengine/game/player';
import type { EntityData, ProjectData } from '@driftengine/game';
import { TEMPLATES } from '../../editor/src/studio/templates/index.ts';
import { MOTIONS } from '../../packages/game/src/people/motions.ts';
import { hudYard, screensYard } from './gameScreens.ts';
import { PATTERNS } from '../../packages/game/src/project/patternNames.ts';

const asked = new URLSearchParams(location.search);

const box = (
  name: string,
  position: [number, number, number],
  size: [number, number, number],
  color: string,
  more: EntityData['components'] = {},
): EntityData => ({ name, position, components: { shape: { size, color }, body: {}, ...more } });

function yard(): ProjectData {
  const project = createProject('The yard');
  project.game.description =
    'One of everything, in one place. Gather the stars and mind the red ones.';
  project.game.variables = { score: 0, health: 3 };
  const scene = project.scenes['main'] as NonNullable<(typeof project.scenes)[string]>;
  scene.world = { hour: 16.6, clouds: 0.4, fog: 0.12, bloom: 0.35 };
  Object.assign(scene.entities, {
    ground: box('Ground', [0, -0.5, 0], [60, 1, 60], '#7d9a5f'),
    wall: box('Wall', [-8, 1.5, -6], [0.6, 3, 12], '#c9b28f'),
    steps: {
      name: 'Steps',
      position: [6, 0.8, -6],
      components: { shape: { kind: 'stairs', size: [3, 1.6, 4], color: '#a9a39a' }, body: {} },
    },
    deck: box('Deck', [6, 0.8, -10], [3, 1.6, 4], '#a9a39a'),
    ramp: {
      name: 'Ramp',
      position: [1, 0.6, -9],
      components: { shape: { kind: 'ramp', size: [2.5, 1.2, 4], color: '#b78a5a' }, body: {} },
    },
    cone: {
      name: 'Cone',
      position: [-4, 0.6, -2],
      components: {
        shape: { kind: 'cone', size: [0.9, 1.2, 0.9], color: '#e5703a' },
        body: { kind: 'loose', mass: 4 },
      },
    },
    ring: {
      name: 'Ring',
      position: [6, 3.4, -10],
      rotation: [90, 0, 0],
      components: {
        shape: {
          kind: 'ring',
          size: [1.6, 0.4, 1.6],
          color: '#f5c542',
          glow: 1.2,
          metalness: 1,
          roughness: 0.25,
        },
        motion: { kind: 'spin', axis: [0, 0, 1], speed: 70 },
      },
    },
    glass: {
      name: 'Glass',
      position: [-3, 1, 3],
      components: {
        shape: { size: [2, 2, 0.15], color: '#9fd8ff', opacity: 0.35, roughness: 0.05 },
        body: {},
      },
    },
    ball: {
      name: 'Ball',
      position: [2, 3, 1],
      components: {
        shape: { kind: 'sphere', size: [1, 1, 1], color: '#d9dde6', metalness: 1, roughness: 0.15 },
        body: { kind: 'loose', mass: 8, bounce: 0.6 },
      },
    },
    fire: {
      name: 'Fire',
      position: [-5, 0.1, -8],
      components: {
        particles: { kind: 'fire', spread: 0.25 },
        light: { color: '#ff9a45', strength: 7, range: 9, flicker: 0.3 },
        sound: { built: 'fire', range: 10 },
      },
    },
    lamp: {
      name: 'Lamp',
      position: [-7, 3.2, 2],
      rotation: [-90, 0, 0],
      components: { light: { kind: 'spot', color: '#9ec1ff', strength: 22, range: 12, angle: 70 } },
    },
    pond: {
      name: 'Pond',
      position: [14, 0.12, 6],
      components: { water: { size: 10, waves: 0.05 } },
    },
    grass: {
      name: 'Grass',
      position: [-14, 0, 10],
      components: { scatter: { kind: 'grass', count: 2600, area: 16 } },
    },
    flowers: {
      name: 'Flowers',
      position: [-14, 0, 10],
      components: { scatter: { kind: 'flowers', count: 160, area: 16, seed: 4 } },
    },
    trees: {
      name: 'Trees',
      position: [0, 0, 0],
      components: { scatter: { kind: 'trees', count: 26, area: 58, clear: 19, seed: 3 } },
    },
    pines: {
      name: 'Pines',
      position: [0, 0, 0],
      components: { scatter: { kind: 'pines', count: 22, area: 58, clear: 20, seed: 9 } },
    },
    stones: {
      name: 'Stones',
      position: [0, 0, 0],
      components: { scatter: { kind: 'stones', count: 24, area: 50, clear: 10, seed: 2 } },
    },
    guard: {
      name: 'Guard',
      position: [-2, 0.9, -12],
      tags: ['danger'],
      components: {
        shape: { kind: 'capsule', size: [0.7, 1.8, 0.7], color: '#e5484d' },
        mind: {
          kind: 'patrol',
          points: [
            [0, 0, 0],
            [7, 0, 0],
          ],
          speed: 2.5,
        },
      },
    },
    sign: {
      name: 'Sign',
      position: [6, 4.6, -10],
      components: { label: { text: 'Up here', size: 20 } },
    },
  } satisfies Record<string, EntityData>);
  const star = (x: number, y: number, z: number): EntityData => ({
    name: 'Star',
    position: [x, y, z],
    tags: ['star'],
    components: {
      shape: { kind: 'sphere', size: [0.45, 0.45, 0.45], color: '#ffd24a', glow: 1.6 },
      pickup: {},
      motion: { kind: 'bob', speed: 60, amount: 0.12 },
    },
  });
  [
    [3, 0.7, 3],
    [-3, 0.7, -5],
    [6, 2.4, -10],
    [1, 1.9, -10],
    [9, 0.7, 1],
  ].forEach(
    (at, i) =>
      (scene.entities[`star-${i}`] = star(at[0] as number, at[1] as number, at[2] as number)),
  );
  const player = scene.entities['player'] as EntityData;
  player.position = [0, 0.95, 6];
  player.components = {
    ...player.components,
    health: { amount: 3, atZero: 'lose', shown: 'health' },
    launcher: {},
  };
  scene.entities['camera'] = {
    name: 'Camera',
    position: [0, 5, 9],
    components: { camera: { kind: 'follow', distance: 8, height: 4 } },
  };
  scene.hud = {
    stars: { type: 'counter', value: 'score' },
    health: { type: 'bar', value: 'health', most: 3, label: 'Health' },
  };
  scene.rules = [
    { when: { type: 'none', tag: 'star' }, do: [{ type: 'win', text: 'Every star!' }] },
  ];
  return project;
}

function drive(): ProjectData {
  const project = createProject('The drive');
  const scene = createScene('Drive');
  project.scenes['main'] = scene;
  scene.world = { hour: 18.4, clouds: 0.5, fog: 0.2, shadows: 60 };
  scene.entities = {
    land: {
      name: 'Land',
      components: {
        terrain: { size: 300, height: 14, hills: 60, flat: 40 },
        body: { friction: 0.9 },
      },
    },
    car: {
      name: 'Car',
      position: [0, 1.4, 0],
      tags: ['player'],
      components: {
        shape: { size: [1.8, 0.7, 4], color: '#c8323a', roughness: 0.25, metalness: 0.4 },
        vehicle: {},
      },
    },
    cabin: {
      name: 'Cabin',
      parent: 'car',
      position: [0, 0.6, -0.2],
      components: { shape: { size: [1.5, 0.6, 2], color: '#1d222c', roughness: 0.1 } },
    },
    pines: {
      name: 'Pines',
      components: { scatter: { kind: 'pines', count: 260, area: 280, clear: 22, size: 1.5 } },
    },
    grass: {
      name: 'Grass',
      components: { scatter: { kind: 'grass', count: 9000, area: 70, size: 1.1 } },
    },
    camera: {
      name: 'Camera',
      position: [0, 4, 9],
      components: { camera: { kind: 'follow', behind: true, distance: 8, height: 2.6, fov: 68 } },
    },
  };
  return project;
}

function night(): ProjectData {
  const project = yard();
  project.game.name = 'The yard, at night';
  const scene = project.scenes['main'] as NonNullable<(typeof project.scenes)[string]>;
  scene.world = {
    ...scene.world,
    hour: 23.5,
    bloom: 0.6,
    weather: asked.get('weather') ?? 'clear',
  };
  return project;
}

/** People side by side: `?scene=people` for what they can look like, `?scene=motions` for what they can do. */
function crowd(
  looks: readonly (readonly [string, Record<string, string | number | boolean>])[],
  across: number,
  gap: number,
): ProjectData {
  const project = createProject('People');
  const rows = Math.ceil(looks.length / across);
  /* `?eye=0,1.5,3,-5`: where it is seen from, and how far down it looks. */
  const eye = (asked.get('eye') ?? '')
    .split(',')
    .filter((one) => one !== '')
    .map(Number);
  project.scenes = {
    main: {
      ...createScene('People'),
      world: {
        hour: 15.4,
        clouds: 0.3,
        fog: 0.02,
        shadows: 30,
        groundColor: '#8d9097',
        ground: true,
      },
      entities: {
        camera: {
          name: 'Camera',
          position: [eye[0] ?? 0, eye[1] ?? 1.55 + rows * 0.9, eye[2] ?? 3.3 + across * gap * 0.62],
          rotation: [eye[3] ?? -9 - rows * 4, 0, 0],
          components: { camera: { kind: 'still', fov: 38 } },
        },
        ...Object.fromEntries(
          looks.map(([name, look], i) => [
            `one-${i}`,
            {
              name,
              position: [
                ((i % across) - (across - 1) / 2) * gap,
                0,
                -Math.floor(i / across) * gap * 1.5,
              ] as [number, number, number],
              components: { person: look },
            },
          ]),
        ),
      },
    },
  };
  return project;
}
const LOOKS: readonly (readonly [string, Record<string, string | number | boolean>])[] = [
  ['Ordinary', {}],
  [
    'Boxer',
    {
      height: 1.84,
      muscle: 0.9,
      build: 0.42,
      shoulders: 1.12,
      skin: '#7a4a30',
      hair: 'buzz',
      top: 'none',
      bottoms: 'shorts',
      bottomsColor: '#b02a30',
      hands: 'mitts',
      handsColor: '#b02a30',
      shoes: 'boots',
      shoesColor: '#1f1f24',
      accent: '#f0e9da',
    },
  ],
  [
    'Runner',
    {
      height: 1.68,
      figure: 0.85,
      build: 0.22,
      muscle: 0.4,
      skin: '#e0ac86',
      hair: 'ponytail',
      hairColor: '#8a4a22',
      top: 'vest',
      topColor: '#e0503c',
      bottoms: 'shorts',
      bottomsColor: '#20232b',
      accent: '#20232b',
    },
  ],
  [
    'Traveller',
    {
      height: 1.78,
      skin: '#d6a27c',
      hair: 'swept',
      hairColor: '#5b3a20',
      beard: true,
      top: 'coat',
      topColor: '#5a4632',
      bottoms: 'trousers',
      bottomsColor: '#39332c',
      shoes: 'boots',
      shoesColor: '#3a2a1d',
      accent: '#c9bda4',
      hands: 'gloves',
    },
  ],
  [
    'Knight',
    {
      height: 1.86,
      muscle: 0.6,
      shoulders: 1.1,
      top: 'plates',
      topColor: '#4b5160',
      bottoms: 'trousers',
      bottomsColor: '#3a3f4b',
      shoes: 'boots',
      shoesColor: '#5b6270',
      accent: '#aeb6c4',
      headwear: 'helmet',
      headwearColor: '#aeb6c4',
      hands: 'gloves',
      handsColor: '#4b5160',
    },
  ],
  [
    'Dancer',
    {
      height: 1.7,
      figure: 1,
      build: 0.2,
      skin: '#a96f4b',
      hair: 'long',
      hairColor: '#17110e',
      top: 'tshirt',
      topColor: '#f1c04c',
      bottoms: 'skirt',
      bottomsColor: '#2f6f6a',
      shoes: 'trainers',
      accent: '#c2483c',
    },
  ],
  [
    'Baker',
    {
      height: 1.72,
      build: 0.95,
      muscle: 0.1,
      skin: '#e6b795',
      hair: 'none',
      beard: true,
      hairColor: '#a35a2a',
      top: 'shirt',
      topColor: '#eeeae0',
      bottoms: 'loose',
      bottomsColor: '#59616e',
      headwear: 'hat',
      headwearColor: '#d9cfae',
      accent: '#7a4c2c',
    },
  ],
  [
    'Child',
    {
      height: 1.16,
      head: 1.5,
      build: 0.4,
      muscle: 0.1,
      legs: 0.9,
      shoulders: 0.94,
      skin: '#c58a63',
      hair: 'curly',
      hairColor: '#20140e',
      top: 'jacket',
      topColor: '#3c7bd0',
      bottoms: 'trousers',
      bottomsColor: '#7c5a3a',
      headwear: 'none',
      accent: '#f2f0ea',
    },
  ],
];
/* `?template=` plays one of the games the studio starts people with. */
const template = TEMPLATES.find((one) => one.id === asked.get('template'));
const scenes: Record<string, () => ProjectData> = { yard, drive, night };
scenes['people'] = () => crowd(LOOKS, 8, 1.25);
scenes['motions'] = () =>
  crowd(
    (asked.get('show') ?? Object.keys(MOTIONS).join())
      .split(',')
      .map(
        (name, i) =>
          [name, { ...LOOKS[i % 4 === 3 ? 2 : ((i % 4) as number)]?.[1], motion: name }] as const,
      ),
    Number(asked.get('across') ?? 11),
    1.5,
  );
/* `?scene=brought&models=tmp/a.glb,tmp/b.fbx&show=guard`: people from somewhere else doing what ours do, one of ours beside them. */
scenes['brought'] = () => {
  const motion = asked.get('show') ?? '';
  const files = (asked.get('models') ?? '').split(',');
  const made = crowd(
    [['Ours', { motion }], ...files.map((file) => [file, {}] as const)],
    files.length + 1,
    1.5,
  );
  for (const [i, one] of Object.values(made.scenes['main']?.entities ?? {})
    .filter((each) => each.components?.['person'] !== undefined)
    .entries())
    if (i > 0)
      one.components = {
        model: {
          file: `assets/${files[i - 1]}`,
          height: 1.8,
          animation: motion,
          clips: asked.get('clips') === null ? null : `assets/${asked.get('clips')}`,
        },
      };
    else if (asked.get('clips') !== null)
      one.components = { person: { motion, clips: `assets/${asked.get('clips')}` } };
  return made;
};
/* `?scene=held&models=tmp/a.glb&show=run`: what hands, heads, backs and belts hold, on ours and on people from elsewhere. */
scenes['held'] = () => {
  const made = (asked.get('models') === null ? scenes['motions'] : scenes['brought'])?.();
  if (made === undefined) throw new Error('There is nobody to hold anything.');
  const { entities } = made.scenes['main'] as NonNullable<(typeof made.scenes)[string]>;
  const arm = asked.get('arm') ?? 'free';
  const metal = { color: '#d5dbe2', roughness: 0.25, metalness: 0.9 };
  for (const id of Object.keys(entities).filter((one) => one.startsWith('one-'))) {
    const on = (
      name: string,
      held: object,
      position: [number, number, number],
      shape: object,
    ): void => {
      entities[`${id}-${name}`] = {
        name,
        parent: id,
        position,
        components: { held: { ...held }, shape: { ...shape } },
      };
    };
    on('blade', { at: 'right-hand', arm }, [0, 0.42, 0], { size: [0.015, 0.84, 0.06], ...metal });
    on('barrel', { at: 'left-hand', arm }, [0, 0.05, 0.1], {
      size: [0.045, 0.07, 0.3],
      color: '#e5484d',
    });
    on('hat', { at: 'head' }, [0, 0.04, 0], {
      kind: 'cone',
      size: [0.3, 0.3, 0.3],
      color: '#2b8fd8',
    });
    on('pack', { at: 'back' }, [0, 0, -0.08], { size: [0.3, 0.38, 0.15], color: '#8a5a34' });
    on('pouch', { at: 'belt' }, [0.03, 0, 0], { size: [0.06, 0.12, 0.12], color: '#3f7d4d' });
  }
  return made;
};
/* `?scene=patterns`: every surface made from numbers, on a wall and a ball each. */
scenes['patterns'] = () => {
  const made = crowd([], 9, 1.5);
  const names = Object.keys(PATTERNS);
  const colors = [
    '#a9774a',
    '#8a5a34',
    '#a8573c',
    '#8d8a84',
    '#d8d4ca',
    '#a9a8a4',
    '#d9cdb4',
    '#4a4b50',
    '#8e959e',
    '#5f8a3c',
    '#8a6a48',
    '#d8c08c',
    '#8b857c',
    '#3f5f8f',
    '#e8e8e8',
    '#a44a34',
    '#9aa0aa',
  ];
  const scene = made.scenes['main'];
  if (scene !== undefined)
    for (const [i, name] of names.entries()) {
      const [x, y] = [(i % 6) * 2.3 - 5.75, 4.4 - Math.floor(i / 6) * 2.15];
      scene.entities[`wall-${name}`] = {
        name,
        position: [x, y, 0],
        components: {
          shape: {
            size: [2.2, 2.05, 0.2],
            color: colors[i] ?? '#ffffff',
            pattern: name,
            roughness: 0.9,
          },
        },
      };
      scene.entities[`ball-${name}`] = {
        name,
        position: [x + 0.55, y - 0.55, 0.5],
        components: {
          shape: {
            kind: 'sphere',
            size: [0.8, 0.8, 0.8],
            color: colors[i] ?? '#ffffff',
            pattern: name,
            roughness: 0.9,
          },
        },
      };
    }
  return made;
};
/* `?scene=floors`: ground looked into with water in it, a polished floor of tiles and a glass on the wall, which show the game
   itself. `&depth=0`, `&puddles=0` and `&mirror=0` leave each out. */
scenes['floors'] = () => {
  const made = crowd([], 6, 1.2);
  const scene = made.scenes['main'];
  if (scene === undefined) return made;
  const said = (name: string, usual: number): number => Number(asked.get(name) ?? usual);
  const [depth, puddles, mirror] = [said('depth', 0.05), said('puddles', 0.45), said('mirror', 1)];
  scene.world = { hour: said('hour', 18.2), clouds: 0.4, fog: 0.02, shadows: 30, ground: false };
  const shape = (
    name: string,
    position: [number, number, number],
    size: [number, number, number],
    more: Record<string, string | number>,
  ): void => {
    scene.entities[name] = { name, position, components: { shape: { size, ...more } } };
  };
  const stones = { pattern: 'cobbles', color: '#a39c90', roughness: 0.7, depth, puddles, mirror };
  shape('street', [0, -0.1, 4], [14, 0.2, 8], stones);
  const tile = { color: '#2c3036', roughness: 0.12, mirror };
  for (let i = 0; i < 14; i += 1)
    shape(
      `tile-${i}`,
      [(i % 7) * 2 - 6, 0.05, -1.05 - Math.floor(i / 7) * 2],
      [1.98, 0.1, 1.98],
      tile,
    );
  shape('wall', [0, 2, -4.2], [14, 4, 0.2], {
    pattern: 'bricks',
    color: '#a8573c',
    roughness: 0.9,
    depth: depth * 0.4,
  });
  shape('glass', [2.4, 1.7, -4.06], [2.6, 2.4, 0.04], {
    color: '#e8edf2',
    roughness: 0.02,
    metalness: 1,
    mirror,
  });
  shape('post', [-2.6, 1, -1.6], [0.3, 2, 0.3], { color: '#d9552b' });
  shape('ball', [-0.4, 0.55, -2], [0.9, 0.9, 0.9], { kind: 'sphere', color: '#2b8fd8' });
  shape('bulb', [-2.6, 2.15, -1.6], [0.3, 0.3, 0.3], { kind: 'sphere', color: '#ffd9a0', glow: 3 });
  shape('crate', [1.4, 0.4, 2.2], [0.8, 0.8, 0.8], { pattern: 'planks', color: '#b98a54' });
  scene.entities['lamp'] = {
    name: 'Lamp',
    position: [-2.6, 2.1, -1.2],
    components: { light: { color: '#ffb066', strength: 9, range: 9 } },
  };
  return made;
};
/* `?scene=road&edge=pavement&barriers=rails&hour=21`: a circuit over hills, seen from above or driven with `go=1`. */
scenes['road'] = () => {
  const made = drive();
  const scene = Object.values(made.scenes)[0];
  if (scene === undefined) return made;
  const say = (name: string, otherwise: string): string => asked.get(name) ?? otherwise;
  scene.world = { ...scene.world, hour: Number(say('hour', '16')), shadows: 90, fog: 0.12 };
  const eye = say('eye', '-40,46,20,-38,-70').split(',').map(Number);
  scene.entities = {
    land: {
      name: 'Land',
      components: { terrain: { size: 420, height: 16, hills: 60, seed: 5 }, body: {} },
    },
    road: {
      name: 'Road',
      position: [0, 2, 0],
      components: {
        road: {
          loop: true,
          width: Number(say('width', '10')),
          edge: say('edge', 'kerbs'),
          barriers: say('barriers', 'none'),
          marks: say('marks', 'dashes'),
          start: true,
          lamps: Number(say('lamps', '0')),
        },
      },
    },
    trees: {
      name: 'Trees',
      components: { scatter: { kind: 'trees', count: 400, area: 300, clear: 0, size: 1.6 } },
    },
    grass: {
      name: 'Grass',
      position: [10, 0, 20],
      components: { scatter: { kind: 'grass', count: 9000, area: 120 } },
    },
    car: {
      name: 'Car',
      position: [0, 3.2, 4],
      tags: ['player'],
      components: { shape: { size: [1.8, 0.6, 4], color: '#c8323a' }, vehicle: {} },
    },
    camera: {
      name: 'Camera',
      position: [eye[0] ?? 0, eye[1] ?? 0, eye[2] ?? 0],
      rotation: [eye[3] ?? 0, eye[4] ?? 0, 0],
      components: {
        camera:
          asked.get('drive') === '1'
            ? { kind: 'follow', behind: true, distance: 6.5, height: 2.4 }
            : { kind: 'still', fov: 50 },
      },
    },
  };
  return made;
};
/* `?scene=cars`: every kind of car made from numbers. */
scenes['cars'] = () => {
  const made = crowd([], 4, 1.5);
  const scene = made.scenes['main'];
  if (scene !== undefined)
    for (const [i, kind] of [
      'hatch',
      'saloon',
      'coupe',
      'sports',
      'muscle',
      'offroad',
      'pickup',
      'van',
    ].entries())
      scene.entities[kind] = {
        name: kind,
        position: [(i % 4) * 4 - 6, 0, -Math.floor(i / 4) * 6],
        rotation: [0, Number(asked.get('turn') ?? 32), 0],
        components: {
          car: {
            kind,
            color:
              [
                '#e0a020',
                '#2b4f86',
                '#c8323a',
                '#e8641c',
                '#1d1f24',
                '#3f5a3a',
                '#d8d4ca',
                '#f2f2ee',
              ][i] ?? '#ffffff',
            stripes: kind === 'muscle' || kind === 'sports',
            spoiler: ['sports', 'coupe', 'muscle'].includes(kind),
          },
        },
      };
  return made;
};
/**
 * `?scene=real`: real people side by side. `?look=` is one look or a list of them as JSON, laid over the ordinary one,
 * `?eye=x,y,z,tilt,turn` and `?fov=` the camera, `?hour=` the light, `?turn=` which way they stand and `?fine=0..2` how finely
 * they are made.
 */
scenes['real'] = () => {
  const made = createProject('People');
  const scene = made.scenes['main'] as NonNullable<(typeof made.scenes)[string]>;
  const said = JSON.parse(asked.get('look') ?? '[{}]') as object | object[];
  const looks = Array.isArray(said) ? said : [said];
  const [x = 0, y = 1.2, z = 4.2, tilt = -3, turn = 0] = (asked.get('eye') ?? '')
    .split(',')
    .filter(Boolean)
    .map(Number);
  scene.world = { hour: Number(asked.get('hour') ?? 9.6), clouds: 0, fog: 0, bloom: 0.1 };
  scene.entities = {
    ground: box('Ground', [0, -0.5, 0], [60, 1, 60], '#8c8f94'),
    wall: box('Wall', [0, 3, -5], [40, 10, 0.4], '#9aa0a8'),
    camera: {
      name: 'Camera',
      position: [x, y, z],
      rotation: [tilt, turn, 0],
      components: { camera: { kind: 'still', fov: Number(asked.get('fov') ?? 34) } },
    },
    ...Object.fromEntries(
      looks.map((look, i): [string, EntityData] => [
        `person${i}`,
        {
          name: `Person ${i}`,
          position: [(i - (looks.length - 1) / 2) * Number(asked.get('apart') ?? 0.95), 0, 0],
          rotation: [0, Number(asked.get('turn') ?? 12), 0],
          components: { person: { body: 'real', ...look } },
        },
      ]),
    ),
  };
  return made;
};
/** `?scene=signs`: pictures of the project's own on its shapes, one with holes, which are packed for the card and stand the right way up. */
scenes['signs'] = () => {
  const made = createProject('Signs');
  const scene = made.scenes['main'] as NonNullable<(typeof made.scenes)[string]>;
  scene.world = { hour: 11, clouds: 0, fog: 0, bloom: 0 };
  const sign = (x: number, texture: string): EntityData => ({
    name: texture,
    position: [x, 1.2, 0],
    components: { shape: { size: [2, 2, 0.2], color: '#ffffff', texture, textureScale: 0.5 } },
  });
  scene.entities = {
    ground: box('Ground', [0, -0.5, 0], [60, 1, 60], '#8c8f94'),
    camera: {
      name: 'Camera',
      position: [0, 1.3, 4.4],
      components: { camera: { kind: 'still', fov: 45 } },
    },
    left: sign(-1.2, 'made/sign.png'),
    right: sign(1.2, 'made/leaves.png'),
  };
  return made;
};
/** Files that are drawn here and are nowhere. */
async function drawnFile(path: string): Promise<Blob | null> {
  const on = new OffscreenCanvas(512, 512);
  const pen = on.getContext('2d') as OffscreenCanvasRenderingContext2D;
  if (path === 'made/sign.png') {
    pen.fillStyle = '#22456b';
    pen.fillRect(0, 0, 512, 512);
    pen.fillStyle = '#ffd35c';
    pen.font = 'bold 120px sans-serif';
    pen.fillText('NORTH', 40, 160);
    pen.fillRect(40, 400, 200, 20);
  } else if (path === 'made/leaves.png')
    for (let i = 0; i < 90; i += 1) {
      pen.fillStyle = `hsl(${80 + ((i * 37) % 60)} 60% ${25 + ((i * 13) % 30)}%)`;
      pen.beginPath();
      pen.ellipse((i * 397) % 512, (i * 241) % 512, 40, 13, i, 0, Math.PI * 2);
      pen.fill();
    }
  else return null;
  return await on.convertToBlob();
}
scenes['screens'] = screensYard;
scenes['hud'] = hudYard;
const project = (template?.make ?? scenes[asked.get('scene') ?? 'yard'] ?? yard)();
/* `?world.weather=snow&world.hour=9` says something else of every scene's world: a number where it reads as one. */
for (const [name, value] of asked) {
  if (!name.startsWith('world.')) continue;
  for (const scene of Object.values(project.scenes))
    scene.world = {
      ...scene.world,
      [name.slice(6)]: value !== '' && Number.isFinite(Number(value)) ? Number(value) : value,
    };
}
/* `?hud=engine` has the engine draw what lies over it, to be held against the page's. */
if (asked.get('hud') !== null) project.game.settings['hud'] = asked.get('hud');
/* `?shade=1` lays a shader over the whole picture, for what is drawn under one. */
if (asked.get('shade') === '1') {
  project.shaders['shaders/old-film.glsl'] = SHADER_SAMPLES.picture;
  for (const scene of Object.values(project.scenes))
    scene.entities['film'] = { name: 'Film', components: { oldFilm: {} } };
}
const canvas = document.querySelector<HTMLCanvasElement>('#game');
if (canvas === null) throw new Error('no canvas');
/* A file beside this page under `public/`, which is never committed: `assets/tmp/somebody.glb` is `public/tmp/somebody.glb`. */
const assets = {
  read: async (path: string): Promise<Blob | null> => {
    const drawn = await drawnFile(path);
    if (drawn !== null) return drawn;
    const answer = await fetch(`/${path.replace(/^assets\//, '')}`);
    return answer.ok ? answer.blob() : null;
  },
};
/* `?quality={"hdrScene":false}` goes over what the game asks for, to find which option a defect belongs to. */
const { renderer } = await createRenderer(canvas, {
  ...qualityFor('high', contentsOf(project)),
  ...(JSON.parse(asked.get('quality') ?? '{}') as object),
});
renderer.resize();
const game = await GamePlayer.create({
  canvas,
  project,
  assets,
  view: new GameView(renderer, assets, {
    people: Math.max(0, Math.min(2, Number(asked.get('fine') ?? 0))) as 0 | 1 | 2,
  }),
  immediate: asked.get('go') === '1',
  log: (line) => console.info(`[game] ${line.level}: ${line.text}`),
});
(globalThis as { game?: GamePlayer }).game = game;
