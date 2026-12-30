/**
 * How far off a lamp's map may be about where it looked: half a texel of the face it was drawn in and half a texel of the map it is kept in, each corner to
 * corner, as an angle from the lamp. A surface seen at a slant is that much nearer or farther there, and what the lit shader lets a place be off by is this
 * times the way to the lamp times the slant. It was a guess that grew with the way, 4 cm and 1.5 cm more for each metre: at eleven metres nothing under
 * twenty centimetres had a shadow, which is a hand, a foot or a cup.
 *
 * It rides in `uLightFalloff` above that row's two switches, in hundred-thousandths, since a uniform more is one that some phones have not got.
 */
import { OCTAHEDRAL_EDGE } from './lightBudget.ts';

/** Where the angle begins in that row. */
export const LAMP_SLACK_SHIFT = 8;
/** What one of its steps is, in radians. */
export const LAMP_SLACK_STEP = 1e-5;

/** The octahedron's face is stretched most in its middle: three times across one way and the root of three the other. */
const MAP_HALF_TEXEL = Math.hypot(3, Math.sqrt(3)) / OCTAHEDRAL_EDGE;

export function lampSlackBits(faceSize: number): number {
  const faceHalfTexel = Math.SQRT2 / Math.max(1, faceSize);
  return Math.ceil((MAP_HALF_TEXEL + faceHalfTexel) / LAMP_SLACK_STEP) << LAMP_SLACK_SHIFT;
}
