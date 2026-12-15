/** Over the shoulder, for one or for eight: a container yard at dusk, guards in it, and whoever else came. */
import type { ComponentData, EntityData, ProjectData, Triple } from '@driftengine/game';
import { many, player, project, slab, thing } from './kit.ts';

/** Twelve metres long, as the long ones are, and as high as they are. */
const LONG: Triple = [2.44, 2.6, 12];
const SHORT: Triple = [2.44, 2.6, 6];
const PAINT = ['#8f2f24', '#1f4f70', '#b06a1c', '#2f5a3a', '#7b7f86', '#5c2a3f'] as const;

/** A container, by the middle of its foot. `turned` lies it along the other way. */
const container = (at: Triple, paint: number, size: Triple = LONG, turned = false): EntityData =>
  thing(
    'Container',
    [at[0], at[1] + size[1] / 2, at[2]],
    {
      shape: {
        size,
        color: PAINT[paint % PAINT.length] as string,
        pattern: 'corrugated',
        roughness: 0.6,
        metalness: 0.2,
      },
      body: {},
    },
    turned ? { rotation: [0, 90, 0] } : {},
  );

/** The same yard from both ends: whatever is at one side is at the other, turned half round. */
const twice = (
  prefix: string,
  places: readonly Triple[],
  make: (at: Triple, i: number) => EntityData,
): Record<string, EntityData> =>
  many(
    prefix,
    places.flatMap(([x, y, z]): Triple[] => [
      [x, y, z],
      [-x, y, -z],
    ]),
    make,
  );

/** A mast with a lamp that lights the ground under it, as a yard has them. */
const mast = ([x, , z]: Triple): EntityData =>
  thing('Mast', [x, 4.5, z], {
    shape: { kind: 'cylinder', size: [0.22, 9, 0.22], color: '#3b4048', metalness: 0.6 },
    body: {},
  });
const lamp = ([x, , z]: Triple, color: string, shadow: boolean): EntityData =>
  thing(
    'Lamp',
    [x, 8.8, z],
    {
      shape: { size: [1.1, 0.14, 0.5], color, glow: 4.5, shadow: false },
      light: {
        kind: 'spot',
        color,
        strength: 5.5,
        range: 26,
        angle: 108,
        softness: 0.7,
        beam: 0.12,
        shadow,
        bulb: 0.25,
        shadowFrom: 0.6,
      },
    },
    /* A spot shines along its own -z. */
    { rotation: [-90, 0, 0] },
  );

const crate = (top: Triple): EntityData =>
  slab('Crate', top, [1.3, 1.3, 1.3], '#8a6238', { pattern: 'planks', roughness: 0.85 });

const pickup = (
  name: string,
  at: Triple,
  shape: ComponentData,
  back: number,
  step: ComponentData & { readonly type: string },
): EntityData =>
  thing(
    name,
    at,
    { shape, motion: { kind: 'spin', speed: 60 }, pickup: { adds: '', back, sound: 'coin' } },
    { rules: [{ when: { type: 'touch' }, do: [step] }] },
  );

const START: readonly Triple[] = [
  [-19, 0.1, -19],
  [0, 0.1, -20.5],
  [19, 0.1, -10],
  [8.5, 0.1, -13],
];

export function harbour(): ProjectData {
  return project(
    {
      name: 'Dock Nine',
      description:
        'A container yard at dusk, guards in it, and whoever else came for the cargo. First to fifteen, alone or with seven others.',
      variables: { points: 0, health: 6, rounds: 14 },
      online: { players: 8, each: ['points', 'rounds'] },
      input: {
        move: {
          kind: 'stick',
          stick: 'left',
          up: ['KeyW', 'ArrowUp'],
          down: ['KeyS', 'ArrowDown'],
          left: ['KeyA', 'ArrowLeft'],
          right: ['KeyD', 'ArrowRight'],
          touch: 'stick',
          label: 'Walk',
        },
        look: { kind: 'stick', stick: 'right', touch: 'none', label: 'Look' },
        jump: {
          kind: 'button',
          keys: ['Space'],
          buttons: ['faceDown'],
          touch: 'button',
          label: 'Jump',
        },
        fire: {
          kind: 'button',
          keys: ['Mouse0', 'KeyF'],
          buttons: ['triggerRight'],
          touch: 'button',
          label: 'Fire',
        },
        reload: {
          kind: 'button',
          keys: ['KeyR'],
          buttons: ['faceLeft'],
          touch: 'button',
          label: 'Reload',
        },
      },
    },
    {
      yard: {
        name: 'The yard',
        world: {
          music: 'tense',
          musicVolume: 0.26,
          /* The sun is just down: the sky is blue and gives little, and the lamps have the yard. */
          sky: 'day',
          hour: 20.05,
          north: 35,
          clouds: 0.55,
          ambient: 2.6,
          fog: 0.1,
          shadows: 60,
          bloom: 0.45,
          exposure: 1.35,
          vignette: 0.3,
          contrast: 1.08,
          saturation: 1.05,
          gravity: 20,
          wind: 0.5,
        },
        entities: {
          ground: slab('Quay', [0, 0, 0], [52, 1.5, 52], '#5a5d62', {
            pattern: 'concrete',
            roughness: 0.75,
          }),
          sea: thing('Harbour', [0, -1.1, 0], {
            water: {
              size: 0,
              deep: '#0c2b36',
              shallow: '#2b6670',
              waves: 0.18,
              swim: false,
              sound: 'water',
              loud: 0.5,
            },
          }),
          /* What nobody walks off: the long sides are ships' worth of steel, two high. */
          ...many(
            'wall',
            [
              [-24.6, 0, -18.5],
              [-24.6, 0, -6.2],
              [-24.6, 0, 6.2],
              [-24.6, 0, 18.5],
              [24.6, 0, -18.5],
              [24.6, 0, -6.2],
              [24.6, 0, 6.2],
              [24.6, 0, 18.5],
            ],
            (at, i) => container(at, i + (i > 3 ? 2 : 0)),
          ),
          ...many(
            'upper',
            [
              [-24.6, 2.6, -18.5],
              [-24.6, 2.6, 6.2],
              [24.6, 2.6, -6.2],
              [24.6, 2.6, 18.5],
            ],
            (at, i) => container(at, i + 3),
          ),
          ...many(
            'end',
            [
              [-18.2, 0.02, -24.6],
              [-6, 0.02, -24.6],
              [6.2, 0.02, -24.6],
              [18.4, 0.02, -24.6],
              [-18.4, 0.02, 24.6],
              [-6.2, 0.02, 24.6],
              [6, 0.02, 24.6],
              [18.2, 0.02, 24.6],
            ],
            (at, i) => container(at, i + 1, LONG, true),
          ),
          /* The yard itself, the same from both ends. */
          ...twice(
            'stack',
            [
              [-13.5, 0, -12],
              [-5.5, 0, -8.5],
            ],
            (at, i) => container(at, i),
          ),
          ...twice(
            'across',
            [
              [12.5, 0, -15.5],
              [4.5, 0, -17.5],
            ],
            (at, i) => container(at, i + 2, SHORT, true),
          ),
          ...twice('top', [[-13.5, 2.6, -14.8]], (at, i) => container(at, i + 4, SHORT)),
          ...twice('ramp', [[-13.5, 1.3, -3.6]], (at, i) =>
            thing(
              'Ramp',
              at,
              {
                shape: {
                  kind: 'ramp',
                  size: [2.3, 2.58, 4.8],
                  color: '#6d7077',
                  pattern: 'plates',
                  metalness: 0.5,
                  roughness: 0.5,
                },
                body: { shape: 'mesh' },
              },
              { rotation: [0, i === 0 ? 180 : 0, 0] },
            ),
          ),
          ...twice(
            'crate',
            [
              [-9.4, 1.3, -14],
              [-9.4, 1.3, 2.5],
              [7.6, 1.3, -9.4],
              [16.4, 1.3, -5.2],
              [-18.6, 1.3, -1.5],
              [1.6, 1.3, -11.8],
            ],
            (top) => crate(top),
          ),
          ...twice('high', [[-9.4, 2.6, -14]], (top) => crate(top)),
          ...twice(
            'barrel',
            [
              [11.6, 0.55, -10.6],
              [12.7, 0.55, -10.9],
              [-17.8, 0.55, -8.4],
            ],
            (at) =>
              thing('Barrel', at, {
                shape: {
                  kind: 'cylinder',
                  size: [0.75, 1.08, 0.75],
                  color: '#2f7f95',
                  metalness: 0.45,
                  roughness: 0.4,
                },
                body: { kind: 'loose', mass: 30 },
              }),
          ),
          /* The crane in the middle, which is what one finds one's way by. */
          ...many(
            'leg',
            [
              [-3.6, 0, -2.6],
              [3.6, 0, -2.6],
              [-3.6, 0, 2.6],
              [3.6, 0, 2.6],
            ],
            ([x, , z]) =>
              slab('Crane leg', [x, 11, z], [0.7, 11, 0.7], '#d9862b', {
                pattern: 'plates',
                metalness: 0.3,
                roughness: 0.5,
              }),
          ),
          ...many(
            'beam',
            [
              [0, 11.7, -2.6],
              [0, 11.7, 2.6],
            ],
            (top) =>
              slab('Crane beam', top, [34, 0.8, 0.9], '#d9862b', {
                pattern: 'plates',
                metalness: 0.3,
                roughness: 0.5,
              }),
          ),
          cabin: slab('Crane cabin', [7.5, 10.9, 0], [2.6, 2.2, 3.4], '#e8e4d8', {
            roughness: 0.5,
          }),
          pane: thing('Cabin window', [6.17, 9.9, 0], {
            shape: { size: [0.06, 1, 2.7], color: '#ffd9a0', glow: 2.6, shadow: false },
          }),
          load: thing('Load', [0, 4.6, 0], {
            shape: {
              size: SHORT,
              color: '#b06a1c',
              pattern: 'corrugated',
              metalness: 0.2,
              roughness: 0.6,
            },
            body: { kind: 'moved' },
            motion: {
              kind: 'path',
              points: [
                [-11, 0, 0],
                [11, 0, 0],
              ],
              speed: 1.6,
              wait: 2,
            },
          }),
          ...many(
            'mast',
            [
              [-20.5, 0, -14],
              [20.5, 0, 14],
              [20.5, 0, -18],
              [-20.5, 0, 18],
              [-10.6, 0, -21.4],
              [10.6, 0, 21.4],
            ],
            (at) => mast(at),
          ),
          ...many(
            'lamp',
            [
              [-19.6, 0, -14],
              [19.6, 0, 14],
              [19.6, 0, -18],
              [-19.6, 0, 18],
              [-10.6, 0, -20.5],
              [10.6, 0, 20.5],
            ],
            (at, i) => lamp(at, i % 2 === 0 ? '#ffb765' : '#ffc98c', i < 4),
          ),
          beacon: thing('Beacon', [0, 12.1, 0], {
            shape: { kind: 'sphere', size: [0.5, 0.5, 0.5], color: '#ff4436', glow: 5 },
            light: { color: '#ff4436', strength: 2.6, range: 14 },
          }),
          hum: thing('Harbour at work', [0, 6, 0], {
            sound: { built: 'hum', range: 0, volume: 0.16 },
          }),

          /* Everybody begins looking at the middle of the yard. */
          ...twice('start', START, (at) =>
            thing(
              'A place to start',
              at,
              {},
              {
                tags: ['start'],
                rotation: [0, Math.round((Math.atan2(-at[0], -at[2]) * 180) / Math.PI), 0],
              },
            ),
          ),
          ...twice('medkit', [[-5.5, 3.2, -12.6]], (at) =>
            pickup('Bandages', at, { size: [0.5, 0.34, 0.5], color: '#eef2f0', glow: 0.5 }, 18, {
              type: 'damage',
              who: 'other',
              amount: -4,
            }),
          ),
          ...twice(
            'ammo',
            [
              [4.5, 3.15, -17.5],
              [-20.5, 0.6, -5],
            ],
            (at) =>
              pickup('Rounds', at, { size: [0.5, 0.3, 0.3], color: '#f5c542', glow: 0.6 }, 12, {
                type: 'add',
                variable: 'rounds',
                amount: 14,
              }),
          ),

          player: player(
            [0, 0.1, -20.5],
            {
              hair: 'short',
              skin: '#b9805a',
              build: 0.45,
              muscle: 0.6,
              top: 'jacket',
              topColor: '#e9a13b',
              bottoms: 'trousers',
              bottomsColor: '#2a2f3a',
              shoes: 'boots',
              shoesColor: '#17191e',
            },
            {
              character: {
                height: 1.78,
                speed: 6.2,
                faces: 'look',
                jumpHeight: 1.45,
                stepSound: 'step',
                landSound: 'thud',
                landEffect: 'dust',
              },
              health: {
                amount: 6,
                hurtBy: 'shot',
                safe: 0.05,
                atZero: 'respawn',
                shown: 'health',
                shake: 0.5,
              },
              launcher: {
                prefab: 'round',
                aim: 'camera',
                speed: 85,
                every: 0.14,
                life: 1,
                from: [0.28, 0.5, 0.75],
                uses: 'rounds',
                sound: 'shot',
                emptySound: 'click',
                effect: 'flash',
              },
            },
            {
              rules: [
                {
                  when: { type: 'press', action: 'reload' },
                  if: [{ type: 'variable', variable: 'rounds', is: '<', value: 14 }],
                  do: [
                    { type: 'sound', built: 'click', volume: 0.5 },
                    { type: 'set', variable: 'rounds', value: 0 },
                    { type: 'wait', seconds: 1 },
                    { type: 'set', variable: 'rounds', value: 14 },
                    { type: 'sound', built: 'click', volume: 0.7 },
                  ],
                },
                {
                  when: { type: 'beaten' },
                  do: [
                    { type: 'burst', kind: 'smoke', amount: 1.4 },
                    { type: 'set', variable: 'rounds', value: 14 },
                  ],
                },
              ],
            },
          ),
          gun: {
            ...thing('Rifle', [0, 0.05, 0.12], {
              held: { arm: 'aim' },
              shape: { size: [0.055, 0.1, 0.62], color: '#23262e', metalness: 0.8, roughness: 0.3 },
            }),
            parent: 'player',
          },
          sight: {
            ...thing('Sight', [0, 0.075, 0.02], {
              shape: { size: [0.035, 0.05, 0.12], color: '#ff5a3c', glow: 2, shadow: false },
            }),
            parent: 'gun',
          },
          camera: thing('Camera', [0, 3, -24], {
            camera: {
              kind: 'orbit',
              distance: 2.7,
              height: 0.75,
              aside: 0.62,
              fov: 62,
              smooth: 22,
            },
          }),
          gate: thing('Guards come from here', [0, 0.1, 0], {
            spawner: { prefab: 'guard', first: 1.5, every: 4, alive: 4, area: [10, 0, 6] },
          }),
        },
        hud: {
          cross: { type: 'cross', kind: 'cross', size: 16 },
          score: { type: 'players', value: 'points', title: 'First to 15', at: 'top-right' },
          health: {
            type: 'bar',
            value: 'health',
            most: 6,
            at: 'bottom-left',
            label: 'Health',
            color: '#35e0b0',
            width: 240,
            trail: true,
          },
          rounds: { type: 'text', text: '{rounds}', at: 'bottom-right', size: 40 },
          hint: {
            type: 'text',
            text: '{reload} reloads',
            at: 'bottom-right',
            size: 14,
            y: 76,
            bold: false,
          },
        },
        rules: [
          {
            when: { type: 'start' },
            do: [
              {
                type: 'say',
                text: 'Walk with {move}, aim with the mouse, {fire} fires. First to fifteen.',
                seconds: 5,
              },
            ],
          },
          {
            when: { type: 'beaten', who: '#guard' },
            do: [{ type: 'add', variable: 'points', amount: 1 }],
          },
          {
            when: { type: 'beaten', who: '#player' },
            do: [{ type: 'add', variable: 'points', amount: 2 }],
          },
          {
            when: { type: 'variable', variable: 'points', is: '>=', value: 15 },
            once: true,
            do: [{ type: 'win', text: 'The yard is yours.' }],
          },
        ],
      },
    },
    {
      prefabs: {
        round: {
          name: 'Round',
          root: 'round',
          entities: {
            round: thing(
              'Round',
              [0, 0, 0],
              {
                shape: { size: [0.022, 0.022, 0.7], color: '#ffd27a', glow: 3, shadow: false },
                life: { touch: true },
              },
              { tags: ['shot'] },
            ),
          },
        },
        slug: {
          name: 'Guard’s round',
          root: 'slug',
          entities: {
            slug: thing(
              'Guard’s round',
              [0, 0, 0],
              {
                shape: { size: [0.05, 0.05, 0.5], color: '#ff6a4d', glow: 4, shadow: false },
                life: { touch: true },
              },
              { tags: ['shot'] },
            ),
          },
        },
        guard: {
          name: 'Guard',
          root: 'guard',
          entities: {
            guard: thing(
              'Guard',
              [0, 0, 0],
              {
                person: {
                  hair: 'none',
                  skin: '#c98d66',
                  build: 0.6,
                  top: 'plates',
                  topColor: '#5d6470',
                  bottoms: 'trousers',
                  bottomsColor: '#24272e',
                  shoes: 'boots',
                  shoesColor: '#121317',
                },
                mind: {
                  kind: 'chase',
                  sight: 30,
                  walls: true,
                  keep: 7,
                  speed: 2.6,
                  area: 14,
                  stepSound: 'step',
                },
                health: { amount: 3, hurtBy: 'shot', safe: 0 },
                launcher: {
                  prefab: 'slug',
                  control: 'near',
                  target: 'player',
                  range: 17,
                  speed: 20,
                  every: 1.5,
                  life: 2,
                  from: [0.2, 0.5, 0.8],
                  sound: 'shot',
                  loud: 0.6,
                },
              },
              {
                tags: ['guard'],
                rules: [
                  {
                    when: { type: 'gone' },
                    do: [
                      { type: 'burst', kind: 'sparks', amount: 1.2 },
                      { type: 'sound', built: 'boom', volume: 0.3 },
                    ],
                  },
                ],
              },
            ),
            carbine: {
              ...thing('Carbine', [0, 0.05, 0.1], {
                held: { arm: 'aim' },
                shape: { size: [0.05, 0.09, 0.5], color: '#2a2d35', metalness: 0.7 },
              }),
              parent: 'guard',
            },
            visor: {
              ...thing('Visor', [0, 0.1, 0.1], {
                held: { at: 'head' },
                shape: { size: [0.19, 0.06, 0.06], color: '#ff4b3e', glow: 3.5, shadow: false },
              }),
              parent: 'guard',
            },
          },
        },
      },
    },
  );
}
