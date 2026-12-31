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
  const at = (v: number): V => [p[v * 3]!, p[v * 3 + 1]!, p[v * 3 + 2]!];
  for (let i = 0; i < indices.length; i += 3) {
    const [a, b, c] = [at(indices[i]!), at(indices[i + 1]!), at(indices[i + 2]!)];
    const [e, f] = [less(b, a), less(c, a)];
    const face = cross(e, f);
    const reach = 2 * most + Math.max(Math.hypot(...e), Math.hypot(...f));
    for (let v = 0; v < free.length; v += 1) {
      const from = at(v);
      const s = less(from, a);
      if (Math.abs(s[0]) > reach || Math.abs(s[1]) > reach || Math.abs(s[2]) > reach) continue;
      const way: V = [out[v * 3]!, out[v * 3 + 1]!, out[v * 3 + 2]!];
      const towards = dot(way, face);
      /* Only what looks back at it: its own side is no obstacle. */
      if (towards > -1e-12) continue;
      const far = -dot(s, face) / towards;
      if (far < 1e-5 || far > 2 * most) continue;
      const q = cross(s, way);
      const u = -dot(f, q) / towards;
      const w = dot(e, q) / towards;
      if (u < -0.05 || w < -0.05 || u + w > 1.05) continue;
      free[v] = Math.min(free[v]!, far);
    }
  }
  return free.map((far) => Math.max(LIES, (far - APART) / 2));
}
const less = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: V, b: V): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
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
      let by = Math.max(0, wants - is);
      /* And drawn smooth it is not past the middle either, as long as it stays off the skin. */
      if (free[v]! < Infinity) {
        const gone = [0, 1, 2].reduce(
          (sum, c) => sum + (p[v * 3 + c]! - skin[v * 3 + c]!) * out[v * 3 + c]!,
          0,
        );
        by = Math.min(by, Math.max(free[v]! - gone, LIES - is));
      }
      if (by !== 0) for (let c = 0; c < 3; c += 1) p[v * 3 + c]! += out[v * 3 + c]! * by;
      const own = side[v] ?? 0;
      if (own !== 0 && (p[v * 3]! - middle) * own < APART / 2)
        p[v * 3] = middle + (own * APART) / 2;
    }
  }
  facing(sheet);
}
