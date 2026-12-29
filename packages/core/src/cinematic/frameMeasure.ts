/**
 * How far outside a margin of the picture a place was: of one picture, and over a whole shot.
 *
 * For a test of a shot, or a script that goes through a film before anybody watches it. It reads the matrices a frame is drawn with and nothing of who made
 * them, so it says the same of a camera that was kept by `FrameKeeper`, of one that was not, and of one a headset gave.
 */
import type { Camera } from '../render/camera.ts';

/** A share of the picture that is kept free from each edge: one for all of them, or one at the sides and one above and below. */
export type FrameMargin = number | readonly [sides: number, aboveBelow: number];

export const bothWays = (margin: FrameMargin): readonly [sides: number, aboveBelow: number] =>
  typeof margin === 'number' ? [margin, margin] : margin;

/**
 * How far past a margin a place is, as a share of the picture: 0 inside it, 0.1 where it is a tenth of the picture's width or height too far out, and
 * `Infinity` where it is behind the camera. Of its two ways out the further one is said. Call it after `updateMatrices`.
 *
 * `margin` is a share from each edge, as `FrameKeeper` has it, and at 0 it is the edge of the picture. `radius` is how large the place is, in metres.
 */
export function outsideFrame(
  camera: Pick<Camera, 'viewProjection' | 'projection'>,
  margin: FrameMargin,
  x: number,
  y: number,
  z: number,
  radius = 0,
): number {
  const m = camera.viewProjection;
  const w = m[3] * x + m[7] * y + m[11] * z + m[15];
  if (!(w > 1e-6)) return Infinity;
  const across = Math.abs(m[0] * x + m[4] * y + m[8] * z + m[12]);
  const up = Math.abs(m[1] * x + m[5] * y + m[9] * z + m[13]);
  /* A ball reaches past its middle by its radius square to the edge it is nearest to, and not square to the way it is looked at. */
  const sides = 1 - 2 * (typeof margin === 'number' ? margin : margin[0]);
  const height = 1 - 2 * (typeof margin === 'number' ? margin : margin[1]);
  const wide = radius * Math.hypot(camera.projection[0], sides);
  const tall = radius * Math.hypot(camera.projection[5], height);
  return Math.max(0, (across + wide) / w - sides, (up + tall) / w - height) / 2;
}

/** A shot, picture by picture, and what of it a place was outside. */
export class FrameMeasure {
  /** The furthest it was outside, as `outsideFrame` says it, and when, in seconds from the first picture. */
  worst = 0;
  worstAtSec = 0;
  /** For how long it was outside at all, and how long the shot has been, in seconds. */
  outsideSec = 0;
  seconds = 0;
  /** The most the camera turned from one picture to the next, in radians, and moved, in metres: a jump is a number here that nothing else is near. */
  turned = 0;
  moved = 0;
  private readonly before = new Float64Array(6).fill(NaN);

  constructor(
    readonly margin: FrameMargin,
    readonly radius = 0,
  ) {}

  /** One picture, `dt` seconds after the one before it. Call it after `updateMatrices`. */
  add(camera: Camera, dt: number, x: number, y: number, z: number): void {
    const { before } = this;
    const [at, ahead] = [camera.position, camera.forward];
    const isFirst = Number.isNaN(before[0]);
    if (!isFirst) {
      this.seconds += dt;
      const along =
        ahead[0] * (before[3] as number) +
        ahead[1] * (before[4] as number) +
        ahead[2] * (before[5] as number);
      const across = Math.hypot(
        ahead[1] * (before[5] as number) - ahead[2] * (before[4] as number),
        ahead[2] * (before[3] as number) - ahead[0] * (before[5] as number),
        ahead[0] * (before[4] as number) - ahead[1] * (before[3] as number),
      );
      this.turned = Math.max(this.turned, Math.atan2(across, along));
      this.moved = Math.max(
        this.moved,
        Math.hypot(
          at[0] - (before[0] as number),
          at[1] - (before[1] as number),
          at[2] - (before[2] as number),
        ),
      );
    }
    before[0] = at[0];
    before[1] = at[1];
    before[2] = at[2];
    before[3] = ahead[0];
    before[4] = ahead[1];
    before[5] = ahead[2];
    const outside = outsideFrame(camera, this.margin, x, y, z, this.radius);
    if (outside === 0) return;
    if (!isFirst) this.outsideSec += dt;
    if (outside <= this.worst) return;
    this.worst = outside;
    this.worstAtSec = this.seconds;
  }
}
