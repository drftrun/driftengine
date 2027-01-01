/**
 * Which place of a mesh every texel of its picture lies on. One responsibility: to go over them, those just beyond an edge as well, each once by what it is known
 * best from; and what the coordinates it had before were there.
 *
 * What it gives up is a mesh that lies on itself: the last to be as good is what a texel has.
 */
import { deriveTangentsFor } from '@driftengine/assets';
import type { MeshData } from '@driftengine/drft';

type Three = readonly [number, number, number];
/** One texel: which it is, how much of each corner is in it, and whether it is on the triangle or beside it. */
export type OnTexel = (o: number, share: Float64Array, isIn: boolean) => void;

/**
 * Over every triangle of it, and what is answered for one over every texel of that. `goes` says of a number at each of its corners by how much it changes a texel along the picture and one
 * up it. Answers which texels have something, 0 for nothing.
 */
export function overTexels(
  { indices, uvs }: { readonly indices: ArrayLike<number>; readonly uvs: ArrayLike<number> },
  {
    width,
    height,
    gutter,
  }: { readonly width: number; readonly height: number; readonly gutter: number },
  triangle: (
    three: Three,
    goes: (q: ArrayLike<number>) => readonly [number, number],
    size: number,
  ) => OnTexel,
): Uint8Array {
  const seen = new Uint8Array(width * height);
  const share = new Float64Array(3);
  for (let i = 0; i < indices.length; i += 3) {
    const three = [indices[i]!, indices[i + 1]!, indices[i + 2]!] as const;
    const [ax, ay, bx, by, cx, cy] = three.flatMap((v) => [
      uvs[v * 2]! * width - 0.5,
      uvs[v * 2 + 1]! * height - 0.5,
    ]) as [number, number, number, number, number, number];
    const whole = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay);
    if (Math.abs(whole) < 1e-9) continue;
    const goes = (q: ArrayLike<number>): readonly [number, number] => {
      const [e, f] = [q[1]! - q[0]!, q[2]! - q[0]!];
      return [(e * (cy - ay) - f * (by - ay)) / whole, (f * (bx - ax) - e * (cx - ax)) / whole];
    };
    const visit = triangle(three, goes, Math.abs(whole) / 2);
    /* Every texel it touches, and those just beyond its edge where nothing else is. */
    const [x0, x1] = [
      Math.floor(Math.min(ax, bx, cx)) - gutter,
      Math.ceil(Math.max(ax, bx, cx)) + gutter,
    ];
    const [y0, y1] = [
      Math.floor(Math.min(ay, by, cy)) - gutter,
      Math.ceil(Math.max(ay, by, cy)) + gutter,
    ];
    for (let y = Math.max(0, y0); y <= Math.min(height - 1, y1); y += 1)
      for (let x = Math.max(0, x0); x <= Math.min(width - 1, x1); x += 1) {
        const o = y * width + x;
        share[1] = ((x - ax) * (cy - ay) - (cx - ax) * (y - ay)) / whole;
        share[2] = ((bx - ax) * (y - ay) - (x - ax) * (by - ay)) / whole;
        share[0] = 1 - share[1] - share[2];
        const isIn = share.every((s) => s >= -1e-6);
        /* How well a texel is known: on a triangle, or beside one, the nearer the better. */
        const known = isIn
          ? 255
          : 254 - Math.min(250, Math.round(outBy(share, whole, ax, ay, bx, by, cx, cy) * 40));
        if (known <= seen[o]! || known < 254 - gutter * 40) continue;
        seen[o] = known;
        const sum = share.reduce((a, s, k) => a + (share[k] = Math.max(0, s)), 0);
        for (let k = 0; k < 3; k += 1) share[k]! /= sum;
        visit(o, share, isIn);
      }
  }
  return seen;
}

/** Where each texel was in the coordinates its mesh had before, two floats a texel, NaN where nothing is; and how those lay on it, the way each of them runs told in the new ones, four floats a texel. */
export interface Before {
  readonly was: Float32Array;
  readonly ran: Float32Array;
}
/** Tells that, texel by texel, of `own`, which is `whole` on new coordinates with its tangents. */
export function toldBefore(
  own: MeshData,
  whole: MeshData,
  { was, ran }: Before,
): ((o: number, three: Three, share: Float64Array) => void) | null {
  if (whole.uvs === undefined) return null;
  const old = deriveTangentsFor(whole).tangents!;
  const { uvs } = whole;
  return (o, three, share) => {
    for (let c = 0; c < 2; c += 1)
      was[o * 2 + c] = three.reduce((a, v, k) => a + share[k]! * uvs[v * 2 + c]!, 0);
    /* How the old ones ran, at rest, against the new, by the first corner: a piece of it is all but flat. */
    const [v] = three;
    const [N, T, U] = [0, 1, 2].map(() => new Float64Array(3)) as [
      Float64Array,
      Float64Array,
      Float64Array,
    ];
    for (let c = 0; c < 3; c += 1) {
      N[c] = own.normals[v * 3 + c]!;
      T[c] = own.tangents![v * 4 + c]!;
      U[c] = old[v * 4 + c]!;
    }
    const [V, W] = [new Float64Array(3), new Float64Array(3)];
    square(N, T, V, own.tangents![v * 4 + 3]!);
    square(N, U, W, old[v * 4 + 3]!);
    const dot = (a: Float64Array, b: Float64Array): number =>
      a[0]! * b[0]! + a[1]! * b[1]! + a[2]! * b[2]!;
    ran.set([dot(U, T), dot(U, V), dot(W, T), dot(W, V)], o * 4);
  };
}

/** The three ways of a surface made square to each other, as a shader does: what it faces, along its coordinates, and across. */
export function square(
  face: Float64Array,
  along: Float64Array,
  over: Float64Array,
  hand: number,
): void {
  const long = Math.hypot(...face) || 1;
  for (let c = 0; c < 3; c += 1) face[c]! /= long;
  const on = along[0]! * face[0]! + along[1]! * face[1]! + along[2]! * face[2]!;
  for (let c = 0; c < 3; c += 1) along[c]! -= face[c]! * on;
  const l = Math.hypot(...along) || 1;
  for (let c = 0; c < 3; c += 1) along[c]! /= l;
  over[0] = (face[1]! * along[2]! - face[2]! * along[1]!) * hand;
  over[1] = (face[2]! * along[0]! - face[0]! * along[2]!) * hand;
  over[2] = (face[0]! * along[1]! - face[1]! * along[0]!) * hand;
}

/** How far a texel is outside of a triangle, in texels: at most this, by the edge it is farthest over. */
function outBy(
  share: Float64Array,
  whole: number,
  ax: number,
  ay: number,
  bx: number,
  by: number,
  cx: number,
  cy: number,
): number {
  const edges = [
    Math.hypot(cx - bx, cy - by),
    Math.hypot(cx - ax, cy - ay),
    Math.hypot(bx - ax, by - ay),
  ];
  return Math.max(...edges.map((l, k) => (-share[k]! * Math.abs(whole)) / (l || 1)));
}
