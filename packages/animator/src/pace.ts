/**
 * How fast a body goes, all of it as one number: how far its hips and its chest turn from one frame to the next, and how far they go.
 *
 * Somebody goes faster because something has them go faster, and it takes as long as it takes. Where that number is another one from one frame to
 * the next, two poses had too few frames between them and the two before had too many: whoever does it hangs there and is off all at once.
 */
import type { Movement } from './movement.ts';
import { placeOf, turnAt } from './movement.ts';
import { LEG } from './shape.ts';
import { DEG, apart, long, minus } from './turns.ts';

/** What a metre of way counts beside a degree of turning: as somebody watching sees it, a centimetre is a bit more than half of one. */
const WAY = 60;
/** What the hands and the feet count for beside the trunk, where it is asked how long something takes. */
const [OF_TRUNK, OF_LIMBS] = [0.6, 0.5];
/** How near the floor a trunk is lying on it, in metres for legs of 0.8. */
const FLOOR = 0.17;

/** How fast the trunk goes from each frame to the next, in degrees a frame. `places` are where the joints of it are. */
export function trunkPace(m: Movement, places: Float64Array): Float64Array {
  const { hips, chest } = m.rig.part;
  const way = (WAY * LEG) / m.rig.leg;
  return Float64Array.from({ length: Math.max(0, m.frames - 1) }, (_, f) => {
    let sum = 0;
    for (const j of [hips, chest])
      sum +=
        apart(turnAt(m, f, j), turnAt(m, f + 1, j)) * DEG +
        long(minus(placeOf(places, m, f + 1, j), placeOf(places, m, f, j))) * way;
    return sum / 2;
  });
}

/** The same of all of them: a trunk that lies there already has legs that are still on their way, and they take their time as well. */
export function bodyPace(m: Movement, places: Float64Array): Float64Array {
  const { part } = m.rig;
  const ends = [part['foot.L'], part['foot.R'], part['hand.L'], part['hand.R'], part.head];
  const way = (WAY * LEG) / m.rig.leg;
  return trunkPace(m, places).map((trunk, f) => {
    const [a, b] = ends
      .map((j) => long(minus(placeOf(places, m, f + 1, j), placeOf(places, m, f, j))) * way)
      .sort((one, other) => other - one) as [number, number];
    return Math.max(trunk, OF_TRUNK * trunk + (OF_LIMBS * (a + b)) / 2);
  });
}

/** The first frame in which their trunk is on the floor and was not before, or -1. */
export function meetsFloor(m: Movement, places: Float64Array): number {
  const { hips, chest, head } = m.rig.part;
  const low = (f: number): boolean =>
    Math.min(...[hips, chest, head].map((j) => placeOf(places, m, f, j)[1])) <
    (FLOOR * m.rig.leg) / LEG;
  for (let f = 1; f < m.frames; f += 1) if (low(f) && !low(f - 1)) return f;
  return -1;
}
