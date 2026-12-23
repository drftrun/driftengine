/** What the bones of a ragdoll are made of, and whether two of them are in each other. */
import { capsuleShape, hullShape } from './shape.ts';
import type { ConvexShape } from './shape.ts';

type Point = ArrayLike<number>;

type Way = readonly [number, number, number];

/** How much of a wide bone's thickness is its inside and not its rounding: with none it is a sheet, which nothing rests on. */
const INSIDE = 0.25;

/** A bone along y: round, or as much wider than that as `side` says, to both sides. */
export function boneShape(radius: number, half: number, side?: Way): ConvexShape {
  if (side === undefined) return capsuleShape(radius, half);
  const inner = radius * INSIDE;
  /* Across the bone alone: what of the way goes along it only makes it longer. */
  const [x, , z] = side;
  const wide = Math.sqrt(x * x + z * z);
  if (!(wide > 1e-6)) return capsuleShape(radius, half);
  const [ux, uz] = [x / wide, z / wide];
  const corners: number[] = [];
  for (const a of [-1, 1])
    for (const b of [-1, 1])
      for (const c of [-1, 1])
        corners.push(
          ux * (wide + inner) * a - uz * inner * c,
          (half + inner) * b,
          uz * (wide + inner) * a + ux * inner * c,
        );
  return hullShape(corners, radius - inner);
}

/** The square of how long a way is. */
export const lengthOf = ([x, y, z]: Way): number => x * x + y * y + z * z;

/** A way in a joint's frame, in that of the bone's body: by the joint's turn in the world, and back by the body's. */
export function intoBone(way: Way, joint: Float32Array, at: number, body: Point): Way {
  const world = turned(
    way,
    joint[at] ?? 0,
    joint[at + 1] ?? 0,
    joint[at + 2] ?? 0,
    joint[at + 3] ?? 1,
  );
  return turned(world, -(body[0] ?? 0), -(body[1] ?? 0), -(body[2] ?? 0), body[3] ?? 1);
}
function turned([x, y, z]: Way, qx: number, qy: number, qz: number, qw: number): Way {
  const tx = 2 * (qy * z - qz * y);
  const ty = 2 * (qz * x - qx * z);
  const tz = 2 * (qx * y - qy * x);
  return [
    x + qw * tx + qy * tz - qz * ty,
    y + qw * ty + qz * tx - qx * tz,
    z + qw * tz + qx * ty - qy * tx,
  ];
}

const clamped = (t: number): number => (t < 0 ? 0 : t > 1 ? 1 : t);

/** The least distance between `from`..`to` and `start`..`end`, squared. */
export function squaredBetween(from: Point, to: Point, start: Point, end: Point): number {
  let [aa, bb, ab, ac, bc] = [0, 0, 0, 0, 0];
  for (let k = 0; k < 3; k += 1) {
    const a = (to[k] ?? 0) - (from[k] ?? 0);
    const b = (end[k] ?? 0) - (start[k] ?? 0);
    const c = (from[k] ?? 0) - (start[k] ?? 0);
    aa += a * a;
    bb += b * b;
    ab += a * b;
    ac += a * c;
    bc += b * c;
  }
  /* Along the first to where it is nearest to the other's line, then along the other to that, and back where that is past an end of it. */
  const across = aa * bb - ab * ab;
  let s = across > 1e-12 ? clamped((ab * bc - ac * bb) / across) : 0;
  let t = bb > 1e-12 ? (ab * s + bc) / bb : 0;
  if (t < 0 || t > 1) {
    t = clamped(t);
    s = aa > 1e-12 ? clamped((ab * t - ac) / aa) : 0;
  }
  let sum = 0;
  for (let k = 0; k < 3; k += 1) {
    const a = (from[k] ?? 0) + s * ((to[k] ?? 0) - (from[k] ?? 0));
    const b = (start[k] ?? 0) + t * ((end[k] ?? 0) - (start[k] ?? 0));
    sum += (a - b) * (a - b);
  }
  return sum;
}
