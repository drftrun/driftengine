/** A climb over moving platforms above the clouds, with flags to start again from. */
import type { EntityData, ProjectData, Triple } from '@driftengine/game';
import { many, player, project, slab, thing, zone } from './kit.ts';

const block = (top: Triple, size: Triple, color = '#e8dcc8'): EntityData =>
  slab('Step', top, size, color, { roughness: 0.9 });
const coin = (at: Triple): EntityData =>
  thing(
    'Coin',
    at,
    {
      shape: {
        kind: 'cylinder',
        size: [0.62, 0.12, 0.62],
        color: '#ffd24a',
        metalness: 1,
        roughness: 0.25,
        glow: 0.35,
      },
      pickup: {},
      motion: { kind: 'spin', axis: [0, 0, 1], speed: 130 },
    },
    { tags: ['coin'], rotation: [90, 0, 0] },
  );
function moving(top: Triple, to: Triple, speed = 2.2): EntityData {
  const one = slab('Moving step', top, [2.6, 0.5, 2.6], '#e5703a', {}, {}, { kind: 'moved' });
  one.components = {
    ...one.components,
    motion: { kind: 'path', points: [[0, 0, 0], to], speed, wait: 0.5 },
  };
  return one;
}

const flag = (at: Triple, n: number): Record<string, EntityData> => ({
  [`flag-${n}`]: {
    ...zone(
      'Flag',
      [at[0], at[1] + 1.2, at[2]],
      [1.8, 2.4, 1.8],
      [
        {
          once: true,
          when: { type: 'touch' },
          do: [
            { type: 'home' },
            { type: 'change', who: `flag-${n}-cloth`, property: 'shape.color', value: '#35e0b0' },
            { type: 'sound', built: 'win', volume: 0.35 },
            { type: 'burst', kind: 'stars' },
          ],
        },
      ],
    ),
  },
  [`flag-${n}-pole`]: thing('Pole', [at[0] + 1, at[1] + 1.1, at[2]], {
    shape: { kind: 'cylinder', size: [0.09, 2.2, 0.09], color: '#5b616e' },
  }),
  [`flag-${n}-cloth`]: thing('Cloth', [at[0] + 1.42, at[1] + 1.85, at[2]], {
    shape: { size: [0.8, 0.5, 0.04], color: '#f2f2f2' },
    motion: { kind: 'sway', axis: [0, 1, 0], amount: 0.2, speed: 160 },
  }),
});

const spring = (top: Triple): EntityData =>
  thing(
    'Spring',
    [top[0], top[1] + 0.15, top[2]],
    {
      shape: { kind: 'cylinder', size: [1.3, 0.3, 1.3], color: '#d6409f', glow: 0.5 },
      body: { kind: 'zone' },
    },
    {
      rules: [
        {
          when: { type: 'touch' },
          do: [
            { type: 'push', who: 'other', speed: [0, 15, 0] },
            { type: 'sound', built: 'jump', volume: 0.7 },
            { type: 'burst', kind: 'dust' },
          ],
        },
      ],
    },
  );

export function steps(): ProjectData {
  return project(
    {
      name: 'Cloud Steps',
      description: 'The way up is the only way. Jump twice if once is not enough.',
      variables: { score: 0, time: 0 },
    },
    {
      sky: {
        name: 'The way up',
        world: {
          music: 'arcade',
          musicVolume: 0.24,
          hour: 18.6,
          clouds: 0.3,
          fog: 0.08,
          wind: 0.5,
          floor: -14,
          bloom: 0.18,
          shadows: 50,
        },
        entities: {
          player: player(
            [0, 0, 0],
            {
              height: 1.55,
              head: 1.4,
              hair: 'bun',
              hairColor: '#2b1d3a',
              skin: '#e3b08c',
              top: 'vest',
              topColor: '#1f8fd6',
              bottoms: 'loose',
              bottomsColor: '#f2ead8',
              shoes: 'trainers',
              shoesColor: '#e5484d',
            },
            { character: { height: 1.7, speed: 6.5, jumpHeight: 1.7, airJumps: 1 } },
            { rotation: [0, 180, 0] },
          ),
          camera: thing('Camera', [0, 6, 10], {
            camera: { kind: 'orbit', distance: 9, height: 2.6 },
          }),
          /* Nobody lands on these: the fall is caught well above. */
          'cloud-floor': thing('Sea of cloud', [0, -26, -20], {
            shape: {
              kind: 'plane',
              size: [7000, 1, 7000],
              color: '#b4c8e6',
              roughness: 1,
              shadow: false,
            },
          }),
          ...many(
            'puff',
            [
              [-26, -24, -18],
              [22, -25, -6],
              [34, -24, -44],
              [-34, -25, -58],
              [4, -25, -66],
              [-14, -26, 14],
              [46, -25, 10],
              [-58, -24, -20],
              [64, -24, -70],
              [-20, -25, -96],
              [26, -25, -104],
              [-70, -25, -84],
            ],
            (at, i) =>
              thing('Cloud', at, {
                shape: {
                  kind: 'sphere',
                  size: [26 + (i % 3) * 9, 9 + (i % 2) * 4, 20 + (i % 4) * 5],
                  color: '#f3f6fc',
                  roughness: 1,
                  shadow: false,
                },
              }),
          ),
          start: block([0, 0, 0], [7, 1.2, 7], '#b7cf9a'),
          ...many(
            'step',
            [
              [0, 0.6, -7],
              [3.5, 1.6, -10.5],
              [0, 2.8, -14],
              [13, 4.2, -26],
              [13, 6.4, -33],
              [8, 8, -36],
              [-10, 11.2, -39],
              [-10, 12.4, -34],
            ],
            (at, i) => block(at, [3, 0.8, 3], i % 2 === 0 ? '#e8dcc8' : '#d9c9ae'),
          ),
          'lift-across': moving([4, 3, -17], [6, 0, -5]),
          rest: block([13, 4, -21], [4, 0.8, 4], '#b7cf9a'),
          'lift-left': moving([4, 8.6, -38], [-10, 2, 0], 3),
          garden: block([-10, 13, -28], [6, 1, 6], '#b7cf9a'),
          spring: spring([-10, 13, -28.6]),
          summit: block([-10, 19, -20], [8, 1, 8], '#b7cf9a'),
          ...flag([14, 4, -21], 1),
          ...flag([-12, 13, -27], 2),
          spikes: thing(
            'Spikes',
            [13, 4.75, -26],
            {
              shape: {
                kind: 'cone',
                size: [0.8, 1, 0.8],
                color: '#8b93a3',
                metalness: 0.8,
                roughness: 0.3,
              },
              body: { kind: 'zone' },
            },
            {
              tags: ['danger'],
              rules: [
                {
                  when: { type: 'touch' },
                  do: [
                    { type: 'sound', built: 'hit' },
                    { type: 'push', who: 'other', speed: [0, 7, 9] },
                  ],
                },
              ],
            },
          ),
          ...many(
            'coin',
            [
              [0, 1.5, -7],
              [3.5, 2.5, -10.5],
              [0, 3.7, -14],
              [7, 4.6, -19.5],
              [13, 7.3, -33],
              [8, 8.9, -36],
              [-1, 11.5, -38],
              [-10, 13.3, -34],
              [-10, 16.5, -27],
              [-10, 18.5, -25],
            ],
            coin,
          ),
          tree: thing('Tree', [-10, 19, -20], {
            scatter: { kind: 'trees', count: 5, area: 7, clear: 2.2, seed: 4 },
          }),
          bell: thing(
            'Bell',
            [-10, 20.6, -20],
            {
              shape: {
                kind: 'cone',
                size: [1.1, 1.2, 1.1],
                color: '#f0c34a',
                metalness: 1,
                roughness: 0.2,
              },
              motion: { kind: 'sway', axis: [0, 0, 1], amount: 0.2, speed: 150 },
              light: { color: '#ffe2a0', strength: 5, range: 8 },
              body: { kind: 'zone' },
            },
            {
              rules: [
                {
                  once: true,
                  when: { type: 'touch' },
                  do: [
                    { type: 'sound', built: 'win' },
                    { type: 'burst', kind: 'confetti', amount: 2 },
                    { type: 'wait', seconds: 1 },
                    {
                      type: 'win',
                      text: 'You rang the bell in {time} seconds, with {score} of 10 coins.',
                    },
                  ],
                },
              ],
            },
          ),
        },
        hud: {
          coins: { type: 'counter', value: 'score', sign: '●', color: '#ffd24a' },
          time: { type: 'text', text: '{time} s', at: 'top', size: 22 },
        },
        rules: [{ when: { type: 'every', seconds: 1 }, do: [{ type: 'add', variable: 'time' }] }],
      },
    },
  );
}
