/**
 * How far a body that stands still goes, and the slow waves it goes by: what `QuietBody` and its arms share.
 */
import type { Pose } from '../pose.ts';
import { joinInto, turnInto, turnOfAxis } from './standing.ts';

export const RAD = Math.PI / 180;

/**
 * How far each part goes in half a second of standing still, in degrees, and the hips in metres: the largest turn between any two moments of
 * it, the middle one of some hundreds. `trunk` is the chest in the hips, however many joints are between them.
 */
export const QUIET = {
  trunk: 1.3,
  collar: 0.8,
  upperArm: 2.4,
  hand: 1.9,
  /** How far a hand turns over now and then, with its forearm and its elbow, at the most. */
  turns: 13,
  /** How deep a breath is, beside an ordinary one. */
  breath: 1,
  sways: 0.0065,
};
/** How far each part of a body goes while it stands still, for somebody `QUIET` is not right for. */
export type QuietAmounts = Readonly<typeof QUIET>;

/** Three slow waves that never come round together: how often each comes in a second, and how much of the whole it is. */
const PACE = [0.37, 0.83, 1.61] as const;
const PART = [0.62, 0.5, 0.22] as const;
/** What the three do in half a second about three axes at once, of what one of them would do in all. */
const SPAN = 0.93;
const TAU = Math.PI * 2;
/** Each wander's own three: a little faster or slower than anybody else's, in radians a second, and where they begin. */
const WANDERS = 128;
const PACES = Float64Array.from(
  { length: WANDERS * 3 },
  (_, i) =>
    TAU * (PACE[i % 3] as number) * (1 + 0.13 * Math.sin(Math.floor(i / 3) * 2.4 + (i % 3))),
);
const BEGINS = Float64Array.from(
  { length: WANDERS * 3 },
  (_, i) => TAU * (Math.floor(i / 3) * 0.618034 + (i % 3) * 0.37),
);
/** Which wanders are whose: a trunk's from nought, each arm's, the hips' and the fingers'. A trunk of more joints than ten shares some. */
export const OF_ARM = [30, 40] as const;
export const OF_HIPS = 50;
export const OF_FINGERS = [60, 90] as const;

/** A slow wander of its own for each `which`, at a time in seconds, as far as `much` in half a second. */
export function wander(which: number, time: number, much: number): number {
  if (much === 0) return 0;
  let sum = 0;
  for (let i = which * 3; i < which * 3 + 3; i += 1)
    sum += (PART[i % 3] as number) * Math.sin((PACES[i] as number) * time + (BEGINS[i] as number));
  return (sum * much) / SPAN;
}

const bit = new Float64Array(4);
const axis = new Float64Array(3);
/** A joint turned a little more, about an axis as long as its angle in degrees, told from the body as it was `built`. */
export function turnMore(
  pose: Pose,
  built: Float64Array,
  joint: number,
  x: number,
  y: number,
  z: number,
): void {
  const o = joint * 4;
  bit[0] = -(built[o] as number);
  bit[1] = -(built[o + 1] as number);
  bit[2] = -(built[o + 2] as number);
  bit[3] = built[o + 3] as number;
  turnInto(axis, 0, bit, 0, x * RAD, y * RAD, z * RAD);
  turnOfAxis(bit, 0, axis[0] as number, axis[1] as number, axis[2] as number);
  joinInto(pose.rotation, o, pose.rotation, o, bit, 0);
}
