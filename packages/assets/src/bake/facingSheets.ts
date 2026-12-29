/**
 * Whether a mesh has a thing with two sides made as two sheets with their insides out: faces a few millimetres apart that look at each other.
 *
 * A page, a leaf or the wall of a tent made that way is seen through its own back. Light gets in at its edges and nowhere else, so it is dark with a
 * bright rim, and in shadow its two sheets are so near that which of them is lit changes from one picture to the next. Made right, the two look away
 * from each other, or there is one sheet that is drawn from both sides.
 *
 * **What looks the same and is not is left out by three questions.** A face with its own back nearer to it than what it looks at is a side of something
 * right side out: the pages of a book look at one another. A body that is closed with its outside out may stand as near to another as it likes: planks
 * of a floor. And a patch no wider than a few times the gap is the wall of a groove.
 *
 * What it gives up: two sheets that are of two meshes, since only one is looked at at a time, and a lining that lies on what is under it in one mesh with
 * it, which is told of though nothing is wrong. That is why it is a warning. What would make it wrong is a unit the file does not say right: the gap is
 * in millimetres, and a model a hundred times too large has none that small.
 */
import type { MeshData } from '@driftengine/drft';
import { patchesOf, solidBodies } from './sheetPieces.ts';
import { TriangleGrid, trianglesOf } from './triangleGrid.ts';

/** What of a mesh is two sheets that look at each other. */
export interface FacingSheets {
  /** How much of its faces that is, in square metres, both sheets counted. */
  readonly area: number;
  /** How far apart they are, in metres, over all of it. */
  readonly gap: number;
  /** A place on the largest of them, as the mesh has its corners. */
  readonly at: readonly [x: number, y: number, z: number];
}

/** In what unit a mesh is, and how near together and how large two sheets of it have to be to be told of. */
export interface FacingSheetsOptions {
  /** How many metres one unit of the mesh is. 1 where absent. */
  readonly unit?: number;
  /** The furthest apart they may be and be told of, in metres. 0.005 where absent, and never more than a fiftieth of how large the mesh is. */
  readonly gap?: number;
  /** The least there has to be of it, in square metres. A thousandth where absent, which is ten square centimetres. */
  readonly least?: number;
}

/** The share of a mesh's size that is as far apart as two sides of one thing are. A cup's walls look at each other as well, and are further. */
const OF_ITS_SIZE = 0.02;
/** A patch is a sheet where it is this many times as wide as the gap. The wall of a groove or of a seam is not. */
const WIDE = 8;
/** What is too small to be a sheet of anything, in square metres. */
const PATCH = 1e-4;
/** About how many places are asked, on a mesh of few triangles: a wall of two is asked all over. */
const PLACES = 50_000;
/** And how many times over the longest side of one triangle, at the most. */
const FINEST = 24;

/** The sheets of `mesh` that look at each other, or null where there is less of it than matters. */
export function facingSheets(
  mesh: Pick<MeshData, 'positions' | 'indices'>,
  { unit = 1, gap = 0.005, least = 1e-3 }: FacingSheetsOptions = {},
): FacingSheets | null {
  const of = trianglesOf(mesh.positions, mesh.indices);
  const large = sizeOf(mesh.positions);
  const reach = Math.min(gap / unit, large * OF_ITS_SIZE);
  if (of.count === 0 || !(reach > 0) || !(large < Infinity)) return null;
  const same = Math.max(reach * 1e-3, large * 1e-6);
  const grid = new TriangleGrid(of, reach);

  const total = of.areas.reduce((sum, one) => sum + one, 0);
  /* How much of every triangle looks at another, and how far that is, times how much. */
  const facing = new Float64Array(of.count);
  const apart = new Float64Array(of.count);
  let found = 0;
  for (let t = 0; t < of.count; t += 1) {
    const area = of.areas[t] as number;
    if (!(area > 0)) continue;
    const k = Math.min(Math.max(1, Math.round(Math.sqrt((area / total) * PLACES))), FINEST);
    const each = area / (k * k);
    for (let i = 0; i < k; i += 1)
      for (let j = 0; j < k - i; j += 1)
        for (let down = 0; down < (i + j < k - 1 ? 2 : 1); down += 1) {
          const [u, v] = [(i + (1 + down) / 3) / k, (j + (1 + down) / 3) / k];
          const x = within(of.corners, t, 0, u, v);
          const y = within(of.corners, t, 1, u, v);
          const z = within(of.corners, t, 2, u, v);
          const front = grid.nearest(t, x, y, z, 1, same);
          if (front === Infinity || grid.nearest(t, x, y, z, -1, same, front) <= front) continue;
          facing[t] = (facing[t] as number) + each;
          apart[t] = (apart[t] as number) + each * front;
          found += each;
        }
  }
  const metres = unit * unit;
  if (found * metres < least) return null;

  const isMarked = (t: number): boolean => (facing[t] as number) > 0;
  const patches = patchesOf(of, isMarked);
  const sums = new Map<number, { area: number; apart: number }>();
  for (let t = 0; t < of.count; t += 1) {
    if (!isMarked(t)) continue;
    const patch = patches.of(t);
    const sum = sums.get(patch) ?? { area: 0, apart: 0 };
    sum.area += facing[t] as number;
    sum.apart += apart[t] as number;
    sums.set(patch, sum);
  }
  /* A patch is as wide as twice what it covers over how far it is round it, which for a strip is its width. */
  for (const [patch, { area, apart: far }] of sums) {
    const wide = (2 * area) / (patches.round.get(patch) ?? 0);
    if (area * metres < PATCH || wide < (WIDE * far) / area) sums.delete(patch);
  }
  if (sums.size === 0) return null;
  const isSolid = solidBodies(of);
  for (let t = 0; t < of.count && sums.size > 0; t += 1)
    if (isMarked(t) && sums.has(patches.of(t)) && isSolid(t)) sums.delete(patches.of(t));

  let [area, far] = [0, 0];
  let largest = -1;
  for (const [patch, sum] of sums) {
    area += sum.area;
    far += sum.apart;
    if (largest < 0 || sum.area > (sums.get(largest) as typeof sum).area) largest = patch;
  }
  if (area * metres < least) return null;
  return {
    area: area * metres,
    gap: (far / area) * unit,
    at: middleOf(of.corners, facing, (t) => isMarked(t) && patches.of(t) === largest),
  };
}

const within = (corners: Float64Array, t: number, a: number, u: number, v: number): number =>
  (corners[t * 9 + a] as number) * (1 - u - v) +
  (corners[t * 9 + 3 + a] as number) * u +
  (corners[t * 9 + 6 + a] as number) * v;

/** The longest way across a mesh. */
function sizeOf(positions: Float32Array): number {
  const [low, high] = [
    [Infinity, Infinity, Infinity],
    [-Infinity, -Infinity, -Infinity],
  ];
  for (let i = 0; i < positions.length; i += 1) {
    const [v, a] = [positions[i] as number, i % 3];
    if (v < (low[a] as number)) low[a] = v;
    if (v > (high[a] as number)) high[a] = v;
  }
  return Math.hypot(...[0, 1, 2].map((a) => (high[a] as number) - (low[a] as number)));
}

/** The middle of the triangle that is nearest to the middle of a patch, so that it is a place on it and not beside it. */
function middleOf(
  corners: Float64Array,
  weight: Float64Array,
  isOf: (triangle: number) => boolean,
): [number, number, number] {
  const sum = [0, 0, 0];
  let all = 0;
  const middle = (t: number, a: number): number => within(corners, t, a, 1 / 3, 1 / 3);
  for (let t = 0; t < weight.length; t += 1) {
    if (!isOf(t)) continue;
    all += weight[t] as number;
    for (let a = 0; a < 3; a += 1)
      sum[a] = (sum[a] as number) + middle(t, a) * (weight[t] as number);
  }
  let best: [number, number, number] = [0, 0, 0];
  let nearest = Infinity;
  for (let t = 0; t < weight.length; t += 1) {
    if (!isOf(t)) continue;
    const at: [number, number, number] = [middle(t, 0), middle(t, 1), middle(t, 2)];
    const far = Math.hypot(...at.map((v, a) => v - (sum[a] as number) / all));
    if (far < nearest) [nearest, best] = [far, at];
  }
  return best;
}
