/** A skinned surface cut along a line that is told by a number for each corner: what is over nought stays, and the edge runs where it is nought and not along the triangles there were. */
import type { MeshData } from '@driftengine/drft';

/** A surface as cloth is worked out: places, which way out, who holds it and how much, triangles. All of it as long as it has corners. */
export interface Sheet {
  positions: number[];
  normals: number[];
  /** For each corner how much each joint has of it. */
  held: Map<number, number>[];
  indices: number[];
}

/** The same places once, whatever pictures and lights they were cut apart for, unless `isOnce` is false: then corner by corner and triangle by triangle as it is. */
export function sheetOf(
  { positions, normals, indices, joints, weights, joints2, weights2 }: MeshData,
  isOnce = true,
): Sheet {
  const once = new Map<string, number>();
  const out: Sheet = { positions: [], normals: [], held: [], indices: [] };
  const at = Array.from({ length: positions.length / 3 }, (_, v) => {
    const key = [0, 1, 2].map((c) => Math.round(positions[v * 3 + c]! * 2e4)).join();
    const known = isOnce ? once.get(key) : undefined;
    if (known !== undefined) {
      for (let c = 0; c < 3; c += 1) out.normals[known * 3 + c]! += normals[v * 3 + c]!;
      return known;
    }
    const mine = out.held.length;
    once.set(key, mine);
    for (let c = 0; c < 3; c += 1) {
      out.positions.push(positions[v * 3 + c]!);
      out.normals.push(normals[v * 3 + c]!);
    }
    const own = new Map<number, number>();
    for (let q = 0; q < 8; q += 1) {
      const w = (q < 4 ? weights : weights2)?.[v * 4 + (q % 4)] ?? 0;
      const j = (q < 4 ? joints : joints2)?.[v * 4 + (q % 4)] ?? 0;
      if (w > 0) own.set(j, (own.get(j) ?? 0) + w);
    }
    out.held.push(own);
    return mine;
  });
  for (let i = 0; i < indices.length; i += 3) {
    const [a, b, c] = [at[indices[i]!]!, at[indices[i + 1]!]!, at[indices[i + 2]!]!];
    if (!isOnce || (a !== b && b !== c && c !== a)) out.indices.push(a, b, c);
  }
  unitAll(out.normals);
  return out;
}

export function unitAll(v: number[] | Float32Array): void {
  for (let i = 0; i < v.length; i += 3) {
    const l = Math.hypot(v[i]!, v[i + 1]!, v[i + 2]!) || 1;
    for (let c = 0; c < 3; c += 1) v[i + c]! /= l;
  }
}

/** What of a sheet is where `field` is over nought. */
export function cutBy(sheet: Sheet, field: ArrayLike<number>): Sheet {
  const out: Sheet = { positions: [], normals: [], held: [], indices: [] };
  const known = new Map<string, number>();
  const put = (a: number, b: number): number => {
    const key = a === b ? `${a}` : a < b ? `${a}-${b}` : `${b}-${a}`;
    const has = known.get(key);
    if (has !== undefined) return has;
    const t = a === b ? 0 : field[a]! / (field[a]! - field[b]!);
    const mine = out.held.length;
    known.set(key, mine);
    for (let c = 0; c < 3; c += 1) {
      out.positions.push(sheet.positions[a * 3 + c]! * (1 - t) + sheet.positions[b * 3 + c]! * t);
      out.normals.push(sheet.normals[a * 3 + c]! * (1 - t) + sheet.normals[b * 3 + c]! * t);
    }
    const own = new Map<number, number>();
    for (const [v, share] of [
      [a, 1 - t],
      [b, t],
    ] as const)
      for (const [j, w] of sheet.held[v]!) own.set(j, (own.get(j) ?? 0) + w * share);
    out.held.push(own);
    return mine;
  };
  for (let i = 0; i < sheet.indices.length; i += 3) {
    const own = [0, 1, 2].map((k) => sheet.indices[i + k]!);
    const isIn = own.map((v) => field[v]! > 0);
    const poly: number[] = [];
    for (let k = 0; k < 3; k += 1) {
      const [a, b] = [own[k]!, own[(k + 1) % 3]!];
      if (isIn[k]) poly.push(put(a, a));
      if (isIn[k] !== isIn[(k + 1) % 3]) poly.push(put(a, b));
    }
    for (let k = 2; k < poly.length; k += 1)
      if (poly[0] !== poly[k - 1] && poly[k - 1] !== poly[k] && poly[k] !== poly[0])
        out.indices.push(poly[0]!, poly[k - 1]!, poly[k]!);
  }
  unitAll(out.normals);
  return out;
}

/** The open edges of a sheet, each a ring of its corners in order. */
export function rimsOf({ indices }: Pick<Sheet, 'indices'>): number[][] {
  const edges = new Set<string>();
  for (let i = 0; i < indices.length; i += 3)
    for (let k = 0; k < 3; k += 1) edges.add(`${indices[i + k]!}>${indices[i + ((k + 1) % 3)]!}`);
  const next = new Map<number, number>();
  for (const edge of edges) {
    const [a, b] = edge.split('>').map(Number) as [number, number];
    if (!edges.has(`${b}>${a}`)) next.set(a, b);
  }
  const rings: number[][] = [];
  while (next.size > 0) {
    const [first] = next.keys() as unknown as [number];
    const ring = [first];
    for (;;) {
      const to = next.get(ring.at(-1)!);
      next.delete(ring.at(-1)!);
      if (to === undefined || to === first) break;
      ring.push(to);
    }
    if (ring.length > 3) rings.push(ring);
  }
  return rings;
}

/** For each corner the corners it shares an edge with. */
export function besides({ indices, held }: Pick<Sheet, 'indices' | 'held'>): number[][] {
  const near = held.map(() => new Set<number>());
  for (let i = 0; i < indices.length; i += 3)
    for (let k = 0; k < 3; k += 1) {
      const [a, b] = [indices[i + k]!, indices[i + ((k + 1) % 3)]!];
      near[a]!.add(b);
      near[b]!.add(a);
    }
  return near.map((one) => [...one]);
}
