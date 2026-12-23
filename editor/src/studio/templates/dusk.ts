/** Two in a ring over the water as it gets dark: three fights, each harder than the last, or two people at one keyboard. */
import type {
  ComponentData,
  EntityData,
  MovesData,
  ProjectData,
  SceneData,
} from '@driftengine/game';
import { BASIC_MOVES } from '@driftengine/game';
import type { AnimationData } from '@driftengine/game';
import MOTIONS from './dusk/motions.json';
import { many, project, slab, thing } from './kit.ts';

type Look = ComponentData;

const MARA: Look = {
  body: 'real',
  face: 7,
  height: 1.7,
  figure: 0.75,
  build: 0.22,
  muscle: 0.5,
  skin: '#d9a07a',
  hair: 'ponytail',
  hairDrawn: 'strands',
  hairColor: '#2a1712',
  eyes: '#3d6b4a',
  top: 'vest',
  topColor: '#1f8f7d',
  bottoms: 'loose',
  bottomsColor: '#22252e',
  shoes: 'none',
  hands: 'gloves',
  handsColor: '#e9e2d0',
  accent: '#f0b34a',
};
const OSO: Look = {
  body: 'real',
  face: 3,
  eyes: '#3a2416',
  height: 1.9,
  build: 0.62,
  muscle: 0.85,
  shoulders: 1.16,
  skin: '#8a5636',
  hair: 'buzz',
  beard: true,
  hairColor: '#17110e',
  top: 'none',
  bottoms: 'shorts',
  bottomsColor: '#a52a35',
  shoes: 'boots',
  shoesColor: '#1c1c22',
  hands: 'mitts',
  handsColor: '#a52a35',
  accent: '#f2ead8',
};
const VALE: Look = {
  body: 'real',
  face: 11,
  height: 1.8,
  build: 0.28,
  muscle: 0.6,
  skin: '#e8bd9b',
  hair: 'swept',
  hairDrawn: 'strands',
  hairColor: '#c9c3b8',
  eyes: '#54708f',
  top: 'jacket',
  topColor: '#2b2f45',
  bottoms: 'trousers',
  bottomsColor: '#1c1e29',
  shoes: 'boots',
  shoesColor: '#14151b',
  hands: 'gloves',
  handsColor: '#14151b',
  accent: '#c94f6d',
};
const ISKRA: Look = {
  body: 'real',
  face: 9,
  height: 1.76,
  figure: 0.6,
  build: 0.3,
  muscle: 0.75,
  skin: '#6f4530',
  hair: 'short',
  hairDrawn: 'strands',
  hairColor: '#e6e0d2',
  eyes: '#b8762c',
  top: 'plates',
  topColor: '#59452c',
  bottoms: 'trousers',
  bottomsColor: '#2b2a2a',
  shoes: 'boots',
  shoesColor: '#2d241b',
  hands: 'gloves',
  handsColor: '#59452c',
  accent: '#e0a03c',
};

/** Slow, heavy, and in somebody's face: what one fighter has in place of the all-round set. */
const BRAWLER: MovesData = {
  name: 'Brawler',
  moves: {
    jab: {
      name: 'Jab',
      data: {
        input: 'left punch',
        motion: 'heavy-jab',
        startup: 11,
        recovery: 16,
        reach: 1,
        damage: 7,
        onHit: 7,
        onGuard: 0,
      },
      next: [{ move: 'hook' }, { move: 'body', input: 'right punch' }],
    },
    hook: {
      name: 'Hook',
      data: {
        input: 'forward + left punch',
        motion: 'heavy-hook',
        startup: 16,
        recovery: 21,
        height: 'high',
        reach: 1,
        damage: 20,
        onHit: 8,
        onGuard: -5,
        does: 'stagger',
        push: 0.4,
        step: 0.3,
      },
      next: [{ move: 'hammer', input: 'right punch', when: 'hit' }],
    },
    body: {
      name: 'Body blow',
      data: {
        input: 'right punch',
        motion: 'heavy-body',
        startup: 14,
        recovery: 20,
        height: 'mid',
        reach: 1,
        damage: 14,
        onHit: 5,
        onGuard: -4,
        push: 0.3,
        step: 0.3,
      },
      next: [{ move: 'uppercut', input: 'left punch' }],
    },
    uppercut: {
      name: 'Uppercut',
      data: {
        input: 'down-forward + right punch',
        motion: 'heavy-uppercut',
        startup: 17,
        recovery: 31,
        height: 'mid',
        reach: 0.9,
        damage: 18,
        onHit: 20,
        onGuard: -14,
        does: 'launch',
        push: 0.2,
        step: 0.3,
      },
    },
    hammer: {
      name: 'Hammer',
      data: {
        input: 'back + right punch',
        motion: 'heavy-hammer',
        startup: 25,
        recovery: 25,
        height: 'mid',
        reach: 1,
        damage: 30,
        onHit: 12,
        onGuard: -6,
        does: 'down',
        push: 0.3,
        step: 0.5,
      },
    },
    shin: {
      name: 'Shin kick',
      data: {
        input: 'left kick',
        motion: 'shin-kick',
        startup: 17,
        recovery: 22,
        height: 'low',
        reach: 1.05,
        damage: 9,
        onHit: 2,
        onGuard: -12,
        push: 0.1,
      },
    },
    boot: {
      name: 'Boot',
      data: {
        input: 'right kick',
        motion: 'boot',
        startup: 18,
        recovery: 25,
        height: 'mid',
        reach: 1.25,
        damage: 22,
        onHit: 6,
        onGuard: -9,
        does: 'down',
        push: 1.3,
        step: 0.2,
      },
    },
    knee: {
      name: 'Knee',
      data: {
        input: 'forward + right kick',
        motion: 'heavy-knee',
        startup: 18,
        recovery: 23,
        height: 'mid',
        reach: 0.8,
        damage: 20,
        onHit: 9,
        onGuard: -5,
        does: 'stagger',
        step: 0.6,
      },
    },
    throw: {
      name: 'Slam',
      data: {
        input: 'left punch + right punch',
        motion: 'heavy-throw',
        startup: 12,
        recovery: 27,
        height: 'throw',
        reach: 0.8,
        damage: 38,
        step: 0.3,
      },
    },
  },
};

/** The all-round set, each blow with a movement of its own in place of the engine's. */
const ALL_ROUND: MovesData = {
  name: 'All-round',
  moves: Object.fromEntries(
    Object.entries(BASIC_MOVES.moves).map(([id, one]) => {
      const { mirrored: _, ...data } = one.data ?? {};
      return [id, { ...one, data: { ...data, motion: id } }];
    }),
  ),
};

/** What a body does in a fight: no blow and no two of them mixed bend a joint back, and no guard goes through a chest. */
const FIGHTS: ComponentData = { joints: 'hard', solid: true };
/** And how one ends: the last blow has them fall as they were hit. */
const FALLS: ComponentData = { knockedOut: 'limp' };

interface Fight {
  readonly name: string;
  readonly foe: string;
  readonly look: Look;
  readonly fighter: ComponentData;
  readonly hour: number;
  readonly world: ComponentData;
  readonly next: string | null;
}

const WOOD = '#7d5a3c';

function arena({ name, foe, look, fighter, hour, world, next }: Fight): Partial<SceneData> {
  const posts = Array.from({ length: 12 }, (_, i) => {
    const turn = ((i + 0.5) / 12) * Math.PI * 2;
    const far = 7.6;
    return [
      Math.round(Math.sin(turn) * far * 100) / 100,
      0,
      Math.round(Math.cos(turn) * far * 100) / 100,
    ] as [number, number, number];
  });
  const entities: Record<string, EntityData> = {
    sea: thing('Sea', [0, -1.1, 0], {
      water: { size: 0, waves: 0.12, deep: '#12323f', shallow: '#2f6f72' },
    }),
    deck: thing('Ring', [0, -0.25, 0], {
      shape: {
        kind: 'cylinder',
        size: [16, 0.5, 16],
        color: WOOD,
        roughness: 0.75,
      },
      body: {},
    }),
    edge: thing('Edge', [0, -0.45, 0], {
      shape: { kind: 'cylinder', size: [16.7, 0.5, 16.7], color: '#4a3424', roughness: 0.9 },
    }),
    mark: thing('Mark', [0, 0.005, 0], {
      shape: {
        kind: 'ring',
        size: [7.2, 0.02, 7.2],
        color: '#d9c9a0',
        roughness: 0.8,
        shadow: false,
      },
    }),
    ...many('post', posts, (at) =>
      thing('Post', [at[0], 0.55, at[2]], {
        shape: { kind: 'cylinder', size: [0.2, 1.6, 0.2], color: '#5a3f2a', roughness: 0.85 },
      }),
    ),
    ...many(
      'lamp',
      posts.filter((_, i) => i % 2 === 0),
      (at) =>
        thing('Lamp', [at[0], 1.5, at[2]], {
          shape: {
            kind: 'sphere',
            size: [0.34, 0.4, 0.34],
            color: '#ffb968',
            glow: 2.6,
            shadow: false,
          },
          light: { color: '#ffb060', strength: 5, range: 9, flicker: 0.06 },
        }),
    ),
    island: thing('Far island', [-70, -4, -120], {
      shape: { kind: 'cone', size: [90, 30, 60], color: '#2c3b40', roughness: 1, shadow: false },
    }),
    'island-2': thing('Far island', [60, -4, -150], {
      shape: { kind: 'cone', size: [120, 44, 70], color: '#33424a', roughness: 1, shadow: false },
    }),
    'island-3': thing('Far island', [20, -5, 130], {
      shape: { kind: 'cone', size: [110, 34, 60], color: '#2c3b40', roughness: 1, shadow: false },
    }),
    water: thing('Water', [0, 0, 0], { sound: { built: 'water', range: 0, volume: 0.2 } }),
    /* The gate behind the ring, so that there is a back and a front to it. */
    'gate-left': thing('Gate post', [-2.6, 1.9, -8.9], {
      shape: { kind: 'cylinder', size: [0.4, 4.8, 0.4], color: '#8e2f2a', roughness: 0.6 },
    }),
    'gate-right': thing('Gate post', [2.6, 1.9, -8.9], {
      shape: { kind: 'cylinder', size: [0.4, 4.8, 0.4], color: '#8e2f2a', roughness: 0.6 },
    }),
    'gate-beam': slab('Gate beam', [0, 4.62, -8.9], [7.4, 0.36, 0.5], '#8e2f2a', {
      roughness: 0.6,
    }),
    'gate-rail': slab('Gate rail', [0, 3.72, -8.9], [5.9, 0.24, 0.3], '#8e2f2a', {
      roughness: 0.6,
    }),
    camera: thing('Camera', [0, 1.2, 5.5], { camera: { kind: 'versus', fov: 40, smooth: 7 } }),
    player: thing(
      'Mara',
      [-1.2, 0, 0],
      {
        person: { ...MARA, ...FIGHTS },
        fighter: { ...FALLS, moves: 'all-round', wins: 'wins-hips' },
      },
      { tags: ['player'], rotation: [0, 90, 0] },
    ),
    foe: thing(
      foe,
      [1.2, 0, 0],
      { person: { ...look, ...FIGHTS }, fighter: { ...FALLS, ...fighter } },
      { rotation: [0, -90, 0] },
    ),
    match: thing(
      'Match',
      [0, 0, 0],
      { match: { arena: 7.2, atEnd: next === null ? 'over' : 'rules' } },
      {
        rules:
          next === null
            ? []
            : [
                {
                  name: 'Two people play again, one goes on to the next fight',
                  when: { type: 'fight', who: 'player', what: 'match' },
                  if: [{ type: 'variable', variable: 'people', is: '=', value: 1 }],
                  do: [{ type: 'scene', scene: next }],
                },
                {
                  when: { type: 'fight', who: 'player', what: 'match' },
                  if: [{ type: 'variable', variable: 'people', is: '=', value: 2 }],
                  do: [{ type: 'win', text: 'Mara wins' }],
                },
                {
                  when: { type: 'fight', who: 'foe', what: 'match' },
                  if: [{ type: 'variable', variable: 'people', is: '=', value: 2 }],
                  do: [{ type: 'win', text: `${foe} wins` }],
                },
                {
                  when: { type: 'fight', who: 'foe', what: 'match' },
                  if: [{ type: 'variable', variable: 'people', is: '=', value: 1 }],
                  do: [{ type: 'lose', text: `${foe} wins` }],
                },
              ],
      },
    ),
  };
  return {
    name,
    world: {
      music: 'fight',
      musicVolume: 0.26,
      hour,
      clouds: 0.45,
      fog: 0.25,
      shadows: 22,
      bloom: 0.45,
      vignette: 0.28,
      contrast: 1.05,
      ground: false,
      floor: -20,
      ...world,
    },
    entities,
    hud: {
      one: {
        type: 'bar',
        value: 'health1',
        most: 100,
        width: 420,
        height: 20,
        color: '#f2b53c',
        label: 'Mara',
        at: 'top-left',
        x: 36,
        y: 30,
        trail: true,
        flip: true,
      },
      two: {
        type: 'bar',
        value: 'health2',
        most: 100,
        width: 420,
        height: 20,
        color: '#f2b53c',
        label: foe,
        at: 'top-right',
        x: 36,
        y: 30,
        trail: true,
      },
      clock: { type: 'text', text: '{clock}', size: 40, at: 'top', x: 24, y: 26, face: 'narrow' },
      'wins-one': {
        type: 'text',
        text: 'Rounds {wins1}',
        size: 15,
        at: 'top-left',
        x: 36,
        y: 80,
        bold: false,
      },
      'wins-two': {
        type: 'text',
        text: 'Rounds {wins2}',
        size: 15,
        at: 'top-right',
        x: 36,
        y: 80,
        bold: false,
      },
      announce: {
        type: 'text',
        text: '{announce}',
        size: 84,
        at: 'middle',
        x: 24,
        y: 150,
        face: 'narrow',
        color: '#fff3d6',
      },
      'combo-one': {
        type: 'text',
        text: '{combo1}',
        size: 34,
        at: 'left',
        x: 44,
        y: -40,
        face: 'narrow',
        color: '#ffd88a',
      },
      'combo-two': {
        type: 'text',
        text: '{combo2}',
        size: 34,
        at: 'right',
        x: 44,
        y: -40,
        face: 'narrow',
        color: '#ffd88a',
      },
    },
    rules: [
      {
        name: 'Somebody else has the other half of the keyboard',
        when: { type: 'start' },
        if: [{ type: 'variable', variable: 'people', is: '=', value: 2 }],
        do: [{ type: 'change', who: 'foe', property: 'fighter.control', value: 'second' }],
      },
    ],
  };
}

export function dusk(): ProjectData {
  return project(
    {
      name: 'Dusk Ring',
      description:
        'Three of them are waiting on the water. Guard by holding back, throw whoever only guards, and throw up whoever swings at nothing.',
      variables: {
        people: 1,
        health1: 100,
        health2: 100,
        wins1: 0,
        wins2: 0,
        clock: 60,
        round: 1,
        announce: '',
        combo1: '',
        combo2: '',
        name1: '',
        name2: '',
      },
      settings: { accent: '#f2b53c' },
    },
    {
      first: arena({
        name: 'Oso, at dusk',
        foe: 'Oso',
        look: OSO,
        fighter: { control: 'computer', level: 1, moves: 'brawler', wins: 'wins-crossed' },
        hour: 18.4,
        world: { stage: true, stageWords: 'Against Oso, who hits hard and slow' },
        next: 'second',
      }),
      second: arena({
        name: 'Vale, as the lamps are lit',
        foe: 'Vale',
        look: VALE,
        fighter: { control: 'computer', level: 3, moves: 'all-round', wins: 'wins-bow' },
        hour: 19.4,
        world: {
          exposure: 1.3,
          ambient: 1.3,
          stage: true,
          stageWords: 'Against Vale, who waits for a mistake',
        },
        next: 'third',
      }),
      third: arena({
        name: 'Iskra, in the dark',
        foe: 'Iskra',
        look: ISKRA,
        fighter: {
          control: 'computer',
          level: 4,
          power: 1.1,
          moves: 'all-round',
          wins: 'wins-fist',
        },
        hour: 22.5,
        world: {
          exposure: 1.8,
          ambient: 1.5,
          clouds: 0.2,
          stage: true,
          stageWords: 'Against Iskra, the best there is',
        },
        next: null,
      }),
    },
    {
      moves: { brawler: BRAWLER, 'all-round': ALL_ROUND },
      animations: MOTIONS as unknown as Record<string, AnimationData>,
    },
  );
}
