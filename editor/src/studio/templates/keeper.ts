/** A rowing boat at dusk: six barrels of lamp oil among the islands, and back to the light before the fog is in. */
import type { EntityData, ProjectData, Triple } from '@driftengine/game';
import { many, project, slab, thing, zone } from './kit.ts';

const WOOD = { pattern: 'planks', color: '#8a5a38', roughness: 0.9 } as const;
/** A board of the boat, in the boat's own place: it goes where the keeper goes. */
const board = (
  name: string,
  position: Triple,
  size: Triple,
  rotation: Triple = [0, 0, 0],
): EntityData =>
  thing(name, position, { shape: { size, ...WOOD } }, { parent: 'player', rotation });

/** Sand, a green top, a few pines and some stones. */
function island(
  id: string,
  [x, , z]: Triple,
  wide: number,
  deep: number,
  pines: number,
): Record<string, EntityData> {
  const top = 0.75;
  return {
    [`${id}-sand`]: slab('Sand', [x, 0.28, z], [wide + 4.4, 2.4, deep + 4.4], '#cdb98c', {
      kind: 'cylinder',
      roughness: 0.95,
    }),
    [id]: slab('Island', [x, top, z], [wide, 2.2, deep], '#5f7a45', {
      kind: 'cylinder',
      roughness: 0.95,
    }),
    [`${id}-pines`]: thing('Pines', [x, top, z], {
      scatter: {
        kind: 'pines',
        count: pines,
        area: Math.min(wide, deep) * 0.62,
        size: 1.25,
        seed: pines,
      },
    }),
    [`${id}-stones`]: thing('Stones', [x, 0.3, z], {
      scatter: {
        kind: 'stones',
        count: 7,
        area: Math.min(wide, deep) * 0.95,
        size: 0.9,
        seed: wide,
      },
    }),
  };
}

const BARRELS: readonly Triple[] = [
  [-13, 0, 6],
  [12, 0, 12],
  [17, 0, -14],
  [-21, 0, -16],
  [-11, 0, -47],
  [20, 0, -40],
];

/** The tower, band on band and each a little narrower, with its lamp on top. All of it hangs from its foot. */
function lighthouse(): Record<string, EntityData> {
  const bands = Array.from({ length: 6 }, (_, i): [string, EntityData] => {
    const wide = 4.3 - i * 0.28;
    return [
      `tower-${i + 1}`,
      thing(
        'Tower',
        [0, 1 + i * 2, 0],
        {
          shape: {
            kind: 'cylinder',
            size: [wide, 2, wide],
            color: i % 2 === 0 ? '#f1ece0' : '#c8443a',
            roughness: 0.7,
          },
        },
        { parent: 'lighthouse' },
      ),
    ];
  });
  const on = (
    name: string,
    position: Triple,
    components: EntityData['components'],
    more: Partial<EntityData> = {},
  ): EntityData => thing(name, position, components ?? {}, { parent: 'lighthouse', ...more });
  return {
    lighthouse: thing('Lighthouse', [0, 1.2, -30], {
      body: {},
      shape: { kind: 'cylinder', size: [4.6, 0.5, 4.6], color: '#8d8a84', pattern: 'cobbles' },
    }),
    ...Object.fromEntries(bands),
    gallery: on('Gallery', [0, 12.1, 0], {
      shape: { kind: 'cylinder', size: [4.2, 0.22, 4.2], color: '#2d3138' },
    }),
    lamp: on('Lamp', [0, 13, 0], {
      shape: { kind: 'cylinder', size: [1.7, 1.6, 1.7], color: '#ffdf9a', glow: 5, shadow: false },
      light: { color: '#ffcf8a', strength: 2.2, range: 30 },
    }),
    cap: on('Cap', [0, 14.5, 0], {
      shape: { kind: 'cone', size: [2.7, 1.5, 2.7], color: '#c8443a' },
    }),
    beam: on('Beam', [0, 13, 0], { motion: { kind: 'spin', speed: 26 } }),
    ...Object.fromEntries(
      [0, 180].map((turn): [string, EntityData] => [
        turn === 0 ? 'ray' : 'ray-back',
        thing(
          'Ray',
          [0, 0, 0],
          {
            light: {
              kind: 'spot',
              color: '#ffe2ad',
              strength: 14,
              range: 85,
              angle: 9,
              softness: 0.8,
              beam: 0.5,
            },
          },
          { parent: 'beam', rotation: [-6, turn, 0] },
        ),
      ]),
    ),
    door: on('Door', [0, 1.1, 2.14], {
      shape: { size: [1, 2, 0.12], color: '#5a3c28', pattern: 'planks' },
    }),
  };
}

export function keeper(): ProjectData {
  return project(
    {
      name: 'The Keeper',
      description: 'Six barrels of oil are adrift among the islands, and the fog is coming in.',
      variables: { oil: 0, left: 80 },
      settings: { accent: '#ffcf8a' },
    },
    {
      sea: {
        name: 'The islands',
        world: {
          music: 'night',
          musicVolume: 0.32,
          hour: 20.15,
          clouds: 0.35,
          fog: 0.1,
          bloom: 0.5,
          wind: 0.35,
          exposure: 1.25,
          vignette: 0.25,
          shadows: 60,
        },
        entities: {
          sea: thing('Sea', [0, 0, 0], {
            water: { size: 0, waves: 0.16, deep: '#0d2f40', shallow: '#3d7f86', swim: false },
          }),
          /* What a boat stands on, as far as the run knows. */
          afloat: thing('Afloat', [0, -0.2, 0], {
            shape: { size: [150, 0.4, 150], opacity: 0, shadow: false },
            body: {},
          }),
          player: thing(
            'Keeper',
            [0, 0, 22],
            {
              character: { height: 1.4, radius: 0.9, speed: 5.2, jumpHeight: 0, moves: 'turn' },
              person: {
                height: 1.74,
                hair: 'swept',
                hairColor: '#c9c2b4',
                beard: true,
                skin: '#d39a76',
                top: 'coat',
                topColor: '#d9a52e',
                bottoms: 'trousers',
                bottomsColor: '#2b3a4a',
                shoes: 'boots',
                shoesColor: '#2a2f36',
                headwear: 'cap',
                headwearColor: '#23405a',
              },
              /* Rows only while the boat moves, and sits with the oars still when it stops. */
              animator: { stand: 'sit', walk: 'row', run: 'row', bySpeed: true },
            },
            { tags: ['player'], rotation: [0, 180, 0] },
          ),
          keel: board('Keel', [0, 0.06, 0.1], [0.95, 0.07, 3.1]),
          'side-left': board('Side', [0.6, 0.27, 0.05], [0.06, 0.5, 2.9], [0, 0, -14]),
          'side-right': board('Side', [-0.6, 0.27, 0.05], [0.06, 0.5, 2.9], [0, 0, 14]),
          stern: board('Stern', [0, 0.27, -1.4], [1.22, 0.5, 0.06], [-10, 0, 0]),
          'bow-left': board('Bow', [0.34, 0.31, 1.78], [0.06, 0.56, 0.98], [0, -38, -10]),
          'bow-right': board('Bow', [-0.34, 0.31, 1.78], [0.06, 0.56, 0.98], [0, 38, 10]),
          bench: board('Bench', [0, 0.4, 0.02], [1.16, 0.05, 0.3]),
          /* Each oar is in a hand and goes through its rowlock: the hand moves, and the blade the other way. */
          ...Object.fromEntries(
            ([1, -1] as const).flatMap((side): [string, EntityData][] => {
              const name = side === 1 ? 'left' : 'right';
              const lock: Triple = [0.69 * side, 0.6, 0.42];
              return [
                [
                  `lock-${name}`,
                  thing(
                    'Rowlock',
                    [lock[0], 0.56, lock[2]],
                    { shape: { size: [0.07, 0.1, 0.09], color: '#3a3f46', metalness: 0.8 } },
                    { parent: 'player' },
                  ),
                ],
                [
                  `oar-${name}`,
                  thing(
                    'Oar',
                    [0, -1.02, 0],
                    {
                      held: { at: `${name}-hand`, leans: true, on: lock },
                      shape: {
                        kind: 'cylinder',
                        size: [0.045, 2.2, 0.045],
                        color: '#c79a63',
                        roughness: 0.8,
                      },
                    },
                    { parent: 'player' },
                  ),
                ],
                [
                  `blade-${name}`,
                  thing(
                    'Blade',
                    [0, -1.2, 0],
                    { shape: { size: [0.15, 0.5, 0.03], color: '#b4513a', roughness: 0.7 } },
                    { parent: `oar-${name}` },
                  ),
                ],
              ];
            }),
          ),
          mast: board('Lamp post', [0, 0.75, 1.9], [0.05, 1.1, 0.05]),
          lantern: thing(
            'Lantern',
            [0, 1.38, 1.9],
            {
              shape: { size: [0.17, 0.24, 0.17], color: '#ffd48a', glow: 4, shadow: false },
              light: { color: '#ffb765', strength: 1.1, range: 11, flicker: 0.12 },
            },
            { parent: 'player' },
          ),
          camera: thing('Camera', [0, 4, 32], {
            camera: { kind: 'follow', distance: 9, height: 3.4, behind: true, fov: 52 },
          }),
          ...island('rock', [0, 0, -30], 13, 13, 3),
          ...lighthouse(),
          ...island('west', [-27, 0, -2], 14, 11, 9),
          ...island('east', [27, 0, 2], 12, 15, 8),
          ...island('north', [-27, 0, -42], 16, 12, 11),
          ...island('far', [33, 0, -32], 11, 11, 7),
          ...many('barrel', BARRELS, ([x, , z]) =>
            thing('Lamp oil', [x, 0.22, z], {
              shape: {
                kind: 'cylinder',
                size: [0.72, 0.95, 0.72],
                color: '#a8672f',
                pattern: 'planks',
              },
              light: { color: '#ffb765', strength: 0.6, range: 6 },
              motion: { kind: 'bob', amount: 0.09, speed: 26 },
              pickup: { adds: 'oil', reach: 2.1, sound: 'coin' },
            }),
          ),
          landing: zone(
            'The landing',
            [0, 1, -18.5],
            [9, 3, 6],
            [
              {
                when: { type: 'touch' },
                if: [{ type: 'variable', variable: 'oil', is: '>=', value: 6 }],
                do: [
                  { type: 'change', who: 'lamp', property: 'light.strength', value: 8 },
                  { type: 'sound', built: 'win', volume: 0.5 },
                  { type: 'win', text: 'The lamp burns till morning.' },
                ],
              },
              {
                when: { type: 'touch' },
                if: [{ type: 'variable', variable: 'oil', is: '<', value: 6 }],
                do: [
                  { type: 'say', text: 'Not enough to last the night. {oil} of 6.', seconds: 3 },
                ],
              },
            ],
          ),
          waves: thing('Waves', [0, 2, 0], { sound: { built: 'water', range: 0, volume: 0.4 } }),
        },
        hud: {
          oil: { type: 'text', text: 'Oil {oil} of 6', size: 20 },
          left: { type: 'text', text: 'Fog in {left} s', at: 'top', size: 22, face: 'narrow' },
        },
        rules: [
          {
            when: { type: 'start' },
            do: [
              { type: 'play', timeline: 'fog' },
              {
                type: 'say',
                text: 'Row with {move}. Six barrels, and then home to the light.',
                seconds: 5,
              },
            ],
          },
          {
            when: { type: 'every', seconds: 1 },
            do: [{ type: 'add', variable: 'left', amount: -1 }],
          },
          {
            once: true,
            when: { type: 'variable', variable: 'left', is: '<=', value: 0 },
            do: [{ type: 'lose', text: 'The fog came in, and the light went out.' }],
          },
        ],
      },
    },
    {
      timelines: {
        fog: {
          name: 'The fog comes in',
          length: 80,
          tracks: [
            {
              target: '',
              property: 'fog',
              keys: [
                { at: 0, value: 0.1, ease: 'both' },
                { at: 80, value: 0.95 },
              ],
            },
          ],
        },
      },
    },
  );
}
