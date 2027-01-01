/**
 * A mesh laid out flat for light to be written on: cut into charts, each a stretch of surface that can be pressed onto a plane
 * without folding over or shrinking much.
 *
 * Grown triangle by triangle from the largest, as long as the next one faces near enough the way the chart does, then looked at
 * from there. A chart that would come to lie on itself, a winding stair, is cut where it does. What it gives up is evenness: a
 * surface that leans by `BEND` against its chart is drawn a quarter narrower than it is, where an unwrapper that solves for it
 * would spread that out. For light, which changes slowly, a chart that is never torn is worth more.
 */
import { takeVertices } from '@driftengine/assets';
import type { MeshData } from '@driftengine/drft';

/** A stretch of a mesh's surface pressed onto a plane: one piece of what is laid out on a page. */
export interface Chart {
  /** Which triangles of the mesh it has. */
  readonly triangles: Uint32Array;
  /** How far it goes across and down, in metres. */
  readonly width: number;
  readonly height: number;
}

/** A mesh cut into charts, each flat and in metres from its own corner. */
export interface Unfolded {
  /** The mesh with a vertex of its own for every chart that needs one. `lightmapUvs` are metres from its chart's corner. */
  readonly mesh: MeshData;
  readonly charts: readonly Chart[];
  /** Whether charts may lie on each other: one chart, which is all of the mesh. */
  readonly isShared: boolean;
}

/** The most a triangle may lean against its chart: the cosine of 41 degrees. */
const BEND = 0.755;
/** And where a small chart joins a larger one, which leaves fewer of them: 46 degrees. */
const BEND_JOINED = 0.695;
/** An edge its two sides meet at more sharply than this, 45 degrees, parts two charts. */
const SHARP = 0.707;
/** Steps a chart is looked at in to see whether it lies on itself. */
const GRID = 96;

/** Cut a mesh into charts. */
export function unfold(mesh: MeshData): Unfolded {
  const { positions: p, indices } = mesh;
  const count = indices.length / 3;
  const same = byPlace(p);
  const beside = neighbours(indices, same);
  const normal = new Float64Array(count * 3);
  const area = new Float64Array(count);
  for (let t = 0; t < count; t++) {
    const [a, b, c] = corners(indices, t);
    const e = [0, 1, 2].map((k) => p[b * 3 + k]! - p[a * 3 + k]!) as [number, number, number];
    const f = [0, 1, 2].map((k) => p[c * 3 + k]! - p[a * 3 + k]!) as [number, number, number];
    const n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]];
    const long = Math.hypot(...n);
    /* A sliver ten million times as long as it is wide is a rounding error and no surface. */
    const edge = Math.max(e[0] ** 2 + e[1] ** 2 + e[2] ** 2, f[0] ** 2 + f[1] ** 2 + f[2] ** 2);
    area[t] = long > edge * 1e-7 ? long / 2 : 0;
    for (let k = 0; k < 3; k++) normal[t * 3 + k] = long > 0 ? n[k]! / long : 0;
  }
  const chartOf = new Int32Array(count).fill(-1);
  const lists: number[][] = [];
  /* A triangle with no area is on no texel, so it is in no chart. */
  const order = Array.from({ length: count }, (_, t) => t)
    .filter((t) => area[t]! > 0)
    .sort((x, y) => area[y]! - area[x]! || x - y);
  /* What a chart lets go of begins one of its own on the next time round. */
  for (let left = order; left.length > 0; left = left.filter((t) => chartOf[t] === -1))
    for (const seed of left) {
      if (chartOf[seed] !== -1) continue;
      const own = lists.length;
      const list = [seed];
      chartOf[seed] = own;
      const way = [0, 1, 2].map((k) => normal[seed * 3 + k]! * area[seed]!);
      const leans = (t: number): boolean => {
        const long = Math.hypot(...way) || 1;
        return (
          (normal[t * 3]! * way[0]! + normal[t * 3 + 1]! * way[1]! + normal[t * 3 + 2]! * way[2]!) /
            long >=
          BEND
        );
      };
      for (let i = 0; i < list.length; i++) {
        for (let k = 0; k < 3; k++) {
          const t = beside[list[i]! * 3 + k]!;
          if (t < 0 || area[t] === 0 || chartOf[t] !== -1 || !leans(t)) continue;
          chartOf[t] = own;
          list.push(t);
          for (let c = 0; c < 3; c++) way[c] = way[c]! + normal[t * 3 + c]! * area[t]!;
        }
      }
      /* What was taken in early may lean too far against where the chart ended up facing. It starts over by itself. */
      let kept = list;
      for (let before = 0; before !== kept.length;) {
        before = kept.length;
        way.fill(0);
        for (const t of kept)
          for (let c = 0; c < 3; c++) way[c] = way[c]! + normal[t * 3 + c]! * area[t]!;
        kept = kept.filter(leans);
      }
      if (kept.length === 0) kept = [seed];
      for (const t of list) chartOf[t] = -1;
      for (const t of kept) chartOf[t] = own;
      lists.push(kept);
    }

  const joined = join(lists, chartOf, beside, normal, area);
  const from: number[] = [];
  const flat: number[] = [];
  const out = new Uint32Array(indices.length);
  const charts: Chart[] = [];
  const waiting = [...joined];
  for (let i = 0; i < waiting.length; i++) {
    const list = waiting[i]!;
    const laid = lay(list, p, indices, normal, area);
    const rest = folded(list, laid, indices, same, beside);
    if (rest.length > 0) {
      const gone = new Set(rest);
      waiting[i] = list.filter((t) => !gone.has(t));
      waiting.push(...together(rest, beside));
      i -= 1;
      continue;
    }
    const mine = new Map<number, number>();
    for (const t of list)
      for (let k = 0; k < 3; k++) {
        const v = indices[t * 3 + k]!;
        let to = mine.get(v);
        if (to === undefined) {
          to = from.length;
          mine.set(v, to);
          from.push(v);
          flat.push(...laid.at(v));
        }
        out[t * 3 + k] = to;
      }
    charts.push({ triangles: Uint32Array.from(list), width: laid.width, height: laid.height });
  }
  for (let t = 0; t < count; t++) {
    if (area[t]! > 0) continue;
    for (let k = 0; k < 3; k++) {
      out[t * 3 + k] = from.length;
      from.push(indices[t * 3 + k]!);
      flat.push(0, 0);
    }
  }
  return {
    mesh: {
      ...takeVertices(mesh, Uint32Array.from(from), out),
      lightmapUvs: Float32Array.from(flat),
    },
    charts,
    isShared: false,
  };
}

/**
 * The charts of a mesh whose maker laid it out: every stretch of triangles that share corners is one, where it lies in metres.
 * With `isShared`, all of it is one and may lie on itself.
 */
export function unfolded(mesh: MeshData, isShared: boolean): Unfolded {
  const { indices, lightmapUvs } = mesh;
  if (lightmapUvs === undefined) throw new Error('unfolded: the mesh has no lightmapUvs to go by');
  const count = indices.length / 3;
  const lists = isShared
    ? [Array.from({ length: count }, (_, t) => t)]
    : byCorner(indices, mesh.positions.length / 3);
  const flat = new Float32Array(lightmapUvs);
  const charts = lists.map((list): Chart => {
    const vertices = new Set(list.flatMap((t) => corners(indices, t)));
    const least = [Infinity, Infinity];
    const most = [-Infinity, -Infinity];
    for (const v of vertices)
      for (const c of [0, 1]) {
        least[c] = Math.min(least[c]!, lightmapUvs[v * 2 + c]!);
        most[c] = Math.max(most[c]!, lightmapUvs[v * 2 + c]!);
      }
    for (const v of vertices)
      for (const c of [0, 1]) flat[v * 2 + c] = lightmapUvs[v * 2 + c]! - least[c]!;
    return {
      triangles: Uint32Array.from(list),
      width: most[0]! - least[0]!,
      height: most[1]! - least[1]!,
    };
  });
  return { mesh: { ...mesh, lightmapUvs: flat }, charts, isShared };
}

/** The slivers that are left between round charts, each given to the neighbour it has most edges with and fits. */
function join(
  lists: number[][],
  chartOf: Int32Array,
  beside: Int32Array,
  normal: Float64Array,
  area: Float64Array,
): number[][] {
  const sum = (list: readonly number[]): [number, number, number] => {
    const way: [number, number, number] = [0, 0, 0];
    for (const t of list)
      for (let c = 0; c < 3; c++) way[c] = way[c]! + normal[t * 3 + c]! * area[t]!;
    return way;
  };
  const ways = lists.map(sum);
  const fits = (list: readonly number[], [x, y, z]: readonly [number, number, number]): boolean => {
    const least = BEND_JOINED * Math.hypot(x, y, z);
    /* Two that face away from each other face nowhere together, and nothing leans against that. */
    if (!(least > 0)) return false;
    return list.every(
      (t) => normal[t * 3]! * x + normal[t * 3 + 1]! * y + normal[t * 3 + 2]! * z >= least,
    );
  };
  const order = lists.map((_, i) => i).sort((a, b) => lists[a]!.length - lists[b]!.length || a - b);
  for (const own of order) {
    const list = lists[own]!;
    const edges = new Map<number, number>();
    for (const t of list)
      for (let k = 0; k < 3; k++) {
        const other = beside[t * 3 + k]!;
        if (other < 0 || chartOf[other]! < 0 || chartOf[other] === own) continue;
        /* Not round a sharp edge, where light changes at once and one picture of both sides would blur it. */
        let turn = 0;
        for (let c = 0; c < 3; c++) turn += normal[t * 3 + c]! * normal[other * 3 + c]!;
        if (turn < SHARP) continue;
        edges.set(chartOf[other]!, (edges.get(chartOf[other]!) ?? 0) + 1);
      }
    for (const [into] of [...edges].sort((a, b) => b[1] - a[1] || a[0] - b[0])) {
      const [a, b] = [ways[own]!, ways[into]!];
      const both: [number, number, number] = [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
      if (!fits(list, both) || !fits(lists[into]!, both)) continue;
      for (const t of list) {
        chartOf[t] = into;
        lists[into]!.push(t);
      }
      ways[into] = both;
      lists[own] = [];
      break;
    }
  }
  return lists.filter((list) => list.length > 0);
}

const corners = (indices: Uint32Array, t: number): [number, number, number] => [
  indices[t * 3]!,
  indices[t * 3 + 1]!,
  indices[t * 3 + 2]!,
];

/** The first vertex that lies where each does. */
export function byPlace(p: Float32Array): Uint32Array {
  let reach = 0;
  for (const x of p) reach = Math.max(reach, Math.abs(x));
  const step = Math.max(reach * 1e-6, 1e-7);
  const known = new Map<string, number>();
  const out = new Uint32Array(p.length / 3);
  for (let v = 0; v < out.length; v++) {
    const key = `${Math.round(p[v * 3]! / step)},${Math.round(p[v * 3 + 1]! / step)},${Math.round(p[v * 3 + 2]! / step)}`;
    const had = known.get(key);
    if (had === undefined) known.set(key, v);
    out[v] = had ?? v;
  }
  return out;
}

/** The triangle over each of a triangle's three edges, or -1; the edge `k` goes from corner `k` to the next. */
export function neighbours(indices: Uint32Array, same: Uint32Array): Int32Array {
  const out = new Int32Array(indices.length).fill(-1);
  const waiting = new Map<number, number>();
  const many = same.length;
  for (let e = 0; e < indices.length; e++) {
    const a = same[indices[e]!]!;
    const b = same[indices[e % 3 === 2 ? e - 2 : e + 1]!]!;
    if (a === b) continue;
    /* The other one goes along it the other way; one that goes the same way is the back of a sheet and no neighbour. */
    const other = waiting.get(b * many + a);
    if (other === undefined) {
      waiting.set(a * many + b, e);
      continue;
    }
    waiting.delete(b * many + a);
    out[e] = Math.floor(other / 3);
    out[other] = Math.floor(e / 3);
  }
  return out;
}

/**
 * All triangles as the stretches that share corners. By edges would be too few: a corner has one place in a layout, so two pieces
 * that meet in nothing else are laid as one all the same, and taken apart the one would pull that corner out of the other.
 */
function byCorner(indices: Uint32Array, corners: number): number[][] {
  const root = Uint32Array.from({ length: corners }, (_, v) => v);
  const of = (v: number): number => {
    while (root[v] !== v) v = root[v] = root[root[v]!]!;
    return v;
  };
  for (let t = 0; t < indices.length; t += 3)
    for (const k of [1, 2]) root[of(indices[t + k]!)] = of(indices[t]!);
  const out = new Map<number, number[]>();
  for (let t = 0; t < indices.length; t += 3) {
    const at = of(indices[t]!);
    const list = out.get(at);
    if (list === undefined) out.set(at, [t / 3]);
    else list.push(t / 3);
  }
  return [...out.values()];
}

/** A list of triangles as the stretches that hang together. */
function together(list: readonly number[], beside: Int32Array): number[][] {
  const left = new Set(list);
  const out: number[][] = [];
  for (const seed of list) {
    if (!left.delete(seed)) continue;
    const one = [seed];
    for (let i = 0; i < one.length; i++)
      for (let k = 0; k < 3; k++) {
        const t = beside[one[i]! * 3 + k]!;
        if (t >= 0 && left.delete(t)) one.push(t);
      }
    out.push(one);
  }
  return out;
}

interface Laid {
  readonly width: number;
  readonly height: number;
  at(vertex: number): [number, number];
}

/** Press a chart onto the plane it faces, turned so that the box round it is the smallest there is. */
function lay(
  list: readonly number[],
  p: Float32Array,
  indices: Uint32Array,
  normal: Float64Array,
  area: Float64Array,
): Laid {
  const way = [0, 0, 0];
  for (const t of list)
    for (let c = 0; c < 3; c++) way[c] = way[c]! + normal[t * 3 + c]! * area[t]!;
  const long = Math.hypot(...way);
  const [nx, ny, nz] = (long > 0 ? way.map((x) => x / long) : [0, 1, 0]) as [
    number,
    number,
    number,
  ];
  const side = Math.abs(ny) < 0.9 ? [nz, 0, -nx] : [0, -nz, ny];
  const wide = Math.hypot(...side);
  const u = side.map((x) => x / wide) as [number, number, number];
  const v = [ny * u[2] - nz * u[1], nz * u[0] - nx * u[2], nx * u[1] - ny * u[0]] as [
    number,
    number,
    number,
  ];
  const points = new Map<number, [number, number]>();
  for (const t of list)
    for (const at of corners(indices, t))
      if (!points.has(at)) {
        const [x, y, z] = [p[at * 3]!, p[at * 3 + 1]!, p[at * 3 + 2]!];
        points.set(at, [x * u[0] + y * u[1] + z * u[2], x * v[0] + y * v[1] + z * v[2]]);
      }
  const hull = around([...points.values()]);
  let best = { size: Infinity, c: 1, s: 0, x: 0, y: 0, width: 0, height: 0 };
  for (let i = 0; i < Math.max(1, hull.length); i++) {
    const a = hull[i] ?? [0, 0];
    const b = hull[(i + 1) % hull.length] ?? [1, 0];
    const edge = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const c = edge > 0 ? (b[0] - a[0]) / edge : 1;
    const s = edge > 0 ? (b[1] - a[1]) / edge : 0;
    let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
    for (const [x, y] of hull) {
      x0 = Math.min(x0, x * c + y * s);
      x1 = Math.max(x1, x * c + y * s);
      y0 = Math.min(y0, y * c - x * s);
      y1 = Math.max(y1, y * c - x * s);
    }
    const size = (x1 - x0) * (y1 - y0);
    if (size < best.size * 0.9999)
      best = { size, c, s, x: x0, y: y0, width: x1 - x0, height: y1 - y0 };
  }
  const { c, s, x: x0, y: y0, width, height } = best;
  return {
    width,
    height,
    at: (vertex) => {
      const [x, y] = points.get(vertex)!;
      return [x * c + y * s - x0, y * c - x * s - y0];
    },
  };
}

/** The points round the outside of a cloud, against the clock. */
function around(points: [number, number][]): [number, number][] {
  const sorted = points.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  if (sorted.length < 3) return sorted;
  const half = (list: [number, number][]): [number, number][] => {
    const out: [number, number][] = [];
    for (const q of list) {
      while (out.length > 1) {
        const a = out[out.length - 2]!;
        const b = out[out.length - 1]!;
        if ((b[0] - a[0]) * (q[1] - a[1]) - (b[1] - a[1]) * (q[0] - a[0]) > 0) break;
        out.pop();
      }
      out.push(q);
    }
    out.pop();
    return out;
  };
  return [...half(sorted), ...half([...sorted].reverse())];
}

/** The triangles of a chart that would come to lie on others of it which are not beside them. */
function folded(
  list: readonly number[],
  laid: Laid,
  indices: Uint32Array,
  same: Uint32Array,
  beside: Int32Array,
): number[] {
  if (list.length < 3) return [];
  const step = Math.max(laid.width, laid.height) / GRID || 1;
  const held = new Map<number, number>();
  const out: number[] = [];
  const share = (a: number, b: number): boolean => {
    const mine = corners(indices, a).map((v) => same[v]!);
    return corners(indices, b).some((v) => mine.includes(same[v]!));
  };
  /* From the first outward, so that what stays hangs together. */
  const ordered = together(list, beside).flat();
  for (const t of ordered) {
    const [a, b, c] = corners(indices, t).map((v) => laid.at(v)) as [
      [number, number],
      [number, number],
      [number, number],
    ];
    const turn = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    if (Math.abs(turn) < step * step * 1e-6) continue;
    const mine: number[] = [];
    let isOver = false;
    const x1 = Math.floor(Math.max(a[0], b[0], c[0]) / step);
    const y1 = Math.floor(Math.max(a[1], b[1], c[1]) / step);
    for (let y = Math.floor(Math.min(a[1], b[1], c[1]) / step); y <= y1 && !isOver; y++)
      for (let x = Math.floor(Math.min(a[0], b[0], c[0]) / step); x <= x1; x++) {
        const px = (x + 0.5) * step;
        const py = (y + 0.5) * step;
        const e0 = ((b[0] - a[0]) * (py - a[1]) - (b[1] - a[1]) * (px - a[0])) / turn;
        const e1 = ((c[0] - b[0]) * (py - b[1]) - (c[1] - b[1]) * (px - b[0])) / turn;
        const e2 = ((a[0] - c[0]) * (py - c[1]) - (a[1] - c[1]) * (px - c[0])) / turn;
        if (e0 < 1e-3 || e1 < 1e-3 || e2 < 1e-3) continue;
        const at = y * 4096 + x;
        const other = held.get(at);
        if (other !== undefined && !share(t, other)) {
          isOver = true;
          break;
        }
        mine.push(at);
      }
    if (isOver) out.push(t);
    else for (const at of mine) held.set(at, t);
  }
  return out.length === list.length ? out.slice(1) : out;
}
