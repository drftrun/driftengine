/**
 * Where a skinned mesh is in the pose it is drawn in, which is what it is culled by.
 *
 * A mesh's own bounds are of its vertices as they were made: somebody standing. Whoever sits, lies or hangs has their head
 * elsewhere, and near the camera the head was then left out of the picture; and a palette may carry where somebody is in the
 * world as well as their pose, so by the standing box they were looked for at the origin.
 *
 * **A sphere for each joint, about the vertices it moves, taken along by the joint's matrix**, and the box of them all. A
 * vertex is a weighted middle of where its joints would each put it, so it lies in the box of them. Measured once from the
 * vertices, and then a few operations for each joint of each draw. **What it gives up** is tightness: a sphere about a forearm
 * is as wide as it is long, so somebody is drawn a little before they come into view. **What would make it wrong** is a
 * vertex that is moved by something else as well, a face's morph by a few centimetres and cloth by as far as it hangs, for
 * which `loose` is room on every side.
 */
import type { MeshData } from '@driftengine/drft';
import type { Bounds } from '../math/bounds.ts';
import { MAX_JOINTS } from './skinPalette.ts';

/** Four numbers for each joint: the middle of the box of the vertices it moves, and how far its corners are, -1 where it moves none. */
export interface SkinSpheres {
  readonly spheres: Float32Array;
  /** The mesh's own radius as it was measured, by which a caller's own bounds are told from it. */
  readonly measured: number;
}

/** What a pose's box is grown by for what the joints do not say, as a share of each sphere: dual quaternions bulge. */
const SPARE = 1.1;

/** Each joint's sphere where the pose has it, while a box is made of them. */
const posed = new Float32Array(MAX_JOINTS * 4);

/** In one walk, and about each joint's box: a character has a quarter of a million influences, and is made while a game runs. */
export function skinSpheresOf(data: MeshData, measured = 0): SkinSpheres {
  const { positions } = data;
  const low = new Float32Array(MAX_JOINTS * 3).fill(Infinity);
  const high = new Float32Array(MAX_JOINTS * 3).fill(-Infinity);
  let joints = 0;
  for (let set = 0; set < 2; set += 1) {
    const indices = set === 0 ? data.joints : data.joints2;
    const weights = set === 0 ? data.weights : data.weights2;
    if (indices === undefined || weights === undefined) continue;
    for (let i = 0; i < indices.length; i += 1) {
      if (!((weights[i] as number) > 0)) continue;
      const joint = indices[i] as number;
      if (joint >= joints) joints = Math.min(joint + 1, MAX_JOINTS);
      const at = (i >> 2) * 3;
      const k = joint * 3;
      const x = positions[at] as number;
      const y = positions[at + 1] as number;
      const z = positions[at + 2] as number;
      if (x < (low[k] as number)) low[k] = x;
      if (y < (low[k + 1] as number)) low[k + 1] = y;
      if (z < (low[k + 2] as number)) low[k + 2] = z;
      if (x > (high[k] as number)) high[k] = x;
      if (y > (high[k + 1] as number)) high[k + 1] = y;
      if (z > (high[k + 2] as number)) high[k + 2] = z;
    }
  }
  const spheres = new Float32Array(joints * 4).fill(-1);
  for (let joint = 0; joint < joints; joint += 1) {
    const [from, to] = [joint * 3, joint * 4];
    if ((low[from] as number) > (high[from] as number)) continue;
    spheres[to] = ((low[from] as number) + (high[from] as number)) / 2;
    spheres[to + 1] = ((low[from + 1] as number) + (high[from + 1] as number)) / 2;
    spheres[to + 2] = ((low[from + 2] as number) + (high[from + 2] as number)) / 2;
    spheres[to + 3] =
      Math.hypot(
        (high[from] as number) - (low[from] as number),
        (high[from + 1] as number) - (low[from + 1] as number),
        (high[from + 2] as number) - (low[from + 2] as number),
      ) / 2;
  }
  return { spheres, measured };
}

/**
 * The box of a pose, into `out`: `palette` is what the mesh is drawn with, a matrix a joint, sixteen floats, column-major, and
 * `loose` is room about it in metres. Allocates nothing.
 */
export function posedBounds(
  palette: Float32Array,
  skin: SkinSpheres,
  loose: number,
  out: Bounds,
): Bounds {
  const { spheres } = skin;
  const { min, max, centre } = out;
  const joints = Math.min(spheres.length >> 2, palette.length >> 4, MAX_JOINTS);
  let minX = Infinity;
  let minY = Infinity;
  let minZ = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  let maxZ = -Infinity;
  for (let joint = 0; joint < joints; joint += 1) {
    const k = joint * 4;
    const reach = spheres[k + 3] as number;
    if (reach < 0) continue;
    const m = joint * 16;
    const ax = palette[m] as number;
    const ay = palette[m + 1] as number;
    const az = palette[m + 2] as number;
    const bx = palette[m + 4] as number;
    const by = palette[m + 5] as number;
    const bz = palette[m + 6] as number;
    const cx = palette[m + 8] as number;
    const cy = palette[m + 9] as number;
    const cz = palette[m + 10] as number;
    const scale = Math.max(
      ax * ax + ay * ay + az * az,
      bx * bx + by * by + bz * bz,
      cx * cx + cy * cy + cz * cz,
    );
    const r = reach * SPARE * Math.sqrt(scale) + loose;
    const sx = spheres[k] as number;
    const sy = spheres[k + 1] as number;
    const sz = spheres[k + 2] as number;
    const x = ax * sx + bx * sy + cx * sz + (palette[m + 12] as number);
    const y = ay * sx + by * sy + cy * sz + (palette[m + 13] as number);
    const z = az * sx + bz * sy + cz * sz + (palette[m + 14] as number);
    posed[k] = x;
    posed[k + 1] = y;
    posed[k + 2] = z;
    posed[k + 3] = r;
    if (x - r < minX) minX = x - r;
    if (y - r < minY) minY = y - r;
    if (z - r < minZ) minZ = z - r;
    if (x + r > maxX) maxX = x + r;
    if (y + r > maxY) maxY = y + r;
    if (z + r > maxZ) maxZ = z + r;
  }
  if (minX > maxX) minX = minY = minZ = maxX = maxY = maxZ = 0;
  min[0] = minX;
  min[1] = minY;
  min[2] = minZ;
  max[0] = maxX;
  max[1] = maxY;
  max[2] = maxZ;
  centre[0] = (minX + maxX) / 2;
  centre[1] = (minY + maxY) / 2;
  centre[2] = (minZ + maxZ) / 2;
  /* About the spheres themselves, since the box's corners are empty. */
  out.radius = 0;
  for (let joint = 0; joint < joints; joint += 1) {
    const k = joint * 4;
    if ((spheres[k + 3] as number) < 0) continue;
    const x = (posed[k] as number) - (centre[0] as number);
    const y = (posed[k + 1] as number) - (centre[1] as number);
    const z = (posed[k + 2] as number) - (centre[2] as number);
    out.radius = Math.max(out.radius, Math.sqrt(x * x + y * y + z * z) + (posed[k + 3] as number));
  }
  return out;
}

/** One mesh's spheres for the meshes it was joined from, whose joints are one skeleton's: about both of what a joint moves. */
export function joinSpheres(parts: readonly SkinSpheres[], measured: number): SkinSpheres {
  const spheres = new Float32Array(Math.max(0, ...parts.map((one) => one.spheres.length))).fill(-1);
  for (const { spheres: own } of parts)
    for (let k = 0; k < own.length; k += 4) {
      const [reach, had] = [own[k + 3] as number, spheres[k + 3] as number];
      if (reach < 0) continue;
      if (had < 0) {
        spheres.set(own.subarray(k, k + 4), k);
        continue;
      }
      const to = [0, 1, 2].map((axis) => (own[k + axis] as number) - (spheres[k + axis] as number));
      const apart = Math.hypot(...to);
      if (apart + reach <= had) continue;
      if (apart + had <= reach) {
        spheres.set(own.subarray(k, k + 4), k);
        continue;
      }
      const both = (apart + reach + had) / 2;
      for (let axis = 0; axis < 3; axis += 1)
        spheres[k + axis] =
          (spheres[k + axis] as number) + ((to[axis] as number) * (both - had)) / apart;
      spheres[k + 3] = both;
    }
  return { spheres, measured };
}

/**
 * What a mesh is culled by as it is drawn now: its pose's box where it has a skeleton and a palette is set, and its own
 * otherwise. **Bounds a caller has written over are the caller's word**, and so are those of positions rewritten since, whose
 * radius is no longer the one the spheres were made beside. `clothed` is whether cloth hangs on it, which goes as far again.
 */
export function boundsAsDrawn(
  mesh: { readonly bounds: Bounds; readonly skinSpheres: SkinSpheres | null },
  palette: Float32Array | null,
  clothed: boolean,
  out: Bounds,
): Bounds {
  const { bounds, skinSpheres } = mesh;
  if (skinSpheres === null || palette === null || bounds.radius !== skinSpheres.measured)
    return bounds;
  return posedBounds(palette, skinSpheres, clothed ? skinSpheres.measured : 0, out);
}
