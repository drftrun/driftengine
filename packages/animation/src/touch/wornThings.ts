/**
 * What somebody has on them that is no part of their skin: a holster on a thigh, a bag on a hip, a sword down a back. One responsibility: to make it as solid as they are.
 *
 * A thing that is hung on a joint is drawn with that joint and nobody else knows of it, so a hand that swings beside a thigh went through what hung there in every fourth picture of a walk. Told here with its joint, its
 * place and its size it is a mesh like any other they are made solid from, and hands are kept out of it, laid on it and asked how deep they are in it, with nothing said anywhere else:
 *
 * ```ts
 * const solid = bakeSolid([...body, wornThings(joints, rest, [{ joint: 'rightThigh', at: [-0.1, -0.12, 0], half: [0.03, 0.1, 0.05] }])]);
 * ```
 *
 * What it gives up is its shape, which is a box: a thing whose own mesh is there goes in as that, weighted to its joint. What would make it wrong is one that swings, a flask on a strap, which is somewhere else by the
 * time a hand comes by.
 */
import type { Joint, MeshData } from '@driftengine/drft';

import type { JointRef } from '../alive/standing.ts';
import { jointOf, places, standIn, turnInto, turns } from '../alive/standing.ts';
import type { Pose } from '../pose.ts';

/** One thing, told in the joint it hangs on: where its middle is and how far it goes to each side of that, in metres, and how it is turned there. */
export interface WornThing {
  readonly joint: JointRef;
  readonly at: readonly [number, number, number];
  readonly half: readonly [number, number, number];
  readonly turn?: readonly [number, number, number, number];
}

/** The six sides of a box, each by the way it looks and the two ways along it. */
const SIDES = [0, 1, 2].flatMap((axis) =>
  [1, -1].map((way) => ({ axis, way, along: (axis + 1) % 3, across: (axis + 2) % 3 })),
);

/** All of them as one mesh, on somebody who stands as they were built, which is what `bakeSolid` takes. */
export function wornThings(
  joints: readonly Joint[],
  rest: Pose,
  things: readonly WornThing[],
): MeshData {
  standIn(joints, rest);
  const count = things.length * 24;
  const positions = new Float32Array(count * 3);
  const normals = new Float32Array(count * 3);
  const indices: number[] = [];
  const whose = new Float32Array(count * 4);
  const weights = new Float32Array(count * 4);
  const p = new Float64Array(3);
  let v = 0;
  for (const { joint, at, half, turn = [0, 0, 0, 1] } of things) {
    const j = jointOf(joints, joint);
    /** Told in the thing, as it is in the model. */
    const put = (told: readonly number[], out: Float32Array, isPlace: boolean): void => {
      turnInto(p, 0, turn, 0, told[0] as number, told[1] as number, told[2] as number);
      const [x, y, z] = [0, 1, 2].map((c) => (p[c] as number) + (isPlace ? (at[c] as number) : 0));
      turnInto(p, 0, turns, j * 4, x as number, y as number, z as number);
      for (let c = 0; c < 3; c += 1)
        out[v * 3 + c] = (p[c] as number) + (isPlace ? (places[j * 3 + c] as number) : 0);
    };
    for (const { axis, way, along, across } of SIDES) {
      const first = v;
      for (const [a, b] of [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ] as const) {
        const told = [0, 0, 0];
        told[axis] = way * (half[axis] as number);
        told[along] = a * way * (half[along] as number);
        told[across] = b * (half[across] as number);
        put(told, positions, true);
        const looks = [0, 0, 0];
        looks[axis] = way;
        put(looks, normals, false);
        whose[v * 4] = j;
        weights[v * 4] = 1;
        v += 1;
      }
      indices.push(first, first + 1, first + 2, first, first + 2, first + 3);
    }
  }
  return {
    positions,
    normals,
    colors: new Float32Array(count * 3).fill(0.5),
    emissive: new Float32Array(count),
    joints: whose,
    weights,
    indices: Uint32Array.from(indices),
  };
}
