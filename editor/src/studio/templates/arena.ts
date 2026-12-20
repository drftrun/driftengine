/** Seen from above: robots come from four doors, and bolts answer them. */
import type {
  EntityData,
  ProjectData,
  Rule,
  ScreenData,
  ScreenNode,
  Triple,
} from '@driftengine/game';
import { many, player, project, slab, thing } from './kit.ts';

const WALL = '#76809c';

const door = (at: Triple, prefab: string, first: number, every: number): EntityData =>
  thing('Door', at, {
    shape: { size: [3.2, 0.12, 3.2], color: '#e5484d', glow: 0.9, shadow: false },
    spawner: { prefab, first, every, alive: 4 },
    light: { color: '#ff5a50', strength: 3, range: 7 },
  });

const words = (text: string, more: Partial<ScreenNode> = {}): ScreenNode => ({
  type: 'text',
  text,
  ...more,
});

/** Something the bench fits once, for scrap: what it is and does, and its price until it is in place. */
const part = (
  name: string,
  does: string,
  cost: number,
  had: string,
  fits: NonNullable<Rule['do']>,
): ScreenNode => ({
  type: 'button',
  width: 'grow',
  sound: 'metal',
  if: [
    { type: 'variable', variable: had, is: '=', value: false },
    { type: 'variable', variable: 'scrap', is: '>=', value: cost },
  ],
  do: [
    { type: 'add', variable: 'scrap', amount: -cost },
    { type: 'set', variable: had, value: true },
    ...fits,
  ],
  children: [
    {
      type: 'column',
      width: 'grow',
      gap: 2,
      children: [words(name, { bold: true }), words(does, { style: 'small', color: '#b3bdd6' })],
    },
    words(`${cost} scrap`, {
      if: [{ type: 'variable', variable: had, is: '=', value: false }],
    }),
    words('Fitted', {
      color: '#35e0b0',
      if: [{ type: 'variable', variable: had, is: '=', value: true }],
    }),
  ],
});

/** Drawn by the engine: it holds the floor while somebody stands at the bench, and is worked by keys, a pad or a thumb. */
const bench: ScreenData = {
  name: 'The bench',
  holds: true,
  root: {
    type: 'panel',
    width: 'grow',
    height: 'grow',
    align: 'center',
    justify: 'center',
    color: '#0a0d16',
    opacity: 0.55,
    lineWidth: 0,
    radius: 0,
    lifted: false,
    children: [
      {
        type: 'panel',
        width: 440,
        children: [
          {
            type: 'row',
            width: 'grow',
            justify: 'between',
            children: [words('The bench', { style: 'title' }), words('{scrap} scrap')],
          },
          part('A quicker trigger', 'Half as many bolts again', 6, 'quick', [
            { type: 'change', who: 'player', property: 'launcher.every', value: 0.1 },
          ]),
          part('Lighter boots', 'Faster than anything on the floor', 5, 'light', [
            { type: 'change', who: 'player', property: 'character.speed', value: 9 },
          ]),
          {
            type: 'button',
            width: 'grow',
            sound: 'metal',
            if: [
              { type: 'variable', variable: 'health', is: '<', value: 5 },
              { type: 'variable', variable: 'scrap', is: '>=', value: 4 },
            ],
            do: [
              { type: 'add', variable: 'scrap', amount: -4 },
              { type: 'damage', who: 'player', amount: -2 },
            ],
            children: [
              {
                type: 'column',
                width: 'grow',
                gap: 6,
                children: [
                  words('Charge the battery', { bold: true }),
                  {
                    type: 'bar',
                    value: 'health',
                    most: 5,
                    width: 160,
                    height: 8,
                    color: '#35e0b0',
                  },
                ],
              },
              words('4 scrap'),
            ],
          },
          {
            type: 'button',
            look: 'main',
            text: 'Back to work',
            width: 'grow',
            do: [{ type: 'screen', item: 'bench', how: 'hide' }],
          },
        ],
      },
    ],
  },
};

/** Over the bench, on the floor itself. */
const sign: ScreenData = {
  name: 'Over the bench',
  root: {
    type: 'panel',
    way: 'across',
    align: 'center',
    opacity: 1,
    padding: 14,
    gap: 12,
    children: [words('Bench', { bold: true }), words('{scrap} scrap', { color: '#8ff0ff' })],
  },
};

/** Over a robot that takes eight. */
const strength: ScreenData = {
  name: 'Over a heavy robot',
  root: {
    type: 'bar',
    value: 'health.left',
    most: 'health.amount',
    width: 150,
    height: 14,
    color: '#ffb13e',
    trail: true,
  },
};

export function arena(): ProjectData {
  return project(
    {
      name: 'Night Shift',
      description:
        'The robots do not know the factory has closed. Last until you have switched off thirty.',
      variables: { score: 0, health: 5, best: 0, scrap: 0, quick: false, light: false },
      saved: ['best'],
    },
    {
      floor: {
        name: 'The factory floor',
        world: {
          music: 'chase',
          musicVolume: 0.22,
          sky: 'plain',
          top: '#5c6f9c',
          horizon: '#8b9bc4',
          sun: 0.9,
          sunAt: [0.35, 0.85, 0.4],
          sunColor: '#ffe2bd',
          ambient: 0.85,
          fog: 0,
          bloom: 0.6,
          vignette: 0.3,
        },
        entities: {
          floor: slab('Floor', [0, 0, 0], [34, 1, 34], '#56607a', { roughness: 0.4 }),
          ...many(
            'wall',
            [
              [0, 1.6, -17],
              [0, 1.6, 17],
              [-17, 1.6, 0],
              [17, 1.6, 0],
            ],
            (top, i) => slab('Wall', top, i < 2 ? [35, 2.6, 1] : [1, 2.6, 33], WALL),
          ),
          ...many(
            'crate',
            [
              [-7, 1.4, -6],
              [7, 1.4, -6],
              [-7, 1.4, 6],
              [7, 1.4, 6],
            ],
            (top) => slab('Crate', top, [2.6, 1.4, 2.6], '#c58b3f', { roughness: 0.7 }),
          ),
          ...many(
            'strip',
            [
              [0, 0.02, -9],
              [0, 0.02, 9],
            ],
            (at) =>
              thing('Light strip', at, {
                shape: { size: [10, 0.05, 0.18], color: '#59d8ff', glow: 2.2, shadow: false },
              }),
          ),
          ...many(
            'drum',
            [
              [-12, 0.7, 11],
              [-11, 0.7, 12.2],
              [12, 0.7, -11],
              [12.6, 0.7, -12.3],
            ],
            (at) =>
              thing('Drum', at, {
                shape: {
                  kind: 'cylinder',
                  size: [0.9, 1.3, 0.9],
                  color: '#3e9bdd',
                  metalness: 0.4,
                  roughness: 0.4,
                },
                body: { kind: 'loose', mass: 18 },
              }),
          ),
          player: player(
            [0, 0, 0],
            {
              hair: 'buzz',
              skin: '#8a5a3c',
              top: 'jacket',
              topColor: '#f5a524',
              bottoms: 'trousers',
              bottomsColor: '#23262e',
              shoes: 'boots',
              shoesColor: '#15171c',
            },
            {
              character: { height: 1.7, speed: 7, moves: 'world', jumpHeight: 0 },
              health: { amount: 5, atZero: 'lose', shown: 'health', safe: 1.2 },
              launcher: { prefab: 'bolt', speed: 26, every: 0.16, life: 1.2, from: [0, 0.1, 0.9] },
              light: { color: '#ffd9a0', strength: 3, range: 8 },
            },
          ),
          barrel: {
            ...thing('Blaster', [0, 0.055, 0.1], {
              held: { arm: 'aim' },
              shape: { size: [0.05, 0.08, 0.34], color: '#2a2f3b', metalness: 0.8, roughness: 0.3 },
            }),
            parent: 'player',
          },
          bench: {
            ...slab('Bench', [5.2, 0.95, 0.4], [2.2, 0.16, 1.1], '#8a94ad', {
              metalness: 0.5,
              roughness: 0.4,
            }),
            rules: [
              {
                when: { type: 'near', reach: 2.4, hint: 'Use the bench with {use}' },
                do: [{ type: 'screen', item: 'bench', how: 'show' }],
              },
            ],
          },
          'bench-foot': {
            ...thing('Drawers', [0, -0.46, 0], {
              shape: { size: [1.9, 0.76, 0.9], color: '#f5a524', roughness: 0.5 },
            }),
            parent: 'bench',
          },
          'bench-lamp': {
            ...thing('Lamp strip', [0, 0.1, -0.42], {
              shape: { size: [2, 0.05, 0.08], color: '#59d8ff', glow: 2.4, shadow: false },
            }),
            parent: 'bench',
          },
          'bench-sign': {
            ...thing('Sign', [0, 0.9, -1.3], { display: { screen: 'sign', width: 2.6 } }),
            parent: 'bench',
          },
          camera: thing('Camera', [0, 17, 3], { camera: { kind: 'top', distance: 15, fov: 55 } }),
          'door-north': door([0, 0.05, -14], 'robot', 0.5, 2.6),
          'door-south': door([0, 0.05, 14], 'robot', 3, 3.2),
          'door-west': door([-14, 0.05, 0], 'robot', 8, 3.6),
          'door-east': door([14, 0.05, 0], 'heavy', 16, 7),
          heart: thing(
            'Heart',
            [0, 0.6, -5],
            {
              shape: { kind: 'sphere', size: [0.6, 0.6, 0.6], color: '#ff5f87', glow: 1.6 },
              pickup: { adds: '', back: 20, sound: 'win' },
              motion: { kind: 'bob' },
            },
            {
              rules: [
                { when: { type: 'touch' }, do: [{ type: 'damage', who: 'other', amount: -2 }] },
              ],
            },
          ),
          hum: thing('Machines', [0, 2, 0], { sound: { built: 'hum', range: 0, volume: 0.25 } }),
        },
        hud: {
          score: { type: 'text', text: '{score} of 30 switched off', size: 24 },
          best: { type: 'text', text: 'Best {best}', at: 'top-right', size: 16 },
          health: {
            type: 'bar',
            value: 'health',
            most: 5,
            at: 'bottom-left',
            label: 'Battery',
            color: '#35e0b0',
            width: 260,
          },
        },
        rules: [
          {
            when: { type: 'start' },
            do: [
              {
                type: 'say',
                text: 'Walk with {move}. Hold {fire}. The bench makes something of scrap.',
                seconds: 5,
              },
            ],
          },
          {
            when: { type: 'variable', variable: 'score', is: '>=', value: 30 },
            once: true,
            do: [
              { type: 'set', variable: 'best', value: 30 },
              { type: 'save' },
              { type: 'win', text: 'The floor is quiet.' },
            ],
          },
        ],
      },
    },
    {
      screens: { bench, sign, strength },
      prefabs: {
        bolt: {
          name: 'Bolt',
          root: 'bolt',
          entities: {
            bolt: thing(
              'Bolt',
              [0, 0, 0],
              {
                shape: { size: [0.14, 0.14, 0.7], color: '#8ff0ff', glow: 5, shadow: false },
                life: { touch: true },
              },
              { tags: ['shot'] },
            ),
          },
        },
        robot: {
          name: 'Robot',
          root: 'robot',
          entities: {
            robot: thing(
              'Robot',
              [0, 0.65, 0],
              {
                shape: { size: [0.9, 1, 0.8], color: '#aab2c4', metalness: 0.7, roughness: 0.35 },
                mind: { kind: 'chase', sight: 60, walls: false, speed: 3 },
                health: { amount: 2, hurtBy: 'shot', safe: 0 },
              },
              {
                tags: ['danger', 'robot'],
                rules: [
                  {
                    when: { type: 'gone' },
                    do: [
                      { type: 'add', variable: 'score' },
                      { type: 'add', variable: 'scrap' },
                      { type: 'burst', kind: 'sparks', amount: 1.5 },
                      { type: 'sound', built: 'boom', volume: 0.4 },
                      { type: 'shake', strength: 0.12, seconds: 0.2 },
                    ],
                  },
                ],
              },
            ),
            eye: {
              ...thing('Eye', [0, 0.2, 0.42], {
                shape: { size: [0.6, 0.16, 0.06], color: '#ff4b3e', glow: 3, shadow: false },
              }),
              parent: 'robot',
            },
          },
        },
        heavy: {
          name: 'Heavy robot',
          root: 'heavy',
          entities: {
            heavy: thing(
              'Heavy robot',
              [0, 1, 0],
              {
                shape: { size: [1.6, 1.7, 1.4], color: '#7c6fb0', metalness: 0.6, roughness: 0.4 },
                mind: { kind: 'chase', sight: 60, walls: false, speed: 1.9 },
                health: { amount: 8, hurtBy: 'shot', safe: 0 },
              },
              {
                tags: ['danger', 'robot'],
                rules: [
                  {
                    when: { type: 'gone' },
                    do: [
                      { type: 'add', variable: 'score', amount: 3 },
                      { type: 'add', variable: 'scrap', amount: 3 },
                      { type: 'burst', kind: 'fire', amount: 2 },
                      { type: 'sound', built: 'boom', volume: 0.8 },
                      { type: 'shake', strength: 0.35, seconds: 0.4 },
                      { type: 'rumble', strong: 0.9, weak: 0.5, seconds: 0.3 },
                    ],
                  },
                ],
              },
            ),
            eye: {
              ...thing('Eye', [0, 0.45, 0.72], {
                shape: { size: [1, 0.2, 0.06], color: '#ffb13e', glow: 3, shadow: false },
              }),
              parent: 'heavy',
            },
            strength: {
              ...thing('Strength', [0, 1.3, 0], { display: { screen: 'strength', width: 1.6 } }),
              parent: 'heavy',
            },
          },
        },
      },
    },
  );
}
