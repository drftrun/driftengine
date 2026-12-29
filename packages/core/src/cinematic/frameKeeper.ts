/**
 * Keeps a place in the picture: whatever a shot does with the camera, a head, a hand or a door stays off the edge of the frame.
 *
 * A shot is composed for where its subject was thought to be, and people walk. Given the camera as the shot has placed it, this turns it, or moves it
 * along the picture, by the least that brings the place back inside a margin, and leaves everything else of the shot as it was.
 *
 * **What it adds depends on where the place is now, and not on how it got there.** Inside, that is nothing, and the camera is not touched to the last
 * bit. From `ease` before the margin on, the picture gives way more and more, so that it neither starts nor stops with a jerk, and the margin itself is
 * never reached. So a shot is the same at any frame rate and from wherever it is begun, there is no lag to frame around, and as the place comes back the
 * shot does.
 *
 * What is not continuous is the place itself, now and then: another head is looked at, somebody is put down elsewhere. What is needed then changes from
 * one picture to the next, and what the camera does may not. The difference is kept, and dies away in about a second with the speed the camera had. Until
 * then the place may be outside.
 *
 * What it gives up: a head that bobs is followed the more closely the further it is out, since nothing is averaged over time. A wide `ease` lets it bob in
 * the picture instead. What would make it wrong is moving where there are walls, which it knows nothing of: turn the camera there, or keep the correction
 * out of them by the place you give it.
 */
import type { Camera } from '../render/camera.ts';
import { DEG_TO_RAD, angleDelta, clamp } from '../math/scalar.ts';
import { bothWays, type FrameMargin } from './frameMeasure.ts';

/** How near to the edge a place may come, and what is done with the camera so that it comes no nearer. */
export interface FrameKeeperOptions {
  /**
   * How near to an edge the place may come, as a share of the picture's width at its sides and of its height above and below: one for both, or a pair of
   * them, for a picture with bars over it. 0.1 where absent.
   */
  readonly margin?: FrameMargin;
  /** How much further in the camera begins to give way, as the same share. 0.1 where absent. At 0 it starts and stops at once. */
  readonly ease?: FrameMargin;
  /**
   * `turn`, which is what is meant where absent, pans and tilts from where the camera stands. `move` slides it sideways and up along the picture and
   * leaves what it looks along alone, which keeps the background's lines where they were. A place behind the camera is brought in by turning only.
   */
  readonly by?: 'turn' | 'move';
  /**
   * The fastest that it follows a place outright, in radians a second where it turns and metres a second where it moves. 2 and 8 where absent. What
   * asks for more is eased into, as is a place that jumps.
   */
  readonly speed?: number;
}

/** How fast a difference dies away, in 1/seconds: half of it is gone in a third of a second, and all that shows of it in one. */
const SETTLE = 5;
/**
 * How suddenly the direction of a place may change and be followed outright, in radians a second, a second. A head that bobs in a close picture of a run is
 * under half of it. Of what is put down elsewhere, a picture at 24 a second lets two and a half degrees by, and one at 60 half of one.
 */
const SUDDEN = 25;
/** What is left of a difference when it is called none, in radians or metres. */
const NONE = 1e-7;

/** Turns or moves a camera, after its shot has placed it, by the least that keeps a place inside a margin of the picture. */
export class FrameKeeper {
  /** What was added to the camera last: how far it was turned and tilted, in radians, or moved right and up, in metres. */
  readonly correction: [number, number] = [0, 0];

  /** How much of the picture is within the margin, from the middle out, and within the easing: across and up. */
  private readonly edge: readonly [across: number, up: number];
  private readonly soft: readonly [across: number, up: number];
  private readonly isTurning: boolean;
  private readonly speed: number;

  /** What the place needs now, how fast that has been changing, and what of a jump in it is still to die away. */
  private readonly needed: [number, number] = [0, 0];
  private readonly rate: [number, number] = [0, 0];
  private readonly left: [number, number] = [0, 0];
  private readonly leftRate: [number, number] = [0, 0];
  private readonly want: [number, number] = [0, 0];
  /** Where the place is from the shot's camera, to the side and up, in radians, and how fast that was changing. */
  private readonly seen: [number, number] = [0, 0];
  private readonly seenRate: [number, number] = [0, 0];
  private isFresh = true;
  private wasFast = false;

  /** The shot's own camera, and the one that was handed back: position, yaw and pitch. */
  private readonly shot = new Float64Array(5);
  private readonly written = new Float64Array(5).fill(NaN);

  constructor({ margin = 0.1, ease = 0.1, by = 'turn', speed }: FrameKeeperOptions = {}) {
    const [margins, eases] = [bothWays(margin), bothWays(ease)];
    for (const i of [0, 1] as const)
      if (!(margins[i] >= 0) || !(eases[i] >= 0) || !(margins[i] + eases[i] <= 0.5))
        throw new RangeError(
          `FrameKeeper: a margin of ${margins[i]} and ${eases[i]} to ease into it leave no picture. Both are shares of it from each edge, 0.5 at the most together.`,
        );
    this.edge = [1 - 2 * margins[0], 1 - 2 * margins[1]];
    this.soft = [1 - 2 * (margins[0] + eases[0]), 1 - 2 * (margins[1] + eases[1])];
    this.isTurning = by === 'turn';
    this.speed = speed ?? (by === 'turn' ? 2 : 8);
  }

  /** The shot was cut, or the clock was put elsewhere: the next picture is framed at once, with nothing carried over. */
  cut(): void {
    this.isFresh = true;
  }

  /**
   * Correct the camera for this picture, after the shot has placed it and before `updateMatrices`.
   *
   * `radius` is how large the place is, in metres: 0.15 keeps a head with its hair on, where a point would keep the middle of it. **Place the camera anew
   * every picture, or leave it where this put it**: a camera nobody has touched since is taken to be the same shot still. One that is turned a little
   * further from where this left it is not told from a new shot, and what was added is added again.
   */
  update(
    camera: Camera,
    aspect: number,
    dt: number,
    x: number,
    y: number,
    z: number,
    radius = 0,
  ): void {
    const { shot, written, needed, rate, left, leftRate, want, seen, seenRate, correction } = this;
    const at = camera.position;
    const isOurs =
      camera.yaw === written[3] &&
      camera.pitch === written[4] &&
      at[0] === written[0] &&
      at[1] === written[1] &&
      at[2] === written[2];
    if (!isOurs) {
      shot[0] = at[0] ?? 0;
      shot[1] = at[1] ?? 0;
      shot[2] = at[2] ?? 0;
      shot[3] = camera.yaw;
      shot[4] = camera.pitch;
    }

    const [side, lift] = seen;
    this.needs(camera, aspect, x, y, z, radius);
    const step = Math.max(0, dt);
    const aside = angleDelta(side, seen[0]);
    const higher = seen[1] - lift;
    const isSudden =
      Math.hypot(aside - seenRate[0] * step, higher - seenRate[1] * step) > SUDDEN * step * step;
    if (step > 0) {
      seenRate[0] = this.isFresh ? 0 : aside / step;
      seenRate[1] = this.isFresh ? 0 : higher / step;
    }
    const by0 = this.isTurning ? angleDelta(needed[0], want[0]) : want[0] - needed[0];
    const by1 = want[1] - needed[1];
    needed[0] = want[0];
    needed[1] = want[1];
    if (this.isFresh) {
      rate[0] = rate[1] = left[0] = left[1] = leftRate[0] = leftRate[1] = 0;
      this.isFresh = this.wasFast = false;
    } else {
      /* A change nobody could follow is taken out of what is done now and left to die away, and the camera goes on at the speed it had. */
      const isFast = isSudden || Math.hypot(by0, by1) > this.speed * step;
      const rate0 = isFast || step === 0 ? 0 : by0 / step;
      const rate1 = isFast || step === 0 ? 0 : by1 / step;
      if (isFast) {
        left[0] -= by0;
        left[1] -= by1;
        if (this.isTurning) left[0] = angleDelta(0, left[0]);
      }
      if (isFast || this.wasFast) {
        leftRate[0] += rate[0] - rate0;
        leftRate[1] += rate[1] - rate1;
      }
      rate[0] = rate0;
      rate[1] = rate1;
      this.wasFast = isFast;
      this.settle(step);
    }

    correction[0] = needed[0] + left[0];
    correction[1] = needed[1] + left[1];
    const isNone = correction[0] === 0 && correction[1] === 0;
    if (!isNone || isOurs) {
      let [px, py, pz] = [shot[0] as number, shot[1] as number, shot[2] as number];
      camera.yaw = shot[3] as number;
      camera.pitch = shot[4] as number;
      if (!isNone && this.isTurning) {
        camera.yaw += correction[0];
        camera.pitch += correction[1];
      } else if (!isNone) {
        const [cosYaw, sinYaw] = [Math.cos(camera.yaw), Math.sin(camera.yaw)];
        const [cosPitch, sinPitch] = [Math.cos(camera.pitch), Math.sin(camera.pitch)];
        const [cosRoll, sinRoll] = [Math.cos(camera.roll), Math.sin(camera.roll)];
        const right = correction[0] * cosRoll - correction[1] * sinRoll;
        const up = correction[0] * sinRoll + correction[1] * cosRoll;
        px += cosYaw * right - sinYaw * sinPitch * up;
        py += cosPitch * up;
        pz += sinYaw * right + cosYaw * sinPitch * up;
      }
      at[0] = px;
      at[1] = py;
      at[2] = pz;
    }
    /* Read back, since a position is kept in single precision. */
    written[0] = at[0] ?? 0;
    written[1] = at[1] ?? 0;
    written[2] = at[2] ?? 0;
    written[3] = camera.yaw;
    written[4] = camera.pitch;
  }

  /** What is left of a jump after `dt` more: a spring that stops without swinging, solved and not stepped, so that it is the same in one step as in ten. */
  private settle(dt: number): void {
    // determinism: build-time — a camera is drawn and nothing a step depends on
    const fade = Math.exp(-SETTLE * dt);
    let isNone = true;
    for (let i = 0; i < 2; i += 1) {
      const slope = (this.leftRate[i] as number) + SETTLE * (this.left[i] as number);
      this.left[i] = ((this.left[i] as number) + slope * dt) * fade;
      this.leftRate[i] = ((this.leftRate[i] as number) - SETTLE * slope * dt) * fade;
      isNone &&=
        Math.abs(this.left[i] as number) < NONE && Math.abs(this.leftRate[i] as number) < NONE;
    }
    if (isNone) this.left[0] = this.left[1] = this.leftRate[0] = this.leftRate[1] = 0;
  }

  /** Into `want`: the least that has to be added to the shot's camera for the place to be where it may be. */
  private needs(
    camera: Camera,
    aspect: number,
    x: number,
    y: number,
    z: number,
    radius: number,
  ): void {
    const { shot, want, seen } = this;
    want[0] = 0;
    want[1] = 0;
    const [dx, dy, dz] = [
      x - (shot[0] as number),
      y - (shot[1] as number),
      z - (shot[2] as number),
    ];
    const far = Math.hypot(dx, dy, dz);
    if (!(far > 1e-6) || far === Infinity) return;
    const [yaw, pitch] = [shot[3] as number, shot[4] as number];
    const [cosYaw, sinYaw] = [Math.cos(yaw), Math.sin(yaw)];
    const [cosPitch, sinPitch] = [Math.cos(pitch), Math.sin(pitch)];
    const [cosRoll, sinRoll] = [Math.cos(camera.roll), Math.sin(camera.roll)];
    const level = dx * cosYaw + dz * sinYaw;
    const ahead = dx * sinYaw - dz * cosYaw;
    const above = dy * cosPitch - ahead * sinPitch;
    /* In the camera's own axes, as `Camera.updateMatrices` has them: to the right, up, and away from it. */
    const right = level * cosRoll + above * sinRoll;
    const up = above * cosRoll - level * sinRoll;
    const depth = ahead * cosPitch + dy * sinPitch;
    const tall = Math.tan((camera.fovYDeg * DEG_TO_RAD) / 2);
    const wide = tall * aspect;
    const flat = Math.hypot(right, depth);
    const side = Math.atan2(right, depth);
    const lift = Math.atan2(up, flat);
    seen[0] = side;
    seen[1] = lift;

    if (!this.isTurning) {
      want[0] = right - slid(right, depth, this.soft[0] * wide, this.edge[0] * wide, radius);
      want[1] = up - slid(up, depth, this.soft[1] * tall, this.edge[1] * tall, radius);
      return;
    }

    const near = Math.asin(Math.min(1, radius / Math.max(flat, 1e-9)));
    const toSide = give(
      side,
      Math.atan(this.soft[0] * wide) - near,
      Math.atan(this.edge[0] * wide) - near,
    );
    const toLift = give(
      lift,
      this.highest(this.soft[1] * tall, toSide, far, radius),
      this.highest(this.edge[1] * tall, toSide, far, radius),
    );
    if (toSide === side && toLift === lift) return;

    /*
     * Where in the camera's axes the place has to be, and from that the two angles that put it there. Tilting is answered first, since how high a
     * direction points does not depend on where the camera is turned to.
     */
    const [toRight, toUp, toAhead] = [
      Math.sin(toSide) * Math.cos(toLift),
      Math.sin(toLift),
      Math.cos(toSide) * Math.cos(toLift),
    ];
    const toLevel = toRight * cosRoll - toUp * sinRoll;
    const toAbove = toRight * sinRoll + toUp * cosRoll;
    const newPitch =
      Math.asin(clamp(dy / far / Math.max(Math.hypot(toAbove, toAhead), 1e-9), -1, 1)) -
      Math.atan2(toAbove, toAhead);
    const newYaw =
      Math.atan2(dx, -dz) -
      Math.atan2(toLevel, toAhead * Math.cos(newPitch) - toAbove * Math.sin(newPitch));
    want[0] = angleDelta(yaw, newYaw);
    want[1] = newPitch - pitch;
  }

  /** How high a ball may be at `side`, as an angle up from the level of the camera, to be under a plane that is `edge` high at a distance of one. */
  private highest(edge: number, side: number, far: number, radius: number): number {
    const tilt = edge * Math.cos(side);
    return (
      Math.atan(tilt) -
      Math.asin(Math.min(1, (radius * Math.hypot(1, edge)) / (far * Math.hypot(1, tilt))))
    );
  }
}

/** Where across the picture a ball may be, in metres from its middle, that is `at` now and `depth` away, with `soft` and `edge` as high at a distance of one. */
function slid(at: number, depth: number, soft: number, edge: number, radius: number): number {
  const away = Math.max(0, depth);
  return give(
    at,
    away * soft - radius * Math.hypot(1, soft),
    away * edge - radius * Math.hypot(1, edge),
  );
}

/** `at` where it is within `soft` of the middle, and from there on less and less further, never as far as `edge`. */
function give(at: number, soft: number, edge: number): number {
  const from = Math.max(0, soft);
  const room = Math.max(0, edge) - from;
  const past = Math.abs(at) - from;
  if (past <= 0) return at;
  const to = from + (room > 0 ? (past * room) / (past + room) : 0);
  return at < 0 ? -to : to;
}
