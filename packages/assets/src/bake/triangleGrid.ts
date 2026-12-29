/**
 * The triangles of a mesh in a grid, asked for the nearest one along a short line that looks at whoever asks, or looks away.
 *
 * **A grid for every size of triangle, each twice as coarse as the one before.** One grid has no cell that suits a wall of two triangles and the
 * thousands of a handle on it: cells for the handle put the wall in a million of them, and cells for the wall put the handle in one. Here a triangle is
 * in the grid whose cells are as large as it is, so it is in eight of them at the most, and a line is looked for once a size there is.
 *
 * What it gives up is long thin triangles, which are in cells far larger than their width and are asked about for nothing. What would make it wrong is a
 * line longer than the smallest cell, which would step over some: `reach` is the longest that `nearest` may be asked. `depth` goes on to the end of the
 * mesh, so it goes from cell to cell and is asked of a few places only: in a house of forty metres that is ten thousand cells for one line.
 */

import type { Triangles } from './triangles.ts';

/** How squarely two faces have to look at each other, or away: within 45 degrees. */
const SQUARELY = 0.7;
/** A corner's worth of slack at a triangle's edges, so that a line does not slip through where two meet. */
const SLACK = 1e-6;

/**
 * How far off the way it is asked a long line goes, which is a degree and a half. Straight, it goes through an edge of whatever is laid out as regularly as
 * what it starts from, and through the two triangles there, which are one side.
 */
const OFF = [0.0171, 0.0113, -0.0139] as const;

export class TriangleGrid {
  /** Each grid there is anything in, and the size of its cells. */
  private readonly levels: number[] = [];
  private readonly sizes: number[] = [];
  private readonly low: Float64Array;
  private readonly high: Float64Array;
  /** The triangles of every cell, cell after cell: those of bucket `b` are from `starts[b]` to `starts[b + 1]`. */
  private readonly starts: Uint32Array;
  private readonly items: Uint32Array;
  private readonly mask: number;
  /** The first and the last cell of a triangle along each axis, for whoever is putting it. */
  private readonly first = new Int32Array(3);
  private readonly last = new Int32Array(3);
  /** The triangle the last `nearest` came to, where it came to one. */
  found = -1;
  /** The line that asked about a triangle last, and how many have asked: one that is in many cells is crossed once. */
  private readonly asked: Uint32Array;
  private line = 0;

  constructor(
    private readonly of: Triangles,
    private readonly reach: number,
  ) {
    const { count, corners, areas } = of;
    const low = new Float64Array(3).fill(Infinity);
    const high = new Float64Array(3).fill(-Infinity);
    for (let i = 0; i < corners.length; i += 1) {
      const [v, a] = [corners[i] as number, i % 3];
      if (v < (low[a] as number)) low[a] = v;
      if (v > (high[a] as number)) high[a] = v;
    }
    [this.low, this.high] = [low, high];
    this.asked = new Uint32Array(count);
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
   * How far it is from a place on triangle `from` to the nearest triangle in front of it that looks back at it (`looks` −1), or the same way as it does
   * (1), and `Infinity` where there is none within `reach`. `found` is which it was.
   *
   * Nearer than `least` is the same place: a face drawn once for each side of it has nothing between the two.
   */
  nearest(
    from: number,
    x: number,
    y: number,
    z: number,
    looks: 1 | -1,
    least: number,
    reach = this.reach,
  ): number {
    const { normals } = this.of;
    const { low, starts, items } = this;
    const dx = normals[from * 3] as number;
    const dy = normals[from * 3 + 1] as number;
    const dz = normals[from * 3 + 2] as number;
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
              if (facing * looks < SQUARELY || t === from) continue;
              const far = this.hit(t, x, y, z, dx, dy, dz, facing);
              if (far > least && far <= reach && far < best) {
                best = far;
                this.found = t;
              }
            }
          }
    }
    return best;
  }

  /**
   * How many bodies deep a place is, by a line from it to the end of the mesh: how often the line comes out of one, less how often it goes into one.
   * 0 is outside of all of them, 1 is in one, and less than nothing is in one that has its inside out.
   *
   * By one line, about the way it is told, so a mesh that is open somewhere along it says something else that way: ask more than one place, and both ways.
   */
  depth(x: number, y: number, z: number, wayX: number, wayY: number, wayZ: number): number {
    const { normals } = this.of;
    const [dx, dy, dz] = [wayX + OFF[0], wayY + OFF[1], wayZ + OFF[2]];
    const { low, high, starts, items, asked } = this;
    this.line += 1;
    const from = [x - (low[0] as number), y - (low[1] as number), z - (low[2] as number)];
    const way = [dx, dy, dz];
    let end = Infinity;
    for (let a = 0; a < 3; a += 1) {
      const d = way[a] as number;
      if (d === 0) continue;
      const side = d > 0 ? (high[a] as number) - (low[a] as number) : 0;
      end = Math.min(end, Math.max(0, (side - (from[a] as number)) / d));
    }
    let deep = 0;
    const cell = [0, 0, 0];
    const next = [0, 0, 0];
    for (let l = 0; l < this.levels.length; l += 1) {
      const size = this.sizes[l] as number;
      const level = this.levels[l] as number;
      for (let a = 0; a < 3; a += 1) {
        const [d, o] = [way[a] as number, from[a] as number];
        cell[a] = Math.floor(o / size);
        next[a] = d === 0 ? Infinity : (((cell[a] as number) + (d > 0 ? 1 : 0)) * size - o) / d;
      }
      for (;;) {
        const bucket = this.bucket(level, cell[0] as number, cell[1] as number, cell[2] as number);
        const last = starts[bucket + 1] as number;
        for (let n = starts[bucket] as number; n < last; n += 1) {
          const t = items[n] as number;
          if (asked[t] === this.line) continue;
          asked[t] = this.line;
          const facing =
            dx * (normals[t * 3] as number) +
            dy * (normals[t * 3 + 1] as number) +
            dz * (normals[t * 3 + 2] as number);
          if (facing === 0) continue;
          const far = this.hit(t, x, y, z, dx, dy, dz, facing);
          if (far > 0 && far < Infinity) deep += facing > 0 ? 1 : -1;
        }
        const a =
          (next[0] as number) <= (next[1] as number)
            ? (next[0] as number) <= (next[2] as number)
              ? 0
              : 2
            : (next[1] as number) <= (next[2] as number)
              ? 1
              : 2;
        if ((next[a] as number) > end) break;
        cell[a] = (cell[a] as number) + Math.sign(way[a] as number);
        next[a] = (next[a] as number) + size / Math.abs(way[a] as number);
      }
    }
    return deep;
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
