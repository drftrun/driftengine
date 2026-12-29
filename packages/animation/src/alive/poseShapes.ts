/**
 * Shapes of a mesh that come with a pose: knuckles that come out as a hand closes, an elbow that points, a brow of cloth over a bent knee. `weights` writes them for `setMorphWeights`.
 *
 * Each goes by how far some joints are turned from how they were built, all together, whichever way. What it gives up is which way: a shape for a wrist that is bent up and another for down want a joint each that
 * goes along with that way only, which `JointFollowers` has.
 */
import type { Joint } from '@driftengine/drft';

import type { Pose } from '../pose.ts';
import type { JointRef } from './standing.ts';
import { jointOf } from './standing.ts';

/** One shape and the turns that bring it. */
export interface PoseShape {
  /** The joints it goes by, whose turns are added up. */
  readonly of: readonly JointRef[];
  /** From so many degrees on it begins to be there, and at so many it is all there. */
  readonly from: number;
  readonly to: number;
}

/** Shapes of a mesh that come with a pose, as weights for `setMorphWeights`. */
export class PoseShapes {
  private readonly shapes: readonly {
    readonly of: readonly number[];
    readonly from: number;
    readonly to: number;
  }[];
  private readonly rest: Float32Array;

  /** `rest` is the skeleton as it was built. */
  constructor(joints: readonly Joint[], rest: Pose, shapes: readonly PoseShape[]) {
    this.shapes = shapes.map(({ of, from, to }) => ({
      of: of.map((ref) => jointOf(joints, ref)),
      from: (from * Math.PI) / 180,
      to: (to * Math.PI) / 180,
    }));
    this.rest = rest.rotation.slice();
  }

  /** How much of each there is, 0 to 1, into `out` from `at` on. */
  weights({ rotation }: Pose, out: Float32Array, at = 0): void {
    const { shapes, rest } = this;
    for (let i = 0; i < shapes.length; i += 1) {
      const { of, from, to } = shapes[i] as (typeof shapes)[number];
      let turned = 0;
      for (let k = 0; k < of.length; k += 1) {
        const o = (of[k] as number) * 4;
        let dot = 0;
        for (let c = 0; c < 4; c += 1) dot += (rotation[o + c] as number) * (rest[o + c] as number);
        turned += 2 * Math.acos(Math.min(1, Math.abs(dot)));
      }
      out[at + i] = Math.max(0, Math.min(1, (turned - from) / Math.max(to - from, 1e-6)));
    }
  }
}
