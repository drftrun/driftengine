/**
 * What the solvers of this package share: where a joint is, how the one above it is turned, and a joint turned about something of
 * the world's by writing its own turn.
 */
import { mat3, quat, vec3 } from 'gl-matrix';

import type { Pose } from './pose.ts';
import type { Skeleton } from './skeleton.ts';

/**
 * Below this a length is zero and an angle is nothing.
 *
 * Not a tuning constant: it is the width of the band where the arithmetic above stops being
 * defined. Every use of it guards a division or an `acos` domain.
 */
export const EPSILON = 1e-6;

/** How long three numbers are. `Math.hypot` makes something for the collector every time it is asked, which a solver does some hundreds of times a frame. */
export function sizeOf(x: number, y: number, z: number): number {
  return Math.sqrt(x * x + y * y + z * z);
}

/** The turn of a placement whatever it is scaled by, of length one. `mat4.getRotation` makes an array of its own for it. */
export function placedTurn(out: quat, m: ArrayLike<number>): quat {
  for (let column = 0; column < 3; column += 1) {
    const x = m[column * 4] as number;
    const y = m[column * 4 + 1] as number;
    const z = m[column * 4 + 2] as number;
    const size = sizeOf(x, y, z) || 1;
    COLUMNS[column * 3] = x / size;
    COLUMNS[column * 3 + 1] = y / size;
    COLUMNS[column * 3 + 2] = z / size;
  }
  return quat.normalize(out, quat.fromMat3(out, COLUMNS));
}

/** A joint's world position: the translation column of its world matrix. */
export function worldPosition(skeleton: Skeleton, joint: number, out: vec3): void {
  const at = joint * 16 + 12;
  vec3.set(
    out,
    skeleton.world[at] as number,
    skeleton.world[at + 1] as number,
    skeleton.world[at + 2] as number,
  );
}

/** The part of `v` with its component along `normal` removed. */
export function projectOntoPlane(v: vec3, normal: vec3, out: vec3): void {
  const along = vec3.dot(v, normal);
  vec3.scaleAndAdd(out, v, normal, -along);
}

/**
 * `acos` answers NaN a hair outside its domain, and a NaN rotation reaches the palette.
 *
 * **Defence in depth rather than the guard that matters**, which is worth saying because the
 * comment here claimed otherwise until it was perturbed: `distance` is already clamped into the
 * reachable band above, so every argument reaching this is inside [-1, 1] by construction and
 * removing the clamp leaves every test green. What it defends against is floating point on the
 * boundary of that band, which no deterministic test can reliably reach. Kept because the cost is
 * a comparison and the failure it prevents is a limb full of NaN.
 */
export function clampCosine(value: number): number {
  return value < -1 ? -1 : value > 1 ? 1 : value;
}

export function angleBetween(a: vec3, b: vec3): number {
  const lengths = vec3.length(a) * vec3.length(b);
  if (lengths <= EPSILON) return 0;
  return Math.acos(clampCosine(vec3.dot(a, b) / lengths));
}

/**
 * Turn a joint by `angle` about a **world-space** axis, by writing its local rotation.
 *
 * A joint's world rotation is its parent's times its own, so a world-space delta `Q` gives
 * `local' = inverse(parentWorld) · Q · parentWorld · local` — and conjugating a rotation about an
 * axis is the same rotation about the transformed axis. So the axis is taken into the parent's
 * frame and the delta applied there, which is one vector transform instead of three quaternion
 * products.
 */
export function rotateJointAboutWorldAxis(
  skeleton: Skeleton,
  pose: Pose,
  joint: number,
  axis: vec3,
  angle: number,
): void {
  if (!Number.isFinite(angle) || Math.abs(angle) <= EPSILON) return;
  parentFrame(skeleton, joint, PARENT_ROT);
  mat3.invert(PARENT_ROT, PARENT_ROT);
  vec3.transformMat3(LOCAL_AXIS, axis, PARENT_ROT);
  vec3.normalize(LOCAL_AXIS, LOCAL_AXIS);
  quat.setAxisAngle(DELTA, LOCAL_AXIS, angle);
  composeInto(pose, joint, DELTA);
}

/** The same, for a delta already expressed as a world-space quaternion. */
export function applyWorldRotation(
  skeleton: Skeleton,
  pose: Pose,
  joint: number,
  world: quat,
): void {
  parentFrame(skeleton, joint, PARENT_ROT);
  mat3.invert(INVERSE_PARENT, PARENT_ROT);
  quat.fromMat3(PARENT_QUAT, PARENT_ROT);
  quat.fromMat3(INVERSE_QUAT, INVERSE_PARENT);
  quat.multiply(DELTA, INVERSE_QUAT, world);
  quat.multiply(DELTA, DELTA, PARENT_QUAT);
  composeInto(pose, joint, DELTA);
}

/**
 * The rotation part of a joint's parent's world matrix, or identity for a root.
 *
 * **The columns are normalised, and without that a scaled rig is solved wrong.** A world matrix's
 * upper 3x3 carries the scale as well as the rotation, and one of this function's two callers reads
 * *quaternions* out of it: `quat.fromMat3` recovers a rotation from the matrix trace by way of
 * `sqrt(trace + 1)`, so scaling the matrix scales the trace while that `+ 1` stays put. What comes
 * back is not the original rotation at a different length — it is a **different rotation**, and
 * normalising the quaternion afterwards only fixes the length of something already pointing the
 * wrong way.
 *
 * Measured against `gl-matrix` alone, a known rotation scaled and read back: 13.98 degrees out at
 * scale 0.5, 61.59 at 0.007132, 22.89 at 140.2. Neither direction is safe and nothing but exactly 1
 * is close. Reported from outside against an animal 46 mm long whose model is authored in metres —
 * the chain came out the right length to a part in ten million and pointed 108.8 degrees wrong,
 * with `solveTwoBone` returning `true` while doing it.
 *
 * **Why no test here saw it**: a rig authored at the scale it is played at has determinant 1, where
 * `quat.fromMat3` is exact. A scale in the hierarchy is the ordinary way to reuse one rig at two
 * sizes, and every skeleton in this package's suite was built without one until that report.
 *
 * The bend step is unaffected either way — it transforms an *axis* through this frame and
 * normalises the result, so a uniform scale divides out — but it is normalised for both callers
 * rather than for one, because a frame that means "rotation" should not sometimes mean something
 * else depending on who asked.
 *
 * **Uniform scale is what this makes exact.** A non-uniform one leaves shear that no per-column
 * normalise can remove, and a zero-length column is a collapsed joint with no frame to recover;
 * both keep the axis they had rather than dividing by zero. A hierarchy at unit scale divides by 1
 * and gets precisely what it got before.
 */
export function parentFrame(skeleton: Skeleton, joint: number, out: mat3): void {
  const parent = skeleton.joints[joint]?.parent ?? -1;
  if (parent < 0) {
    mat3.identity(out);
    return;
  }
  const at = parent * 16;
  mat3.set(
    out,
    skeleton.world[at] as number,
    skeleton.world[at + 1] as number,
    skeleton.world[at + 2] as number,
    skeleton.world[at + 4] as number,
    skeleton.world[at + 5] as number,
    skeleton.world[at + 6] as number,
    skeleton.world[at + 8] as number,
    skeleton.world[at + 9] as number,
    skeleton.world[at + 10] as number,
  );
  for (let column = 0; column < 3; column++) {
    const c = column * 3;
    const x = out[c] as number;
    const y = out[c + 1] as number;
    const z = out[c + 2] as number;
    const length = sizeOf(x, y, z);
    if (length <= EPSILON) continue;
    out[c] = x / length;
    out[c + 1] = y / length;
    out[c + 2] = z / length;
  }
}

/** `pose.rotation[joint] = delta · pose.rotation[joint]`, normalised. */
export function composeInto(pose: Pose, joint: number, delta: quat): void {
  const at = joint * 4;
  quat.set(
    CURRENT,
    pose.rotation[at] as number,
    pose.rotation[at + 1] as number,
    pose.rotation[at + 2] as number,
    pose.rotation[at + 3] as number,
  );
  quat.multiply(CURRENT, delta, CURRENT);
  quat.normalize(CURRENT, CURRENT);
  for (let c = 0; c < 4; c++) pose.rotation[at + c] = CURRENT[c] as number;
}

/**
 * The shortest turn from one direction onto another, both of length one.
 *
 * `quat.rotationTo` answers no turn at all where the two are within a twelfth of a degree of each other, which over a leg is a foot a
 * millimetre from where it was sent, and over a chain that is gone round and round one that never gets there.
 */
export function onto(out: quat, a: vec3, b: vec3): quat {
  const w = 1 + vec3.dot(a, b);
  /* Straight back has no shortest way, and any will do. */
  if (w < 1e-6) return quat.rotationTo(out, a, b);
  vec3.cross(ACROSS, a, b);
  quat.set(out, ACROSS[0], ACROSS[1], ACROSS[2], w);
  return quat.normalize(out, out);
}

/** The turn of a joint's parent, or none for a root: `parentFrame` as the four numbers a pose is made of. */
export function parentTurn(skeleton: Skeleton, joint: number, out: quat): void {
  parentFrame(skeleton, joint, PARENT_ROT);
  quat.normalize(out, quat.fromMat3(out, PARENT_ROT));
}

const COLUMNS = mat3.create();
const ACROSS = vec3.create();
const LOCAL_AXIS = vec3.create();
const DELTA = quat.create();
const CURRENT = quat.create();
const PARENT_ROT = mat3.create();
const INVERSE_PARENT = mat3.create();
const PARENT_QUAT = quat.create();
const INVERSE_QUAT = quat.create();
