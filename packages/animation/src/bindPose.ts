/**
 * The pose a skeleton was bound in, from the inverse binds that came with it: where a joint stays that a clip says nothing of, and what
 * limits and followers are counted from.
 *
 * A skin says where each joint was in the model and not in the joint above it, so the one is undone by the other. In double precision,
 * because what is undone and done again is a character's height away from the middle of the world.
 */
import type { Joint } from '@driftengine/drft';

import type { Pose } from './pose.ts';

type V = readonly [number, number, number];
const unit = (v: V): V => {
  const l = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
};

/** The turn of a placement, whatever it is scaled by. */
export function turnOfMatrix(
  m: ArrayLike<number>,
  at = 0,
): [x: number, y: number, z: number, w: number] {
  const col = (i: number): V =>
    unit([m[at + i * 4] as number, m[at + i * 4 + 1] as number, m[at + i * 4 + 2] as number]);
  const [x, y, z] = [col(0), col(1), col(2)];
  const trace = x[0] + y[1] + z[2];
  if (trace > 0) {
    const s = Math.sqrt(trace + 1) * 2;
    return [(y[2] - z[1]) / s, (z[0] - x[2]) / s, (x[1] - y[0]) / s, s / 4];
  }
  if (x[0] > y[1] && x[0] > z[2]) {
    const s = Math.sqrt(1 + x[0] - y[1] - z[2]) * 2;
    return [s / 4, (y[0] + x[1]) / s, (z[0] + x[2]) / s, (y[2] - z[1]) / s];
  }
  if (y[1] > z[2]) {
    const s = Math.sqrt(1 + y[1] - x[0] - z[2]) * 2;
    return [(y[0] + x[1]) / s, s / 4, (z[1] + y[2]) / s, (z[0] - x[2]) / s];
  }
  const s = Math.sqrt(1 + z[2] - x[0] - y[1]) * 2;
  return [(z[0] + x[2]) / s, (z[1] + y[2]) / s, s / 4, (x[1] - y[0]) / s];
}

/** A placement undone. */
export function invertedMatrix(m: ArrayLike<number>, at = 0): Float64Array {
  const a = (r: number, c: number): number => m[at + c * 4 + r] as number;
  const out = new Float64Array(16);
  const [a00, a01, a02, a10, a11, a12, a20, a21, a22] = [
    a(0, 0),
    a(0, 1),
    a(0, 2),
    a(1, 0),
    a(1, 1),
    a(1, 2),
    a(2, 0),
    a(2, 1),
    a(2, 2),
  ];
  const [b0, b1, b2] = [a11 * a22 - a12 * a21, a12 * a20 - a10 * a22, a10 * a21 - a11 * a20];
  const d = a00 * b0 + a01 * b1 + a02 * b2 || 1;
  const n = [
    b0,
    a02 * a21 - a01 * a22,
    a01 * a12 - a02 * a11,
    b1,
    a00 * a22 - a02 * a20,
    a02 * a10 - a00 * a12,
    b2,
    a01 * a20 - a00 * a21,
    a00 * a11 - a01 * a10,
  ];
  for (let r = 0; r < 3; r += 1) {
    for (let c = 0; c < 3; c += 1) out[c * 4 + r] = (n[r * 3 + c] as number) / d;
    out[12 + r] =
      -(
        (n[r * 3] as number) * a(0, 3) +
        (n[r * 3 + 1] as number) * a(1, 3) +
        (n[r * 3 + 2] as number) * a(2, 3)
      ) / d;
  }
  out[15] = 1;
  return out;
}

/** First `b` and then `a`, as placements. */
export function matrixProduct(a: ArrayLike<number>, b: ArrayLike<number>): Float64Array {
  const out = new Float64Array(16);
  for (let c = 0; c < 4; c += 1)
    for (let r = 0; r < 4; r += 1)
      for (let k = 0; k < 4; k += 1)
        out[c * 4 + r] =
          (out[c * 4 + r] as number) + (a[k * 4 + r] as number) * (b[c * 4 + k] as number);
  return out;
}

/** The pose a skeleton was built in: where a joint stays that a clip says nothing of. */
export function bindPose(joints: readonly Joint[], inverseBind: ArrayLike<number>): Pose {
  const world = joints.map((_, i) => invertedMatrix(inverseBind, i * 16));
  const rest: Pose = {
    translation: new Float32Array(joints.length * 3),
    rotation: new Float32Array(joints.length * 4),
    scale: new Float32Array(joints.length * 3),
  };
  for (const [i, one] of joints.entries()) {
    const own = world[i] as Float64Array;
    const local =
      one.parent === -1
        ? own
        : matrixProduct(invertedMatrix(world[one.parent] as Float64Array), own);
    rest.translation.set([local[12] as number, local[13] as number, local[14] as number], i * 3);
    rest.rotation.set(turnOfMatrix(local), i * 4);
    for (let k = 0; k < 3; k += 1)
      rest.scale[i * 3 + k] = Math.hypot(
        local[k * 4] as number,
        local[k * 4 + 1] as number,
        local[k * 4 + 2] as number,
      );
  }
  return rest;
}
