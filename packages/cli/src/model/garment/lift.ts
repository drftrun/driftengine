/** A part of the skin lifted off it into a piece of cloth. */
import { besides, cutBy, rimsOf } from './cut.ts';
import type { Sheet } from './cut.ts';
import { facing } from './sew.ts';

export type V = readonly [number, number, number];

/** The largest piece of what was cut out: an ear that is as low as a collar is no part of a shirt. */
export function biggest(sheet: Sheet): Sheet {
  const up = sheet.held.map((_, v) => v);
  const root = (v: number): number => {
    while (up[v] !== v) v = up[v] = up[up[v]!]!;
    return v;
  };
  for (let i = 0; i < sheet.indices.length; i += 3)
    for (const k of [1, 2]) up[root(sheet.indices[i + k]!)] = root(sheet.indices[i]!);
  const many = new Map<number, number>();
  for (let i = 0; i < sheet.indices.length; i += 3)
    many.set(root(sheet.indices[i]!), (many.get(root(sheet.indices[i]!)) ?? 0) + 1);
  const [most] = [...many].sort((a, b) => b[1] - a[1]);
  const field = sheet.held.map((_, v) => (root(v) === most?.[0] ? 1 : -1));
  const kept: Sheet = { ...sheet, indices: [] };
  for (let i = 0; i < sheet.indices.length; i += 3)
    if (field[sheet.indices[i]!]! > 0)
      kept.indices.push(sheet.indices[i]!, sheet.indices[i + 1]!, sheet.indices[i + 2]!);
  return cutBy(kept, field);
}

/** Nearer to the skin than this no cloth is laid, and so much of what is between two parts of a body stays free, in metres. */
const LIES = 0.0022;
const APART = 0.001;

/**
 * How far each corner may go out before it meets the cloth that comes the other way, in metres: half of what is free before it.
 *
 * Between two legs there is less than twice the room of a wide pair of trousers, and an arm lies as near to a side. Lifted by all of its room, the cloth of each went through that of the other, and what is seen there is the
 * wrong side of it: a light spot at the fork, with a dark one over it.
 */
function freeBefore(
  { positions: p, indices }: Sheet,
  out: ArrayLike<number>,
  most: number,
): Float64Array {
  const free = new Float64Array(p.length / 3).fill(Infinity);
  const cell = Math.max(0.01, 2 * most);
  const cells = new Map<string, number[]>();
  const planes = new Float64Array(indices.length * 3);
  for (let i = 0; i < indices.length; i += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => indices[i + k]! * 3) as [number, number, number];
    const low: number[] = [];
    const high: number[] = [];
    for (let k = 0; k < 3; k += 1) {
      planes[i * 3 + k] = p[b + k]! - p[a + k]!;
      planes[i * 3 + 3 + k] = p[c + k]! - p[a + k]!;
      const [l, h] = [
        Math.min(p[a + k]!, p[b + k]!, p[c + k]!),
        Math.max(p[a + k]!, p[b + k]!, p[c + k]!),
      ];
      /* A little over its edge is on it. */
      low.push(Math.floor((l - (h - l) * 0.06) / cell));
      high.push(Math.floor((h + (h - l) * 0.06) / cell));
    }
    const [e, f] = [0, 3].map((o) => [0, 1, 2].map((k) => planes[i * 3 + o + k]!)) as unknown as [
      V,
      V,
    ];
    cross(e, f).forEach((x, k) => (planes[i * 3 + 6 + k] = x));
    for (let x = low[0]!; x <= high[0]!; x += 1)
      for (let y = low[1]!; y <= high[1]!; y += 1)
        for (let z = low[2]!; z <= high[2]!; z += 1) {
          const key = `${x},${y},${z}`;
          const own = cells.get(key);
          if (own === undefined) cells.set(key, [i]);
          else own.push(i);
        }
  }
  for (let v = 0; v < free.length; v += 1) {
    const from = [0, 1, 2].map((c) => p[v * 3 + c]!) as unknown as V;
    const way = [0, 1, 2].map((c) => out[v * 3 + c]!) as unknown as V;
    const [low, high] = [Math.min, Math.max].map((pick) =>
      from.map((x, c) => Math.floor(pick(x, x + way[c]! * 2 * most) / cell)),
    ) as [number[], number[]];
    for (let x = low[0]!; x <= high[0]!; x += 1)
      for (let y = low[1]!; y <= high[1]!; y += 1)
        for (let z = low[2]!; z <= high[2]!; z += 1)
          for (const i of cells.get(`${x},${y},${z}`) ?? []) {
            const far = met(planes, i * 3, p, indices[i]! * 3, from, way);
            if (far >= 1e-5 && far <= 2 * most) free[v] = Math.min(free[v]!, far);
          }
  }
  return free.map((far) => Math.max(LIES, (far - APART) / 2));
}
/** How far it is from a place, one way, to a triangle that looks back at it, or -1: its own side is no obstacle. The two sides of it and which way it looks are nine numbers from `o` on. */
function met(
  planes: Float64Array,
  o: number,
  p: ArrayLike<number>,
  a: number,
  from: V,
  way: V,
): number {
  const [nx, ny, nz] = [planes[o + 6]!, planes[o + 7]!, planes[o + 8]!];
  const towards = way[0] * nx + way[1] * ny + way[2] * nz;
  if (towards > -1e-12) return -1;
  const [sx, sy, sz] = [from[0] - p[a]!, from[1] - p[a + 1]!, from[2] - p[a + 2]!];
  const far = -(sx * nx + sy * ny + sz * nz) / towards;
  if (far < 0) return -1;
  const [qx, qy, qz] = [
    sy * way[2] - sz * way[1],
    sz * way[0] - sx * way[2],
    sx * way[1] - sy * way[0],
  ];
  const u = -(planes[o + 3]! * qx + planes[o + 4]! * qy + planes[o + 5]! * qz) / towards;
  const w = (planes[o]! * qx + planes[o + 1]! * qy + planes[o + 2]! * qz) / towards;
  return u < -0.05 || w < -0.05 || u + w > 1.05 ? -1 : far;
}
const cross = (a: V, b: V): V => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];

/**
 * Off the skin by its room, and drawn smooth, never nearer than some of that.
 *
 * `side` is for what has two legs: which side of `middle` each corner is held to, 1 or -1, and nought for one that is of both. Heavy thighs are in each other as they are built, and there is no room between them to share.
 */
export function lifted(
  sheet: Sheet,
  far: (x: number, y: number, z: number) => number,
  least: ArrayLike<number>,
  roomAt: (v: number) => number,
  keepsTo: (x: number, y: number, z: number) => V | null,
  { side, middle }: { readonly side: ArrayLike<number>; readonly middle: number } = {
    side: [],
    middle: 0,
  },
): void {
  const near = besides(sheet);
  const rim = new Set(rimsOf(sheet).flat());
  const { positions: p, normals: n } = sheet;
  /* Out for each corner, and for an edge without what would take it off its line. */
  const out = n.slice();
  const keeps = new Map<number, V>();
  for (const v of rim) {
    const way = keepsTo(p[v * 3]!, p[v * 3 + 1]!, p[v * 3 + 2]!);
    if (way === null) continue;
    keeps.set(v, way);
    const along = way.reduce((sum, c, k) => sum + c * n[v * 3 + k]!, 0);
    const flat = way.map((c, k) => n[v * 3 + k]! - c * along);
    const l = Math.hypot(...flat);
    if (l > 0.2) for (let k = 0; k < 3; k += 1) out[v * 3 + k] = flat[k]! / l;
  }
  const skin = p.slice();
  const rooms = Float64Array.from(sheet.held, (_, v) => roomAt(v));
  const free = freeBefore(
    sheet,
    out,
    rooms.reduce((a, b) => Math.max(a, b), 0),
  );
  for (let v = 0; v < sheet.held.length; v += 1)
    for (let c = 0; c < 3; c += 1) p[v * 3 + c]! += out[v * 3 + c]! * Math.min(rooms[v]!, free[v]!);
  const rounds = 10;
  for (let round = 0; round < rounds; round += 1) {
    const was = p.slice();
    for (let v = 0; v < sheet.held.length; v += 1) {
      /* An edge is drawn along itself, or it shrinks into the garment. */
      const own = rim.has(v) ? near[v]!.filter((w) => rim.has(w)) : near[v]!;
      if (own.length === 0) continue;
      for (let c = 0; c < 3; c += 1) {
        const mean = own.reduce((sum, w) => sum + was[w * 3 + c]!, 0) / own.length;
        p[v * 3 + c] = was[v * 3 + c]! * 0.45 + mean * 0.55;
      }
      const way = keeps.get(v);
      if (way === undefined) continue;
      const off = way.reduce((sum, c, k) => sum + c * (p[v * 3 + k]! - was[v * 3 + k]!), 0);
      for (let c = 0; c < 3; c += 1) p[v * 3 + c]! -= way[c]! * off;
    }
    for (let v = 0; v < sheet.held.length; v += 1) {
      const is = far(p[v * 3]!, p[v * 3 + 1]!, p[v * 3 + 2]!);
      const wants = Math.min(least[v]!, free[v]!);
      /* How far it is out already, from the skin it was cut from. */
      const gone = [0, 1, 2].reduce(
        (sum, c) => sum + (p[v * 3 + c]! - skin[v * 3 + c]!) * out[v * 3 + c]!,
        0,
      );
      /*
       * Never farther out than there is room for. On somebody broad the inside of an arm is in their ribs as they were built: out of those by the way that arm faces is farther in, and ten rounds of
       * it had the cloth in the middle of their chest, from where it stood out in spikes as soon as the arm was lifted.
       */
      let by = Math.max(0, Math.min(wants - is, Math.max(rooms[v]!, wants) - gone));
      /* And drawn smooth it is not past the middle either, as long as it stays off the skin. */
      if (free[v]! < Infinity) by = Math.min(by, Math.max(free[v]! - gone, LIES - is));
      if (by !== 0) for (let c = 0; c < 3; c += 1) p[v * 3 + c]! += out[v * 3 + c]! * by;
      const own = side[v] ?? 0;
      if (own !== 0 && (p[v * 3]! - middle) * own < APART / 2)
        p[v * 3] = middle + (own * APART) / 2;
    }
  }
  facing(sheet);
}
