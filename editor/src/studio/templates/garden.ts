/** Gather every star on an island, with a tower to climb at the end. */
import type { EntityData, ProjectData, Triple } from '@driftengine/game';
import { many, player, project, slab, thing, zone } from './kit.ts';

const STONE = '#b9b1a2';

const star = (at: Triple): EntityData =>
  thing(
    'Star',
    at,
    {
      shape: { kind: 'sphere', size: [0.46, 0.46, 0.46], color: '#ffd24a', glow: 1.5 },
      pickup: {},
      motion: { kind: 'bob', speed: 70, amount: 0.14 },
    },
    { tags: ['star'] },
  );

export function garden(): ProjectData {
  return project(
    {
      name: 'Star Garden',
      description:
        'Nine stars fell on the island last night. Find them before the sun goes down, and keep away from the beetles.',
      variables: { score: 0, health: 3 },
    },
    {
      island: {
        name: 'The island',
        world: { hour: 17.4, clouds: 0.45, fog: 0.14, bloom: 0.35, wind: 0.6, floor: -6 },
        entities: {
          island: slab('Island', [0, 0, 0], [58, 3, 58], '#7fa05e', {
            kind: 'cylinder',
            roughness: 0.95,
          }),
          beach: slab('Beach', [0, -0.35, 0], [68, 3, 68], '#dcc898', {
            kind: 'cylinder',
            roughness: 0.95,
          }),
          sea: thing('Sea', [0, -0.75, 0], { water: { size: 0, waves: 0.22 } }),
          player: player(
            [0, 0, 12],
            {
              height: 1.62,
              head: 1.3,
              hair: 'curly',
              hairColor: '#3a2416',
              skin: '#b9794f',
              top: 'tshirt',
              topColor: '#f5a524',
              bottoms: 'shorts',
              bottomsColor: '#3d4f66',
              shoes: 'trainers',
            },
            { health: { amount: 3, atZero: 'lose', shown: 'health' } },
            { rotation: [0, 180, 0] },
          ),
          camera: thing('Camera', [0, 5, 20], {
            camera: { kind: 'orbit', distance: 7.5, height: 2.4 },
          }),
          'tower-base': slab('Tower', [0, 2, -14], [7, 2, 7], STONE),
          'tower-middle': slab('Tower', [0, 4, -14], [4.6, 2, 4.6], '#c8c0b0'),
          'tower-top': slab('Tower', [0, 6, -14], [2.4, 2, 2.4], '#d6cfc0'),
          steps: thing(
            'Steps',
            [0, 1, -8.6],
            { shape: { kind: 'stairs', size: [2.6, 2, 3.8], color: '#a8a092' }, body: {} },
            { rotation: [0, 180, 0] },
          ),
          ledge: slab('Ledge', [3.1, 3, -14], [1.6, 0.4, 2.4], '#a8a092'),
          'ledge-high': slab('Ledge', [0, 5, -11.2], [2.4, 0.4, 1.4], '#a8a092'),
          pond: thing('Pond', [15, 0.04, 6], { water: { size: 8, waves: 0.03, swim: false } }),
          ...many(
            'pond-stone',
            [
              [11, 0.4, 3],
              [19.2, 0.4, 4],
              [18.6, 0.5, 9.4],
              [12, 0.4, 9.8],
              [15.4, 0.35, 1.6],
            ],
            (at, i) =>
              thing(
                'Stone',
                at,
                {
                  shape: {
                    kind: 'sphere',
                    size: [1.7 + (i % 2) * 0.6, 1.1, 1.5],
                    color: '#9b958a',
                    roughness: 0.95,
                  },
                  body: {},
                },
                { rotation: [0, i * 50, 0] },
              ),
          ),
          trees: thing('Trees', [0, 0, 0], {
            scatter: { kind: 'trees', count: 34, area: 50, clear: 13, seed: 5 },
          }),
          grass: thing('Grass', [0, 0, 0], {
            scatter: { kind: 'grass', count: 5200, area: 40, seed: 2 },
          }),
          flowers: thing('Flowers', [0, 0, 0], {
            scatter: { kind: 'flowers', count: 420, area: 40, seed: 7 },
          }),
          fire: thing('Camp fire', [-6, 0.1, 10], {
            particles: { kind: 'fire', spread: 0.25 },
            light: { color: '#ff9a45', strength: 7, range: 9, flicker: 0.3 },
            sound: { built: 'fire', range: 9 },
          }),
          birds: thing('Birds', [8, 4, -4], { sound: { built: 'birds', range: 60, volume: 0.35 } }),
          ...many(
            'star',
            [
              [-6, 0.8, 6],
              [15, 0.9, 6],
              [-14, 0.8, -4],
              [8, 0.8, -6],
              [-3, 2.8, -14],
              [3.1, 3.8, -14],
              [-12, 0.8, 14],
              [17, 0.8, -9],
              [0, 6.8, -14],
            ],
            star,
          ),
          ...many(
            'beetle',
            [
              [-12, 0.45, -1],
              [10, 0.45, -8],
              [6, 0.45, 12],
            ],
            (at, i) =>
              thing(
                'Beetle',
                at,
                {
                  shape: {
                    kind: 'sphere',
                    size: [1, 0.8, 1.2],
                    color: '#7a2f46',
                    roughness: 0.3,
                    metalness: 0.3,
                  },
                  mind: { kind: 'chase', sight: 7, speed: 2.6 + i * 0.2 },
                },
                { tags: ['danger', 'beetle'] },
              ),
          ),
          sign: zone(
            'Sign',
            [-3, 1, 9],
            [4, 2, 4],
            [
              {
                once: true,
                when: { type: 'touch' },
                do: [
                  {
                    type: 'say',
                    text: 'Nine stars. One is up at the top of the tower, I saw it land.',
                    who: 'The fire',
                    seconds: 5,
                  },
                ],
              },
            ],
          ),
        },
        hud: {
          stars: { type: 'counter', value: 'score', sign: '★' },
          health: { type: 'bar', value: 'health', most: 3, label: 'Health' },
        },
        rules: [
          {
            when: { type: 'variable', variable: 'score', is: '=', value: 8 },
            once: true,
            do: [{ type: 'say', text: 'One more!', seconds: 2 }],
          },
          {
            when: { type: 'none', tag: 'star' },
            do: [
              { type: 'burst', kind: 'confetti', at: '#player' },
              { type: 'wait', seconds: 0.8 },
              { type: 'win', text: 'Every star is home.' },
            ],
          },
        ],
      },
    },
  );
}
