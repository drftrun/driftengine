/** A circuit through a city at night: five rivals, three laps, and a boost that fills while the tail is out. */
import type { ComponentData, EntityData, ProjectData, Triple } from '@driftengine/game';
import { project, thing } from './kit.ts';

/** A long front straight, two blocks turned, a fast bend along the water and a hairpin back. */
const CIRCUIT: Triple[] = [
  [0, 0, 0],
  [0, 0, 110],
  [0, 0.4, 210],
  [26, 1, 262],
  [84, 2, 276],
  [150, 3, 262],
  [186, 3.4, 214],
  [178, 3, 160],
  [134, 2.4, 138],
  [112, 2, 104],
  [130, 1.6, 62],
  [186, 1, 40],
  [232, 0.5, 2],
  [226, 0, -56],
  [170, -0.4, -86],
  [96, -0.4, -78],
  [34, -0.2, -84],
  [6, 0, -54],
];

const RIVALS: readonly (readonly [string, string, ComponentData, number])[] = [
  [
    'Swallow',
    'sports',
    { color: '#f2b53c', accent: '#16181d', spoiler: true, stripes: true },
    0.92,
  ],
  ['Nine', 'coupe', { color: '#2f6fd0', accent: '#f2efe6', spoiler: true }, 0.8],
  ['Harrow', 'muscle', { color: '#1c1d22', accent: '#d8422f', stripes: true }, 0.7],
  ['Ilse', 'hatch', { color: '#e8e4da', accent: '#2c8f7a', spoiler: true }, 0.6],
  ['Old Tom', 'saloon', { color: '#4e6b4a' }, 0.46],
];

const drives: ComponentData = {
  speed: 58,
  power: 1.5,
  grip: 1.25,
  steer: 34,
  boost: 1,
  assist: 0.75,
};

export function neon(): ProjectData {
  const rivals: Record<string, EntityData> = Object.fromEntries(
    RIVALS.map(([name, kind, look, skill], i) => [
      `rival-${i + 1}`,
      thing(name, [4, 0.2, -12 - i * 8], {
        car: { kind, ...look },
        vehicle: { ...drives, control: 'rival', skill, power: 1.35 + skill * 0.2 },
        label: { text: name, size: 13, range: 45 },
      }),
    ]),
  );
  return project(
    {
      name: 'Neon Mile',
      description:
        'Five of them, three laps, and the city has gone to bed. Slide to fill the boost, and use it on the straight.',
      variables: {
        lap: 1,
        laps: 3,
        place: 6,
        racers: 6,
        time: '0:00.00',
        lapTime: '0:00.00',
        bestLap: '',
        announce: '',
        speed: 0,
        boost: 100,
      },
      settings: { accent: '#35e0c8' },
      input: {
        move: {
          kind: 'stick',
          stick: 'left',
          up: ['KeyW', 'ArrowUp'],
          down: ['KeyS', 'ArrowDown'],
          left: ['KeyA', 'ArrowLeft'],
          right: ['KeyD', 'ArrowRight'],
          touch: 'stick',
          label: 'Drive',
        },
        jump: {
          kind: 'button',
          keys: ['Space'],
          buttons: ['faceDown'],
          touch: 'button',
          label: 'Slide',
        },
        fire: {
          kind: 'button',
          keys: ['ShiftLeft', 'ShiftRight'],
          buttons: ['r2', 'faceRight'],
          touch: 'button',
          label: 'Boost',
        },
      },
    },
    {
      city: {
        name: 'The city',
        world: {
          music: 'chase',
          musicVolume: 0.26,
          hour: 23,
          clouds: 0.5,
          fog: 0.22,
          shadows: 70,
          bloom: 0.5,
          exposure: 1.35,
          ambient: 1.4,
          vignette: 0.3,
          saturation: 1.1,
          groundColor: '#3a3d42',
          ground: true,
          groundPattern: 'concrete',
          weather: 'clear',
        },
        entities: {
          road: thing('Circuit', [0, 0.35, 0], {
            road: {
              points: CIRCUIT,
              loop: true,
              width: 13,
              bank: 0.5,
              marks: 'lanes',
              start: true,
              edge: 'pavement',
              barriers: 'rails',
              lamps: 26,
              lampColor: '#ffbf7a',
              grip: 1,
            },
          }),
          street: thing('Streets', [0, 0, 0], {
            buildings: { road: 'road', style: 'city', height: 34, rows: 2, back: 1, seed: 7 },
          }),
          player: thing(
            'You',
            [0, 0.2, -50],
            {
              car: { kind: 'sports', color: '#d8313f', accent: '#f2efe6', spoiler: true },
              vehicle: { ...drives, shows: 'speed', boostShows: 'boost' },
            },
            { tags: ['player'] },
          ),
          ...rivals,
          race: thing('Race', [0, 0, 0], {
            race: { road: 'road', laps: 3, count: 3, catchUp: 0.5, wins: 3 },
          }),
          camera: thing('Camera', [0, 3, -60], {
            camera: {
              kind: 'follow',
              behind: true,
              distance: 6.2,
              height: 1.5,
              fov: 58,
              smooth: 9,
            },
          }),
        },
        hud: {
          place: {
            type: 'text',
            text: '{place}',
            size: 72,
            at: 'top-left',
            x: 32,
            y: 14,
            face: 'narrow',
          },
          of: {
            type: 'text',
            text: 'of {racers}',
            size: 18,
            at: 'top-left',
            x: 78,
            y: 62,
            bold: false,
          },
          lap: {
            type: 'text',
            text: 'Lap {lap} of {laps}',
            size: 24,
            at: 'top-right',
            x: 32,
            y: 24,
            face: 'narrow',
          },
          time: {
            type: 'text',
            text: '{time}',
            size: 18,
            at: 'top-right',
            x: 32,
            y: 56,
            bold: false,
          },
          best: {
            type: 'text',
            text: 'Best {bestLap}',
            size: 14,
            at: 'top-right',
            x: 32,
            y: 82,
            bold: false,
            color: '#b9c2cc',
          },
          speed: {
            type: 'text',
            text: '{speed}',
            size: 64,
            at: 'bottom-right',
            x: 92,
            y: 26,
            face: 'narrow',
          },
          unit: {
            type: 'text',
            text: 'km/h',
            size: 16,
            at: 'bottom-right',
            x: 32,
            y: 38,
            bold: false,
          },
          boost: {
            type: 'bar',
            value: 'boost',
            most: 100,
            width: 230,
            height: 9,
            color: '#35e0c8',
            at: 'bottom-right',
            x: 32,
            y: 104,
          },
          announce: {
            type: 'text',
            text: '{announce}',
            size: 92,
            at: 'middle',
            x: 24,
            y: -60,
            face: 'narrow',
            color: '#ffffff',
          },
        },
        rules: [],
      },
    },
  );
}
