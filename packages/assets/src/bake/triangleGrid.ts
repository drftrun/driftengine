/**
 * The triangles of a mesh in a grid, asked for the nearest one along a short line that looks at whoever asks, or looks away.
 *
 * **A grid for every size of triangle, each twice as coarse as the one before.** One grid has no cell that suits a wall of two triangles and the
 * thousands of a handle on it: cells for the handle put the wall in a million of them, and cells for the wall put the handle in one. Here a triangle is
 * in the grid whose cells are as large as it is, so it is in eight of them at the most, and a line is looked for once a size there is.
 *
 * What it gives up is long thin triangles, which are in cells far larger than their width and are asked about for nothing. What would make it wrong is a
 * line longer than the smallest cell, which would step over some: `reach` is the longest that may be asked.
 */

/** Its corners and where it looks, for each triangle: nine numbers, and three. */
export interface Triangles {
  readonly count: number;
  readonly corners: Float64Array;
  readonly normals: Float32Array;
  /** Twice nothing for one that has no size, which is in no cell. */
  readonly areas: Float64Array;
}

/** How squarely two faces have to look at each other, or away: within 45 degrees. */
const SQUARELY = 0.7;
/** A corner's worth of slack at a triangle's edges, so that a line does not slip through where two meet. */
const SLACK = 1e-6;

/** Every triangle of a mesh, by where its corners are and which way it is wound. */
export function trianglesOf(positions: Float32Array, indices: ArrayLike<number>): Triangles {
  const count = Math.floor(indices.length / 3);
  const corners = new Float64Array(count * 9);
  const normals = new Float32Array(count * 3);
  const areas = new Float64Array(count);
  for (let t = 0; t < count; t += 1) {
    const o = t * 9;
    for (let k = 0; k < 3; k += 1) {
      const from = (indices[t * 3 + k] as number) * 3;
      for (let a = 0; a < 3; a += 1) corners[o + k * 3 + a] = positions[from + a] as number;
    }
    const at = (i: number): number => corners[o + i] as number;
    const [ux, uy, uz] = [at(3) - at(0), at(4) - at(1), at(5) - at(2)];
    const [vx, vy, vz] = [at(6) - at(0), at(7) - at(1), at(8) - at(2)];
    const [nx, ny, nz] = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
    const long = Math.hypot(nx, ny, nz);
    if (!(long > 0) || long === Infinity) continue;
    areas[t] = long / 2;
    normals[t * 3] = nx / long;
    normals[t * 3 + 1] = ny / long;
    normals[t * 3 + 2] = nz / long;
  }
  return { count, corners, normals, areas };
}

export class TriangleGrid {
  /** Each grid there is anything in, and the size of its cells. */
  private readonly levels: number[] = [];
  private readonly sizes: number[] = [];
  private readonly low: Float64Array;
  /** The triangles of every cell, cell after cell: those of bucket `b` are from `starts[b]` to `starts[b + 1]`. */
  private readonly starts: Uint32Array;
  private readonly items: Uint32Array;
  private readonly mask: number;
  /** The first and the last cell of a triangle along each axis, for whoever is putting it. */
  private readonly first = new Int32Array(3);
  private readonly last = new Int32Array(3);

  constructor(
    private readonly of: Triangles,
    private readonly reach: number,
  ) {
    const { count, corners, areas } = of;
    const low = new Float64Array(3).fill(Infinity);
    for (let i = 0; i < corners.length; i += 1)
      if ((corners[i] as number) < (low[i % 3] as number)) low[i % 3] = corners[i] as number;
    this.low = low;
    const level = new Int8Array(count).fill(-1);
    const seen = new Set<number>();
    for (let t = 0; t < count; t += 1) {
      if (!((areas[t] as number) > 0)) continue;
      const large = Math.max(this.span(t, 0), this.span(t, 1), this.span(t, 2));
      level[t] = Math.min(Math.max(0, Math.ceil(Math.log2(large / reach))), 100);
      seen.add(level[t] as number);
    }
    for (const one of [...seen].sort((a, b) => a - b)) {
      this.levels.push(one);
      this.sizes.push(reach * 2 ** one);
    }
    this.mask = 2 ** Math.ceil(Math.log2(Math.max(count * 2, 2))) - 1;
    this.starts = new Uint32Array(this.mask + 2);
    /* Counted, then put: twice over the same cells, and no list grows. */
    const { starts } = this;
    for (let t = 0; t < count; t += 1)
      this.cells(t, level[t] as number, (bucket) => {
        starts[bucket + 1] = (starts[bucket + 1] as number) + 1;
      });
    for (let b = 0; b <= this.mask; b += 1)
      starts[b + 1] = (starts[b + 1] as number) + (starts[b] as number);
    const items = new Uint32Array(starts[this.mask + 1] as number);
    const next = starts.slice(0, this.mask + 1);
    for (let t = 0; t < count; t += 1)
      this.cells(t, level[t] as number, (bucket) => {
        items[next[bucket] as number] = t;
        next[bucket] = (next[bucket] as number) + 1;
      });
    this.items = items;
  }

  /**
   * How far it is from a place on triangle `from` to the nearest triangle that looks the other way, in front of it or behind it, and `Infinity` where
   * there is none within `reach`. In front, that is one that looks at it, and behind, one that looks away from it.
   *
   * Nearer than `least` is the same place: a face drawn once for each side of it has nothing between the two.
   */
  nearest(
    from: number,
    x: number,
    y: number,
    z: number,
    side: 1 | -1,
    least: number,
    reach = this.reach,
  ): number {
    const { normals } = this.of;
    const { low, starts, items } = this;
    const dx = side * (normals[from * 3] as number);
    const dy = side * (normals[from * 3 + 1] as number);
    const dz = side * (normals[from * 3 + 2] as number);
    /* From the low corner of the grids, both ends of the line. */
    const ax = x - (low[0] as number);
    const ay = y - (low[1] as number);
    const az = z - (low[2] as number);
    const bx = ax + dx * reach;
    const by = ay + dy * reach;
    const bz = az + dz * reach;
    let best = Infinity;
    for (let l = 0; l < this.levels.length; l += 1) {
      const size = this.sizes[l] as number;
      const level = this.levels[l] as number;
      const lastX = Math.floor(Math.max(ax, bx) / size);
      const lastY = Math.floor(Math.max(ay, by) / size);
      const lastZ = Math.floor(Math.max(az, bz) / size);
      for (let i = Math.floor(Math.min(ax, bx) / size); i <= lastX; i += 1)
        for (let j = Math.floor(Math.min(ay, by) / size); j <= lastY; j += 1)
          for (let k = Math.floor(Math.min(az, bz) / size); k <= lastZ; k += 1) {
            const bucket = this.bucket(level, i, j, k);
            const end = starts[bucket + 1] as number;
            for (let n = starts[bucket] as number; n < end; n += 1) {
              const t = items[n] as number;
              const facing =
                dx * (normals[t * 3] as number) +
                dy * (normals[t * 3 + 1] as number) +
                dz * (normals[t * 3 + 2] as number);
              if (facing * side > -SQUARELY || t === from) continue;
              const far = this.hit(t, x, y, z, dx, dy, dz, facing);
              if (far > least && far <= reach && far < best) best = far;
            }
          }
    }
    return best;
  }

  /** How far along a line it goes through a triangle, or `Infinity` where it goes past it. */
  private hit(
    t: number,
    x: number,
    y: number,
    z: number,
    dx: number,
    dy: number,
    dz: number,
    facing: number,
  ): number {
    const { corners, normals, areas } = this.of;
    const c = t * 9;
    const nx = normals[t * 3] as number;
    const ny = normals[t * 3 + 1] as number;
    const nz = normals[t * 3 + 2] as number;
    const far =
      (nx * ((corners[c] as number) - x) +
        ny * ((corners[c + 1] as number) - y) +
        nz * ((corners[c + 2] as number) - z)) /
      facing;
    const px = x + dx * far;
    const py = y + dy * far;
    const pz = z + dz * far;
    const slack = -SLACK * (areas[t] as number);
    for (let k = 0; k < 9; k += 3) {
      const a = c + k;
      const b = c + ((k + 3) % 9);
      const ex = (corners[b] as number) - (corners[a] as number);
      const ey = (corners[b + 1] as number) - (corners[a + 1] as number);
      const ez = (corners[b + 2] as number) - (corners[a + 2] as number);
      const qx = px - (corners[a] as number);
      const qy = py - (corners[a + 1] as number);
      const qz = pz - (corners[a + 2] as number);
      if (nx * (ey * qz - ez * qy) + ny * (ez * qx - ex * qz) + nz * (ex * qy - ey * qx) < slack)
        return Infinity;
    }
    return far;
  }

  private lowest(t: number, axis: number): number {
    const { corners } = this.of;
    const c = t * 9 + axis;
    return Math.min(corners[c] as number, corners[c + 3] as number, corners[c + 6] as number);
  }

  private span(t: number, axis: number): number {
    const { corners } = this.of;
    const c = t * 9 + axis;
    return (
      Math.max(corners[c] as number, corners[c + 3] as number, corners[c + 6] as number) -
      this.lowest(t, axis)
    );
  }

  private cells(t: number, level: number, each: (bucket: number) => void): void {
    if (level < 0) return;
    const { first, last, low } = this;
    const size = this.reach * 2 ** level;
    for (let a = 0; a < 3; a += 1) {
      const from = this.lowest(t, a) - (low[a] as number);
      first[a] = Math.floor(from / size);
      last[a] = Math.floor((from + this.span(t, a)) / size);
    }
    for (let i = first[0] as number; i <= (last[0] as number); i += 1)
      for (let j = first[1] as number; j <= (last[1] as number); j += 1)
        for (let k = first[2] as number; k <= (last[2] as number); k += 1)
          each(this.bucket(level, i, j, k));
  }

  /** Two cells may share one, and what is in it that is not near is passed over like the rest. */
  private bucket(level: number, i: number, j: number, k: number): number {
    let h = Math.imul(i, 0x9e3779b1) ^ Math.imul(j, 0x85ebca77) ^ Math.imul(k, 0xc2b2ae3d);
    h ^= Math.imul(level + 1, 0x27d4eb2f);
    h ^= h >>> 15;
    return (Math.imul(h, 0x2c1b3c6d) ^ (h >>> 12)) & this.mask;
  }
}
