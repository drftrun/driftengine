/**
 * A mesh to be worked on by hand: its points joined across every seam, each knowing what is round it, so that a brush or a hand moves a surface and not a heap of triangles.
 *
 * A mesh has a corner for every picture and every hard edge that meets at a place, and moved one by one they come apart. Here a place is one point with however many corners it has. Points are moved, edges are split where a
 * brush wants it finer, and everything a corner carries goes along: its colour, where its picture lies, what bones it hangs from, what its face does.
 *
 * **It can be taken back without having been kept**: what a stroke changed is written down as it changes it, which is a few thousand points of three hundred thousand. What it gives up is making a mesh coarser again, which is
 * `simplify`. What would make it wrong is two surfaces that lie on each other and touch at their points: those are one point and go together.
 */
import type { MeshData } from '@driftengine/drft';
import { Lanes } from './lanes.ts';

/** Corners at one place whose facings are nearer than this are one smooth surface, and else there is a hard edge. */
const SMOOTH = 0.9;

/** What a stroke changed, to take it back. */
interface Written {
  readonly points: number;
  readonly corners: number;
  readonly triangles: number;
  readonly moved: Map<number, readonly [number, number, number]>;
  readonly turned: Map<number, readonly [number, number, number]>;
  readonly dropped: number[];
  readonly joined: Map<number, number>;
}

/** A mesh that moves as a surface under a hand or a brush, however many corners it has at a place. */
export class Clay {
  /** Three numbers a point, with room for more: `count` says how many there are. */
  at: Float32Array;
  facing: Float32Array;
  count: number;
  /** Corners of each triangle, and how many triangles there are. */
  tris: Uint32Array;
  triangles: number;
  readonly lanes: Lanes;
  /** Which point each corner is of, and the corners and triangles of each point. */
  pointOf: number[];
  readonly corners: number[][] = [];
  readonly around: number[][] = [];
  /** Corners that are smooth with each other have one of them in common. */
  private readonly smooth: number[];
  private written: Written | null = null;
  private readonly undone: Written[] = [];
  /** Whether triangles were added since somebody last asked, and points moved. */
  isRemade = false;
  readonly dirty = new Set<number>();
  /** Edges that were put in to make triangles of a square: nobody drew them, and nobody wants to see them. */
  readonly slants = new Set<string>();
  /** Triangles that were taken out. They keep their place, so that what is chosen by number stays what it is. */
  readonly gone = new Set<number>();

  constructor(mesh: MeshData) {
    const { positions, normals, indices } = mesh;
    const n = positions.length / 3;
    this.lanes = new Lanes(mesh);
    this.pointOf = Array.from({ length: n }, () => 0);
    this.smooth = Array.from({ length: n }, (_, c) => c);
    const size = sizeOf(positions);
    const once = new Map<string, number>();
    const at: number[] = [];
    for (let c = 0; c < n; c += 1) {
      const key = `${Math.round((positions[c * 3] as number) / size)},${Math.round((positions[c * 3 + 1] as number) / size)},${Math.round((positions[c * 3 + 2] as number) / size)}`;
      let point = once.get(key);
      if (point === undefined) {
        once.set(key, (point = at.length / 3));
        at.push(
          positions[c * 3] as number,
          positions[c * 3 + 1] as number,
          positions[c * 3 + 2] as number,
        );
        this.corners.push([]);
        this.around.push([]);
      }
      this.pointOf[c] = point;
      const own = this.corners[point] as number[];
      for (const other of own) {
        const like = [0, 1, 2].reduce(
          (sum, k) => sum + (normals[c * 3 + k] as number) * (normals[other * 3 + k] as number),
          0,
        );
        if (like > SMOOTH) {
          this.smooth[c] = this.smooth[other] as number;
          break;
        }
      }
      own.push(c);
    }
    this.at = Float32Array.from(at);
    this.count = at.length / 3;
    this.facing = new Float32Array(at.length);
    this.tris = indices.slice();
    this.triangles = indices.length / 3;
    for (let t = 0; t < this.triangles; t += 1)
      for (let k = 0; k < 3; k += 1)
        (this.around[this.pointOf[this.tris[t * 3 + k] as number] as number] as number[]).push(t);
    for (let p = 0; p < this.count; p += 1) this.face(p, false);
  }

  /** The points of a triangle. */
  point(t: number, k: number): number {
    return this.pointOf[this.tris[t * 3 + k] as number] as number;
  }

  // ------------------------------------------------------------------ taking back

  /** From here to `end` is one thing that is taken back as one. */
  begin(): void {
    this.written ??= {
      points: this.count,
      corners: this.lanes.count,
      triangles: this.triangles,
      moved: new Map(),
      turned: new Map(),
      dropped: [],
      joined: new Map(),
    };
  }
  /** Whether anything was changed. */
  end(): boolean {
    const { written } = this;
    this.written = null;
    if (
      written === null ||
      (written.moved.size === 0 &&
        written.dropped.length === 0 &&
        written.turned.size === 0 &&
        written.triangles === this.triangles)
    )
      return false;
    this.undone.push(written);
    return true;
  }
  /** The last thing that was done, taken back. Whether there was one. */
  undo(): boolean {
    const last = this.undone.pop();
    if (last === undefined) return false;
    const touched = new Set<number>();
    for (const [c, root] of last.joined) {
      this.smooth[c] = root;
      touched.add(this.pointOf[c] as number);
    }
    const out = (t: number): void => {
      for (let k = 0; k < 3; k += 1) {
        const p = this.point(t, k);
        const own = this.around[p] as number[];
        const i = own.indexOf(t);
        if (i >= 0) own.splice(i, 1);
        touched.add(p);
      }
    };
    /* What was taken out is put back first, or it is in nobody's list to be put right. */
    for (const t of last.dropped) {
      this.gone.delete(t);
      this.isRemade = true;
      if (t < last.triangles)
        for (let k = 0; k < 3; k += 1) (this.around[this.point(t, k)] as number[]).push(t);
      for (let k = 0; k < 3; k += 1) touched.add(this.point(t, k));
    }
    for (let t = last.triangles; t < this.triangles; t += 1) out(t);
    for (const t of last.turned.keys()) out(t);
    this.isRemade ||= last.triangles !== this.triangles || last.turned.size > 0;
    this.triangles = last.triangles;
    for (const [t, corners] of last.turned) {
      this.tris.set(corners, t * 3);
      for (let k = 0; k < 3; k += 1) {
        const p = this.point(t, k);
        (this.around[p] as number[]).push(t);
        touched.add(p);
      }
    }
    /* Corners that were made since are of points that stay, as well as of those that go. */
    for (let c = last.corners; c < this.lanes.count; c += 1) {
      const p = this.pointOf[c] as number;
      if (p < last.points)
        this.corners[p] = (this.corners[p] as number[]).filter((one) => one < last.corners);
    }
    this.pointOf.length = this.smooth.length = last.corners;
    this.lanes.cut(last.corners);
    this.corners.length = this.around.length = last.points;
    this.count = last.points;
    for (const [p, place] of last.moved) {
      if (p >= this.count) continue;
      this.at.set(place, p * 3);
      touched.add(p);
    }
    const near = new Set<number>();
    for (const p of touched) if (p < this.count) this.besides(p, near).add(p);
    for (const p of near) this.face(p);
    return true;
  }

  // ------------------------------------------------------------------ moving

  move(p: number, x: number, y: number, z: number): void {
    const o = p * 3;
    const { at, written } = this;
    if (written !== null && p < written.points && !written.moved.has(p))
      written.moved.set(p, [at[o] as number, at[o + 1] as number, at[o + 2] as number]);
    at[o] = x;
    at[o + 1] = y;
    at[o + 2] = z;
  }

  /** The points a point shares an edge with, into `out`. */
  besides(p: number, out: Set<number>): Set<number> {
    for (const t of this.around[p] as number[])
      for (let k = 0; k < 3; k += 1) out.add(this.point(t, k));
    return out;
  }

  /** After points were moved: which way they and what is beside them face, and where their corners are. */
  settle(moved: Iterable<number>): void {
    const near = new Set<number>();
    for (const p of moved) this.besides(p, near).add(p);
    for (const p of near) this.face(p);
  }

  /** Which way a point faces by what is round it: all of it for a brush, and each smooth stretch of it for its corners. */
  private face(p: number, tells = true): void {
    const normals = this.lanes.of('normals');
    const places = this.lanes.of('positions');
    const own = this.corners[p] as number[];
    let [x, y, z] = [0, 0, 0];
    const parts = SUMS;
    parts.clear();
    for (const t of this.around[p] as number[]) {
      const n = this.normalOf(t);
      x += n[0] as number;
      y += n[1] as number;
      z += n[2] as number;
      if (!tells) continue;
      for (let k = 0; k < 3; k += 1) {
        const c = this.tris[t * 3 + k] as number;
        if (this.pointOf[c] !== p) continue;
        const root = this.smooth[c] as number;
        const sum = parts.get(root);
        if (sum === undefined) parts.set(root, [n[0] as number, n[1] as number, n[2] as number]);
        else for (let i = 0; i < 3; i += 1) sum[i] = (sum[i] as number) + (n[i] as number);
      }
    }
    const l = Math.hypot(x, y, z) || 1;
    this.facing[p * 3] = x / l;
    this.facing[p * 3 + 1] = y / l;
    this.facing[p * 3 + 2] = z / l;
    if (!tells) return;
    this.dirty.add(p);
    for (const c of own) {
      for (let i = 0; i < 3; i += 1) places[c * 3 + i] = this.at[p * 3 + i] as number;
      const sum = parts.get(this.smooth[c] as number);
      if (sum === undefined) continue;
      const long = Math.hypot(sum[0] as number, sum[1] as number, sum[2] as number);
      if (long > 0) for (let i = 0; i < 3; i += 1) normals[c * 3 + i] = (sum[i] as number) / long;
    }
  }

  /** Square to a triangle, and as long as twice its area. */
  normalOf(t: number, out: Float64Array = N): Float64Array {
    const { at } = this;
    const [a, b, c] = [this.point(t, 0) * 3, this.point(t, 1) * 3, this.point(t, 2) * 3];
    const [ax, ay, az] = [at[a] as number, at[a + 1] as number, at[a + 2] as number];
    const [ex, ey, ez] = [
      (at[b] as number) - ax,
      (at[b + 1] as number) - ay,
      (at[b + 2] as number) - az,
    ];
    const [gx, gy, gz] = [
      (at[c] as number) - ax,
      (at[c + 1] as number) - ay,
      (at[c + 2] as number) - az,
    ];
    out[0] = ey * gz - ez * gy;
    out[1] = ez * gx - ex * gz;
    out[2] = ex * gy - ey * gx;
    return out;
  }

  // ------------------------------------------------------------------ making it finer

  far(a: number, b: number): number {
    const { at } = this;
    return Math.hypot(
      (at[a * 3] as number) - (at[b * 3] as number),
      (at[a * 3 + 1] as number) - (at[b * 3 + 1] as number),
      (at[a * 3 + 2] as number) - (at[b * 3 + 2] as number),
    );
  }

  /** A new point so much of the way along an edge, and every triangle that had the edge in two. Answers the point. */
  split(a: number, b: number, t = 0.5): number {
    const { at } = this;
    const p = this.pointAt(
      (at[a * 3] as number) * (1 - t) + (at[b * 3] as number) * t,
      (at[a * 3 + 1] as number) * (1 - t) + (at[b * 3 + 1] as number) * t,
      (at[a * 3 + 2] as number) * (1 - t) + (at[b * 3 + 2] as number) * t,
    );
    const made = new Map<string, number>();
    const kin = new Map<string, number>();
    for (const tri of (this.around[a] as number[]).filter((one) =>
      (this.around[b] as number[]).includes(one),
    )) {
      const own = [0, 1, 2].map((k) => this.tris[tri * 3 + k] as number);
      const i = own.findIndex((c) => this.pointOf[c] === a);
      const j = own.findIndex((c) => this.pointOf[c] === b);
      const [ca, cb] = [own[i] as number, own[j] as number];
      let c = made.get(`${ca},${cb}`);
      if (c === undefined) {
        c = this.cornerAt(p, ca, cb, t);
        made.set(`${ca},${cb}`, c);
        /* Smooth with the one on the other side where both ends of the edge are. */
        const key = `${this.smooth[ca]},${this.smooth[cb]}`;
        const root = kin.get(key);
        if (root === undefined) kin.set(key, c);
        else this.smooth[c] = root;
      }
      const other = own.slice();
      own[j] = c;
      other[i] = c;
      this.turn(tri, own as [number, number, number]);
      this.add(other as [number, number, number]);
    }
    return p;
  }

  /** A point by itself, with no corners yet. */
  pointAt(x: number, y: number, z: number): number {
    const p = this.count;
    if ((p + 1) * 3 > this.at.length) {
      const room = Math.max(192, Math.ceil(this.at.length * 1.5));
      for (const name of ['at', 'facing'] as const) {
        const more = new Float32Array(room);
        more.set(this[name]);
        this[name] = more;
      }
    }
    this.count += 1;
    this.at.set([x, y, z], p * 3);
    this.corners[p] = [];
    this.around[p] = [];
    return p;
  }

  /** A corner of a point, between two others in all it carries. It is smooth with none until somebody says so. */
  cornerAt(p: number, a: number, b = a, t = 0): number {
    const c = this.lanes.between(a, b, t);
    this.pointOf[c] = p;
    this.smooth[c] = c;
    (this.corners[p] as number[]).push(c);
    return c;
  }
  /** Which corner stands for all that are smooth with this one. */
  rootOf(c: number): number {
    return this.smooth[c] as number;
  }
  /** Have a corner be smooth with another of the same point. */
  join(c: number, other: number): void {
    const { written } = this;
    if (written !== null && c < written.corners && !written.joined.has(c))
      written.joined.set(c, this.smooth[c] as number);
    this.smooth[c] = this.smooth[other] as number;
  }

  /** A triangle more. */
  add(corners: readonly [number, number, number]): number {
    const t = this.triangles;
    if ((t + 1) * 3 > this.tris.length) {
      const more = new Uint32Array(Math.max(192, Math.ceil((this.tris.length / 3) * 1.5) * 3));
      more.set(this.tris);
      this.tris = more;
    }
    this.triangles += 1;
    this.tris.set(corners, t * 3);
    for (const c of corners) (this.around[this.pointOf[c] as number] as number[]).push(t);
    this.isRemade = true;
    return t;
  }

  /**
   * Finds the edges nobody drew in a mesh that was made of squares: between two faces in one plane, and the longest of both. Asked for by who shows edges, since it goes through all of them.
   */
  findSlants(): void {
    const n = new Float64Array(3);
    for (let t = 0; t < this.triangles; t += 1)
      for (let k = 0; k < 3; k += 1) {
        const [a, b, c] = [
          this.point(t, k),
          this.point(t, (k + 1) % 3),
          this.point(t, (k + 2) % 3),
        ];
        const long = this.far(a, b) * 1.0001;
        if (a > b || this.far(b, c) > long || this.far(c, a) > long) continue;
        const [other, third] = (this.around[a] as number[]).filter(
          (one) => one !== t && (this.around[b] as number[]).includes(one),
        );
        if (
          other === undefined ||
          third !== undefined ||
          ![0, 1, 2].every(
            (q) => this.far(this.point(other, q), this.point(other, (q + 1) % 3)) <= long,
          )
        )
          continue;
        const [m, o] = [[...this.normalOf(t, n)], [...this.normalOf(other, n)]] as [
          number[],
          number[],
        ];
        if (
          (m[0] as number) * (o[0] as number) +
            (m[1] as number) * (o[1] as number) +
            (m[2] as number) * (o[2] as number) >
          0.9998 * Math.hypot(...m) * Math.hypot(...o)
        )
          this.slants.add(`${a},${b}`);
      }
  }

  /** A triangle with other corners. */
  turn(t: number, corners: readonly [number, number, number]): void {
    /* A line nobody drew is none either when one end of it is somewhere else. */
    if (this.slants.size > 0)
      for (let k = 0; k < 3; k += 1) {
        const [p, q] = [this.point(t, k), this.point(t, (k + 1) % 3)];
        if (!this.slants.has(p < q ? `${p},${q}` : `${q},${p}`)) continue;
        const [x, y] = [
          this.pointOf[corners[k] as number] as number,
          this.pointOf[corners[(k + 1) % 3] as number] as number,
        ];
        this.slants.add(x < y ? `${x},${y}` : `${y},${x}`);
      }
    const was = [
      this.tris[t * 3] as number,
      this.tris[t * 3 + 1] as number,
      this.tris[t * 3 + 2] as number,
    ] as const;
    const { written } = this;
    if (written !== null && t < written.triangles && !written.turned.has(t))
      written.turned.set(t, was);
    was.forEach((c, k) => {
      if (c === corners[k]) return;
      const own = this.around[this.pointOf[c] as number] as number[];
      own.splice(own.indexOf(t), 1);
    });
    this.tris.set(corners, t * 3);
    corners.forEach((c, k) => {
      if (was[k] !== c) (this.around[this.pointOf[c] as number] as number[]).push(t);
    });
    this.isRemade = true;
  }

  /** Triangles taken out. */
  drop(tris: Iterable<number>): void {
    const near = new Set<number>();
    for (const t of tris) {
      if (this.gone.has(t)) continue;
      this.gone.add(t);
      this.written?.dropped.push(t);
      for (let k = 0; k < 3; k += 1) {
        const p = this.point(t, k);
        const own = this.around[p] as number[];
        const i = own.indexOf(t);
        if (i >= 0) own.splice(i, 1);
        near.add(p);
      }
    }
    this.isRemade = true;
    this.settle(near);
  }

  // ------------------------------------------------------------------ out of it again

  /** The corners of every triangle there is. */
  indices(): Uint32Array {
    if (this.gone.size === 0) return this.tris.slice(0, this.triangles * 3);
    const out = new Uint32Array((this.triangles - this.gone.size) * 3);
    let o = 0;
    for (let t = 0; t < this.triangles; t += 1) {
      if (this.gone.has(t)) continue;
      out.set(this.tris.subarray(t * 3, t * 3 + 3), o);
      o += 3;
    }
    return out;
  }
  /** What it is now. Corners nobody has any more are in it still: `onlyUsed` leaves them out. */
  mesh(): MeshData {
    return this.lanes.mesh(this.indices());
  }

  /** Where a line of sight meets it first: which triangle, how far off, and the place. */
  met(
    from: ArrayLike<number>,
    toward: ArrayLike<number>,
  ): {
    readonly triangle: number;
    readonly far: number;
    readonly at: readonly [number, number, number];
  } | null {
    const { at } = this;
    const [ox, oy, oz] = [from[0] as number, from[1] as number, from[2] as number];
    const [dx, dy, dz] = [toward[0] as number, toward[1] as number, toward[2] as number];
    let [best, which] = [Infinity, -1];
    const some = this.gone.size > 0;
    for (let t = 0; t < this.triangles; t += 1) {
      if (some && this.gone.has(t)) continue;
      const a = (this.pointOf[this.tris[t * 3] as number] as number) * 3;
      const b = (this.pointOf[this.tris[t * 3 + 1] as number] as number) * 3;
      const c = (this.pointOf[this.tris[t * 3 + 2] as number] as number) * 3;
      const ax = at[a] as number;
      const ay = at[a + 1] as number;
      const az = at[a + 2] as number;
      const ux = (at[b] as number) - ax;
      const uy = (at[b + 1] as number) - ay;
      const uz = (at[b + 2] as number) - az;
      const vx = (at[c] as number) - ax;
      const vy = (at[c + 1] as number) - ay;
      const vz = (at[c + 2] as number) - az;
      const px = dy * vz - dz * vy;
      const py = dz * vx - dx * vz;
      const pz = dx * vy - dy * vx;
      const det = ux * px + uy * py + uz * pz;
      if (det < 1e-18 && det > -1e-18) continue;
      const tx = ox - ax;
      const ty = oy - ay;
      const tz = oz - az;
      const u = (tx * px + ty * py + tz * pz) / det;
      if (u < 0 || u > 1) continue;
      const qx = ty * uz - tz * uy;
      const qy = tz * ux - tx * uz;
      const qz = tx * uy - ty * ux;
      const v = (dx * qx + dy * qy + dz * qz) / det;
      if (v < 0 || u + v > 1) continue;
      const far = (vx * qx + vy * qy + vz * qz) / det;
      if (far > 1e-6 && far < best) [best, which] = [far, t];
    }
    return which < 0
      ? null
      : { triangle: which, far: best, at: [ox + dx * best, oy + dy * best, oz + dz * best] };
  }

  /** The point nearest to a place. */
  nearest(x: number, y: number, z: number): number {
    const { at } = this;
    let [best, least] = [-1, Infinity];
    for (let p = 0, o = 0; p < this.count; p += 1, o += 3) {
      const dx = (at[o] as number) - x;
      const dy = (at[o + 1] as number) - y;
      const dz = (at[o + 2] as number) - z;
      const d = dx * dx + dy * dy + dz * dz;
      if (d < least && (this.around[p] as number[]).length > 0) [best, least] = [p, d];
    }
    return best;
  }
}

/** How near two corners are that are one point: a hundred thousandth of how large it is, whatever that is measured in. */
function sizeOf(positions: Float32Array): number {
  let most = 0;
  for (const x of positions) most = Math.max(most, Math.abs(x));
  return Math.max(1e-7, most * 1e-5);
}
const N = new Float64Array(3);
const SUMS = new Map<number, number[]>();
