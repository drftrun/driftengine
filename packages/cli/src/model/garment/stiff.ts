/**
 * Something that does not bend, put on somebody: a holster, a plate, a watch. All of it goes with the one bone it lies over, so it is as it was made whatever they do, and it is moved out as one piece until none of it is in them
 * or in what they wear.
 *
 * What it gives up is a strap that goes round two bones: that is cloth. What would make it wrong is something that was put on the wrong side of an arm, which is moved out that way.
 */
import type { MeshData } from '@driftengine/drft';
import { reachOf } from './over.ts';

/** Air under it, in metres. */
const AIR = 0.002;

export interface Fitted {
  readonly mesh: MeshData;
  readonly joint: number;
  /** How far it was moved, in metres. */
  readonly moved: number;
}

export function fitted(thing: MeshData, bodies: readonly MeshData[], joint?: number): Fitted {
  const { positions } = thing;
  const count = positions.length / 3;
  const middle = [0, 1, 2].map((c) => {
    let sum = 0;
    for (let v = 0; v < count; v += 1) sum += positions[v * 3 + c]!;
    return sum / count;
  }) as [number, number, number];
  /* What of the body is nearest to the middle of it says which bone, and which way is out. */
  const votes = new Map<number, number>();
  const out = [0, 0, 0];
  for (const { positions: p, normals, joints, weights, indices } of bodies)
    for (const v of new Set(indices)) {
      const far = Math.hypot(
        p[v * 3]! - middle[0],
        p[v * 3 + 1]! - middle[1],
        p[v * 3 + 2]! - middle[2],
      );
      const near = Math.exp(-((far / 0.05) ** 2));
      if (near < 1e-9) continue;
      for (let c = 0; c < 3; c += 1) out[c]! += normals[v * 3 + c]! * near;
      for (let q = 0; q < 4; q += 1) {
        const w = weights?.[v * 4 + q] ?? 0;
        if (w > 0) votes.set(joints![v * 4 + q]!, (votes.get(joints![v * 4 + q]!) ?? 0) + w * near);
      }
    }
  const long = Math.hypot(...out);
  const [most] = [...votes].sort((a, b) => b[1] - a[1]);
  const on = joint ?? most?.[0];
  if (on === undefined || long < 1e-9)
    throw new Error('nothing of the body is within a hand’s breadth of it');
  const way = out.map((x) => x / long) as [number, number, number];
  /* Straight out from each corner of it to the last of the body that is met that way: the farthest of those is how far it has to go. */
  const all = new Float32Array(positions.length);
  for (let i = 0; i < all.length; i += 1) all[i] = way[i % 3]!;
  let moved = 0;
  /* Again until nothing is met, since what is asked reaches seven centimetres at a time and a thigh is thicker. */
  for (let round = 0; round < 8; round += 1) {
    const now = positions.map((x, i) => x + way[i % 3]! * moved);
    let more = 0;
    for (const body of bodies)
      for (const reach of reachOf({ positions: now, normals: all }, body))
        more = Math.max(more, reach);
    if (more === 0) break;
    moved += more + AIR;
  }
  const joints = new Float32Array(count * 4);
  const weights = new Float32Array(count * 4);
  for (let v = 0; v < count; v += 1) {
    joints[v * 4] = on;
    weights[v * 4] = 1;
  }
  const { joints2: _, weights2: __, ...plain } = thing;
  return {
    mesh: {
      ...plain,
      positions: positions.map((x, i) => x + way[i % 3]! * moved),
      joints,
      weights,
    },
    joint: on,
    moved,
  };
}
