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

/** Off the skin by its room, and drawn smooth, never nearer than some of that. */
export function lifted(
  sheet: Sheet,
  far: (x: number, y: number, z: number) => number,
  least: ArrayLike<number>,
  roomAt: (v: number) => number,
  keepsTo: (x: number, y: number, z: number) => V | null,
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
  for (let v = 0; v < sheet.held.length; v += 1)
    for (let c = 0; c < 3; c += 1) p[v * 3 + c]! += out[v * 3 + c]! * roomAt(v);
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
      if (is < least[v]!)
        for (let c = 0; c < 3; c += 1) p[v * 3 + c]! += out[v * 3 + c]! * (least[v]! - is);
    }
  }
  facing(sheet);
}
