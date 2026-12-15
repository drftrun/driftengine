/** A room of crates and plates: weight on both opens the door. */
import type { EntityData, ProjectData, Triple } from '@driftengine/game';
import { many, player, project, slab, thing } from './kit.ts';

const WARM = '#d8c3a5';

const plate = (name: string, at: Triple, variable: string, lamp: string): EntityData =>
  thing(
    name,
    [at[0], at[1] + 0.04, at[2]],
    {
      shape: { size: [2, 0.08, 2], color: '#e5703a', glow: 0.25, shadow: false },
      body: { kind: 'zone' },
    },
    {
      rules: [
        {
          when: { type: 'touch', by: 'crate' },
          do: [
            { type: 'set', variable, value: 1 },
            { type: 'change', who: 'self', property: 'shape.color', value: '#35e0b0' },
            { type: 'change', who: lamp, property: 'light.strength', value: 7 },
            { type: 'sound', built: 'click' },
            { type: 'send', message: 'plates' },
          ],
        },
        {
          when: { type: 'leave', by: 'crate' },
          do: [
            { type: 'set', variable, value: 0 },
            { type: 'change', who: 'self', property: 'shape.color', value: '#e5703a' },
            { type: 'change', who: lamp, property: 'light.strength', value: 0 },
            { type: 'send', message: 'plates' },
          ],
        },
      ],
    },
  );

const crate = (at: Triple): EntityData =>
  thing(
    'Crate',
    at,
    {
      shape: { size: [1.2, 1.2, 1.2], color: '#a1745a', roughness: 0.85 },
      body: { kind: 'loose', mass: 22, friction: 0.5 },
    },
    { tags: ['crate'] },
  );

const lamp = (at: Triple): EntityData =>
  thing('Plate lamp', at, {
    light: { color: '#8affd8', strength: 0, range: 7 },
    shape: { kind: 'sphere', size: [0.25, 0.25, 0.25], color: '#dfeee8', glow: 0.4 },
  });

export function crates(): ProjectData {
  return project(
    {
      name: 'The Weight Room',
      description: 'Two plates, some crates, one door. Push.',
      variables: { left: 0, right: 0, open: 0 },
    },
    {
      room: {
        name: 'The weight room',
        world: {
          music: 'calm',
          musicVolume: 0.3,
          sky: 'plain',
          top: '#8aa0b8',
          horizon: '#d9d2c4',
          sun: 0.9,
          sunAt: [0.5, 0.8, 0.35],
          ambient: 1,
          fog: 0.02,
          bloom: 0.3,
          exposure: 1.05,
        },
        entities: {
          floor: slab('Floor', [0, 0, 0], [18, 1, 18], '#b9a98f', { roughness: 0.85 }),
          hall: slab('Hall', [0, 0, -14], [6, 1, 10], '#a99a82', { roughness: 0.85 }),
          ...many(
            'wall',
            [
              [0, 0.6, 9.25],
              [-9.25, 3, 0],
              [9.25, 3, 0],
            ],
            (top, i) => slab('Wall', top, i === 0 ? [19, 0.6, 0.5] : [0.5, 3, 18], WARM),
          ),
          'wall-left': slab('Wall', [-5.25, 3, -9.25], [8, 3, 0.5], WARM),
          'wall-right': slab('Wall', [5.25, 3, -9.25], [8, 3, 0.5], WARM),
          'hall-left': slab('Wall', [-3.25, 3, -14.25], [0.5, 3, 9.5], WARM),
          'hall-right': slab('Wall', [3.25, 3, -14.25], [0.5, 3, 9.5], WARM),
          door: thing('Door', [0, 1.48, -9.25], {
            shape: { size: [2.6, 2.96, 0.36], color: '#5a6b86', metalness: 0.5, roughness: 0.4 },
            body: { kind: 'moved' },
            Beacon: { calm: 0.1, bright: 0.5 },
          }),
          player: player(
            [0, 0, 6],
            {
              hair: 'short',
              skin: '#d8a27d',
              top: 'shirt',
              topColor: '#2b8fd8',
              bottoms: 'loose',
              bottomsColor: '#2c3038',
              shoes: 'boots',
              shoesColor: '#3a2d22',
              headwear: 'cap',
              headwearColor: '#f2b53c',
            },
            { character: { height: 1.7, speed: 5, push: 5 } },
            { rotation: [0, 180, 0] },
          ),
          camera: thing('Camera', [0, 8, 14], {
            camera: { kind: 'follow', distance: 9, height: 7, walls: false },
          }),
          'plate-left': plate('Left plate', [-5.5, 0, -5], 'left', 'lamp-left'),
          'plate-right': plate('Right plate', [5.5, 0, -5], 'right', 'lamp-right'),
          'lamp-left': lamp([-5.5, 2.6, -8.8]),
          'lamp-right': lamp([5.5, 2.6, -8.8]),
          ...many(
            'crate',
            [
              [-3, 0.6, 1],
              [4, 0.6, 2],
              [6.5, 0.6, 5.5],
            ],
            crate,
          ),
          ramp: thing('Ramp', [-6.6, 0.5, 4.5], {
            shape: { kind: 'ramp', size: [2.4, 1, 3.4], color: '#8f7f68' },
            body: {},
          }),
          shelf: slab('Shelf', [-6.6, 1, 1.6], [2.4, 1, 2.4], '#8f7f68'),
          coin: thing(
            'Secret',
            [-6.6, 1.7, 1.6],
            {
              shape: { kind: 'sphere', size: [0.4, 0.4, 0.4], color: '#ffd24a', glow: 1.4 },
              pickup: { adds: '' },
              motion: { kind: 'bob' },
            },
            {
              rules: [
                {
                  when: { type: 'touch' },
                  do: [
                    {
                      type: 'say',
                      text: 'You looked up here. Good. Crates do not climb ramps by themselves.',
                      seconds: 4,
                    },
                  ],
                },
              ],
            },
          ),
          exit: thing(
            'Way out',
            [0, 1.5, -17],
            {
              shape: { size: [4, 3, 1], color: '#fff0c0', glow: 1.2, opacity: 0.35, shadow: false },
              body: { kind: 'zone' },
              light: { color: '#ffe9b0', strength: 6, range: 9 },
            },
            {
              rules: [
                {
                  when: { type: 'touch' },
                  do: [{ type: 'win', text: 'Out. The next room is yours to build.' }],
                },
              ],
            },
          ),
        },
        hud: {
          hint: {
            type: 'text',
            text: 'Put a crate on each plate',
            at: 'top',
            size: 20,
            panel: true,
          },
        },
        rules: [
          {
            when: { type: 'message', message: 'plates' },
            if: [
              { type: 'variable', variable: 'left', is: '=', value: 1 },
              { type: 'variable', variable: 'right', is: '=', value: 1 },
            ],
            do: [
              { type: 'set', variable: 'open', value: 1 },
              { type: 'play', timeline: 'door' },
              { type: 'sound', built: 'win', volume: 0.4 },
              { type: 'screen', item: 'hint', how: 'hide' },
            ],
          },
          {
            when: { type: 'message', message: 'plates' },
            if: [
              { type: 'variable', variable: 'open', is: '=', value: 1 },
              { type: 'variable', variable: 'left', is: '!=', value: 1 },
            ],
            do: [
              { type: 'set', variable: 'open', value: 0 },
              { type: 'play', timeline: 'door', how: 'back' },
            ],
          },
          {
            when: { type: 'message', message: 'plates' },
            if: [
              { type: 'variable', variable: 'open', is: '=', value: 1 },
              { type: 'variable', variable: 'right', is: '!=', value: 1 },
            ],
            do: [
              { type: 'set', variable: 'open', value: 0 },
              { type: 'play', timeline: 'door', how: 'back' },
            ],
          },
        ],
      },
    },
    {
      timelines: {
        door: {
          name: 'The door opens',
          length: 1.4,
          tracks: [
            {
              target: 'door',
              property: 'position',
              keys: [
                { at: 0, value: [0, 1.48, -9.25], ease: 'both' },
                { at: 1.4, value: [0, 4.4, -9.25] },
              ],
            },
          ],
        },
      },
      scripts: {
        'scripts/beacon.drs': `import { change, number, seconds } from "drift/game"
import { sin } from "std/math"

// A surface that breathes while something is shut, and shines once it is open.
component Beacon {
    calm: f32 = 0.1
    bright: f32 = 0.5
}

system Breathing {
    reads Beacon
    update {
        for e in query<Beacon>() {
            let wave = math.sin(game.seconds() * 2) * 0.5 + 0.5
            let open = game.number("open")
            game.change(e, "shape.glow", e.Beacon.calm + (e.Beacon.bright - e.Beacon.calm) * wave + open)
        }
    }
}
`,
      },
    },
  );
}
