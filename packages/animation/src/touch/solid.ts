/**
 * Somebody as something solid, dressed as they are: how far any place near them is from their outside, which way out is, and which of their
 * joints that part of the outside goes with.
 *
 * It is made once, of the mesh as it is bound, and asked in any pose: a place is taken back into how a joint was at rest and looked up
 * there, so nothing is made again as they move. `BodyTouch` is what asks.
 *
 * **What it is made from is not one closed surface**, and that is most of what is here. There is skin under the shirt, a shirt with no
 * bottom to it, and a belt with air behind it that is thinner than the grid. So a place is inside where most ways out of it meet a
 * surface from behind, and the inside of a cloth is none of them (`linedBy`); every surface is drawn into the grid as well, whatever is behind it; gaps of a centimetre are closed; and how far
 * a place is, is told from the triangles that are on the outside of all that, exactly, and from no other.
 *
 * What it gives up is whatever a person's own shape does as they move, the muscle that comes up and the skirt that swings: it is them at
 * rest, a part at a time.
 */
import type { BodySolid, MeshData } from '@driftengine/drft';

import { hollowOf } from './hollow.ts';
import type { Hollow } from './hollow.ts';
import { linedBy } from './lined.ts';
import { windingOf } from './winding.ts';

/** How a body is made solid. */
export interface SolidOptions {
  /** How fine, in metres. 0.008 unless said, for somebody of ordinary size. */
  readonly cell?: number;
  /** How far outside of it is still told, in metres. 0.03 unless said: farther than that they are told by `skin`. */
  readonly reach?: number;
  /** The joints that are parts of a body: anything held by another is part of the one it hangs from. All of them unless said. */
  readonly parts?: readonly number[];
  /** What each joint hangs from, which `parts` is told by. */
  readonly parents?: ArrayLike<number>;
  /** What each joint is called, for what is said of them. */
  readonly names?: readonly string[];
  /** Hears of somebody who is hollow. They are told in the console unless something hears it. */
  readonly hears?: (hollow: Hollow) => void;
}
/** What a place is told. */
export interface FarHit {
  /** In metres, less than 0 inside. */
  far: number;
  /** The joint that part of the outside goes with. */
  part: number;
  /** Which way out is. */
  readonly out: Float64Array;
}

const SIDE = 8;
const CUBE = SIDE ** 3;
const UNIT = 1e-5;
const NOBODY = 255;

/** Make a body solid of the meshes it is dressed in, leaving out what is not: hair, and whatever is to be reached through. */
export function bakeSolid(
  meshes: readonly MeshData[],
  { cell = 0.008, reach = 0.03, parts, parents, names, hears = tell }: SolidOptions = {},
): BodySolid {
  const { corners, normals, whose, holder } = gathered(meshes, parts, parents);
  const count = whose.length;
  if (count === 0) throw new Error('bakeSolid: there is nothing to make solid');
  const low: [number, number, number] = [Infinity, Infinity, Infinity];
  const high = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < corners.length; i += 1) {
    const k = i % 3;
    low[k] = Math.min(low[k] ?? 0, corners[i] ?? 0);
    high[k] = Math.max(high[k] ?? 0, corners[i] ?? 0);
  }
  const room = reach + 2 * cell;
  const cubes = [0, 1, 2].map((k) => {
    low[k] = (low[k] ?? 0) - room;
    return Math.ceil(((high[k] ?? 0) + room - (low[k] ?? 0)) / (cell * SIDE));
  }) as [number, number, number];
  const size = cubes.map((n) => n * SIDE) as [number, number, number];
  const grid: Grid = {
    size,
    low,
    cell,
    step: [1, size[0], size[0] * size[1]],
    cells: size[0] * size[1] * size[2],
  };

  const { inside: lining, bones, isUnder } = linedBy(corners, normals, holder);
  const filled = votes(grid, corners, normals, lining);
  drawn(grid, corners, (at) => (filled[at] = Math.max(filled[at] ?? 0, DRAWN)));
  close(grid, filled);
  /* On the outside is whatever looks out on air: a cell and a half ahead of it there is none of all this, and nothing else is worn over it that close. A shirt a centimetre under a vest looked past that. */
  const outside = new Uint8Array(count);
  drawn(grid, corners, (at, t) => {
    if (outside[t] === 0 && looksOut(grid, filled, at, normals, t * 3)) outside[t] = 1;
  });
  for (let t = 0; t < count; t += 1) if (outside[t] === 1 && isUnder(t, 2 * cell)) outside[t] = 0;
  const { near, far } = nearest(grid, corners, normals, outside, filled, reach + cell);

  /* Only the cubes that are near something, and a cell's worth of the ones round them, which is what is read between two of them. */
  const at = new Int32Array(cubes[0] * cubes[1] * cubes[2]).fill(-1);
  let kept = 0;
  const [sx, sy] = size;
  for (let i = 0; i < grid.cells; i += 1) {
    if ((near[i] ?? -1) < 0) continue;
    const [x, y, z] = [i % sx, Math.floor(i / sx) % sy, Math.floor(i / (sx * sy))];
    const cube = (x >> 3) + cubes[0] * ((y >> 3) + cubes[1] * (z >> 3));
    if (at[cube] === -1) at[cube] = kept++;
  }
  const joints = [...new Set(whose)].sort((a, b) => a - b);
  if (joints.length > NOBODY)
    throw new Error(
      `bakeSolid: ${joints.length} joints hold it, and ${NOBODY} is as many as are told apart`,
    );
  const partOf = new Map(joints.map((joint, k) => [joint, k]));
  const outFar = new Int16Array(kept * CUBE).fill(32767);
  const outPart = new Uint8Array(kept * CUBE).fill(NOBODY);
  for (let i = 0; i < grid.cells; i += 1) {
    const t = near[i] ?? -1;
    if (t < 0) continue;
    const [x, y, z] = [i % sx, Math.floor(i / sx) % sy, Math.floor(i / (sx * sy))];
    const cube = at[(x >> 3) + cubes[0] * ((y >> 3) + cubes[1] * (z >> 3))] ?? 0;
    const o = cube * CUBE + (x & 7) + SIDE * ((y & 7) + SIDE * (z & 7));
    outFar[o] = Math.max(-32767, Math.min(32766, Math.round((far[i] ?? 0) / UNIT)));
    outPart[o] = partOf.get(whose[t] ?? 0) ?? NOBODY;
  }
  const { skin, skinPart } = skinOf(corners, normals, outside, whose, partOf);
  const solid = { cell, low, cubes, at, far: outFar, part: outPart, joints, skin, skinPart };
  const hollow = hollowOf(solid, roundBy(corners, normals, outside, whose, holder, bones), names);
  if (hollow !== null) hears(hollow);
  return solid;
}
const tell = ({ says }: Hollow): void => console.warn(`bakeSolid: ${says}.`);

/** How many litres the outside of each part goes round, out from its bone. What looks at that goes round nothing. */
function roundBy(
  corners: Float64Array,
  normals: Float64Array,
  outside: Uint8Array,
  whose: readonly number[],
  holder: readonly number[],
  bones: ReadonlyMap<number, readonly number[]>,
): Map<number, number> {
  const holds = new Map<number, number>();
  for (let t = 0; t < whose.length; t += 1) {
    const bone = bones.get(holder[t] as number);
    if (outside[t] === 0 || bone === undefined) continue;
    const at = (k: number, c: number): number => corners[t * 9 + k * 3 + c] ?? 0;
    const [ab, ac] = [1, 2].map((k) => [0, 1, 2].map((c) => at(k, c) - at(0, c))) as [
      number[],
      number[],
    ];
    const area = Math.hypot(...cross(ab, ac)) / 2;
    let looks = 0;
    for (let c = 0; c < 3; c += 1) looks += (at(0, c) - (bone[c] ?? 0)) * (normals[t * 3 + c] ?? 0);
    if (looks > 0) {
      const part = whose[t] as number;
      holds.set(part, (holds.get(part) ?? 0) + (looks * area * 1000) / 3);
    }
  }
  return holds;
}

/** How far a place is, of the body at rest, into `hit`. False where it is near nothing of it, and `hit` is left as it was. */
export function farAt(solid: BodySolid, x: number, y: number, z: number, hit: FarHit): boolean {
  ONE[0] = x;
  ONE[1] = y;
  ONE[2] = z;
  if (!farInto(solid, ONE, FOUND)) return false;
  hit.far = FOUND[FAR] as number;
  hit.part = FOUND[PART] as number;
  for (let c = 0; c < 3; c += 1) hit.out[c] = FOUND[c] as number;
  return true;
}

/** Where an answer of `farInto` has how far it is and which joint has that part of it, after its way out. */
export const FAR = 3;
export const PART = 4;
/**
 * `farAt` for whoever asks some thousands of places a frame: the place in three numbers and the answer in five, its way out first. Nothing
 * is made on the way, and no number is handed over by itself, since one that is, is a thing on the heap wherever the call is not folded in.
 */
export function farInto(solid: BodySolid, place: Float64Array, hit: Float64Array): boolean {
  const { cell, low } = solid;
  const gx = ((place[0] as number) - low[0]) / cell - 0.5;
  const gy = ((place[1] as number) - low[1]) / cell - 0.5;
  const gz = ((place[2] as number) - low[2]) / cell - 0.5;
  const ix = Math.floor(gx);
  const iy = Math.floor(gy);
  const iz = Math.floor(gz);
  const fx = gx - ix;
  const fy = gy - iy;
  const fz = gz - iz;
  for (let k = 0; k < 8; k += 1) {
    const o = placeIn(solid, ix + (k & 1), iy + ((k >> 1) & 1), iz + (k >> 2));
    if (o < 0) return false;
    const far = solid.far[o] ?? 32767;
    if (far === 32767) return false;
    AROUND[k] = far * UNIT;
  }
  const o = placeIn(
    solid,
    ix + (fx > 0.5 ? 1 : 0),
    iy + (fy > 0.5 ? 1 : 0),
    iz + (fz > 0.5 ? 1 : 0),
  );
  const a = AROUND[0] as number;
  const b = AROUND[1] as number;
  const c = AROUND[2] as number;
  const d = AROUND[3] as number;
  const e = AROUND[4] as number;
  const f = AROUND[5] as number;
  const g = AROUND[6] as number;
  const h = AROUND[7] as number;
  /* Along x at each of the four edges, then along y between those, then along z. */
  const x0 = a + (b - a) * fx;
  const x1 = c + (d - c) * fx;
  const x2 = e + (f - e) * fx;
  const x3 = g + (h - g) * fx;
  const near = x0 + (x1 - x0) * fy;
  const beyond = x2 + (x3 - x2) * fy;
  const nearX = b - a + (d - c - (b - a)) * fy;
  const beyondX = f - e + (h - g - (f - e)) * fy;
  const ox = nearX + (beyondX - nearX) * fz;
  const oy = x1 - x0 + (x3 - x2 - (x1 - x0)) * fz;
  const oz = beyond - near;
  const long = Math.sqrt(ox * ox + oy * oy + oz * oz) || 1;
  hit[0] = ox / long;
  hit[1] = oy / long;
  hit[2] = oz / long;
  hit[FAR] = near + (beyond - near) * fz;
  hit[PART] = solid.joints[solid.part[o] ?? NOBODY] ?? -1;
  return true;
}
const AROUND = new Float64Array(8);
const ONE = new Float64Array(3);
const FOUND = new Float64Array(5);

/** Where a cell is among those that are kept, or −1. */
function placeIn({ cubes, at }: BodySolid, x: number, y: number, z: number): number {
  const cx = x >> 3;
  const cy = y >> 3;
  const cz = z >> 3;
  if (cx < 0 || cy < 0 || cz < 0 || cx >= cubes[0] || cy >= cubes[1] || cz >= cubes[2]) return -1;
  const cube = at[cx + cubes[0] * (cy + cubes[1] * cz)] ?? -1;
  return cube < 0 ? -1 : cube * CUBE + (x & 7) + SIDE * ((y & 7) + SIDE * (z & 7));
}

interface Grid {
  readonly size: readonly [number, number, number];
  readonly low: readonly [number, number, number];
  readonly cell: number;
  readonly step: readonly [number, number, number];
  readonly cells: number;
}
/** What a cell is: air, only a surface or what is between two that are close, or inside by what is seen from it. */
const DRAWN = 1;
const INSIDE = 2;
/** Most of what is round a place inside of something is that, whatever holes it has. */
const MOST = 0.5;

/** Every triangle of every mesh as its three corners, which way it faces, the part it goes with and the joint that holds the most of it. */
function gathered(
  meshes: readonly MeshData[],
  parts: readonly number[] | undefined,
  parents: ArrayLike<number> | undefined,
): { corners: Float64Array; normals: Float64Array; whose: number[]; holder: number[] } {
  const isPart = parts === undefined ? null : new Set(parts);
  const partOf = (joint: number): number => {
    for (let up = joint; up >= 0 && isPart !== null; up = parents?.[up] ?? -1)
      if (isPart.has(up)) return up;
    return joint;
  };
  const corners: number[] = [];
  const normals: number[] = [];
  const whose: number[] = [];
  const holder: number[] = [];
  for (const { positions, indices, joints, weights } of meshes) {
    if (joints === undefined || weights === undefined)
      throw new Error(
        'bakeSolid: a mesh of it is held by no joint, so no part of it goes with any',
      );
    for (let i = 0; i < indices.length; i += 3) {
      const p = [0, 1, 2].map((k) => {
        const v = (indices[i + k] ?? 0) * 3;
        return [positions[v] ?? 0, positions[v + 1] ?? 0, positions[v + 2] ?? 0];
      }) as [number[], number[], number[]];
      const n = cross(less(p[1], p[0]), less(p[2], p[0]));
      const long = Math.hypot(...n);
      if (!(long > 0)) continue;
      corners.push(...p[0], ...p[1], ...p[2]);
      normals.push(...n.map((x) => x / long));
      let most = -1;
      let much = 0;
      for (let k = 0; k < 3; k += 1)
        for (let lane = 0; lane < 4; lane += 1) {
          const w = weights[(indices[i + k] ?? 0) * 4 + lane] ?? 0;
          if (w > much) [much, most] = [w, joints[(indices[i + k] ?? 0) * 4 + lane] ?? 0];
        }
      whose.push(partOf(most));
      holder.push(most);
    }
  }
  return { corners: new Float64Array(corners), normals: new Float64Array(normals), whose, holder };
}

/**
 * What is inside by what is seen from it: of the six ways along the grid, how many meet a surface from behind before anything else. Four of
 * them are enough, which is what a shirt with no bottom has, and a sleeve; and where it is two or three, the others through holes, it is asked how much of all that is round it is seen from behind. The side of a cloth that looks at who wears it is not asked, or it would be met first and from the front.
 */
function votes(
  { size, low, cell, step, cells }: Grid,
  corners: Float64Array,
  normals: Float64Array,
  lining: Uint8Array,
): Uint8Array {
  const seen = new Uint8Array(cells);
  for (let axis = 0; axis < 3; axis += 1) {
    const [u, v] = [(axis + 1) % 3, (axis + 2) % 3] as [0 | 1 | 2, 0 | 1 | 2];
    const [nu, nv, n] = [size[u], size[v], size[axis as 0 | 1 | 2]];
    /* Along each line of cells this way, where it goes through a surface, and whether into it or out of it. */
    const lines: (number[] | undefined)[] = [];
    for (let t = 0; t < normals.length / 3; t += 1) {
      if (lining[t] === 1) continue;
      const facing = normals[t * 3 + axis] ?? 0;
      if (Math.abs(facing) < 1e-9) continue;
      const at = (k: number, c: number): number =>
        ((corners[t * 9 + k * 3 + c] ?? 0) - (low[c] ?? 0)) / cell - 0.5;
      const [au, av, bu, bv, cu, cv] = [at(0, u), at(0, v), at(1, u), at(1, v), at(2, u), at(2, v)];
      const area = (bu - au) * (cv - av) - (bv - av) * (cu - au);
      for (
        let i = Math.max(0, Math.ceil(Math.min(au, bu, cu)));
        i <= Math.min(nu - 1, Math.max(au, bu, cu));
        i += 1
      )
        for (
          let j = Math.max(0, Math.ceil(Math.min(av, bv, cv)));
          j <= Math.min(nv - 1, Math.max(av, bv, cv));
          j += 1
        ) {
          /* A hair off the line, so that one that runs along an edge goes through one of the two triangles at it and not through both. */
          const [x, y] = [i + 1.7e-5, j + 2.3e-5];
          const wb = ((x - au) * (cv - av) - (y - av) * (cu - au)) / area;
          const wc = ((bu - au) * (y - av) - (bv - av) * (x - au)) / area;
          if (wb < 0 || wc < 0 || wb + wc > 1) continue;
          const where =
            at(0, axis) + wb * (at(1, axis) - at(0, axis)) + wc * (at(2, axis) - at(0, axis));
          (lines[i + nu * j] ??= []).push(where, facing);
        }
    }
    lines.forEach((line, at) => {
      if (line === undefined) return;
      const order = Array.from({ length: line.length / 2 }, (_, k) => k * 2).sort(
        (a, b) => (line[a] ?? 0) - (line[b] ?? 0),
      );
      const first = (at % nu) * step[u] + Math.floor(at / nu) * step[v];
      let next = 0;
      for (let k = 0; k < n; k += 1) {
        while (next < order.length && (line[order[next] ?? 0] ?? 0) <= k) next += 1;
        const cellAt = first + k * step[axis as 0 | 1 | 2];
        /* Behind it is what faces away from it: along the way it looks ahead, and against it behind. */
        if (next < order.length && (line[(order[next] ?? 0) + 1] ?? 0) > 0)
          seen[cellAt] = (seen[cellAt] ?? 0) + 1;
        if (next > 0 && (line[(order[next - 1] ?? 0) + 1] ?? 0) < 0)
          seen[cellAt] = (seen[cellAt] ?? 0) + 1;
      }
    });
  }
  const behind = windingOf(corners, normals, lining);
  const [sx, sy] = size;
  return seen.map((n, i) => {
    if (n >= 4) return INSIDE;
    if (n < 2) return 0;
    const [x, y, z] = [i % sx, Math.floor(i / sx) % sy, Math.floor(i / (sx * sy))];
    return behind(low[0] + (x + 0.5) * cell, low[1] + (y + 0.5) * cell, low[2] + (z + 0.5) * cell) >
      MOST
      ? INSIDE
      : 0;
  });
}

/** Go over every surface in steps smaller than a cell, and hear of every cell it is in. */
function drawn(
  { size, low, cell, step }: Grid,
  corners: Float64Array,
  hear: (cell: number, triangle: number) => void,
): void {
  for (let t = 0; t < corners.length / 9; t += 1) {
    const at = (k: number, c: number): number => corners[t * 9 + k * 3 + c] ?? 0;
    const long = Math.max(
      ...[
        [0, 1],
        [1, 2],
        [2, 0],
      ].map(([p, q]) =>
        Math.hypot(...[0, 1, 2].map((c) => at(p as number, c) - at(q as number, c))),
      ),
    );
    const n = Math.max(1, Math.ceil(long / (cell * 0.6)));
    for (let i = 0; i <= n; i += 1)
      for (let j = 0; j <= n - i; j += 1) {
        let o = 0;
        for (let c = 0; c < 3; c += 1) {
          const p = at(0, c) + ((at(1, c) - at(0, c)) * i + (at(2, c) - at(0, c)) * j) / n;
          o +=
            Math.max(0, Math.min((size[c] ?? 1) - 1, Math.floor((p - (low[c] ?? 0)) / cell))) *
            (step[c] ?? 1);
        }
        hear(o, t);
      }
  }
}

/** Close the gaps that are no wider than two cells: what is between a belt and what it is worn on. */
function close(grid: Grid, filled: Uint8Array): void {
  const wide = spread(
    grid,
    filled.map((x) => (x > 0 ? 1 : 0)),
  );
  const back = spread(
    grid,
    wide.map((x) => 1 - x),
  );
  for (let i = 0; i < grid.cells; i += 1) if (back[i] === 0 && filled[i] === 0) filled[i] = DRAWN;
}
/** Whatever is set, and every cell round it. */
function spread({ size, step, cells }: Grid, from: Uint8Array): Uint8Array {
  let now = from;
  for (let c = 0; c < 3; c += 1) {
    const [by, n] = [step[c] ?? 1, size[c] ?? 1];
    const next = now.slice();
    for (let i = 0; i < cells; i += 1) {
      if (now[i] === 0) continue;
      const k = Math.floor(i / by) % n;
      if (k > 0) next[i - by] = 1;
      if (k < n - 1) next[i + by] = 1;
    }
    now = next;
  }
  return now;
}

function looksOut(
  { size, step }: Grid,
  filled: Uint8Array,
  at: number,
  normals: Float64Array,
  o: number,
): boolean {
  let ahead = at;
  for (let c = 0; c < 3; c += 1) {
    const by = Math.round((normals[o + c] ?? 0) * 1.5);
    const k = (Math.floor(at / (step[c] ?? 1)) % (size[c] ?? 1)) + by;
    if (k < 0 || k >= (size[c] ?? 1)) return true;
    ahead += by * (step[c] ?? 1);
  }
  return filled[ahead] === 0;
}

/**
 * For every cell near the outside, and every one within, which triangle of the outside is nearest and how far that is. Told to a cell by the
 * ones beside it, over and over in both directions, since what is nearest to one is nearest to its neighbour or beside what is.
 */
function nearest(
  grid: Grid,
  corners: Float64Array,
  normals: Float64Array,
  outside: Uint8Array,
  filled: Uint8Array,
  reach: number,
): { near: Int32Array; far: Float32Array } {
  const { size, step, cells, low, cell } = grid;
  const near = new Int32Array(cells).fill(-1);
  const far = new Float32Array(cells).fill(Infinity);
  const [nx, ny, nz] = size;
  const ask = (i: number, x: number, y: number, z: number, t: number): void => {
    const d = toTriangle(
      corners,
      t * 9,
      low[0] + (x + 0.5) * cell,
      low[1] + (y + 0.5) * cell,
      low[2] + (z + 0.5) * cell,
    );
    if (d >= (far[i] ?? Infinity) || (filled[i] === 0 && d > reach)) return;
    far[i] = d;
    near[i] = t;
  };
  drawn(grid, corners, (at, t) => {
    if (outside[t] === 0 || near[at] === t) return;
    ask(at, at % nx, Math.floor(at / nx) % ny, Math.floor(at / step[2]), t);
  });
  /*
   * Up through the slices and down again, and in each of them up through the rows and down, and along each row both ways: so that a cell hears
   * of what is nearest whichever corner it is towards. Gone over from one corner to the other and back only, one place in seventeen was out by
   * more than a millimetre.
   */
  const hear = (i: number, x: number, y: number, z: number, from: number): void => {
    const t = near[from] ?? -1;
    if (t >= 0 && t !== near[i]) ask(i, x, y, z, t);
  };
  const row = (y: number, z: number, from: number): void => {
    const first = nx * (y + ny * z);
    if (from !== 0) for (let x = 0; x < nx; x += 1) hear(first + x, x, y, z, first + x + from);
    for (let x = 1; x < nx; x += 1) hear(first + x, x, y, z, first + x - 1);
    for (let x = nx - 2; x >= 0; x -= 1) hear(first + x, x, y, z, first + x + 1);
  };
  const slice = (z: number, from: number): void => {
    if (from !== 0)
      for (let o = 0; o < step[2]; o += 1)
        hear(o + z * step[2], o % nx, Math.floor(o / nx), z, o + z * step[2] + from);
    for (let y = 0; y < ny; y += 1) row(y, z, y > 0 ? -nx : 0);
    for (let y = ny - 1; y >= 0; y -= 1) row(y, z, y < ny - 1 ? nx : 0);
  };
  for (let z = 0; z < nz; z += 1) slice(z, z > 0 ? -step[2] : 0);
  for (let z = nz - 1; z >= 0; z -= 1) slice(z, z < nz - 1 ? step[2] : 0);
  for (let i = 0; i < cells; i += 1) {
    const t = near[i] ?? -1;
    if (t < 0 || filled[i] === 0) continue;
    /* A cell a surface is drawn in is not within it where its middle is in front of it. */
    if (filled[i] === DRAWN && (far[i] ?? 0) < cell) {
      const [x, y, z] = [i % size[0], Math.floor(i / size[0]) % size[1], Math.floor(i / step[2])];
      const p = [low[0] + (x + 0.5) * cell, low[1] + (y + 0.5) * cell, low[2] + (z + 0.5) * cell];
      let ahead = 0;
      for (let c = 0; c < 3; c += 1)
        ahead += ((p[c] ?? 0) - (corners[t * 9 + c] ?? 0)) * (normals[t * 3 + c] ?? 0);
      if (ahead > 0) continue;
    }
    far[i] = -(far[i] ?? 0);
  }
  return { near, far };
}

/** How far a place is from a triangle. */
function toTriangle(q: Float64Array, o: number, x: number, y: number, z: number): number {
  const [ax, ay, az] = [q[o] ?? 0, q[o + 1] ?? 0, q[o + 2] ?? 0];
  const [ux, uy, uz] = [(q[o + 3] ?? 0) - ax, (q[o + 4] ?? 0) - ay, (q[o + 5] ?? 0) - az];
  const [vx, vy, vz] = [(q[o + 6] ?? 0) - ax, (q[o + 7] ?? 0) - ay, (q[o + 8] ?? 0) - az];
  const [px, py, pz] = [x - ax, y - ay, z - az];
  const d1 = ux * px + uy * py + uz * pz;
  const d2 = vx * px + vy * py + vz * pz;
  const uu = ux * ux + uy * uy + uz * uz;
  const vv = vx * vx + vy * vy + vz * vz;
  const uv = ux * vx + uy * vy + uz * vz;
  let s = 0;
  let t = 0;
  const [d3, d4, d5, d6] = [d1 - uu, d2 - uv, d1 - uv, d2 - vv];
  const vc = d1 * d4 - d3 * d2;
  const vb = d5 * d2 - d1 * d6;
  const va = d3 * d6 - d5 * d4;
  if (d1 <= 0 && d2 <= 0) [s, t] = [0, 0];
  else if (d3 >= 0 && d4 <= d3) [s, t] = [1, 0];
  else if (vc <= 0 && d1 >= 0 && d3 <= 0) [s, t] = [d1 / (d1 - d3), 0];
  else if (d6 >= 0 && d5 <= d6) [s, t] = [0, 1];
  else if (vb <= 0 && d2 >= 0 && d6 <= 0) [s, t] = [0, d2 / (d2 - d6)];
  else if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) {
    const w = (d4 - d3) / (d4 - d3 + (d5 - d6));
    [s, t] = [1 - w, w];
  } else {
    const all = 1 / (va + vb + vc);
    [s, t] = [vb * all, vc * all];
  }
  const [dx, dy, dz] = [px - s * ux - t * vx, py - s * uy - t * vy, pz - s * uz - t * vz];
  return Math.sqrt(dx * dx + dy * dy + dz * dz);
}

/** Places on the outside a centimetre apart or so, which is a hundred of a palm, for whoever is farther off than the grid tells of. */
function skinOf(
  corners: Float64Array,
  normals: Float64Array,
  outside: Uint8Array,
  whose: readonly number[],
  partOf: ReadonlyMap<number, number>,
): { skin: Float32Array; skinPart: Uint8Array } {
  const taken = new Set<string>();
  const skin: number[] = [];
  const parts: number[] = [];
  for (let t = 0; t < whose.length; t += 1) {
    if (outside[t] === 0) continue;
    const p = [0, 1, 2].map(
      (c) =>
        ((corners[t * 9 + c] ?? 0) +
          (corners[t * 9 + 3 + c] ?? 0) +
          (corners[t * 9 + 6 + c] ?? 0)) /
        3,
    );
    const part = partOf.get(whose[t] ?? 0) ?? 0;
    const place = `${p.map((x) => Math.floor(x / 0.011)).join()},${part}`;
    if (taken.has(place)) continue;
    taken.add(place);
    skin.push(...p, normals[t * 3] ?? 0, normals[t * 3 + 1] ?? 0, normals[t * 3 + 2] ?? 0);
    parts.push(part);
  }
  return { skin: new Float32Array(skin), skinPart: new Uint8Array(parts) };
}

const less = (a: readonly number[], b: readonly number[]): number[] =>
  a.map((x, k) => x - (b[k] ?? 0));
const cross = (a: readonly number[], b: readonly number[]): number[] =>
  [0, 1, 2].map(
    (k) =>
      (a[(k + 1) % 3] ?? 0) * (b[(k + 2) % 3] ?? 0) - (a[(k + 2) % 3] ?? 0) * (b[(k + 1) % 3] ?? 0),
  );
