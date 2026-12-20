/**
 * Two legs as rods, and how deep they are in each other.
 *
 * A leg is told by a few thicknesses along it (`Girth`), so what is kept apart is a pair of rods and not two meshes: a skirt or a
 * long coat is not known of. What would make that wrong is a leg that is wide of its own bones, which says so in its girth.
 */
import type { Movement } from './movement.ts';
import { placeOf, placesOf } from './movement.ts';
import type { Side } from './person.ts';
import { SIDES } from './person.ts';
import type { Girth } from './shape.ts';
import type { V } from './turns.ts';
import { plus, times } from './turns.ts';

export const otherOf = (side: Side): Side => (side === 'L' ? 'R' : 'L');

/** Places down a leg and how thick it is at each: eight to a bone. A thigh's upper half is left out, where two of them meet. */
const EACH = 8;
const LOW = EACH * 2;
const ALL = EACH * 3;
const lowAt = new Float64Array(LOW * 4);
const allAt = new Float64Array(ALL * 4);

function bar(a: V, b: V, ra: number, rb: number, out: Float64Array, at: number): void {
  for (let i = 0; i < EACH; i += 1) {
    const t = i / (EACH - 1);
    const o = (at + i) * 4;
    for (let c = 0; c < 3; c += 1) out[o + c] = (a[c] as number) * (1 - t) + (b[c] as number) * t;
    out[o + 3] = ra * (1 - t) + rb * t;
  }
}

/** Where a leg's four joints are: its hip, its knee, its ankle and its ball. */
export type Leg = readonly [hip: V, knee: V, foot: V, toe: V];
export const legOf = (m: Movement, p: Float64Array, f: number, side: Side): Leg =>
  (['thigh', 'shin', 'foot', 'toe'] as const).map((one) =>
    placeOf(p, m, f, m.rig.part[`${one}.${side}`]),
  ) as unknown as Leg;

/** The lower half of one leg and all of another, as places and thicknesses, for `deepest` to look at. */
export function laidOut([, knee, foot, toe]: Leg, other: Leg, girth: Girth): void {
  const [thigh, joint, shin, sole] = girth.leg;
  bar(plus(times(knee, 0.75), foot, 0.25), foot, joint, shin, lowAt, 0);
  bar(foot, toe, sole, sole * 0.8, lowAt, EACH);
  const [h, k, f, t] = other;
  bar(plus(times(h, 0.45), k, 0.55), k, thigh * 0.9, joint, allAt, 0);
  bar(k, f, joint, shin, allAt, EACH);
  bar(f, t, sole, sole * 0.8, allAt, EACH * 2);
}

/** How deep the two last laid out are in each other, with the first moved by so much, and the way out of it where it is worst. */
export function deepest(x: number, y: number, z: number, way: V): number {
  let deep = -Infinity;
  for (let i = 0; i < LOW * 4; i += 4) {
    const ax = (lowAt[i] as number) + x;
    const ay = (lowAt[i + 1] as number) + y;
    const az = (lowAt[i + 2] as number) + z;
    const ar = lowAt[i + 3] as number;
    for (let j = 0; j < ALL * 4; j += 4) {
      const dx = ax - (allAt[j] as number);
      const dy = ay - (allAt[j + 1] as number);
      const dz = az - (allAt[j + 2] as number);
      const by = ar + (allAt[j + 3] as number) - Math.sqrt(dx * dx + dy * dy + dz * dz);
      if (by <= deep) continue;
      deep = by;
      [way[0], way[1], way[2]] = [dx, dy, dz];
    }
  }
  return deep;
}
/** Where the way out is of nobody's interest. */
export const aside: V = [0, 0, 0];

export interface Meeting {
  readonly deep: Float64Array;
  readonly way: readonly V[];
}
/** How deep the lower half of one leg is in the other one on each frame, in metres, and which way it is out of it. */
export function meets(m: Movement, p: Float64Array, side: Side): Meeting {
  const deep = new Float64Array(m.frames);
  const way = Array.from({ length: m.frames }, (_, f): V => {
    laidOut(legOf(m, p, f, side), legOf(m, p, f, otherOf(side)), m.rig.girth);
    const out: V = [0, 0, 0];
    deep[f] = deepest(0, 0, 0, out);
    return out;
  });
  return { deep, way };
}

/** How deep either leg is in the other on each frame, in metres; nothing and less where they are apart. */
export function legsMeet(m: Movement, p = placesOf(m)): Float64Array {
  const [left, right] = SIDES.map((side) => meets(m, p, side).deep) as [Float64Array, Float64Array];
  return left.map((x, f) => Math.max(x, right[f] as number));
}
