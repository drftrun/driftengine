import type { Joint, MeshData } from '@driftengine/drft';
import { describe, expect, it } from 'vitest';

import type { Pose } from './pose.ts';
import { createPose } from './pose.ts';
import { headHangs, skinInSight, withoutHidden } from './skinInSight.ts';
import { Skeleton } from './skeleton.ts';

const RINGS = 40;
const ROUND = 24;
/** A tube standing up, from one height to another, facing out, all of it held by one joint. */
function tube(radius: number, from: number, to: number, joint: number, rings = RINGS): MeshData {
  const positions: number[] = [];
  const normals: number[] = [];
  const indices: number[] = [];
  for (let r = 0; r <= rings; r += 1)
    for (let k = 0; k < ROUND; k += 1) {
      const a = (2 * Math.PI * k) / ROUND;
      positions.push(radius * Math.sin(a), from + ((to - from) * r) / rings, radius * Math.cos(a));
      normals.push(Math.sin(a), 0, Math.cos(a));
      if (r === rings) continue;
      const [p, q] = [r * ROUND + k, r * ROUND + ((k + 1) % ROUND)];
      indices.push(p, q, p + ROUND, q, q + ROUND, p + ROUND);
    }
  return meshOf(positions, normals, indices, joint);
}
/** A round plate that lies level. */
function plate(radius: number, y: number, joint: number): MeshData {
  const positions = [0, y, 0];
  const normals = [0, 1, 0];
  const indices: number[] = [];
  for (let k = 0; k < ROUND; k += 1) {
    const a = (2 * Math.PI * k) / ROUND;
    positions.push(radius * Math.sin(a), y, radius * Math.cos(a));
    normals.push(0, 1, 0);
    indices.push(0, k + 1, ((k + 1) % ROUND) + 1);
  }
  return meshOf(positions, normals, indices, joint);
}
function meshOf(
  positions: number[],
  normals: number[],
  indices: number[],
  joint: number,
): MeshData {
  const count = positions.length / 3;
  return {
    positions: new Float32Array(positions),
    normals: new Float32Array(normals),
    colors: new Float32Array(count * 3).fill(1),
    emissive: new Float32Array(count),
    indices: new Uint32Array(indices),
    joints: Float32Array.from({ length: count * 4 }, (_, i) => (i % 4 === 0 ? joint : 0)),
    weights: Float32Array.from({ length: count * 4 }, (_, i) => (i % 4 === 0 ? 1 : 0)),
  } as MeshData;
}
const JOINTS: readonly Joint[] = [
  { name: 'chest', parent: -1 },
  { name: 'neck', parent: 0 },
  { name: 'head', parent: 1 },
];
const rest = (): Pose => {
  const pose = createPose(3);
  pose.translation.set([0, 0.5, 0, 0, 0.4, 0, 0, 0.1, 0]);
  return pose;
};
/* Each joint stands straight, at 0.5, 0.9 and 1 metre. */
const bind = new Float32Array(48);
[0.5, 0.9, 1].forEach((y, j) =>
  bind.set([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, -y, 0, 1], j * 16),
);
const skeleton = new Skeleton(JOINTS, bind);
/* A neck six centimetres thick in a collar that stands three off it and ends at 0.9 m. */
const neck = tube(0.06, 0.4, 1, 0);
const collar = tube(0.09, 0.4, 0.9, 0, 4);
const highOf = (v: number): number => neck.positions[v * 3 + 1] as number;
const lowestSeen = (seen: ArrayLike<number>, least = 3): number =>
  Math.min(...Array.from(seen).flatMap((n, v) => (n >= least ? [highOf(v)] : [])));

describe('what of a skin is ever seen', () => {
  it('IS ALL OF IT WHERE NOTHING IS OVER IT, and none of it in something closed', () => {
    expect(Math.min(...skinInSight(neck, [], skeleton, [rest()]))).toBeGreaterThan(20);
    const shut = [tube(0.09, 0.35, 1.05, 0), plate(0.09, 1.05, 0), plate(0.09, 0.35, 0)];
    expect(Math.max(...skinInSight(neck, shut, skeleton, [rest()]))).toBe(0);
  });

  it('and none of what the body itself is in front of: a chest is not seen through a shoulder', () => {
    const outer = tube(0.2, 0.3, 1.1, 0);
    const count = neck.positions.length / 3;
    const both = meshOf(
      [...neck.positions, ...outer.positions],
      [...neck.normals, ...outer.normals],
      [...neck.indices, ...Array.from(outer.indices, (v) => v + count)],
      0,
    );
    const lids = [plate(0.2, 1.1, 0), plate(0.2, 0.3, 0)];
    const seen = skinInSight(both, lids, skeleton, [rest()]);
    expect(Math.max(...seen.slice(0, count))).toBe(0);
    expect(Math.min(...seen.slice(count))).toBeGreaterThan(20);
  });

  it('GOES A HAND DOWN INTO AN OPEN COLLAR, where a rule by how far it is from the edge stops, and not to the bottom of it', () => {
    /* Shut at its bottom, or one looks up into it. */
    const open = [collar, plate(0.09, 0.4, 0)];
    const low = lowestSeen(skinInSight(neck, open, skeleton, [rest()]));
    expect(low).toBeLessThan(0.82);
    expect(low).toBeGreaterThan(0.5);
  });

  it('IS MORE ONCE A HEAD FALLS BACK, that lay over it', () => {
    /* A lid that goes with the head, as large as the collar and close to its edge. */
    const lid = [collar, plate(0.09, 0.4, 0), tube(0.1, 0.895, 1.1, 2), plate(0.1, 1.1, 2)];
    const up = lowestSeen(skinInSight(neck, lid, skeleton, [rest()]));
    const poses = headHangs(JOINTS, { neck: 'neck', head: 'head' }, rest());
    expect(poses.length).toBe(5);
    /* Whichever way it hangs last. */
    const back = lowestSeen(skinInSight(neck, lid, skeleton, [...poses].reverse()));
    expect(up).toBeGreaterThan(back + 0.04);
  });

  it('AND WHAT IS NOT IS LEFT OUT, with a finger’s breadth kept round what is', () => {
    const open = [collar, plate(0.09, 0.4, 0)];
    const seen = skinInSight(neck, open, skeleton, [rest()]);
    const cut = withoutHidden(neck, seen, { round: 0.04 });
    expect(cut.indices.length).toBeLessThan(neck.indices.length * 0.9);
    expect(cut.positions).toBe(neck.positions);
    const low = Math.min(...Array.from(cut.indices).map(highOf));
    expect(lowestSeen(seen) - low).toBeGreaterThan(0.035);
    expect(lowestSeen(seen) - low).toBeLessThan(0.06);
    for (let t = 0; t < neck.indices.length; t += 3)
      if ([0, 1, 2].some((c) => (seen[neck.indices[t + c] as number] as number) >= 3))
        expect(Array.from(cut.indices).join()).toContain(
          Array.from(neck.indices.slice(t, t + 3)).join(),
        );
  });
});
