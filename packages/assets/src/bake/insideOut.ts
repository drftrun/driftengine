/**
 * Which of the patches that look at another are the two sides of one thing with its inside out, and which are two things that lie on one another.
 *
 * Three questions, and what costs least is asked first. **Is it most of what it hangs on?** Two sides are most of a page or a belt; a crease in a trim and
 * the fold of a curtain are a small part of theirs. **Is what it looks at such a patch as well?** And **how deep is it between the two?** In a thing with
 * its inside out that is less than nothing, and between a lining and the cloth it lies on it is outside of both. That is asked of some places of each
 * patch by a line that goes on to the end of the mesh, so it costs the most by far. It is asked both ways, though the other of the two asks the other way
 * as well: a patch may look at more than one thing, and one of a real house was told of by the one way alone.
 *
 * What it gives up is a small thing with its inside out that is of one piece with a large one that is right. What would make it wrong is a line that goes
 * out through a mesh that is open on the way: a roof of one sheet, seen from below, is the outside of what is under it.
 */
import { bodiesOf } from './sheetPieces.ts';
import type { Patches, Places } from './sheetPieces.ts';
import type { TriangleGrid } from './triangleGrid.ts';
import type { Triangles } from './triangles.ts';

/** What each triangle of a mesh looks at. */
export interface Looks {
  /** How much of it looks at another. */
  readonly facing: Float64Array;
  /** The triangle it looks at, or −1 where it looks at none. */
  readonly over: Int32Array;
  /** Half way to that from a place on it, three numbers for a triangle. */
  readonly between: Float64Array;
}

/** Two sides are most of a thing that has two. Where they are less than this share of what they hang on, they are a crease of it, or a fold. */
const MOST = 1 / 3;
/** Of how many triangles of a patch it is asked how deep it is in front of them. Each is two lines through the whole mesh. */
const ASKED = 12;

/** Takes out of `sums`, which has how much each patch covers, every patch that is not of a thing with its inside out. */
export function keepInsideOut(
  sums: Map<number, { readonly area: number }>,
  of: Triangles,
  grid: TriangleGrid,
  places: Places,
  patches: Patches,
  { facing, over, between }: Looks,
): void {
  const { normals } = of;
  const members = new Map<number, number[]>();
  for (const patch of sums.keys()) members.set(patch, []);
  for (let t = 0; t < of.count; t += 1) if (over[t] !== -1) members.get(patches.of(t))?.push(t);
  const bodies = bodiesOf(of, places);
  const whole = new Float64Array(places.many);
  for (let t = 0; t < of.count; t += 1) {
    const body = bodies[t] as number;
    whole[body] = (whole[body] as number) + (of.areas[t] as number);
  }
  const bodyOf = (patch: number): number =>
    bodies[(members.get(patch) as number[])[0] as number] as number;

  const keepMost = (): void => {
    const covered = new Map<number, number>();
    for (const [patch, { area }] of sums)
      covered.set(bodyOf(patch), (covered.get(bodyOf(patch)) ?? 0) + area);
    for (const patch of [...sums.keys()]) {
      const body = bodyOf(patch);
      if ((covered.get(body) as number) < MOST * (whole[body] as number)) sums.delete(patch);
    }
  };
  const keep = (is: (triangle: number) => boolean): void => {
    for (const patch of [...sums.keys()])
      if (!isMostly(members.get(patch) as number[], facing, is)) sums.delete(patch);
  };
  const isPaired = (t: number): boolean => {
    const other = over[t] as number;
    return over[other] !== -1 && sums.has(patches.of(other));
  };
  const isInside = (t: number): boolean => {
    const [x, y, z] = [between[t * 3], between[t * 3 + 1], between[t * 3 + 2]] as Three;
    const [dx, dy, dz] = [normals[t * 3], normals[t * 3 + 1], normals[t * 3 + 2]] as Three;
    return grid.depth(x, y, z, dx, dy, dz) < 0 && grid.depth(x, y, z, -dx, -dy, -dz) < 0;
  };
  /* And again at the end, of what is still there: a side whose other side is gone is none. */
  keepMost();
  keep(isPaired);
  keep(isInside);
  keepMost();
  keep(isPaired);
}

type Three = [number, number, number];

/** Whether something is so of more than half of a patch, by some of its triangles from one end of it to the other, each for as much as it covers. */
function isMostly(
  triangles: readonly number[],
  weight: Float64Array,
  is: (triangle: number) => boolean,
): boolean {
  const step = Math.max(1, triangles.length / ASKED);
  const some: number[] = [];
  for (let i = 0; i < triangles.length; i += step) some.push(triangles[Math.floor(i)] as number);
  const half = some.reduce((sum, t) => sum + (weight[t] as number), 0) / 2;
  let [so, not] = [0, 0];
  for (const t of some) {
    if (is(t)) so += weight[t] as number;
    else not += weight[t] as number;
    if (so > half) return true;
    if (not >= half) return false;
  }
  return false;
}
