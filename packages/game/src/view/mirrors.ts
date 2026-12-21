/**
 * Flat things that show the game itself: a polished floor, a wet street, a looking glass.
 *
 * **A plane is drawn once, whoever lies in it**: a floor of a hundred tiles is one mirror, and so is a floor of two
 * materials. Each is the whole scene drawn again, so there are as many as the device is given, and the ones that are largest
 * to whoever looks have them, a looking glass before a wet street. The rest show their surroundings, as they did before anything was a mirror.
 */
import type { Camera, MirrorHandle, MirrorPlane, RendererApi, Vec3 } from '@driftengine/core';

/** How many mirrors there may be in a frame, and how large each is beside the picture. See `mirrorsFor` in `quality.ts`. */
export interface MirrorCare {
  readonly most: number;
  readonly resolution: number;
}

/** A flat side that asks for a mirror: where its middle is, which way it faces, and how far it goes from there. */
export interface FlatSide {
  readonly point: [number, number, number];
  readonly normal: [number, number, number];
  reach: number;
  /** How much it would be missed: near 1 for a looking glass, and little for a street that is only damp. */
  readonly polish: number;
  /** The mirror it was given this frame, or null where others had them. */
  shown: MirrorHandle | null;
}

export const flatSide = (polish = 1): FlatSide => ({
  point: [0, 0, 0],
  normal: [0, 1, 0],
  reach: 0,
  polish,
  shown: null,
});

/** Which way a shape is flat, of its own axes, or null for one that is not. */
export function flatAxis(kind: string, size: readonly [number, number, number]): 0 | 1 | 2 | null {
  if (kind === 'plane' || kind === 'cylinder') return 1;
  if (kind !== 'box') return null;
  const [x, y, z] = size.map(Math.abs) as [number, number, number];
  /* The thinnest way through it, and for a cube the top: that is what is looked at in one. */
  if (x < y && x < z) return 0;
  return z < y && z < x ? 2 : 1;
}

/**
 * The flat side of a shape that faces the eye, for where it is drawn: a placement, its size, and the axis it is flat along.
 * False where the eye is between its two sides, and sees neither.
 */
export function facing(
  at: ArrayLike<number>,
  offset: number,
  size: readonly [number, number, number],
  axis: 0 | 1 | 2,
  eye: ArrayLike<number>,
  out: FlatSide,
): boolean {
  const c = offset + axis * 4;
  const [x, y, z] = [at[c] as number, at[c + 1] as number, at[c + 2] as number];
  const long = Math.hypot(x, y, z);
  if (!(long > 1e-6)) return false;
  let height = 0;
  for (let i = 0; i < 3; i += 1) {
    out.normal[i] = (at[c + i] as number) / long;
    out.point[i] = at[offset + 12 + i] as number;
    height += (out.normal[i] as number) * ((eye[i] as number) - (out.point[i] as number));
  }
  const half = (Math.abs(size[axis]) / 2) * long;
  if (Math.abs(height) <= half) return false;
  const side = height < 0 ? -1 : 1;
  for (let i = 0; i < 3; i += 1) {
    out.normal[i] = (out.normal[i] as number) * side;
    out.point[i] = (out.point[i] as number) + (out.normal[i] as number) * half;
  }
  const along = (k: number): number =>
    (Math.abs(size[k] as number) / 2) *
    Math.hypot(
      at[offset + k * 4] as number,
      at[offset + k * 4 + 1] as number,
      at[offset + k * 4 + 2] as number,
    );
  out.reach = Math.hypot(along((axis + 1) % 3), along((axis + 2) % 3));
  return true;
}

/** How far apart two planes may be and be one, in metres, and how far two may lean from each other. */
const NEAR = 0.004;
const STRAIGHT = 0.9998;

const offsetOf = ({ point, normal }: MirrorPlane): number =>
  point[0] * normal[0] + point[1] * normal[1] + point[2] * normal[2];

/** Whether two flat sides lie in one plane and face one way. */
export function together(a: MirrorPlane, b: MirrorPlane): boolean {
  const along = a.normal[0] * b.normal[0] + a.normal[1] * b.normal[1] + a.normal[2] * b.normal[2];
  return along > STRAIGHT && Math.abs(offsetOf(a) - offsetOf(b)) < NEAR;
}

/** How much of the picture a side may fill, roughly, by how much it would be missed: nothing for one that is behind whoever looks. */
export function largeness(side: FlatSide, camera: Camera): number {
  const { point, reach } = side;
  const [dx, dy, dz] = [0, 1, 2].map(
    (i) => (point[i] as number) - (camera.position[i] as number),
  ) as [number, number, number];
  const ahead =
    dx * (camera.forward[0] as number) +
    dy * (camera.forward[1] as number) +
    dz * (camera.forward[2] as number);
  if (ahead < -reach) return 0;
  const far = Math.max(0.1, Math.hypot(dx, dy, dz) - reach * 0.7);
  return (reach / far) * side.polish;
}

export class Mirrors {
  private readonly kept: MirrorHandle[] = [];
  private readonly asked: FlatSide[] = [];

  constructor(
    private readonly renderer: RendererApi,
    private care: MirrorCare,
  ) {}

  /** How many and how fine, as a new grade says: the mirrors made at another resolution go, to be made again when drawn. */
  setCare(care: MirrorCare): void {
    if (care.resolution !== this.care.resolution) {
      for (const one of this.kept) this.renderer.disposeMirror(one);
      this.kept.length = 0;
    }
    this.care = care;
  }

  /** Whether there are any at all on this device, before anybody works out where theirs would be. */
  get any(): boolean {
    return this.care.most > 0;
  }

  ask(side: FlatSide): void {
    side.shown = null;
    this.asked.push(side);
  }

  /** Draw the largest of what was asked for since the last time, each once, and tell each side which is its own. */
  draw(camera: Camera, horizon: Vec3, world: (eye: Camera) => void): void {
    const { asked, kept, care } = this;
    asked.sort((a, b) => largeness(b, camera) - largeness(a, camera));
    let drawn = 0;
    for (let i = 0; i < asked.length; i += 1) {
      const side = asked[i] as FlatSide;
      if (side.shown !== null) continue;
      if (drawn >= care.most || largeness(side, camera) <= 0) break;
      let one = kept[drawn];
      if (one === undefined)
        kept.push((one = this.renderer.createMirror({ resolution: care.resolution })));
      if (!this.renderer.drawMirror(one, camera, side, horizon, world)) continue;
      drawn += 1;
      for (let k = i; k < asked.length; k += 1) {
        const other = asked[k] as FlatSide;
        if (other.shown === null && together(side, other)) other.shown = one;
      }
    }
    asked.length = 0;
  }

  dispose(): void {
    for (const one of this.kept) this.renderer.disposeMirror(one);
    this.kept.length = 0;
  }
}
