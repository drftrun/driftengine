/**
 * A flat mirror any material can show: the scene drawn once more by the frame's camera standing on the
 * other side of a plane, kept with a blur chain, and read by `SurfaceMaterial.mirror` at the
 * material's own roughness. A wet street, a polished floor, a lacquered table, a looking glass.
 *
 * **Three mirrors exist and each answers a different question.** Water and a wet film read
 * `beginPlanarReflection`'s picture, which is drawn in the colours of the screen and held at one
 * height. `screenSpaceReflections` finds in the frame what the frame already holds, at no second drawing
 * of the world, and shows nothing that is off the screen, hidden, or under four samples. This one draws
 * the world again, so it shows what stands behind the camera and works under multisampling on
 * both backends.
 *
 * **It holds light, not display pixels**, as a scene capture does (`sceneCapture.ts`), since a
 * surface lights itself with it: half floats under `hdrScene`, otherwise bytes on the sRGB curve, which
 * keep the dark half of a room from banding. It is antialiased at the frame's own sample count.
 *
 * **What it costs** is the world drawn twice: the CPU of submitting it, whatever the resolution, and
 * the GPU of shading it at `resolution` squared of the frame, with a third more for the chain. A
 * surface showing it pays one read when it is smooth and four when it is not. So leave out of the
 * second drawing what no mirror would miss, and draw it every other frame where nothing moves.
 *
 * **What it gives up.** One plane a mirror, and a surface that leaves its plane shows less of it, to none
 * at `reach`. The blur is the surface's roughness and not how far off a thing stands, so what touches a
 * rough floor is as soft there as what hangs above it. A mirror seen in a mirror shows its surroundings
 * and no second picture. And it is the mesh pass alone, as a capture is: sky, water and particles are in
 * it only if the callback draws them.
 */
import type { Camera } from './camera.ts';
import { reflectionTargetSize, type ReflectionSize } from './planarReflectionDraw.ts';

/**
 * A mirror on the device, from `createMirror`. Opaque, for the reason `MeshHandle` gives.
 */
/* eslint-disable-next-line @typescript-eslint/no-empty-object-type -- opaque by design */
export interface MirrorHandle {
  /* Deliberately empty, for the weak-type reason `MeshHandle` explains. */
}

/** How a mirror is made. */
export interface MirrorOptions {
  /**
   * Its size as a share of the frame's, 0.1 to 1. Default 0.5: a quarter of the frame's pixels, which
   * a surface with any roughness hides. 1 is for a looking glass.
   */
  readonly resolution?: number;
}

/** The plane a mirror lies in: any point on it, and which way it faces. */
export interface MirrorPlane {
  readonly point: readonly [number, number, number];
  /** Either way round: the side the camera is on is the side that is seen. */
  readonly normal: readonly [number, number, number];
}

/** A material's mirror: whose picture it shows, and how. */
export interface SurfaceMirror {
  readonly of: MirrorHandle;
  /** How much of what it reflects is the mirror, the rest its environment. 0 to 1, default 1. */
  readonly strength?: number;
  /** Metres off the plane at which a point shows none of it. Default 0.05. */
  readonly reach?: number;
}

/** What a picture is blurred and bent as though it stood this far past the surface, in metres. */
export const MIRROR_DISTANCE = 1;
/** Half the height of the view one metre off, upside down: a lens of 67 degrees, near every game's. */
export const MIRROR_LENS = 0.75;

/** Floats `packSurfaceMirror` writes: two vectors. */
export const MIRROR_FLOATS = 8;
/** The least and the most a mirror's `resolution` may be. */
export const MIRROR_RESOLUTION = { least: 0.1, most: 1 } as const;
/**
 * How far past its plane a mirror's own drawing begins, in metres. **Past, where water's begins a
 * little before**: the surface that shows the mirror lies in the plane, and one seen from both sides
 * would stand in front of everything it reflects.
 */
const CLIP_PAST = 0.002;

/** A mirror's resolution, held to its range; the default for one that is not a number. */
export function mirrorResolution(asked: number | undefined): number {
  if (asked === undefined || !Number.isFinite(asked)) return 0.5;
  return Math.min(MIRROR_RESOLUTION.most, Math.max(MIRROR_RESOLUTION.least, asked));
}

/** What each side of a picture is a whole number of, so its first five levels halve exactly. */
const MIRROR_BLOCK = 32;

/**
 * The size of a picture for a frame this large: `resolution` of it, each side up to the next whole
 * block. **A side that does not halve exactly moves the picture as it blurs it**, and by another
 * amount on each backend: a level of eleven texels out of twenty-three leaves one out, and a wide lamp
 * in a rough floor stood a few pixels apart on the two. The camera's own projection is what the picture
 * is drawn and read by, so its texels may be a little out of square and nothing is stretched.
 */
export function mirrorSize(
  frameWidth: number,
  frameHeight: number,
  resolution: number,
  maxTextureSize: number,
  out: ReflectionSize,
): ReflectionSize {
  const size = reflectionTargetSize(frameWidth, frameHeight, resolution, maxTextureSize, out);
  const most = Math.max(MIRROR_BLOCK, Math.floor(maxTextureSize / MIRROR_BLOCK) * MIRROR_BLOCK);
  size.width = Math.min(most, Math.ceil(size.width / MIRROR_BLOCK) * MIRROR_BLOCK);
  size.height = Math.min(most, Math.ceil(size.height / MIRROR_BLOCK) * MIRROR_BLOCK);
  return size;
}

/** The whole levels a picture's chain has, one texel the last. */
export function mirrorLevels(size: ReflectionSize): number {
  return Math.floor(Math.log2(Math.max(size.width, size.height, 1))) + 1;
}

/**
 * The plane into `out` as its unit normal and its offset, `dot(p, xyz) + w`, turned to the side `eye`
 * is on. False for a normal that is no direction, or an eye in the plane itself, which sees none of it.
 */
export function orientMirror(
  plane: MirrorPlane,
  eye: ArrayLike<number>,
  out: Float32Array,
): boolean {
  const length = Math.hypot(plane.normal[0], plane.normal[1], plane.normal[2]);
  if (!(length > 1e-6) || !Number.isFinite(length)) return false;
  const x = plane.normal[0] / length;
  const y = plane.normal[1] / length;
  const z = plane.normal[2] / length;
  const offset = -(x * plane.point[0] + y * plane.point[1] + z * plane.point[2]);
  const height = x * (eye[0] as number) + y * (eye[1] as number) + z * (eye[2] as number) + offset;
  if (!(Math.abs(height) > 1e-4)) return false;
  const side = height < 0 ? -1 : 1;
  out[0] = x * side;
  out[1] = y * side;
  out[2] = z * side;
  out[3] = offset * side;
  return true;
}

/** Whether two planes are one, to the bit. */
export function samePlane(a: ArrayLike<number>, b: ArrayLike<number>): boolean {
  return a[0] === b[0] && a[1] === b[1] && a[2] === b[2] && a[3] === b[3];
}

const view = new Float32Array(16);
const projection = new Float32Array(16);

/**
 * Stand `out` on the other side of the plane, looking where `source` looks, with its lens.
 *
 * **A camera and not a reflection**: its axes are right-handed, so triangles keep their winding and every
 * pass draws as it does for any camera. What that changes over is left and right, which the surface
 * puts back when it reads the picture. An off-axis lens is changed over with it.
 */
export function mirrorAcross(source: Camera, plane: ArrayLike<number>, out: Camera): void {
  const nx = plane[0] as number;
  const ny = plane[1] as number;
  const nz = plane[2] as number;
  const v = source.view;
  for (let row = 0; row < 3; row++) {
    const x = v[row] as number;
    const y = v[row + 4] as number;
    const z = v[row + 8] as number;
    const along = 2 * (x * nx + y * ny + z * nz);
    /* The first row is the camera's right, turned round so the three stay right-handed. */
    const turned = row === 0 ? -1 : 1;
    view[row] = turned * (x - along * nx);
    view[row + 4] = turned * (y - along * ny);
    view[row + 8] = turned * (z - along * nz);
    view[row * 4 + 3] = 0;
  }
  const ex = source.position[0] as number;
  const ey = source.position[1] as number;
  const ez = source.position[2] as number;
  const height = 2 * (ex * nx + ey * ny + ez * nz + (plane[3] as number));
  const mx = ex - height * nx;
  const my = ey - height * ny;
  const mz = ez - height * nz;
  for (let row = 0; row < 3; row++) {
    view[row + 12] = -(
      (view[row] as number) * mx +
      (view[row + 4] as number) * my +
      (view[row + 8] as number) * mz
    );
  }
  view[15] = 1;
  projection.set(source.projection);
  projection[8] = -(projection[8] as number);
  out.adoptView(view, projection);
  out.fovYDeg = source.fovYDeg;
  out.near = source.near;
  out.far = source.far;
  /* And as angles, for a caller that updates the matrices itself: the same view either way. */
  const fy = -(view[6] as number);
  out.pitch = Math.asin(Math.min(1, Math.max(-1, fy)));
  out.yaw = Math.atan2(-(view[2] as number), view[10] as number);
  const cosYaw = Math.cos(out.yaw);
  const sinYaw = Math.sin(out.yaw);
  const sinPitch = Math.sin(out.pitch);
  const rx = view[0] as number;
  const ry = view[4] as number;
  const rz = view[8] as number;
  out.roll = Math.atan2(
    rx * -sinYaw * sinPitch + ry * Math.cos(out.pitch) + rz * cosYaw * sinPitch,
    rx * cosYaw + rz * sinYaw,
  );
}

/** The half of the world a mirror draws, as `dot(vec4(p, 1), out) >= 0`: what is in front of it. */
export function mirrorClip(plane: ArrayLike<number>, out: Float32Array): void {
  out[0] = plane[0] as number;
  out[1] = plane[1] as number;
  out[2] = plane[2] as number;
  out[3] = (plane[3] as number) - CLIP_PAST;
}

/**
 * What the lit stage reads of a material's mirror into `out`, or zeros where it shows none.
 * `rowsDown` says whether the frame's first row of pixels is its top, which is WebGPU's way and not
 * WebGL2's; the picture itself runs from its top on both.
 */
export function packSurfaceMirror(
  mirror: SurfaceMirror | null,
  plane: ArrayLike<number> | null,
  frameWidth: number,
  frameHeight: number,
  rowsDown: boolean,
  out: Float32Array,
): boolean {
  out.fill(0);
  const strength = Math.min(1, Math.max(0, mirror?.strength ?? 1));
  if (mirror === null || plane === null || !(strength > 0)) return false;
  out[0] = plane[0] as number;
  out[1] = plane[1] as number;
  out[2] = plane[2] as number;
  out[3] = plane[3] as number;
  /* Left and right are always changed over: see `mirrorAcross`. */
  out[4] = -1 / Math.max(1, frameWidth);
  out[5] = (rowsDown ? 1 : -1) / Math.max(1, frameHeight);
  out[6] = strength;
  out[7] = Math.max(1e-4, mirror.reach ?? 0.05);
  return true;
}
