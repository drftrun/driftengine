/**
 * The part of the screen a light volume's hull can cover: what a run of volumes marched at half size is added back
 * over (`lightVolumeHalf.ts`, `backend/webgpu/halfVolumes.ts`), so the composite costs what the beams cover rather than
 * the whole frame. Measured on WebGPU at 2520 by 1575 with four samples, a whole-frame composite cost about what one
 * small beam had cost to march whole.
 *
 * The eight corners of the hull's box, through its model and the camera, as normalised device coordinates with y up,
 * clamped to the screen: `[xMin, yMin, xMax, yMax]`. **False where any corner is at or behind the eye**, because such a
 * point projects to the wrong side of the screen and the rectangle of the rest is then not a bound; the whole screen is
 * the answer there, and it is the case where the beam is all around the camera anyway. A box wholly beside the screen
 * comes back with its maximum at or below its minimum, which covers nothing.
 */
import { mat4, vec4 } from 'gl-matrix';
import type { ReadonlyMat4 } from 'gl-matrix';
import type { Bounds } from '../math/bounds.ts';

/** Nearer the eye than this in clip w is taken as behind it. */
const IN_FRONT = 1e-4;

const toClip = mat4.create();
const corner = vec4.create();

export function volumeScreenRect(
  bounds: Bounds,
  model: ReadonlyMat4,
  viewProjection: ReadonlyMat4,
  out: Float32Array,
): boolean {
  mat4.multiply(toClip, viewProjection, model);
  let xMin = Infinity;
  let yMin = Infinity;
  let xMax = -Infinity;
  let yMax = -Infinity;
  for (let i = 0; i < 8; i++) {
    vec4.set(
      corner,
      (i & 1) === 0 ? (bounds.min[0] ?? 0) : (bounds.max[0] ?? 0),
      (i & 2) === 0 ? (bounds.min[1] ?? 0) : (bounds.max[1] ?? 0),
      (i & 4) === 0 ? (bounds.min[2] ?? 0) : (bounds.max[2] ?? 0),
      1,
    );
    vec4.transformMat4(corner, corner, toClip);
    const w = corner[3] ?? 0;
    if (w <= IN_FRONT) return false;
    const x = (corner[0] ?? 0) / w;
    const y = (corner[1] ?? 0) / w;
    if (x < xMin) xMin = x;
    if (x > xMax) xMax = x;
    if (y < yMin) yMin = y;
    if (y > yMax) yMax = y;
  }
  out[0] = Math.min(Math.max(xMin, -1), 1);
  out[1] = Math.min(Math.max(yMin, -1), 1);
  out[2] = Math.min(Math.max(xMax, -1), 1);
  out[3] = Math.min(Math.max(yMax, -1), 1);
  return true;
}

/** Widen `run` to take in `rect`, both `[xMin, yMin, xMax, yMax]`; an empty run is one whose maximum is below its minimum. */
export function widenRect(run: Float32Array, rect: Float32Array): void {
  run[0] = Math.min(run[0] ?? 1, rect[0] ?? 1);
  run[1] = Math.min(run[1] ?? 1, rect[1] ?? 1);
  run[2] = Math.max(run[2] ?? -1, rect[2] ?? -1);
  run[3] = Math.max(run[3] ?? -1, rect[3] ?? -1);
}

/** A run covering nothing yet. */
export function emptyRect(run: Float32Array): void {
  run[0] = 1;
  run[1] = 1;
  run[2] = -1;
  run[3] = -1;
}

/**
 * A run as a pixel rectangle `[x, y, width, height]` of a target this size, widened by `pad` pixels for the upsample's
 * reach and clamped to the target; `yDown` for a target whose origin is its top left, as WebGPU's scissor is. False
 * where it covers nothing, and then there is nothing to add.
 */
export function rectPixels(
  run: Float32Array,
  width: number,
  height: number,
  yDown: boolean,
  pad: number,
  out: Int32Array,
): boolean {
  const xMin = run[0] ?? 1;
  const yMin = run[1] ?? 1;
  const xMax = run[2] ?? -1;
  const yMax = run[3] ?? -1;
  if (xMax <= xMin || yMax <= yMin) return false;
  const x0 = Math.max(0, Math.floor(((xMin + 1) / 2) * width) - pad);
  const x1 = Math.min(width, Math.ceil(((xMax + 1) / 2) * width) + pad);
  const low = yDown ? (1 - yMax) / 2 : (yMin + 1) / 2;
  const high = yDown ? (1 - yMin) / 2 : (yMax + 1) / 2;
  const y0 = Math.max(0, Math.floor(low * height) - pad);
  const y1 = Math.min(height, Math.ceil(high * height) + pad);
  if (x1 <= x0 || y1 <= y0) return false;
  out[0] = x0;
  out[1] = y0;
  out[2] = x1 - x0;
  out[3] = y1 - y0;
  return true;
}
