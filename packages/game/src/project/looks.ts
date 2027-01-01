/**
 * Whole looks for a scene: the sky, the light, the air and the picture, set together.
 *
 * A look says something about every field below and leaves the rest of a world alone, its music and its gravity among them.
 * What it does not mention goes back to what it is by itself, so that a storm leaves no rain behind in the morning after it.
 * It is a place to begin from: each field can be changed afterwards, and nothing remembers which look it came from.
 */
import { defaultsOf } from './fields.ts';
import type { FieldValue } from './types.ts';
import { WORLD } from './worldTable.ts';

/** What a look is about. */
export const LOOK_FIELDS = [
  'sky',
  'hour',
  'clouds',
  'stars',
  'starLight',
  'starTwinkle',
  'milkyWay',
  'top',
  'horizon',
  'sun',
  'sunAt',
  'sunColor',
  'ambient',
  'fog',
  'weather',
  'thickness',
  'thicknessGlow',
  'wind',
  'exposure',
  'bloom',
  'glowFrom',
  'vignette',
  'saturation',
  'contrast',
  'warmth',
  'tint',
  'grain',
] as const;
type LookField = (typeof LOOK_FIELDS)[number];

/** One look: what it is called, its colours for a small picture of it, and the fields it has something to say about. */
export interface Look {
  readonly name: string;
  /** Sky, horizon and ground, for a picture of it the size of a button. */
  readonly colors: readonly [string, string, string];
  readonly world: Readonly<Partial<Record<LookField, FieldValue>>>;
}

/** Every look there is, by the name a rule and a file call it. */
export const LOOKS = {
  dawn: {
    name: 'Dawn',
    colors: ['#6f7fb0', '#f3b58c', '#6a7a5e'],
    world: { hour: 6.4, clouds: 0.35, fog: 0.34, thickness: 0.12, bloom: 0.4, warmth: 0.12 },
  },
  morning: {
    name: 'Morning',
    colors: ['#6aa5e6', '#dfeaf3', '#86a867'],
    world: { hour: 8.6, clouds: 0.3, fog: 0.2 },
  },
  noon: {
    name: 'Noon',
    colors: ['#3f86dd', '#bfdcf5', '#8fb268'],
    world: { hour: 12.5, clouds: 0.25, fog: 0.1 },
  },
  golden: {
    name: 'Golden hour',
    colors: ['#7f93bd', '#ffc07a', '#a08a52'],
    world: { hour: 17.9, clouds: 0.4, fog: 0.2, thickness: 0.1, bloom: 0.4, warmth: 0.15 },
  },
  dusk: {
    name: 'Dusk',
    colors: ['#3d3f70', '#e0806a', '#4a4550'],
    world: { hour: 19.4, clouds: 0.45, fog: 0.26, exposure: 1.25, ambient: 1.2, bloom: 0.5 },
  },
  night: {
    name: 'Night',
    colors: ['#0c1330', '#2a3a63', '#1a2230'],
    world: {
      hour: 23.6,
      clouds: 0.2,
      stars: 1.4,
      milkyWay: 0.6,
      fog: 0.2,
      exposure: 1.5,
      ambient: 1.3,
      bloom: 0.5,
    },
  },
  city: {
    name: 'City at night',
    colors: ['#0b0f22', '#5b4a6e', '#20222c'],
    world: {
      hour: 22.6,
      stars: 0.25,
      starLight: 0.7,
      clouds: 0.5,
      fog: 0.3,
      thickness: 0.16,
      exposure: 1.35,
      bloom: 0.8,
      vignette: 0.3,
      contrast: 1.08,
      saturation: 1.12,
    },
  },
  storm: {
    name: 'Storm',
    colors: ['#3a424e', '#7a8591', '#3f4a42'],
    world: {
      hour: 16,
      clouds: 0.95,
      fog: 0.42,
      weather: 'storm',
      wind: 1.6,
      exposure: 1.1,
      saturation: 0.85,
      vignette: 0.28,
    },
  },
  rain: {
    name: 'Rain',
    colors: ['#6d7a88', '#a9b4be', '#5a6a58'],
    world: { hour: 13.5, clouds: 0.85, fog: 0.34, weather: 'rain', wind: 0.7, saturation: 0.9 },
  },
  snow: {
    name: 'Snow',
    colors: ['#aebccb', '#e6edf3', '#eef3f7'],
    world: { hour: 11, clouds: 0.8, fog: 0.46, weather: 'snow', exposure: 1.05, warmth: -0.12 },
  },
  mist: {
    name: 'Mist',
    colors: ['#b3bcc2', '#cfd6d9', '#8b978c'],
    world: {
      hour: 7.4,
      clouds: 0.75,
      fog: 0.55,
      thickness: 0.3,
      saturation: 0.75,
      contrast: 0.95,
      wind: 0.15,
    },
  },
  desert: {
    name: 'Hot and dry',
    colors: ['#5f9bd8', '#f2d9ac', '#c99f62'],
    world: { hour: 14.2, clouds: 0.05, fog: 0.26, sun: 1.25, warmth: 0.28, contrast: 1.05 },
  },
  dread: {
    name: 'Something is wrong',
    colors: ['#10141a', '#39433f', '#171b18'],
    world: {
      hour: 21.3,
      clouds: 0.9,
      fog: 0.6,
      thickness: 0.35,
      exposure: 1.2,
      saturation: 0.55,
      contrast: 1.12,
      tint: -0.2,
      vignette: 0.5,
      grain: 0.25,
      wind: 0.2,
    },
  },
  noir: {
    name: 'Black and white',
    colors: ['#1c1c1c', '#8f8f8f', '#2c2c2c'],
    world: {
      hour: 18.6,
      clouds: 0.5,
      fog: 0.25,
      saturation: 0,
      contrast: 1.3,
      vignette: 0.45,
      grain: 0.3,
      exposure: 1.1,
    },
  },
  toybox: {
    name: 'Toy box',
    colors: ['#58c4f0', '#fdf3cf', '#8fd16a'],
    world: {
      sky: 'plain',
      top: '#4fbdf0',
      horizon: '#fdf1cc',
      sunAt: [0.5, 0.9, 0.35],
      ambient: 1.35,
      fog: 0.06,
      saturation: 1.2,
    },
  },
  studio: {
    name: 'Photo studio',
    colors: ['#d9dbe0', '#f4f5f7', '#c9ccd2'],
    world: {
      sky: 'plain',
      top: '#d4d7dd',
      horizon: '#f2f3f5',
      sunAt: [0.35, 0.8, 0.6],
      sunColor: '#ffffff',
      ambient: 1.5,
      fog: 0,
      wind: 0,
      vignette: 0,
    },
  },
  space: {
    name: 'In space',
    colors: ['#020308', '#0a0d1c', '#11131c'],
    world: {
      sky: 'plain',
      top: '#010206',
      horizon: '#05070f',
      sunAt: [0.8, 0.35, 0.3],
      sunColor: '#ffffff',
      sun: 1.6,
      ambient: 0.35,
      fog: 0,
      wind: 0,
      bloom: 0.6,
      contrast: 1.1,
    },
  },
} as const satisfies Readonly<Record<string, Look>>;
/** The name of a look, as a rule and a file have it. */
export type LookName = keyof typeof LOOKS;
/** Whether a word is the name of a look. */
export const isLook = (name: string): name is LookName => Object.hasOwn(LOOKS, name);

const USUAL = defaultsOf(WORLD);

/** Every field of a look with its value, those it leaves as they usually are among them. */
export function worldOf(name: LookName): Readonly<Record<LookField, FieldValue>> {
  const own: Look['world'] = LOOKS[name].world;
  return Object.fromEntries(
    LOOK_FIELDS.map((field) => [field, own[field] ?? USUAL[field] ?? null]),
  ) as Record<LookField, FieldValue>;
}

/** The look a world is now, where somebody chose one and changed nothing of it since. */
export function lookOf(world: Readonly<Record<string, FieldValue>>): LookName | null {
  const same = (a: FieldValue | undefined, b: FieldValue): boolean =>
    JSON.stringify(a) === JSON.stringify(b);
  for (const name of Object.keys(LOOKS) as LookName[]) {
    const wanted = worldOf(name);
    if (LOOK_FIELDS.every((field) => same(world[field] ?? USUAL[field], wanted[field])))
      return name;
  }
  return null;
}
