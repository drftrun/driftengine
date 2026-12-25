/**
 * What of a garment is there to be drawn: its inside as far as anybody can see up it, and none of it under another.
 *
 * A garment is one sheet of cloth, seen from one side. So a trouser leg held up to the eye showed the sky through itself, and
 * trousers drawn whole under a vest came through it wherever a hip folds, as the two bend alike and lie millimetres apart.
 *
 * **What it gives up**: the inside goes `DEEP` up from a hem and stops, so somebody who looks further up a wide coat sees out
 * of it, and what one garment covers is found as they stand, so a vest that rides up in a somersault shows a gap above the belt
 * where it once showed trousers. `UNDER` of them is left beneath its hem for that.
 */

/** How far up from a hem its inside is drawn, in metres. */
const DEEP = 0.11;
/** How far behind the outside it lies: less than the hem is thick, so it begins behind the fold. */
const BEHIND = 0.002;
/** How far in from the edge of what covers it a garment still is. */
const UNDER = 0.04;
/** How near something has to lie to cover it: cloth over cloth is millimetres, and its points are centimetres apart. */
const NEAR = 0.035;

/** The points on the edges of a surface, which are those of sides only one triangle has. */
export function rimOf(corners: ArrayLike<number>, count: number): number[] {
  const sides = new Map<number, number>();
  const each = (use: (key: number, a: number, b: number) => void): void => {
    for (let t = 0; t < corners.length; t += 3)
      for (let k = 0; k < 3; k += 1) {
        const a = corners[t + k] as number;
        const b = corners[t + ((k + 1) % 3)] as number;
        use(Math.min(a, b) * count + Math.max(a, b), a, b);
      }
  };
  each((key) => sides.set(key, (sides.get(key) ?? 0) + 1));
  const rim = new Set<number>();
  each((key, a, b) => {
    if (sides.get(key) === 1) rim.add(a).add(b);
  });
  return [...rim];
}

/** Finds the nearest of some points to a place, no farther than `reach`: -1 where there is none. */
function nearest(
  points: Float32Array,
  which: Iterable<number>,
  reach: number,
): (x: number, y: number, z: number) => number {
  const cell = (x: number, y: number, z: number): number =>
    (Math.floor(x / reach) + 512) * 1048576 +
    (Math.floor(y / reach) + 512) * 1024 +
    Math.floor(z / reach) +
    512;
  const cells = new Map<number, number[]>();
  for (const i of which) {
    const key = cell(
      points[i * 3] as number,
      points[i * 3 + 1] as number,
      points[i * 3 + 2] as number,
    );
    const there = cells.get(key);
    if (there === undefined) cells.set(key, [i]);
    else there.push(i);
  }
  return (x, y, z) => {
    let [found, least] = [-1, reach * reach];
    for (let i = -1; i <= 1; i += 1)
      for (let j = -1; j <= 1; j += 1)
        for (let k = -1; k <= 1; k += 1)
          for (const at of cells.get(cell(x + i * reach, y + j * reach, z + k * reach)) ?? []) {
            const far =
              ((points[at * 3] as number) - x) ** 2 +
              ((points[at * 3 + 1] as number) - y) ** 2 +
              ((points[at * 3 + 2] as number) - z) ** 2;
            if (far < least) [found, least] = [at, far];
          }
    return found;
  };
}

/** A garment's triangles near a hem, turned to face the other way: the side of it that is seen by looking in. */
export function insideOf(points: Float32Array, corners: ArrayLike<number>): number[] {
  const rim = rimOf(corners, points.length / 3);
  const edge = new Set(rim);
  const hem = nearest(points, rim, DEEP);
  const close = new Map<number, boolean>();
  const isClose = (i: number): boolean => {
    let one = close.get(i);
    if (one === undefined) {
      one =
        hem(points[i * 3] as number, points[i * 3 + 1] as number, points[i * 3 + 2] as number) >= 0;
      close.set(i, one);
    }
    return one;
  };
  const out: number[] = [];
  for (let t = 0; t < corners.length; t += 3) {
    const [a, b, c] = [corners[t] as number, corners[t + 1] as number, corners[t + 2] as number];
    /* What touches the edge is the fold of the hem, which faces in as it is. */
    if (edge.has(a) || edge.has(b) || edge.has(c)) continue;
    if (isClose(a) || isClose(b) || isClose(c)) out.push(a, c, b);
  }
  return out;
}

/** Where that inside is: a little behind the outside, with its light from the other side. */
export function turnedIn(
  points: Float32Array,
  normals: Float32Array,
): { readonly points: Float32Array; readonly normals: Float32Array } {
  return {
    points: points.map((one, i) => one - (normals[i] as number) * BEHIND),
    normals: normals.map((one) => -one),
  };
}

interface Covering {
  readonly points: Float32Array;
  readonly corners: ArrayLike<number>;
  /** Which of its points are of something laid round it, as a belt is: that has edges of its own, where nothing of the garment ends. */
  readonly isLaidOn?: (i: number) => boolean;
}

/** Where a garment ends: its edges, but for those of a belt laid round it and those that lie under that. */
function endsOf({ points, corners, isLaidOn }: Covering, count: number): readonly number[] {
  const rim = rimOf(corners, count);
  if (isLaidOn === undefined) return rim;
  const laid = new Set(Array.from(corners).filter(isLaidOn));
  const belt = nearest(points, laid, NEAR);
  return rim.filter(
    (i) =>
      belt(points[i * 3] as number, points[i * 3 + 1] as number, points[i * 3 + 2] as number) < 0,
  );
}

/** Marks each point of a garment that lies under another, away from that one's edge. */
export function coveredBy(
  under: Float32Array,
  over: Covering & { readonly normals: Float32Array },
  covered: Uint8Array,
): void {
  const count = over.points.length / 3;
  const used = new Set(Array.from(over.corners));
  const sheet = nearest(over.points, used, NEAR);
  const ends = endsOf(over, count);
  const edge = nearest(over.points, ends, UNDER);
  for (let i = 0; i < covered.length; i += 1) {
    if (covered[i] === 1) continue;
    const [x, y, z] = [0, 1, 2].map((k) => under[i * 3 + k] as number) as [number, number, number];
    const at = sheet(x, y, z);
    if (at < 0 || edge(x, y, z) >= 0) continue;
    const out = [x, y, z].reduce(
      (sum, one, k) =>
        sum + (one - (over.points[at * 3 + k] as number)) * (over.normals[at * 3 + k] as number),
      0,
    );
    /* Behind it, or so little before it that only a fold of the two put it there. */
    if (out < 0.004) covered[i] = 1;
  }
}
