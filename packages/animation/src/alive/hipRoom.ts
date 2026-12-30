/**
 * Which way a thigh may point, as a place on a ball round the hip and not as two angles.
 *
 * **Angles have poles, and a hip has none.** How far a leg is lifted means nothing for one that goes straight out to the side, and how far it is spread nothing for one that goes round there: with each cut to its end by itself, a thigh that passed straight out went from one side of its room to the other in a picture, with a way of its own of a hand's breadth. So where it points is told from the middle of its room: how far off that it is, and which way.
 *
 * Whatever is only a little past an end is brought to that end, the nearest there is. **What is far past comes back towards the middle, the farther the more**, and straight away from it is the middle itself. That is what being without a leap asks for: a leg that was held at the end it went out by would have to change to another one somewhere behind them, all at once. What it gives up is that a leg thrown over somebody's head is shown less high than one that is only thrown up. What would make it wrong is a room that goes most of the way round, which no hip's does.
 */
import { sizeOf } from '../ikMath.ts';

const SOFT = (5 * Math.PI) / 180;
/** Farther than this off the middle, in radians, it begins to come back, to be there straight away from it. */
const BACK = (122 * Math.PI) / 180;

/** What is asked for and never past either end: from a little before one it is come to more and more slowly. */
export function softly(asked: number, low: number, high: number): number {
  if (asked > high - SOFT) return high - SOFT * Math.exp(-(asked - high + SOFT) / SOFT);
  if (asked < low + SOFT) return low + SOFT * Math.exp((asked - low - SOFT) / SOFT);
  return asked;
}
const smooth = (t: number): number => {
  const u = Math.max(0, Math.min(1, t));
  return u * u * (3 - 2 * u);
};

/**
 * A way brought near the room there is, in place: `along`, of length one, out to `side`. `middle` is how far ahead the middle of it is lifted, `ahead` how far from there to either end of that, `across` and `out` how far to either side, all in radians. What is within that, or past it by less than the five degrees over which an end is come to, is left as it is. Answers how far it was brought, as an angle.
 */
export function towardRoom(
  along: Float64Array,
  side: number,
  middle: number,
  ahead: number,
  across: number,
  out: number,
): number {
  const [sin, cos] = [Math.sin(middle), Math.cos(middle)];
  const [x, y, z] = [along[0] as number, along[1] as number, along[2] as number];
  /* Along the middle, up ahead of it and out to its side. */
  const on = -y * cos + z * sin;
  const up = y * sin + z * cos;
  const to = x * side;
  const off = sizeOf(up, to, 0);
  const far = Math.atan2(off, on);
  if (off < 1e-9 && on > 0) return 0;
  const [u, v] = off < 1e-9 ? [0, 0] : [(up / off) * far, (to / off) * far];
  const stays = 1 - smooth((far - BACK) / (Math.PI - BACK));
  const [a, b] = [softly(u, -ahead, ahead) * stays, softly(v, -across, out) * stays];
  if (a === u && b === v) return 0;
  const is = sizeOf(a, b, 0);
  const share = is < 1e-9 ? 0 : Math.sin(is) / is;
  const c = Math.cos(is);
  along[0] = b * share * side;
  along[1] = -c * cos + a * share * sin;
  along[2] = c * sin + a * share * cos;
  return Math.acos(Math.max(-1, Math.min(1, along[0] * x + along[1] * y + along[2] * z)));
}

/** How far something is turned about itself, brought within its ends, as an angle: what is far past comes back to the middle, so that half way round either way is the same. */
export function turnedWithin(asked: number, low: number, high: number): number {
  const middle = (low + high) / 2;
  const off = Math.atan2(Math.sin(asked - middle), Math.cos(asked - middle));
  const stays = 1 - smooth((Math.abs(off) - (2 * Math.PI) / 3) / (Math.PI / 3));
  return middle + softly(off, low - middle, high - middle) * stays;
}
/** How much of something is left, 1 to 0, that goes from `from` to `to`. */
export const leaves = (x: number, from: number, to: number): number =>
  1 - smooth((x - from) / (to - from));
