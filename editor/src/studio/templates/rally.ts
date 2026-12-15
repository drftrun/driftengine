/** A car, a valley and ten gates against the clock. */
import type { EntityData, ProjectData, Triple } from '@driftengine/game';
import { project, thing } from './kit.ts';

/** Where the gates stand: across the ground, and which way they face. */
const GATES: readonly (readonly [number, number, number])[] = [
  [0, 34, 0],
  [14, 62, 25],
  [44, 78, 70],
  [76, 66, 115],
  [88, 34, 165],
  [72, 4, 205],
  [78, -30, 175],
  [56, -58, 235],
  [18, -62, 275],
  [-6, -30, 340],
];

function gate(i: number): Record<string, EntityData> {
  const [x, z, turn] = GATES[i] as readonly [number, number, number];
  const id = `gate-${i + 1}`;
  const last = i === GATES.length - 1;
  const part = (name: string, at: Triple, size: Triple): EntityData => ({
    ...thing(name, at, { shape: { size, color: last ? '#35e0b0' : '#f5a524', glow: 0.8 } }),
    parent: id,
  });
  return {
    [id]: thing(
      `Gate ${i + 1}`,
      [x, 2.5, z],
      { shape: { size: [9, 5, 1.6], opacity: 0, shadow: false }, body: { kind: 'zone' } },
      {
        rotation: [0, turn, 0],
        hidden: i > 1,
        rules: [
          {
            when: { type: 'touch' },
            if: [{ type: 'variable', variable: 'gate', is: '=', value: i }],
            do: [
              { type: 'set', variable: 'gate', value: i + 1 },
              { type: 'sound', built: 'coin' },
              { type: 'show', who: 'self', how: 'hide' },
              ...(i + 2 < GATES.length ? [{ type: 'show', who: `gate-${i + 3}` }] : []),
              ...(last
                ? [
                    { type: 'burst', kind: 'confetti', at: '#player', amount: 2 },
                    { type: 'win', text: 'Home in {time} seconds.' },
                  ]
                : []),
            ],
          },
        ],
      },
    ),
    [`${id}-left`]: part('Post', [-4.6, 0, 0], [0.4, 6, 0.4]),
    [`${id}-right`]: part('Post', [4.6, 0, 0], [0.4, 6, 0.4]),
    [`${id}-top`]: part('Banner', [0, 2.8, 0], [9.5, 0.7, 0.3]),
  };
}

export function rally(): ProjectData {
  return project(
    {
      name: 'Hill Rally',
      description: 'Ten gates through the valley. The clock starts when you do.',
      variables: { gate: 0, time: 0 },
    },
    {
      valley: {
        name: 'The valley',
        world: {
          music: 'arcade',
          musicVolume: 0.22,
          hour: 17.6,
          clouds: 0.4,
          fog: 0.16,
          shadows: 60,
          bloom: 0.3,
          wind: 0.5,
        },
        entities: {
          land: thing('Valley', [40, 0, 0], {
            terrain: {
              size: 420,
              height: 11,
              hills: 70,
              flat: 8,
              seed: 11,
              low: '#6b8a48',
              high: '#9a9577',
            },
            body: { friction: 0.95 },
          }),
          car: thing(
            'Car',
            [0, 3, 6],
            {
              car: {
                kind: 'offroad',
                color: '#c8323a',
                accent: '#f2efe6',
                stripes: true,
                spoiler: true,
              },
              vehicle: { speed: 34, power: 1.2, grip: 1.15, assist: 0.5 },
            },
            { tags: ['player'] },
          ),
          pines: thing('Pines', [40, 0, 0], {
            scatter: {
              kind: 'pines',
              count: 420,
              area: 380,
              clear: 60,
              size: 1.5,
              seed: 8,
              solid: false,
            },
          }),
          stones: thing('Stones', [40, 0, 0], {
            scatter: { kind: 'stones', count: 90, area: 340, size: 1.2, seed: 3, solid: false },
          }),
          grass: thing('Grass', [40, 0, 0], {
            scatter: { kind: 'grass', count: 9000, area: 130, size: 1.1 },
          }),
          ...Object.assign({}, ...GATES.map((_, i) => gate(i))),
          camera: thing('Camera', [0, 7, -4], {
            camera: {
              kind: 'follow',
              behind: true,
              distance: 7.6,
              height: 2.7,
              fov: 68,
              walls: false,
            },
          }),
        },
        hud: {
          time: { type: 'text', text: '{time} s', at: 'top', size: 30, face: 'narrow' },
          gates: { type: 'text', text: 'Gate {gate} of 10', size: 20 },
        },
        rules: [
          {
            when: { type: 'every', seconds: 1 },
            if: [{ type: 'variable', variable: 'gate', is: '<', value: 10 }],
            do: [{ type: 'add', variable: 'time' }],
          },
          {
            when: { type: 'start' },
            do: [{ type: 'say', text: 'Through the orange gates, in order.', seconds: 4 }],
          },
        ],
      },
    },
  );
}
