/**
 * Locks as cards of strands: a mesh that every backend draws, with a picture of hairs on it, out of the same locks that hairs are grown from.
 *
 * Each lock is a few ribbons beside and over each other, narrower to its tip, as wide as the lock is and a little apart in colour. Where each reads the picture is one of four columns, from a full lock on the left to a few stray
 * hairs, its root at the foot of it. What it gives up is a lock seen from its edge, which a ribbon is not there for: they are turned apart from each other for that.
 */
import type { MeshData } from '@driftengine/core';
import { withHairDepth } from './deep.ts';
import type { HairLocks } from './locks.ts';
import { countLocks } from './locks.ts';

/** In which colour, how many ribbons to a lock, and which bones they hang from. */
export interface CombOptions {
  readonly color: readonly [number, number, number];
  /** How much lighter it is at the tips, from 0 to 1. */
  readonly tips?: number;
  /** Ribbons to a lock: three for a face that is looked at, one for somebody across a street. */
  readonly cards?: number;
  readonly wide?: number;
  /** The joints it hangs from: the head, and what swings, near the head and at the ends. */
  readonly joints?: { readonly head: number; readonly swing?: number; readonly end?: number };
}
type V = readonly [number, number, number];
const unit = ([x, y, z]: V): V => {
  const l = Math.hypot(x, y, z) || 1;
  return [x / l, y / l, z / l];
};
const cross = (a: V, b: V): V => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
/** The hairs of a picture end this far up it. */
const ENDS = 0.9;

/** Hair as cards, for a backend that cannot draw every hair and for somebody across a street. */
export function combed(
  locks: HairLocks,
  { color, tips = 0.1, cards = 3, wide = 1, joints }: CombOptions,
): MeshData {
  const count = countLocks(locks);
  const { steps, line, out, free } = locks;
  const each = Math.max(1, Math.round(cards));
  const n = count * each * steps * 2;
  const mesh = {
    positions: new Float32Array(n * 3),
    normals: new Float32Array(n * 3),
    colors: new Float32Array(n * 3),
    emissive: new Float32Array(n),
    roughness: new Float32Array(n).fill(0.38),
    tangents: new Float32Array(n * 4),
    uvs: new Float32Array(n * 2),
    indices: new Uint32Array(count * each * (steps - 1) * 6),
    ...(joints === undefined
      ? {}
      : { joints: new Float32Array(n * 4), weights: new Float32Array(n * 4) }),
  };
  let state = 9781;
  const roll = (): number => {
    state = (Math.imul(state ^ (state >>> 15), 2246822519) + 0x9e3779b9) >>> 0;
    return ((state ^ (state >>> 13)) >>> 0) / 4294967296;
  };
  const place = (values: Float32Array, at: number): V => [
    values[at * 3] as number,
    values[at * 3 + 1] as number,
    values[at * 3 + 2] as number,
  ];
  let v = 0;
  let i = 0;
  for (let k = 0; k < count; k += 1)
    for (let c = 0; c < each; c += 1) {
      const [root, tip] = [
        (locks.wide[k * 2] as number) * wide,
        (locks.wide[k * 2 + 1] as number) * wide,
      ];
      const column = c === 0 ? Math.floor(roll() * 1.6) : 1 + Math.floor(roll() * 2.3);
      const [beside, over, turned, ends, own] = [
        each === 1 ? 0 : (c / (each - 1) - 0.5) * 0.9 + (roll() - 0.5) * 0.3,
        roll(),
        (roll() - 0.5) * 0.7,
        1 - roll() * 0.2 * Math.min(1, c),
        0.88 + roll() * 0.24,
      ];
      for (let s = 0; s < steps; s += 1) {
        const at = k * steps + s;
        const t = s / (steps - 1);
        const p = place(line, at);
        const before = place(line, k * steps + Math.max(0, s - 1));
        const after = place(line, k * steps + Math.min(steps - 1, s + 1));
        const way = unit([after[0] - before[0], after[1] - before[1], after[2] - before[2]]);
        const flat = unit(cross(way, place(out, at)));
        const up = unit(cross(flat, way));
        const [cos, sin] = [Math.cos(turned), Math.sin(turned)];
        const side: V = [
          flat[0] * cos + up[0] * sin,
          flat[1] * cos + up[1] * sin,
          flat[2] * cos + up[2] * sin,
        ];
        const now = root + (tip - root) * t;
        /* Shorter ones end between two places of the lock: drawn to a point there. */
        const half = (now * 0.62 * (t > ends ? 0.02 : 1)) / 2;
        const paler = Math.min(1, Math.max(0, (t - 0.1) / 0.6)) * tips;
        const lit = own * (0.72 + 0.28 * Math.min(1, t * 3)) * 1.2;
        for (const to of [-1, 1]) {
          for (let q = 0; q < 3; q += 1) {
            mesh.positions[v * 3 + q] =
              (p[q] as number) +
              (flat[q] as number) * beside * now * 0.7 +
              (up[q] as number) * over * now * 0.3 +
              (side[q] as number) * half * to;
            /* It is lit as a head of hair is and not as a strip: more by which way is out of the head than by how a ribbon is turned. */
            mesh.normals[v * 3 + q] = (up[q] as number) + (side[q] as number) * to * 0.35;
            mesh.tangents[v * 4 + q] = way[q] as number;
            const one = color[q] as number;
            mesh.colors[v * 3 + q] = Math.min(
              1,
              (one + (Math.min(1, one * 2.6 + 0.06) - one) * paler) * lit,
            );
          }
          const l =
            Math.hypot(
              mesh.normals[v * 3] as number,
              mesh.normals[v * 3 + 1] as number,
              mesh.normals[v * 3 + 2] as number,
            ) || 1;
          for (let q = 0; q < 3; q += 1)
            mesh.normals[v * 3 + q] = (mesh.normals[v * 3 + q] as number) / l;
          mesh.tangents[v * 4 + 3] = 1;
          mesh.uvs[v * 2] = (column + (to < 0 ? 0.03 : 0.97)) / 4;
          mesh.uvs[v * 2 + 1] = 1 - (0.01 + t * ENDS);
          if (joints !== undefined && mesh.joints !== undefined && mesh.weights !== undefined) {
            const w = free?.[at] ?? 0;
            const [swing, end] = [
              joints.swing ?? joints.head,
              joints.end ?? joints.swing ?? joints.head,
            ];
            mesh.joints.set([joints.head, swing, end, 0], v * 4);
            mesh.weights.set([1 - w, w * (1 - w * 0.6), w * w * 0.6, 0], v * 4);
          }
          v += 1;
        }
        if (s > 0) {
          mesh.indices.set([v - 4, v - 3, v - 1, v - 4, v - 1, v - 2], i);
          i += 6;
        }
      }
    }
  return withHairDepth(mesh);
}
