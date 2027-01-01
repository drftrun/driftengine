/**
 * How the stars are: what a sky says of them, as both backends hand it to the shader. One responsibility: defaults, limits and the turn of the sky, once for the two.
 *
 * What they are drawn as is `SKY_NIGHT_GLSL`. What this gives up is a catalogue: they are strewn by number as real ones are, a few bright ones and a great many faint, and no constellation is
 * among them. What would make it wrong is somebody who has to find their way by them.
 */
import type { Vec3 } from '../math/color.ts';

/** The stars of a sky. All of it may be changed from one picture to the next. */
export interface SkyStars {
  /** How many there are. 1, where left out, is some six thousand over the whole sky, what an eye sees on a clear night far from any town; 0 is none, and 5 is five times as many. */
  amount?: number;
  /** How bright all of them are. 1 where left out. They are seen as far as it is night (`nightFactor`), and this is apart from the moon. */
  brightness?: number;
  /** How wide. 1, where left out, is a point: one or two pixels, in a picture of any size. */
  size?: number;
  /** How much they twinkle, from 0, not at all, to 1, where each goes out and comes back. 0.5 where left out. More of it low over the horizon, where there is more air before them. */
  twinkle?: number;
  /** Seconds on whatever clock they twinkle by. Without it they stand still. */
  clock?: number;
  /** How far the sky has turned about its pole, in radians: a whole turn a day. 0 where left out. */
  turn?: number;
  /** Where that pole is. Forty degrees over the horizon towards -z where left out. */
  pole?: Vec3 | readonly [number, number, number];
  /** How much of the band of the Milky Way is seen. None where left out; 1 is a night in a desert. */
  milkyWay?: number;
}

/** Numbers a shader has of them: three times four. */
export const STAR_FLOATS = 12;
/** After so many seconds every star is where it was in its twinkle: each goes round a whole number of times in it. The shader has the same number. */
export const STAR_PERIOD = 4096;
const TWINKLE = 0.5;
const POLE = [0, Math.sin((40 * Math.PI) / 180), -Math.cos((40 * Math.PI) / 180)] as const;

/** Into `out`: how many, how bright, how wide, how much they twinkle; the clock, the Milky Way, two to spare; and the turn of the sky as a quaternion, from the world to the stars. */
export function resolveStars(
  {
    amount = 1,
    brightness = 1,
    size = 1,
    twinkle = TWINKLE,
    clock = 0,
    turn = 0,
    pole = POLE,
    milkyWay = 0,
  }: SkyStars = {},
  out: Float32Array,
): Float32Array {
  out[0] = Math.max(0, amount);
  out[1] = Math.max(0, brightness);
  out[2] = Math.max(0.2, size);
  out[3] = Math.min(1, Math.max(0, twinkle));
  out[4] = ((clock % STAR_PERIOD) + STAR_PERIOD) % STAR_PERIOD;
  out[5] = Math.max(0, milkyWay);
  out[6] = 0;
  out[7] = 0;
  const long = Math.hypot(pole[0], pole[1], pole[2]);
  const by = long > 1e-6 ? -Math.sin(turn / 2) / long : 0;
  out[8] = pole[0] * by + 0;
  out[9] = pole[1] * by + 0;
  out[10] = pole[2] * by + 0;
  out[11] = long > 1e-6 ? Math.cos(turn / 2) : 1;
  return out;
}
