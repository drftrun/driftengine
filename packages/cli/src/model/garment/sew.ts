/** What is done to every garment once it has its shape: which way it faces, its edges folded in, and what is drawn of it. */
import type { MeshData } from '@driftengine/drft';
import { unitAll } from './cut.ts';
import type { Sheet } from './cut.ts';
import { nearestOn } from './holds.ts';
import type { Threads } from './threads.ts';

export const smooth = (t: number): number => {
  const u = Math.max(0, Math.min(1, t));
  return u * u * (3 - 2 * u);
};

/** Which way each corner faces, by the triangles there are. */
export function facing(sheet: Sheet): void {
  const { positions: p, indices } = sheet;
  const n = new Array<number>(p.length).fill(0);
  for (let i = 0; i < indices.length; i += 3) {
    const [a, b, c] = [indices[i]! * 3, indices[i + 1]! * 3, indices[i + 2]! * 3];
    const [e, g] = [
      [p[b]! - p[a]!, p[b + 1]! - p[a + 1]!, p[b + 2]! - p[a + 2]!],
      [p[c]! - p[a]!, p[c + 1]! - p[a + 1]!, p[c + 2]! - p[a + 2]!],
    ] as const;
    const out = [
      e[1]! * g[2]! - e[2]! * g[1]!,
      e[2]! * g[0]! - e[0]! * g[2]!,
      e[0]! * g[1]! - e[1]! * g[0]!,
    ];
    for (const v of [a, b, c]) for (let k = 0; k < 3; k += 1) n[v + k]! += out[k]!;
  }
  /* Rings are wound the way they came: out is away from the middle. */
  let agrees = 0;
  for (let i = 0; i < p.length; i += 1) agrees += n[i]! * sheet.normals[i]!;
  if (agrees < 0) {
    for (let i = 0; i < indices.length; i += 3)
      [indices[i + 1], indices[i + 2]] = [indices[i + 2]!, indices[i + 1]!];
    for (let i = 0; i < n.length; i += 1) n[i] = -n[i]!;
  }
  unitAll(n);
  sheet.normals = n;
}

/** Every edge folded in: as thick as cloth is, and as far back up as its hem. */
export function folded(
  sheet: Sheet,
  isBelow: number[],
  rims: readonly number[][],
  hem: number,
  THICK = 0.0022,
): void {
  /* The cloth as it is now, which what is folded in lies behind. */
  const cloth = nearestOn(
    {
      ...sheet,
      normals: [...sheet.normals],
      positions: [...sheet.positions],
      indices: [...sheet.indices],
      held: [...sheet.held],
    },
    0.03,
  );
  for (const ring of rims) {
    const inner = ring.map((v, i) => {
      const [before, after] = [
        ring[(i + ring.length - 1) % ring.length]!,
        ring[(i + 1) % ring.length]!,
      ];
      const p = (w: number, c: number): number => sheet.positions[w * 3 + c]!;
      const n = [0, 1, 2].map((c) => sheet.normals[v * 3 + c]!) as [number, number, number];
      const along = [0, 1, 2].map((c) => p(after, c) - p(before, c)) as [number, number, number];
      /* Into the garment from its edge: square to the edge and to the way out. */
      const into = [
        n[1] * along[2] - n[2] * along[1],
        n[2] * along[0] - n[0] * along[2],
        n[0] * along[1] - n[1] * along[0],
      ];
      const l = Math.hypot(...into) || 1;
      return { v, n, into: into.map((x) => x / l) };
    });
    const put = (by: number, deep: number, turn: number): number[] =>
      inner.map(({ v, n, into }) => {
        const mine = sheet.held.length;
        const flat = [0, 1, 2].map((c) => sheet.positions[v * 3 + c]! + into[c]! * by) as [
          number,
          number,
          number,
        ];
        /*
         * Straight in from an edge is out through the cloth where that bends, and a waist had two bright patches of its own lining on the back of it: so it lies behind the place that is nearest,
         * by the way the cloth faces there and not at its edge.
         */
        const on = by > 0 ? cloth(...flat) : null;
        const at = flat.map((x, c) =>
          on === null ? x - n[c]! * deep : on.at[c]! - on.faces[c]! * deep,
        );
        sheet.positions.push(...at);
        for (let c = 0; c < 3; c += 1)
          sheet.normals.push(n[c]! * turn - into[c]! * (1 - Math.abs(turn)));
        /* It goes with the cloth it lies behind, which two centimetres down from an edge is not held as that edge is. */
        sheet.held.push(on?.held ?? new Map(sheet.held[v]!));
        isBelow.push(isBelow[v]!);
        return mine;
      });
    const edge = put(0, THICK * 0.5, 0.2);
    const back = put(hem * 0.12, THICK, -0.8);
    const end = put(hem, THICK, -1);
    for (const [a, b] of [
      [ring, edge],
      [edge, back],
      [back, end],
    ] as const)
      a.forEach((v, i) => {
        const j = (i + 1) % ring.length;
        sheet.indices.push(a[j]!, v, b[i]!, a[j]!, b[i]!, b[j]!);
      });
  }
  unitAll(sheet.normals);
}

/** Less than this of a fifth bone and those after it is nothing anybody sees. */
const SLIGHT = 0.01;

/**
 * What each corner goes with, as a mesh has it: eight bones where a corner has as many.
 *
 * With four, one corner under an arm leaves out the arm and the one beside it the ribs, and what is between them is torn; the skin itself seldom has more than four, and cloth that is held evenly over an armpit has.
 */
export function bonesOf(
  held: readonly ReadonlyMap<number, number>[],
): Pick<MeshData, 'joints' | 'weights' | 'joints2' | 'weights2'> {
  const n = held.length;
  const [joints, weights] = [new Float32Array(n * 8), new Float32Array(n * 8)];
  let isMore = false;
  held.forEach((own, v) => {
    const eight = [...own]
      .sort((a, b) => b[1] - a[1])
      .filter(([, w], q) => q < 4 || (q < 8 && w > SLIGHT));
    const all = eight.reduce((sum, [, w]) => sum + w, 0) || 1;
    if (eight.length > 4) isMore = true;
    eight.forEach(([j, w], q) => {
      joints[(q < 4 ? v : n + v) * 4 + (q % 4)] = j;
      weights[(q < 4 ? v : n + v) * 4 + (q % 4)] = w / all;
    });
  });
  return {
    joints: joints.slice(0, n * 4),
    weights: weights.slice(0, n * 4),
    ...(isMore ? { joints2: joints.slice(n * 4), weights2: weights.slice(n * 4) } : {}),
  };
}

/** As something that is drawn: pictures lie on it a metre to a metre, round it as its `threads` run where those are told and from whichever side each place looks where not. Cut apart where two pieces of it meet. */
export function meshOf(sheet: Sheet, threads?: Threads): MeshData {
  const { positions, normals, held, indices } = sheet;
  /* Which corner of the sheet each of these is, and where on the cloth. */
  const from: number[] = [];
  const uvs: number[] = [];
  const drawn: number[] = [];
  if (threads === undefined)
    for (let v = 0; v < held.length; v += 1) {
      from.push(v);
      uvs.push(
        positions[v * 3 + (Math.abs(normals[v * 3]!) > Math.abs(normals[v * 3 + 2]!) ? 2 : 0)]!,
        -positions[v * 3 + 1]!,
      );
    }
  const once = new Map<string, number>();
  for (let i = 0; threads !== undefined && i < indices.length; i += 3) {
    const three = [indices[i]!, indices[i + 1]!, indices[i + 2]!] as const;
    const piece = threads.pieceOf(...three);
    const around = threads.round(piece);
    let first = 0;
    three.forEach((v, k) => {
      const [across, down] = threads.at(piece, v);
      if (k === 0) first = across;
      /* Over the line where a way round ends and begins, on from where this triangle began. */
      const turns = Math.round((first - across) / around);
      const key = `${v},${piece},${turns}`;
      let mine = once.get(key);
      if (mine === undefined) {
        once.set(key, (mine = from.length));
        from.push(v);
        uvs.push(across + turns * around, down);
      }
      drawn.push(mine);
    });
  }
  const n = from.length;
  const three = (of: readonly number[]): Float32Array =>
    Float32Array.from({ length: n * 3 }, (_, i) => of[from[Math.floor(i / 3)]! * 3 + (i % 3)]!);
  return {
    positions: three(positions),
    normals: three(normals),
    colors: new Float32Array(n * 3).fill(1),
    emissive: new Float32Array(n),
    roughness: new Float32Array(n).fill(0.88),
    uvs: Float32Array.from(uvs),
    ...bonesOf(from.map((v) => held[v]!)),
    indices: Uint32Array.from(threads === undefined ? indices : drawn),
  };
}
