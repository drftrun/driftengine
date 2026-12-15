/** Seen from the side: run right, jump on time, reach the kite. */
import type { EntityData, ProjectData, Triple } from '@driftengine/game';
import { many, player, project, slab, thing } from './kit.ts';

const hill = (x: number, size: number, z: number, color: string): EntityData =>
  thing(
    'Paper hill',
    [x, -3, z],
    { shape: { kind: 'cylinder', size: [size, 0.4, size], color, roughness: 1, shadow: false } },
    { rotation: [90, 0, 0] },
  );
const ground = (from: number, to: number, top: number): EntityData =>
  slab('Ground', [(from + to) / 2, top, 0], [to - from, 4, 3], '#f2b36b', { roughness: 1 });
const coin = (at: Triple): EntityData =>
  thing(
    'Button',
    at,
    {
      shape: { kind: 'cylinder', size: [0.6, 0.14, 0.6], color: '#2f7fc1', roughness: 0.5 },
      pickup: {},
      motion: { kind: 'spin', axis: [0, 0, 1], speed: 120 },
    },
    { rotation: [90, 0, 0], tags: ['coin'] },
  );
const cloud = (at: Triple): Record<string, EntityData> =>
  Object.fromEntries(
    [
      [-1.1, 0, 1.5],
      [0, 0.4, 2.1],
      [1.2, 0, 1.6],
    ].map(([x, y, size], i) => [
      `cloud-${at[0]}-${i}`,
      thing('Cloud', [at[0] + (x as number), at[1] + (y as number), at[2]], {
        shape: {
          kind: 'sphere',
          size: [size as number, size as number, 0.5],
          color: '#ffffff',
          roughness: 1,
          shadow: false,
        },
        motion: { kind: 'sway', axis: [1, 0, 0], amount: 0.3, speed: 20 },
      }),
    ]),
  );

export function paper(): ProjectData {
  return project(
    {
      name: 'Paper Coast',
      description:
        'A kite got away. Run after it, mind the scissors, and pick up the buttons it dropped.',
      variables: { score: 0, health: 3 },
      settings: { accent: '#2f7fc1' },
    },
    {
      coast: {
        name: 'The coast',
        world: {
          music: 'arcade',
          musicVolume: 0.22,
          sky: 'plain',
          top: '#4aa8e0',
          horizon: '#b9e4f7',
          sun: 1,
          sunAt: [-0.3, 0.8, 0.6],
          ambient: 1.1,
          exposure: 1.3,
          saturation: 1.15,
          fog: 0,
          bloom: 0.15,
          vignette: 0.08,
          floor: -9,
          gravity: 24,
        },
        entities: {
          player: player(
            [0, 0, 0],
            {
              height: 1.5,
              head: 1.7,
              hair: 'swept',
              hairColor: '#c9642f',
              skin: '#f0c4a2',
              top: 'coat',
              topColor: '#e5484d',
              bottoms: 'trousers',
              bottomsColor: '#35425a',
              shoes: 'boots',
              shoesColor: '#f2c14e',
            },
            {
              character: { height: 1.7, moves: 'side', speed: 7.5, jumpHeight: 2.5, push: 2 },
              health: { amount: 3, atZero: 'lose', shown: 'health' },
            },
            { rotation: [0, 90, 0] },
          ),
          camera: thing('Camera', [0, 3, 15], {
            camera: { kind: 'side', distance: 15, height: 3.4, fov: 45, smooth: 8 },
          }),
          'ground-1': ground(-8, 16, 0),
          'ground-2': ground(19, 33, 0.8),
          'ground-3': ground(44, 60, 0),
          'ground-4': ground(64, 84, 1.6),
          ...many(
            'ledge',
            [
              [8, 2.2, 0],
              [12, 4, 0],
              [26, 3.2, 0],
              [73, 4.2, 0],
            ],
            (top) => slab('Ledge', top, [3, 0.4, 2], '#e07a4e', { roughness: 1 }),
          ),
          raft: thing('Raft', [35.6, 0.2, 0], {
            shape: { size: [3, 0.4, 2.4], color: '#7a5640', roughness: 1 },
            body: { kind: 'moved' },
            motion: {
              kind: 'path',
              points: [
                [0, 0, 0],
                [5.8, 0, 0],
              ],
              speed: 2.4,
              wait: 0.5,
            },
          }),
          ...many(
            'scissors',
            [
              [13, 0.5, 0],
              [29, 1.3, 0],
              [53, 0.5, 0],
              [70, 2.1, 0],
            ],
            (at, i) =>
              thing(
                'Scissors',
                at,
                {
                  shape: {
                    kind: 'cone',
                    size: [0.9, 1, 0.9],
                    color: '#5b6678',
                    metalness: 0.6,
                    roughness: 0.35,
                  },
                  mind: {
                    kind: 'patrol',
                    speed: 1.8 + i * 0.3,
                    points: [
                      [0, 0, 0],
                      [i % 2 === 0 ? -5 : 5, 0, 0],
                    ],
                  },
                },
                { tags: ['danger'] },
              ),
          ),
          ...many(
            'coin',
            [
              [5, 1, 0],
              [8, 3.2, 0],
              [12, 5, 0],
              [17.5, 3.2, 0],
              [23, 1.8, 0],
              [26, 4.2, 0],
              [38.5, 2.4, 0],
              [48, 1, 0],
              [56, 1, 0],
              [62, 3.4, 0],
              [73, 5.2, 0],
              [79, 2.6, 0],
            ],
            coin,
          ),
          'hill-1': hill(4, 22, -14, '#9ccf9a'),
          'hill-2': hill(26, 30, -20, '#7fbf95'),
          'hill-3': hill(52, 26, -16, '#9ccf9a'),
          'hill-4': hill(80, 34, -22, '#7fbf95'),
          sun: thing('Paper sun', [14, 12, -30], {
            shape: {
              kind: 'sphere',
              size: [7, 7, 0.6],
              color: '#ffd24a',
              glow: 0.6,
              shadow: false,
            },
          }),
          ...cloud([6, 8, -9]),
          ...cloud([34, 9.4, -11]),
          ...cloud([62, 8.4, -8]),
          sea: thing('Sea', [40, -2.4, 0], {
            shape: { size: [200, 0.4, 30], color: '#4aa3d1', roughness: 0.4 },
          }),
          kite: thing(
            'Kite',
            [81.5, 4, 0],
            {
              shape: { size: [1.1, 1.1, 0.1], color: '#e5484d', roughness: 0.8 },
              body: { kind: 'zone' },
              motion: { kind: 'bob', amount: 0.35, speed: 90 },
            },
            {
              rotation: [0, 0, 45],
              rules: [
                {
                  once: true,
                  when: { type: 'touch' },
                  do: [
                    { type: 'burst', kind: 'confetti', amount: 2 },
                    { type: 'sound', built: 'win' },
                    { type: 'wait', seconds: 0.6 },
                    { type: 'win', text: 'Got it, and {score} of 12 buttons.' },
                  ],
                },
              ],
            },
          ),
          string: {
            ...thing(
              'String',
              [-0.9, -0.9, 0],
              { shape: { size: [0.04, 1.8, 0.04], color: '#f6efe0' } },
              { rotation: [0, 0, -45] },
            ),
            parent: 'kite',
          },
        },
        hud: {
          buttons: { type: 'counter', value: 'score', sign: '●', color: '#1d5e94' },
          health: { type: 'bar', value: 'health', most: 3, label: '' },
        },
        rules: [
          {
            when: { type: 'message', message: 'fell' },
            do: [{ type: 'damage', who: '#player', amount: 1 }],
          },
        ],
      },
    },
  );
}
