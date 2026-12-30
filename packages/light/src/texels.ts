/**
 * What every texel of the pages is a texel of: up to four places on the surface under it, where they are and how they face; which
 * texels are beside each other on the same chart; and where a chart's edge is another chart's edge too.
 */
import { byPlace } from './charts.ts';
import type { Layout } from './layout.ts';
import type { Box } from './packing.ts';
import { PLACE } from './traceData.ts';

/** A mesh as it lies in the world, once for each time it is placed. */
export interface Placed {
  /** Which of the level's meshes it is, and which of its copies. */
  readonly mesh: number;
  readonly copy: number;
  /** World places and facings by the laid out mesh's vertices. */
  readonly positions: Float32Array;
  readonly normals: Float32Array;
  readonly indices: Uint32Array;
  readonly isTwoSided: boolean;
}

export interface Texels {
  readonly pages: readonly Box[];
  /** By texel: which page, and which texel of it. In the order of the pages, and on each from the top. */
  readonly page: Uint8Array;
  readonly at: Uint32Array;
  /** Which chart, by a number that no two charts have, and which placed mesh. */
  readonly chart: Uint32Array;
  readonly placed: Uint32Array;
  /** The first of its places; one more than there are texels. */
  readonly first: Uint32Array;
  /** `PLACE` numbers each; and for a surface with two sides, whether it is the back that is looked from. */
  readonly places: Float32Array;
  readonly isBack: Uint8Array;
  /** The texel to its right and the one under it on the same chart, or -1. */
  readonly right: Int32Array;
  readonly down: Int32Array;
  /** Where two charts have an edge in common: a page, across and down on it in texels, and the same on the other chart. */
  readonly seams: Float32Array;
  /** Texels that two pieces of surface would share. */
  readonly twice: { readonly placed: number; readonly texels: number }[];
}

/** Places a side in a texel. */
const SIDE = 2;

export function texelsOf(layout: Layout, placed: readonly Placed[]): Texels {
  const chartBase: number[] = [];
  let charts = 0;
  for (const { mesh } of placed) {
    chartBase.push(charts);
    charts += layout.meshes[mesh]!.charts.length;
  }
  const out = {
    page: [] as Uint8Array[],
    at: [] as Uint32Array[],
    chart: [] as Uint32Array[],
    placed: [] as Uint32Array[],
    count: [] as Uint32Array[],
    places: [] as Float32Array[],
    isBack: [] as Uint8Array[],
    right: [] as Int32Array[],
    down: [] as Int32Array[],
  };
  const twice = new Map<number, number>();
  let texels = 0;
  layout.pages.forEach(({ width, height }, page) => {
    /* By place on the page: which of the triangles listed below lies there, one more than its number. */
    const owner = new Uint32Array(width * SIDE * height * SIDE);
    const near = new Uint32Array(width * height);
    const nearness = new Float32Array(width * height).fill(Infinity);
    const tris: { placed: number; tri: number; chart: number; uv: Float64Array }[] = [];
    placed.forEach((one, i) => {
      const laid = layout.meshes[one.mesh]!;
      if (laid.page !== page) return;
      const [sx, sy, ox, oy] =
        laid.copies === undefined
          ? laid.region
          : (laid.copies.subarray(one.copy * 4, one.copy * 4 + 4) as unknown as number[]);
      const uvs = laid.mesh.lightmapUvs!;
      laid.charts.forEach(({ triangles }, c) => {
        for (const tri of triangles) {
          const uv = new Float64Array(6);
          for (let k = 0; k < 3; k++) {
            const v = one.indices[tri * 3 + k]!;
            uv[k * 2] = (uvs[v * 2]! * sx! + ox!) * width;
            uv[k * 2 + 1] = (uvs[v * 2 + 1]! * sy! + oy!) * height;
          }
          tris.push({ placed: i, tri, chart: chartBase[i]! + c, uv });
        }
      });
    });
    const area = (uv: Float64Array): number =>
      (uv[2]! - uv[0]!) * (uv[5]! - uv[1]!) - (uv[3]! - uv[1]!) * (uv[4]! - uv[0]!);
    const w = new Float64Array(3);
    /** How much of each corner is at a place, into `w`. */
    const weigh = (uv: Float64Array, whole: number, x: number, y: number): void => {
      w[1] = ((x - uv[0]!) * (uv[5]! - uv[1]!) - (y - uv[1]!) * (uv[4]! - uv[0]!)) / whole;
      w[2] = ((uv[2]! - uv[0]!) * (y - uv[1]!) - (uv[3]! - uv[1]!) * (x - uv[0]!)) / whole;
      w[0] = 1 - w[1]! - w[2]!;
    };
    tris.forEach(({ uv, placed: i, chart }, t) => {
      const whole = area(uv);
      const x0 = Math.max(0, Math.floor(Math.min(uv[0]!, uv[2]!, uv[4]!) * SIDE - 0.5));
      const x1 = Math.min(width * SIDE - 1, Math.ceil(Math.max(uv[0]!, uv[2]!, uv[4]!) * SIDE));
      const y0 = Math.max(0, Math.floor(Math.min(uv[1]!, uv[3]!, uv[5]!) * SIDE - 0.5));
      const y1 = Math.min(height * SIDE - 1, Math.ceil(Math.max(uv[1]!, uv[3]!, uv[5]!) * SIDE));
      if (Math.abs(whole) > 1e-12)
        for (let y = y0; y <= y1; y++)
          for (let x = x0; x <= x1; x++) {
            weigh(uv, whole, (x + 0.5) / SIDE, (y + 0.5) / SIDE);
            const least = Math.min(w[0]!, w[1]!, w[2]!);
            if (least < -1e-9) continue;
            const at = y * width * SIDE + x;
            const had = owner[at]!;
            if (had === 0) {
              owner[at] = t + 1;
              continue;
            }
            const other = tris[had - 1]!;
            /* On an edge both have, it is the first one's. */
            if (least < 1e-3 || layout.meshes[placed[i]!.mesh]!.isShared) continue;
            weigh(other.uv, area(other.uv), (x + 0.5) / SIDE, (y + 0.5) / SIDE);
            if (
              Math.min(w[0]!, w[1]!, w[2]!) >= 1e-3 &&
              (other.chart !== chart || other.placed === i)
            )
              twice.set(i, (twice.get(i) ?? 0) + 1);
          }
      /* Texels it only touches: the nearest triangle there is has them. */
      for (let y = Math.floor(y0 / SIDE); y <= Math.floor(y1 / SIDE); y++)
        for (let x = Math.floor(x0 / SIDE); x <= Math.floor(x1 / SIDE); x++) {
          const far = nearest(uv, x + 0.5, y + 0.5, w);
          const at = y * width + x;
          if (far > 0.75 || far >= nearness[at]!) continue;
          nearness[at] = far;
          near[at] = t + 1;
        }
    });
    let count = 0;
    let most = 0;
    const has = (x: number, y: number): boolean => {
      if (near[y * width + x]! > 0) return true;
      for (let k = 0; k < SIDE * SIDE; k++)
        if (owner[(y * SIDE + Math.floor(k / SIDE)) * width * SIDE + x * SIDE + (k % SIDE)]! > 0)
          return true;
      return false;
    };
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) if (has(x, y)) count += 1;
    const at = new Uint32Array(count);
    const chart = new Uint32Array(count);
    const mine = new Uint32Array(count);
    const counts = new Uint32Array(count);
    const places = new Growing(count * 4 * PLACE);
    const backs = new Growing(count * 4);
    const known = new Int32Array(width * height).fill(-1);
    const put = (t: number): void => {
      const { placed: i, tri } = tris[t]!;
      const { positions: p, normals: n, indices, isTwoSided } = placed[i]!;
      const a = indices[tri * 3]! * 3;
      const b = indices[tri * 3 + 1]! * 3;
      const c = indices[tri * 3 + 2]! * 3;
      const wa = w[0]!;
      const wb = w[1]!;
      const wc = w[2]!;
      const x = p[a]! * wa + p[b]! * wb + p[c]! * wc;
      const y = p[a + 1]! * wa + p[b + 1]! * wb + p[c + 1]! * wc;
      const z = p[a + 2]! * wa + p[b + 2]! * wb + p[c + 2]! * wc;
      const ex = p[b]! - p[a]!;
      const ey = p[b + 1]! - p[a + 1]!;
      const ez = p[b + 2]! - p[a + 2]!;
      const fx = p[c]! - p[a]!;
      const fy = p[c + 1]! - p[a + 1]!;
      const fz = p[c + 2]! - p[a + 2]!;
      let gx = ey * fz - ez * fy;
      let gy = ez * fx - ex * fz;
      let gz = ex * fy - ey * fx;
      let nx = n[a]! * wa + n[b]! * wb + n[c]! * wc;
      let ny = n[a + 1]! * wa + n[b + 1]! * wb + n[c + 1]! * wc;
      let nz = n[a + 2]! * wa + n[b + 2]! * wb + n[c + 2]! * wc;
      const g = Math.sqrt(gx * gx + gy * gy + gz * gz) || 1;
      gx /= g;
      gy /= g;
      gz /= g;
      const long = Math.sqrt(nx * nx + ny * ny + nz * nz);
      if (long > 1e-12) {
        nx /= long;
        ny /= long;
        nz /= long;
      } else {
        nx = gx;
        ny = gy;
        nz = gz;
      }
      if (nx * gx + ny * gy + nz * gz < 0) {
        gx = -gx;
        gy = -gy;
        gz = -gz;
      }
      places.nine(x, y, z, nx, ny, nz, gx, gy, gz);
      backs.push(0);
      if (!isTwoSided) return;
      places.nine(x, y, z, -nx, -ny, -nz, -gx, -gy, -gz);
      backs.push(1);
    };
    let to = 0;
    for (let y = 0; y < height; y++)
      for (let x = 0; x < width; x++) {
        if (!has(x, y)) continue;
        const before = backs.length;
        let own = 0;
        for (let k = 0; k < SIDE * SIDE; k++) {
          const sx = x * SIDE + (k % SIDE);
          const sy = y * SIDE + Math.floor(k / SIDE);
          const t = owner[sy * width * SIDE + sx]!;
          if (t === 0) continue;
          /* A texel is one chart's, the one it saw first. */
          if (own > 0 && tris[own - 1]!.chart !== tris[t - 1]!.chart) continue;
          own = own || t;
          weigh(tris[t - 1]!.uv, area(tris[t - 1]!.uv), (sx + 0.5) / SIDE, (sy + 0.5) / SIDE);
          put(t - 1);
        }
        if (own === 0) {
          own = near[y * width + x]!;
          nearest(tris[own - 1]!.uv, x + 0.5, y + 0.5, w);
          put(own - 1);
        }
        at[to] = y * width + x;
        chart[to] = tris[own - 1]!.chart;
        mine[to] = tris[own - 1]!.placed;
        counts[to] = backs.length - before;
        most = Math.max(most, counts[to]!);
        known[y * width + x] = to;
        to += 1;
      }
    const beside = (step: number): Int32Array =>
      Int32Array.from(at, (one, i) => {
        if (step === 1 && one % width === width - 1) return -1;
        const other = known[one + step] ?? -1;
        return other >= 0 && chart[other] === chart[i] ? texels + other : -1;
      });
    out.right.push(beside(1));
    out.down.push(beside(width));
    out.page.push(new Uint8Array(count).fill(page));
    out.at.push(at);
    out.chart.push(chart);
    out.placed.push(mine);
    out.count.push(counts);
    out.places.push(places.taken());
    out.isBack.push(Uint8Array.from(backs.taken()));
    texels += count;
  });
  const first = new Uint32Array(texels + 1);
  let sum = 0;
  let i = 0;
  for (const list of out.count)
    for (const n of list) {
      first[i++] = sum;
      sum += n;
    }
  first[texels] = sum;
  return {
    pages: layout.pages,
    page: joined(Uint8Array, out.page),
    at: joined(Uint32Array, out.at),
    chart: joined(Uint32Array, out.chart),
    placed: joined(Uint32Array, out.placed),
    first,
    places: joined(Float32Array, out.places),
    isBack: joined(Uint8Array, out.isBack),
    right: joined(Int32Array, out.right),
    down: joined(Int32Array, out.down),
    seams: seamsOf(layout, placed),
    twice: [...twice].map(([one, n]) => ({ placed: one, texels: Math.ceil(n / (SIDE * SIDE)) })),
  };
}

/** Numbers one after another, as many as come: a plain list of them takes twice the room and does not hold what a large level has. */
class Growing {
  length = 0;
  private list: Float32Array;
  constructor(room: number) {
    this.list = new Float32Array(Math.max(16, room));
  }
  private room(more: number): void {
    if (this.length + more <= this.list.length) return;
    const larger = new Float32Array(this.list.length * 2);
    larger.set(this.list);
    this.list = larger;
  }
  push(x: number): void {
    this.room(1);
    this.list[this.length++] = x;
  }
  nine(
    a: number,
    b: number,
    c: number,
    d: number,
    e: number,
    f: number,
    g: number,
    h: number,
    i: number,
  ): void {
    this.room(9);
    const { list, length: at } = this;
    list[at] = a;
    list[at + 1] = b;
    list[at + 2] = c;
    list[at + 3] = d;
    list[at + 4] = e;
    list[at + 5] = f;
    list[at + 6] = g;
    list[at + 7] = h;
    list[at + 8] = i;
    this.length += 9;
  }
  taken(): Float32Array {
    return this.list.slice(0, this.length);
  }
}

type Numbers = Uint8Array | Uint32Array | Int32Array | Float32Array;
function joined<T extends Numbers>(kind: new (length: number) => T, lists: readonly T[]): T {
  const out = new kind(lists.reduce((sum, list) => sum + list.length, 0));
  let at = 0;
  for (const list of lists) {
    out.set(list, at);
    at += list.length;
  }
  return out;
}

/** How far the nearest place of a triangle is, and how much of each corner is there. */
function nearest(uv: Float64Array, x: number, y: number, w: Float64Array): number {
  let best = Infinity;
  const whole = (uv[2]! - uv[0]!) * (uv[5]! - uv[1]!) - (uv[3]! - uv[1]!) * (uv[4]! - uv[0]!);
  if (Math.abs(whole) > 1e-12) {
    const b = ((x - uv[0]!) * (uv[5]! - uv[1]!) - (y - uv[1]!) * (uv[4]! - uv[0]!)) / whole;
    const c = ((uv[2]! - uv[0]!) * (y - uv[1]!) - (uv[3]! - uv[1]!) * (x - uv[0]!)) / whole;
    if (b >= 0 && c >= 0 && b + c <= 1) {
      w[0] = 1 - b - c;
      w[1] = b;
      w[2] = c;
      return 0;
    }
  }
  for (let k = 0; k < 3; k++) {
    const j = (k + 1) % 3;
    const dx = uv[j * 2]! - uv[k * 2]!;
    const dy = uv[j * 2 + 1]! - uv[k * 2 + 1]!;
    const long = dx * dx + dy * dy;
    const t =
      long > 0
        ? Math.min(1, Math.max(0, ((x - uv[k * 2]!) * dx + (y - uv[k * 2 + 1]!) * dy) / long))
        : 0;
    const far = Math.hypot(uv[k * 2]! + dx * t - x, uv[k * 2 + 1]! + dy * t - y);
    if (far >= best) continue;
    best = far;
    w.fill(0);
    w[k] = 1 - t;
    w[j] = t;
  }
  return best;
}

/** The cosine two pieces may turn by at an edge and still be one surface to the light: 25 degrees. */
const SMOOTH = 0.906;

function seamsOf(layout: Layout, placed: readonly Placed[]): Float32Array {
  let total = 0;
  for (const { positions } of placed) total += positions.length;
  const all = new Float32Array(total);
  const base: number[] = [];
  let at = 0;
  for (const { positions } of placed) {
    base.push(at / 3);
    all.set(positions, at);
    at += positions.length;
  }
  const same = byPlace(all);
  const count = same.length;
  interface Side {
    readonly page: number;
    readonly chart: string;
    readonly uv: readonly number[];
    readonly normals: readonly number[];
  }
  const waiting = new Map<number, Side>();
  const out: number[] = [];
  placed.forEach((one, i) => {
    const laid = layout.meshes[one.mesh]!;
    if (laid.isShared) return;
    const { width, height } = layout.pages[laid.page]!;
    const [sx, sy, ox, oy] =
      laid.copies === undefined
        ? laid.region
        : (laid.copies.subarray(one.copy * 4, one.copy * 4 + 4) as unknown as number[]);
    const uvs = laid.mesh.lightmapUvs!;
    laid.charts.forEach(({ triangles }, c) => {
      for (const t of triangles)
        for (let k = 0; k < 3; k++) {
          const va = one.indices[t * 3 + k]!;
          const vb = one.indices[t * 3 + ((k + 1) % 3)]!;
          const a = same[base[i]! + va]!;
          const b = same[base[i]! + vb]!;
          if (a === b) continue;
          const isTurned = a > b;
          const ends = isTurned ? [vb, va] : [va, vb];
          const side: Side = {
            page: laid.page,
            chart: `${i},${c}`,
            uv: ends.flatMap((v) => [
              (uvs[v * 2]! * sx! + ox!) * width,
              (uvs[v * 2 + 1]! * sy! + oy!) * height,
            ]),
            normals: ends.flatMap((v) => [...one.normals.subarray(v * 3, v * 3 + 3)]),
          };
          const key = Math.min(a, b) * count + Math.max(a, b);
          const other = waiting.get(key);
          if (other === undefined) {
            waiting.set(key, side);
            continue;
          }
          waiting.delete(key);
          if (
            other.chart === side.chart &&
            other.uv.every((x, j) => Math.abs(x - side.uv[j]!) < 1e-3)
          )
            continue;
          const agree = [0, 3].every(
            (j) =>
              [0, 1, 2].reduce((sum, d) => sum + side.normals[j + d]! * other.normals[j + d]!, 0) >
              SMOOTH,
          );
          if (!agree) continue;
          const long = Math.max(
            Math.hypot(side.uv[2]! - side.uv[0]!, side.uv[3]! - side.uv[1]!),
            Math.hypot(other.uv[2]! - other.uv[0]!, other.uv[3]! - other.uv[1]!),
          );
          const steps = Math.max(1, Math.ceil(long * 2));
          for (let s = 0; s <= steps; s++) {
            const f = s / steps;
            const on = ({ page, uv }: Side): number[] => [
              page,
              uv[0]! * (1 - f) + uv[2]! * f,
              uv[1]! * (1 - f) + uv[3]! * f,
            ];
            out.push(...on(side), ...on(other));
          }
        }
    });
  });
  return Float32Array.from(out);
}
