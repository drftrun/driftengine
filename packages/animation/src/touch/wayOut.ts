/**
 * Which way a limb comes out of a body that it was animated into, from frame to frame.
 *
 * The nearest way out is right for a hand that touches, and says nothing deep inside: before the middle of a belly it is ahead, a centimetre on it is
 * to the side, and a hand that is brought out by it is on their front in one picture and on their hip in the next. So a limb **goes on coming out where
 * it went in** and is brought round from there to where the nearest way is by then, or to its own side from deep in them, along the outside
 * and as fast as a hand goes.
 *
 * What it gives up is the nearest way for as long as that takes: a hand that is carried right through somebody slides round them, and is
 * nowhere near where it was animated meanwhile. What would make it wrong is a body one goes through on purpose, and `letInto` is for that.
 */
import { vec3 } from 'gl-matrix';

export interface WayOut {
  /** The way it came out in the frame before, told in the joint it hangs beside. */
  readonly side: vec3;
  isIn: boolean;
}
export const createWayOut = (): WayOut => ({ side: vec3.create(), isIn: false });

/** How fast it goes round, in radians a second: where it is in deep, and where it hardly touches and what it is moved by is next to nothing. */
const [ROUND, TOUCHES] = [5, 40];
/** And never faster than this at the end of what it is moved by, in metres a second. */
const FAST = 1;
/** From how deep it is in, in metres. */
const DEEP = 0.03;
const AXIS = vec3.create();

/**
 * Turns `side`, the way it came out in the frame before, toward `way`, the way that is out now, both of length one, and has `way` be that. `moved`
 * is how far it was moved by it then. A limb that was not in is out by the nearest way from the start.
 */
export function goesRound(
  one: WayOut,
  way: vec3,
  depth: number,
  moved: number,
  dtSec: number,
): void {
  const { side } = one;
  if (!one.isIn) {
    one.isIn = true;
    vec3.copy(side, way);
    return;
  }
  const near = Math.max(0, 1 - Math.max(0, depth) / DEEP);
  const most =
    Math.min(ROUND + (TOUCHES - ROUND) * near * near, FAST / Math.max(moved, 1e-3)) * dtSec;
  const cos = Math.max(-1, Math.min(1, vec3.dot(side, way)));
  const apart = Math.acos(cos);
  if (apart > most) {
    vec3.cross(AXIS, side, way);
    /* Straight behind it: round by whichever side is not up or down. */
    if (vec3.length(AXIS) < 1e-4) vec3.set(AXIS, side[1] * 0.02, 1, side[1] * -0.02);
    vec3.cross(AXIS, AXIS, side);
    vec3.normalize(AXIS, AXIS);
    vec3.scale(side, side, Math.cos(most));
    vec3.scaleAndAdd(side, side, AXIS, Math.sin(most));
    vec3.normalize(way, side);
  }
  vec3.copy(side, way);
}
