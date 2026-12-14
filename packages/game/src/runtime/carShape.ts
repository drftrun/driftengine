/** How large a car that is made from numbers is, for the one that drives it and the one that draws it alike. */
import type { Thing } from './thing.ts';

/** What each kind of car is, against one another: height, how far the cabin is back, and how high it stands. */
export const CARS = {
  hatch: {
    label: 'Hatchback',
    length: 4,
    width: 1.76,
    height: 1.46,
    wheel: 0.315,
    clear: 0.15,
    front: 0.63,
    back: 0.62,
  },
  saloon: {
    label: 'Saloon',
    length: 4.7,
    width: 1.84,
    height: 1.43,
    wheel: 0.335,
    clear: 0.15,
    front: 0.62,
    back: 0.58,
  },
  coupe: {
    label: 'Coupé',
    length: 4.5,
    width: 1.88,
    height: 1.32,
    wheel: 0.34,
    clear: 0.13,
    front: 0.62,
    back: 0.58,
  },
  sports: {
    label: 'Sports car',
    length: 4.45,
    width: 1.96,
    height: 1.18,
    wheel: 0.345,
    clear: 0.11,
    front: 0.6,
    back: 0.6,
  },
  muscle: {
    label: 'Muscle car',
    length: 4.8,
    width: 1.94,
    height: 1.36,
    wheel: 0.35,
    clear: 0.15,
    front: 0.6,
    back: 0.56,
  },
  offroad: {
    label: 'Off-roader',
    length: 4.55,
    width: 1.94,
    height: 1.82,
    wheel: 0.41,
    clear: 0.28,
    front: 0.6,
    back: 0.6,
  },
  pickup: {
    label: 'Pickup',
    length: 5.2,
    width: 1.95,
    height: 1.78,
    wheel: 0.4,
    clear: 0.27,
    front: 0.6,
    back: 0.58,
  },
  van: {
    label: 'Van',
    length: 4.9,
    width: 1.95,
    height: 2.05,
    wheel: 0.35,
    clear: 0.2,
    front: 0.68,
    back: 0.6,
  },
} as const;
export type CarKind = keyof typeof CARS;

export const carKind = (thing: Thing): CarKind => {
  const asked = thing.text('car', 'kind');
  return Object.hasOwn(CARS, asked) ? (asked as CarKind) : 'coupe';
};

/** Width, height and length of what it collides as: the body without its wheels and the top of its cabin. */
export function carBox(thing: Thing): readonly [number, number, number] {
  const size = thing.number('car', 'size') || 1;
  const { length, width, height, clear } = CARS[carKind(thing)];
  return [width * 0.96 * size, (height * 0.8 - clear) * size, length * 0.97 * size];
}

export function wheelOf(thing: Thing): {
  readonly radius: number;
  readonly x: number;
  readonly front: number;
  readonly back: number;
} {
  const size = thing.number('car', 'size') || 1;
  const { wheel, width, length, front, back } = CARS[carKind(thing)];
  return {
    radius: wheel * size,
    x: (width / 2 - 0.13) * size,
    front: (length / 2) * front * size,
    back: (length / 2) * back * size,
  };
}
