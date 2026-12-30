/** What a shader of a game is given, as nodes: its point, its settings and the functions there are, each with what its pins are called. */
import type { PinType } from '../types.ts';

/** GLSL's types as pins. What has no colour of its own joins to everything, and the compilers judge it. */
export function shaderPin(type: string): PinType {
  if (type === 'float') return 'number';
  if (type === 'bool') return 'flag';
  if (type === 'vec2') return 'pair';
  if (type === 'vec3') return 'three';
  if (type === 'vec4') return 'four';
  if (type === 'sampler2D') return 'picture';
  return 'any';
}

/** What a pin holds before anybody writes in it. */
export const EMPTY: Readonly<Partial<Record<PinType, string>>> = {
  number: '0.0',
  flag: 'false',
  pair: 'vec2(0.0)',
  three: 'vec3(0.0)',
  four: 'vec4(0.0)',
  any: '0.0',
};

export interface Given {
  readonly title: string;
  readonly type: PinType;
  readonly help: string;
}

/** What there is of the point a surface's shader is asked about, by the name it has on `s`. */
export const POINT: Readonly<Partial<Record<string, Given>>> = {
  color: {
    title: 'Color',
    type: 'three',
    help: 'Its colour, as light: what it was before this shader, until it is said.',
  },
  roughness: { title: 'Roughness', type: 'number', help: '0 is a mirror, 1 is chalk.' },
  metalness: { title: 'Metalness', type: 'number', help: '1 is bare metal.' },
  normal: { title: 'Normal', type: 'three', help: 'Which way it faces, in the world.' },
  glow: { title: 'Glow', type: 'three', help: 'Light of its own, added to what falls on it.' },
  alpha: {
    title: 'Opacity',
    type: 'number',
    help: 'How much of what is behind it is hidden. Said at all, it is drawn as something seen through.',
  },
  position: {
    title: 'Position',
    type: 'three',
    help: 'Where the point is in the world, in metres.',
  },
  uv: {
    title: 'UV',
    type: 'pair',
    help: 'Where it is on the surface, as a picture would lie on it.',
  },
  eye: { title: 'View direction', type: 'three', help: 'The way from here to whoever looks.' },
};
/** What can be said of it, and not only asked. */
export const SAID = ['color', 'roughness', 'metalness', 'normal', 'glow', 'alpha'] as const;

/** There without being written. */
export const GIVEN: Readonly<Partial<Record<string, Given>>> = {
  time: { title: 'Time', type: 'number', help: 'Seconds since the game began.' },
  resolution: {
    title: 'Screen size',
    type: 'pair',
    help: 'How many pixels it is across and up.',
  },
  sun: { title: 'Sun direction', type: 'three', help: 'Which way the sun is, one long.' },
};

export interface Known {
  readonly title: string;
  readonly group:
    'Patterns' | 'Work out' | 'Waves and angles' | 'Directions' | 'Colour' | 'Pictures';
  readonly takes: readonly (readonly [name: string, type: PinType])[];
  /** `same` is what the first of them that is more than one number is. */
  readonly gives: PinType | 'same';
  readonly help: string;
  /** As it is offered. One that is left out is shown and not offered. */
  readonly as?: string;
}

const one = (title: string, group: Known['group'], help: string, as: string): Known => ({
  title,
  group,
  takes: [['of', 'any']],
  gives: 'same',
  help,
  as,
});

export const FUNCTIONS: Readonly<Partial<Record<string, Known>>> = {
  noise: {
    title: 'Noise',
    group: 'Patterns',
    takes: [['at', 'any']],
    gives: 'number',
    help: 'Soft bumps one apart, from 0 to 1. Multiply the place to make them finer.',
    as: 'noise(POINT * 4.0)',
  },
  clouds: {
    title: 'Clouds',
    group: 'Patterns',
    takes: [['at', 'three']],
    gives: 'number',
    help: 'Five sizes of noise in one, from 0 to 1.',
    as: 'clouds(POINT * 2.0)',
  },
  random: {
    title: 'Random',
    group: 'Patterns',
    takes: [['at', 'any']],
    gives: 'number',
    help: 'A number from 0 to 1 that is always the same for the same place.',
    as: 'random(floor(POINT * 8.0))',
  },
  mix: {
    title: 'Mix',
    group: 'Work out',
    takes: [
      ['from', 'any'],
      ['to', 'any'],
      ['amount', 'any'],
    ],
    gives: 'same',
    help: 'Between two of them: the first at 0 and the second at 1.',
    as: 'mix(vec3(0.0), vec3(1.0), 0.5)',
  },
  smoothstep: {
    title: 'Smoothstep',
    group: 'Work out',
    takes: [
      ['from', 'any'],
      ['to', 'any'],
      ['at', 'any'],
    ],
    gives: 'same',
    help: 'Goes softly from 0 to 1 as something goes from one number to another.',
    as: 'smoothstep(0.4, 0.6, 0.5)',
  },
  step: {
    title: 'Step',
    group: 'Work out',
    takes: [
      ['edge', 'any'],
      ['at', 'any'],
    ],
    gives: 'same',
    help: '0 under the edge and 1 over it.',
    as: 'step(0.5, 0.0)',
  },
  clamp: {
    title: 'Clamp',
    group: 'Work out',
    takes: [
      ['value', 'any'],
      ['least', 'any'],
      ['most', 'any'],
    ],
    gives: 'same',
    help: 'No less than one number and no more than another.',
    as: 'clamp(0.0, 0.0, 1.0)',
  },
  min: {
    title: 'Minimum',
    group: 'Work out',
    takes: [
      ['a', 'any'],
      ['b', 'any'],
    ],
    gives: 'same',
    help: 'Whichever is less.',
    as: 'min(0.0, 1.0)',
  },
  max: {
    title: 'Maximum',
    group: 'Work out',
    takes: [
      ['a', 'any'],
      ['b', 'any'],
    ],
    gives: 'same',
    help: 'Whichever is more.',
    as: 'max(0.0, 1.0)',
  },
  pow: {
    title: 'Power',
    group: 'Work out',
    takes: [
      ['value', 'any'],
      ['by', 'any'],
    ],
    gives: 'same',
    help: 'Times itself so often: over 1 it makes a bright edge thinner.',
    as: 'pow(0.5, 2.0)',
  },
  mod: {
    title: 'Modulo',
    group: 'Work out',
    takes: [
      ['value', 'any'],
      ['every', 'any'],
    ],
    gives: 'same',
    help: 'What is left over, so that something begins again and again.',
    as: 'mod(0.0, 1.0)',
  },
  abs: one('Absolute', 'Work out', 'How far from nought.', 'abs(0.0)'),
  fract: one('Fraction', 'Work out', 'From 0 to 1, and again and again.', 'fract(0.0)'),
  floor: one('Floor', 'Work out', 'The whole number under it.', 'floor(0.0)'),
  ceil: one('Ceiling', 'Work out', 'The whole number over it.', 'ceil(0.0)'),
  round: one('Round', 'Work out', 'The nearest whole number.', 'round(0.0)'),
  sqrt: one('Square root', 'Work out', 'What times itself is this.', 'sqrt(1.0)'),
  exp: one('Exponent', 'Work out', 'What fades away: ask it of less than nought.', 'exp(-1.0)'),
  sign: one('Sign', 'Work out', 'Below nought it is -1, and over it 1.', 'sign(0.0)'),
  sin: one('Sine', 'Waves and angles', 'A wave between -1 and 1, one every 6.28.', 'sin(time)'),
  cos: one('Cosine', 'Waves and angles', 'The same wave a quarter further.', 'cos(time)'),
  tan: {
    title: 'Tangent',
    group: 'Waves and angles',
    takes: [['angle', 'any']],
    gives: 'same',
    help: 'How steep an angle is.',
  },
  atan: {
    title: 'Arctangent',
    group: 'Waves and angles',
    takes: [
      ['up', 'any'],
      ['across', 'any'],
    ],
    gives: 'number',
    help: 'Which way a place is from the middle, in radians.',
    as: 'atan(0.0, 1.0)',
  },
  turned: {
    title: 'Rotate',
    group: 'Waves and angles',
    takes: [
      ['place', 'pair'],
      ['by', 'number'],
    ],
    gives: 'pair',
    help: 'A place turned round the middle, in radians.',
    as: 'turned(FLAT, time)',
  },
  dot: {
    title: 'Dot product',
    group: 'Directions',
    takes: [
      ['a', 'any'],
      ['b', 'any'],
    ],
    gives: 'number',
    help: '1 where two directions are one, 0 where they stand across, -1 where they are against each other.',
    as: 'dot(AWAY, vec3(0.0, 1.0, 0.0))',
  },
  cross: {
    title: 'Cross product',
    group: 'Directions',
    takes: [
      ['a', 'three'],
      ['b', 'three'],
    ],
    gives: 'three',
    help: 'The direction that stands across both.',
    as: 'cross(AWAY, vec3(0.0, 1.0, 0.0))',
  },
  normalize: one(
    'Normalize',
    'Directions',
    'The same direction, one long.',
    'normalize(vec3(0.0, 1.0, 0.0))',
  ),
  length: {
    title: 'Length',
    group: 'Directions',
    takes: [['of', 'any']],
    gives: 'number',
    help: 'How long it is, or how far from the middle.',
    as: 'length(FLAT - 0.5)',
  },
  distance: {
    title: 'Distance',
    group: 'Directions',
    takes: [
      ['from', 'any'],
      ['to', 'any'],
    ],
    gives: 'number',
    help: 'How far one place is from another.',
    as: 'distance(POINT, vec3(0.0))',
  },
  reflect: {
    title: 'Reflect',
    group: 'Directions',
    takes: [
      ['way', 'three'],
      ['off', 'three'],
    ],
    gives: 'three',
    help: 'A direction as it leaves a mirror that faces another.',
    as: 'reflect(AWAY, vec3(0.0, 1.0, 0.0))',
  },
  luma: {
    title: 'Luminance',
    group: 'Colour',
    takes: [['of', 'three']],
    gives: 'number',
    help: 'How bright a colour is to the eye.',
    as: 'luma(vec3(0.5))',
  },
  toSrgb: {
    title: 'To sRGB',
    group: 'Colour',
    takes: [['of', 'three']],
    gives: 'three',
    help: 'Light as the numbers of a picture.',
    as: 'toSrgb(vec3(0.5))',
  },
  fromSrgb: {
    title: 'From sRGB',
    group: 'Colour',
    takes: [['of', 'three']],
    gives: 'three',
    help: 'The numbers of a picture as light.',
    as: 'fromSrgb(vec3(0.5))',
  },
  texture: {
    title: 'Sample picture',
    group: 'Pictures',
    takes: [
      ['of', 'picture'],
      ['at', 'pair'],
    ],
    gives: 'four',
    help: 'What a picture has at a place.',
  },
  scene: {
    title: 'Scene color',
    group: 'Pictures',
    takes: [['at', 'pair']],
    gives: 'three',
    help: 'The game as it is without this, as light.',
  },
  depth: {
    title: 'Scene depth',
    group: 'Pictures',
    takes: [['at', 'pair']],
    gives: 'number',
    help: 'What is seen there, in metres.',
  },
};

/** Out of numbers, one thing of several. */
export const MADE: Readonly<
  Partial<
    Record<
      string,
      { readonly title: string; readonly type: PinType; readonly names: readonly string[] }
    >
  >
> = {
  vec2: { title: 'Combine XY', type: 'pair', names: ['x', 'y'] },
  vec3: { title: 'Combine XYZ', type: 'three', names: ['x', 'y', 'z'] },
  vec4: { title: 'Combine XYZW', type: 'four', names: ['x', 'y', 'z', 'w'] },
  float: { title: 'To number', type: 'number', names: ['of'] },
  int: { title: 'To whole number', type: 'any', names: ['of'] },
  bool: { title: 'To yes or no', type: 'flag', names: ['of'] },
};
