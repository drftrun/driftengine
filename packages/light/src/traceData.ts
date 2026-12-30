/**
 * What the threads are given to trace: a scene in flat arrays, with nothing of the engine's in it. `prepare.ts` makes it.
 *
 * The parts a bake is kept in, and so what somebody can change afterwards without tracing again, are in this order everywhere:
 * the sun where it falls, what it gives back, the sky, every group of lamps, and what glows.
 */
import type { GuideData } from './guide.ts';
import type { Tree } from './wide.ts';

export const SUN = 0;
export const BOUNCE = 1;
export const SKY = 2;
export const LAMPS = 3;

/** Numbers a material has in `TraceScene.materials`. */
export const MATERIAL = 12;
/** Where in them: a picture's number or -1, below which alpha it is a hole, both sides or one, how much goes through and in which tint, how it glows. */
export const M = {
  picture: 0,
  cutout: 1,
  twoSided: 2,
  through: 3,
  tint: 4,
  glow: 7,
  pad: 10,
} as const;

/** Numbers a lamp has in `TraceScene.lamps`. */
export const LAMP = 20;
export const L = {
  x: 0,
  y: 1,
  z: 2,
  r: 3,
  g: 4,
  b: 5,
  radius: 6,
  /** How large the thing that shines is. */
  size: 7,
  aimX: 8,
  aimY: 9,
  aimZ: 10,
  /** The cosines the cone begins and ends to fade at. */
  inner: 11,
  outer: 12,
  /** Which part it goes to. */
  part: 13,
  /** 1 where its own light is kept too, 0 where only what it gives back is. */
  whole: 14,
  /** Its row of `falloffs` and of `profiles`, the second -1 for none. */
  falloff: 15,
  profile: 16,
} as const;
/** Steps in a lamp's falloff from nothing to its radius, by the root of how far it is, since near it is where it changes; and in a profile from straight ahead to straight back. */
export const FALLOFF_STEPS = 512;
export const PROFILE_STEPS = 181;

/** Numbers a rectangle has, that shines or that is aimed at: its middle, half of either side, its colour, its part, whole, both sides. */
export const RECT = 15;
export const R = { x: 0, ux: 3, vx: 6, r: 9, part: 12, whole: 13, twoSided: 14 } as const;

export interface TraceScene {
  readonly bvh: Tree;
  /** By the caller's triangle: its material; its corners' colour, nine numbers; their places on its picture, six; its own facing, three. */
  readonly triMaterial: Uint32Array;
  readonly triColor: Float32Array;
  readonly triUv: Float32Array;
  readonly triNormal: Float32Array;
  readonly materials: Float32Array;
  /** Every picture's width, height and first byte; and the bytes, four a texel, colour as a screen has it. */
  readonly pictures: Uint32Array;
  readonly texels: Uint8Array;
  readonly sun: {
    readonly toward: readonly [number, number, number];
    readonly color: readonly [number, number, number];
    /** The sine of half the angle it is seen under. */
    readonly wide: number;
    readonly whole: boolean;
    readonly bounce: boolean;
  } | null;
  /** The sky from above and from below, mixed as the engine mixes them; or a picture of all of it, three floats a texel. */
  readonly sky: {
    readonly above: readonly [number, number, number];
    readonly below: readonly [number, number, number];
  } | null;
  readonly skyPicture: {
    readonly width: number;
    readonly height: number;
    readonly light: Float32Array;
  } | null;
  readonly lamps: Float32Array;
  readonly falloffs: Float32Array;
  readonly profiles: Float32Array;
  readonly rects: Float32Array;
  /** Rectangles rays are sent at on purpose: openings the light comes through, and floors the sun lies on. */
  readonly aims: Float32Array;
  /** Where light comes from in every part of its space, once that is learnt. */
  readonly guide: GuideData | null;
  readonly parts: number;
  /** The part of what glows, always the last. */
  readonly glowPart: number;
  /** Whether nothing in it lets light through, which is asked for every shadow. */
  readonly isOpaque: boolean;
  readonly bounces: number;
  /** How far a ray starts from its surface, and the longest one that is worth sending. */
  readonly skin: number;
  readonly far: number;
  readonly seed: number;
}

/** Numbers a place has that light is gathered at: where, how it faces, how its triangle faces. */
export const PLACE = 9;
/**
 * Numbers a part has for a place: its light in red, green and blue facing as the surface does; how bright it would be turned away by
 * `TILT`, the mean of all ways round; how much brighter it gets for each way in the world it is turned, along the surface; and how
 * unsure how bright it is, squared.
 */
export const GATHERED = 8;
export const TURNED = 3;
export const SLOPE = 4;
export const UNSURE = 7;
export const TILT = 0.7;
/** How many ways round are asked. */
export const RING = 6;

/** What a texel is marked with: it lies inside of something; something stands between it and its right or its lower neighbour. */
export const BURIED = 1;
export const WALL_RIGHT = 2;
export const WALL_DOWN = 4;
/** Numbers a place on an edge that two charts share has: a page, across and down on it in texels, and the same on the other chart. */
export const SEAM = 6;
