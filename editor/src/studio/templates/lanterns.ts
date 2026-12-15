/** A walk at night, in somebody's own eyes: four lanterns to light, and somebody waiting. */
import type { EntityData, ProjectData, Triple } from '@driftengine/game';
import { many, project, slab, thing, zone } from './kit.ts';

const lines = [
  'The first one. It still smells of oil.',
  'Somebody has been keeping these clean.',
  'From here you can see the house. There is a light in it.',
  'The last one. Go home now.',
];

function lantern(i: number, at: Triple): Record<string, EntityData> {
  const id = `lantern-${i + 1}`;
  return {
    [`${id}-post`]: thing('Post', [at[0], 1.1, at[2]], {
      shape: { kind: 'cylinder', size: [0.14, 2.2, 0.14], color: '#2c2620' },
      body: {},
    }),
    [id]: thing(
      'Lantern',
      [at[0], 2.35, at[2]],
      {
        shape: { size: [0.34, 0.46, 0.34], color: '#ffcf8a', glow: 0.05 },
        light: { color: '#ffb765', strength: 0, range: 15, shadow: true, flicker: 0.08 },
      },
      {
        rules: [
          {
            once: true,
            when: { type: 'near', reach: 3, hint: 'Light it with {use}' },
            do: [
              { type: 'change', who: 'self', property: 'light.strength', value: 11 },
              { type: 'change', who: 'self', property: 'shape.glow', value: 3 },
              { type: 'sound', built: 'click' },
              { type: 'burst', kind: 'sparks' },
              { type: 'add', variable: 'lit' },
              { type: 'say', text: lines[i] as string, seconds: 4 },
            ],
          },
        ],
      },
    ),
  };
}

export function lanterns(): ProjectData {
  return project(
    {
      name: 'The Last Lantern',
      description: 'The path home has four lanterns, and tonight nobody has lit them.',
      variables: { lit: 0 },
      settings: { pointer: true, accent: '#ffb765' },
    },
    {
      path: {
        name: 'The path home',
        world: {
          music: 'night',
          musicVolume: 0.3,
          hour: 23.4,
          clouds: 0.25,
          fog: 0.42,
          bloom: 0.6,
          wind: 0.5,
          exposure: 1.9,
          ambient: 1.6,
          vignette: 0.35,
          saturation: 0.9,
        },
        entities: {
          ground: thing('Ground', [0, 0, 0], {
            terrain: {
              size: 180,
              height: 5,
              hills: 30,
              flat: 120,
              seed: 21,
              low: '#4c5d3d',
              high: '#59604c',
            },
            body: { friction: 0.9 },
          }),
          path: thing('Path', [0, 0.02, 0], {
            shape: { size: [2.4, 0.06, 74], color: '#8a7a62', roughness: 1, shadow: false },
          }),
          player: thing(
            'Me',
            [0, 1, 34],
            { character: { height: 1.7, speed: 3.4, jumpHeight: 0.8 } },
            { tags: ['player'], rotation: [0, 180, 0] },
          ),
          camera: thing('Eyes', [0, 1.7, 34], { camera: { kind: 'first', fov: 68, height: 1.6 } }),
          ...lantern(0, [2.2, 0, 24]),
          ...lantern(1, [-2.2, 0, 8]),
          ...lantern(2, [2.2, 0, -8]),
          ...lantern(3, [-2.2, 0, -22]),
          /* Two woods and not one, so nothing grows on the path between them. */
          'pines-left': thing('Pines', [-33, 0, -4], {
            scatter: { kind: 'pines', count: 130, area: 54, size: 1.5, seed: 4 },
          }),
          'pines-right': thing('Pines', [33, 0, -4], {
            scatter: { kind: 'pines', count: 130, area: 54, size: 1.5, seed: 9 },
          }),
          'grass-left': thing('Grass', [-36.5, 0, 0], {
            scatter: { kind: 'grass', count: 8000, area: 70, seed: 12 },
          }),
          'grass-right': thing('Grass', [36.5, 0, 0], {
            scatter: { kind: 'grass', count: 8000, area: 70, seed: 13 },
          }),
          stones: thing('Stones', [0, 0, 0], {
            scatter: { kind: 'stones', count: 40, area: 80, clear: 3, seed: 6 },
          }),
          house: slab('House', [0, 3.4, -42], [8, 3.4, 6], '#5d4c3e', { roughness: 0.9 }),
          roof: thing('Roof', [0, 4.6, -42], {
            shape: { kind: 'cone', size: [11.4, 2.6, 9], color: '#3a2c2a', roughness: 1 },
            body: {},
          }),
          door: thing('Door', [0, 1.1, -38.96], {
            shape: { size: [1.2, 2.2, 0.1], color: '#8d5a35' },
          }),
          window: thing('Window', [2.5, 1.9, -38.96], {
            shape: { size: [1.1, 1, 0.08], color: '#ffd28a', glow: 2.4 },
            light: { color: '#ffc37a', strength: 6, range: 10 },
          }),
          wind: thing('Wind', [0, 6, 0], { sound: { built: 'wind', range: 0, volume: 0.35 } }),
          ...many(
            'firefly',
            [
              [-5, 1.2, 14],
              [6, 1.5, 2],
              [-7, 1, -14],
            ],
            (at) =>
              thing('Fireflies', at, {
                particles: { kind: 'magic', color: '#d8ff9a', amount: 0.4, size: 0.5, spread: 2.5 },
              }),
          ),
          early: zone(
            'Too early',
            [0, 1.5, -36.5],
            [5, 3, 3],
            [
              {
                when: { type: 'touch' },
                if: [{ type: 'variable', variable: 'lit', is: '<', value: 4 }],
                do: [
                  {
                    type: 'say',
                    text: 'Not yet. Somebody else may be out there in the dark.',
                    seconds: 3,
                  },
                ],
              },
            ],
          ),
          home: zone(
            'Home',
            [0, 1.5, -37.8],
            [3, 3, 2],
            [
              {
                when: { type: 'touch' },
                if: [{ type: 'variable', variable: 'lit', is: '>=', value: 4 }],
                do: [
                  { type: 'sound', built: 'win', volume: 0.5 },
                  { type: 'win', text: 'The door was open all along.' },
                ],
              },
            ],
          ),
        },
        hud: {
          lit: {
            type: 'text',
            text: '{lit} of 4 lanterns',
            at: 'bottom',
            size: 18,
            face: 'book',
            bold: false,
          },
          dot: { type: 'cross' },
        },
        rules: [
          {
            when: { type: 'after', seconds: 1 },
            do: [
              { type: 'say', text: 'It is dark. The lanterns should be lit by now.', seconds: 4 },
            ],
          },
        ],
      },
    },
  );
}
