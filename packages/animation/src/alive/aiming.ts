/**
 * Somebody who aims, over whatever their legs do: the trunk turned to it as far as a trunk goes, the head after it, what they hold steady before them, and thrown up and
 * back by a shot.
 *
 * What is held is not where the hands are. **It has a frame of its own**, between the shoulders and along the line that is aimed, and the hands are put on it by `ArmReach`: with the thing told by
 * the hand it swings with every stride and points where an arm happens to. `held` gives a hand its place on it.
 *
 * What it gives up is the feet: what is more than a trunk's turn round is for whoever moves the body. What would make it wrong is a recorded stance of its own for each thing that is aimed, which has all of
 * this in it, and wants `PoseLayer`.
 */
import type { Joint } from '@driftengine/drft';

import { sizeOf } from '../ikMath.ts';
import type { Pose } from '../pose.ts';
import { asBody, size, spot, standAt } from './bodyPlace.ts';
import type { PersonJoints } from './standing.ts';
import {
  aboutInto,
  joinInto,
  jointOf,
  places,
  standIn,
  trunkOf,
  turnInto,
  turns,
  within,
  withinInto,
} from './standing.ts';

/** How far their trunk and their head turn to aim, and how they stand to the line. */
export interface AimingOptions {
  /** How far a chest turns from the way the body faces, and a head from that, in degrees. 72 and 60 unless said. */
  readonly turns?: number;
  readonly looks?: number;
  /** How far the chest is turned from the line, to its left, in degrees: the shoulder that a stock is in goes back. Nought unless said. */
  readonly blade?: number;
  /** Where the eye is that they aim with, in the model as it was built: for `sights`. */
  readonly eye?: ArrayLike<number>;
}
/** What is known of them on a frame. One object may be kept and written to again. */
export interface AimingNow {
  /** Which way they aim, in the world, of any length. */
  readonly along: ArrayLike<number>;
  /** How much they do, 0 to 1. Let it come and go over a fifth of a second. */
  readonly up: number;
  /**
   * How much what they hold is before their eye and not before their chest, 0 to 1. `held` is told from the eye then, with the sights at so far along +z. **Aimed from the chest a weapon is a hand's breadth or two under the eye that looks
   * along it**, and right by every number there is.
   */
  readonly sights?: number;
}
/** What a shot does to what is held: thrown up and to its left, in degrees, and back, in metres. */
export interface Kick {
  readonly up?: number;
  readonly aside?: number;
  readonly back?: number;
}

const RAD = Math.PI / 180;
/** How soon a trunk is round, a second. */
const ROUND = 12;
/** How much of how they aim is in the chest: the rest is the stride they go at, which is to be seen. */
const OWN = 0.78;
/** How much of up and down a back does, and a head. */
const [BACK, HEAD] = [0.3, 0.85];
/** The shoulders go up and down under it: how soon it is where they are, a second. */
const FLOATS = 24;
/** How quick what is kicked comes back, in radians a second. Critically damped, it never goes past. */
const COMES = 17;
/** How far a head goes down to what is before its eye, in radians. */
const CHEEK = 0.13;
/** How much of a kick a trunk is moved by, in radians a metre. */
const SHOVED = 2.2;

const way = new Float64Array(3);
const turn = new Float64Array(4);
const goal = new Float64Array(4);
const at = new Float64Array(4);
const wants = new Float64Array(4);
const part = new Float64Array(4);
const above = new Float64Array(4);

/** Somebody who aims over whatever their legs do: the trunk turned to the line, what they hold steady along it, and thrown up and back by a shot. `step` turns the pose, `held` says where a hand goes. */
export class Aiming {
  /** What is held is told in this: its place in the model and its turn, seven numbers, +z along the line it is aimed along. Good after `step`. */
  readonly frame = new Float64Array(7);
  private readonly trunk: readonly number[];
  private readonly neck: number;
  private readonly head: number;
  private readonly shoulders: readonly [number, number];
  /** How the chest and the head are turned as they were built. */
  private readonly chestRest: Float64Array;
  private readonly headRest: Float64Array;
  private readonly most: number;
  private readonly looks: number;
  private readonly blade: number;
  /** Where that eye is in the head. */
  private readonly eye: Float64Array | null = null;
  private round = 0;
  /** Up, aside and back: where each is and how fast it goes. */
  private readonly kicked = new Float64Array(6);
  private readonly middle = new Float64Array(3);
  private isSet = false;

  /** `rest` is the skeleton standing as it was built, looking along +z. */
  constructor(
    private readonly joints: readonly Joint[],
    person: PersonJoints,
    rest: Pose,
    { turns: most = 72, looks = 60, blade = 0, eye }: AimingOptions = {},
  ) {
    this.trunk = trunkOf(joints, person).trunk;
    if (this.trunk.length === 0)
      throw new Error(
        'Aiming: nothing of this skeleton is between its hips and its neck, so it has nothing to turn',
      );
    this.neck = jointOf(joints, person.neck);
    this.head = jointOf(joints, person.head);
    this.shoulders = [
      jointOf(joints, person.left.upperArm),
      jointOf(joints, person.right.upperArm),
    ];
    this.most = most * RAD;
    this.looks = looks * RAD;
    this.blade = blade * RAD;
    standIn(joints, rest);
    const chest = this.trunk.at(-1) as number;
    this.chestRest = turns.slice(chest * 4, chest * 4 + 4);
    this.headRest = turns.slice(this.head * 4, this.head * 4 + 4);
    if (eye !== undefined) {
      const [x, y, z] = [0, 1, 2].map(
        (c) => (eye[c] as number) - (places[this.head * 3 + c] as number),
      );
      const { headRest: h } = this;
      const back = Float64Array.from([
        -(h[0] as number),
        -(h[1] as number),
        -(h[2] as number),
        h[3] as number,
      ]);
      this.eye = new Float64Array(3);
      turnInto(this.eye, 0, back, 0, x as number, y as number, z as number);
    }
  }

  /** A shot: what is held is thrown so far, a twentieth of a second from now, and comes back. */
  kick({ up = 0, aside = 0, back = 0 }: Kick): void {
    /* From rest a speed of `x * COMES * e` takes a spring that does not go past to `x`. */
    const by = COMES * Math.E;
    this.kicked[1] = (this.kicked[1] as number) + up * RAD * by;
    this.kicked[3] = (this.kicked[3] as number) + aside * RAD * by;
    this.kicked[5] = (this.kicked[5] as number) + back * by;
  }

  /** What is held is where they are at once: they were put somewhere else. */
  forget(): void {
    this.isSet = false;
    this.kicked.fill(0);
  }

  /** On by `dtSec`, and the trunk and the head turned in `pose`: after the legs and before the arms. `m` is where the body is, as a matrix of one size every way. */
  step(
    pose: Pose,
    m: ArrayLike<number>,
    dtSec: number,
    { along, up, sights = 0 }: AimingNow,
  ): void {
    const { joints, trunk, neck, head, kicked } = this;
    standAt(m);
    asBody(along[0] as number, along[1] as number, along[2] as number);
    const yaw = Math.atan2(spot[0] as number, spot[2] as number);
    const pitch = Math.atan2(spot[1] as number, sizeOf(spot[0] as number, 0, spot[2] as number));
    for (let i = 0; i < 6; i += 2) this.comes(i, dtSec);
    const much = within(up, 0, 1);
    const to = within(yaw, -this.most, this.most) * much;
    this.round += (to - this.round) * (1 - Math.exp(-ROUND * dtSec));
    standIn(joints, pose);
    if (much > 0) {
      const back = (kicked[4] as number) * SHOVED;
      /* The chest as somebody who stands and aims has it, and some of how the stride has it. */
      eulerInto(goal, this.round + this.blade * much, -pitch * BACK * much - back);
      joinInto(goal, 0, goal, 0, this.chestRest, 0);
      const chest = trunk[trunk.length - 1] as number;
      for (let c = 0; c < 4; c += 1) at[c] = turns[chest * 4 + c] as number;
      mixInto(goal, at, goal, OWN * much);
      /* What turns the chest from how it is to that, shared among all there are up to it, each on those under it. */
      undoInto(wants, goal, at);
      for (let i = 0; i < trunk.length; i += 1) {
        const j = trunk[i] as number;
        const { parent } = joints[j] as Joint;
        partInto(part, wants, i / trunk.length);
        joinInto(above, 0, part, 0, turns, parent * 4);
        partInto(part, wants, (i + 1) / trunk.length);
        joinInto(part, 0, part, 0, turns, j * 4);
        withinInto(pose.rotation, j * 4, above, 0, part, 0);
      }
      /* The head after the line, from where the chest is, half of it by the neck. */
      joinInto(above, 0, wants, 0, turns, (joints[neck] as Joint).parent * 4);
      const far = this.round + within(yaw - this.round, -this.looks, this.looks) * much;
      eulerInto(goal, far, -pitch * HEAD * much + CHEEK * within(sights, 0, 1) * much);
      joinInto(goal, 0, goal, 0, this.headRest, 0);
      joinInto(at, 0, wants, 0, turns, head * 4);
      mixInto(goal, at, goal, 0.94 * much);
      undoInto(part, goal, at);
      partInto(turn, part, 0.5);
      joinInto(at, 0, wants, 0, turns, neck * 4);
      joinInto(at, 0, turn, 0, at, 0);
      withinInto(pose.rotation, neck * 4, above, 0, at, 0);
      withinInto(pose.rotation, head * 4, at, 0, goal, 0);
      standIn(joints, pose);
    }
    /* Between the shoulders, a little behind them: they go up and down under it. */
    const floats = this.isSet ? 1 - Math.exp(-FLOATS * dtSec) : 1;
    this.isSet = true;
    const { frame, middle } = this;
    for (let c = 0; c < 3; c += 1) {
      const between =
        ((places[this.shoulders[0] * 3 + c] as number) +
          (places[this.shoulders[1] * 3 + c] as number)) /
        2;
      middle[c] = (middle[c] as number) + (between - (middle[c] as number)) * floats;
    }
    eulerInto(goal, yaw + (kicked[2] as number), -pitch - (kicked[0] as number));
    turnInto(way, 0, goal, 0, 0, 0, -(kicked[4] as number) / size);
    for (let c = 0; c < 3; c += 1) frame[c] = (middle[c] as number) + (way[c] as number);
    const share = this.eye === null ? 0 : within(sights, 0, 1);
    if (this.eye !== null && share > 0) {
      const { eye } = this;
      turnInto(part, 0, turns, head * 4, eye[0] as number, eye[1] as number, eye[2] as number);
      for (let c = 0; c < 3; c += 1)
        frame[c] =
          (frame[c] as number) +
          ((places[head * 3 + c] as number) + (part[c] as number) - (middle[c] as number)) * share;
    }
    for (let c = 0; c < 4; c += 1) frame[c + 3] = goal[c] as number;
  }

  /** Where something that is told in what is held is in the model, into `out`: a hand's place on it and how that is turned, seven numbers each. */
  held(told: ArrayLike<number>, out: Float64Array): Float64Array {
    const { frame } = this;
    turnInto(way, 0, frame, 3, told[0] as number, told[1] as number, told[2] as number);
    for (let c = 0; c < 3; c += 1) out[c] = (frame[c] as number) + (way[c] as number);
    joinInto(out, 3, frame, 3, told, 3);
    return out;
  }

  /** A spring that never goes past, on by so much, exactly. */
  private comes(i: number, dt: number): void {
    const { kicked } = this;
    const x = kicked[i] as number;
    const v = kicked[i + 1] as number;
    const e = Math.exp(-COMES * dt);
    const by = v + COMES * x;
    kicked[i] = (x + by * dt) * e;
    kicked[i + 1] = (v - COMES * by * dt) * e;
  }
}

/** Turned to the left and then down, in radians. */
function eulerInto(out: Float64Array, yaw: number, down: number): void {
  aboutInto(turn, 0, 0, 1, 0, yaw);
  aboutInto(out, 0, 1, 0, 0, down);
  joinInto(out, 0, turn, 0, out, 0);
}
/** From one turn to another by so much, the shorter way. */
function mixInto(out: Float64Array, a: Float64Array, b: Float64Array, share: number): void {
  let dot = 0;
  for (let c = 0; c < 4; c += 1) dot += (a[c] as number) * (b[c] as number);
  const side = dot < 0 ? -1 : 1;
  let long = 0;
  for (let c = 0; c < 4; c += 1) {
    const v = (a[c] as number) * (1 - share) + (b[c] as number) * side * share;
    out[c] = v;
    long += v * v;
  }
  long = Math.sqrt(long) || 1;
  for (let c = 0; c < 4; c += 1) out[c] = (out[c] as number) / long;
}
/** What has to be done in the model to come from `from` to `to`. */
function undoInto(out: Float64Array, to: Float64Array, from: Float64Array): void {
  for (let c = 0; c < 3; c += 1) turn[c] = -(from[c] as number);
  turn[3] = from[3] as number;
  joinInto(out, 0, to, 0, turn, 0);
  if ((out[3] as number) < 0) for (let c = 0; c < 4; c += 1) out[c] = -(out[c] as number);
}
/** So much of a turn. */
function partInto(out: Float64Array, whole: Float64Array, share: number): void {
  const s = sizeOf(whole[0] as number, whole[1] as number, whole[2] as number);
  if (s < 1e-9) {
    out[0] = out[1] = out[2] = 0;
    out[3] = 1;
    return;
  }
  const by = Math.atan2(s, whole[3] as number) * share;
  const k = Math.sin(by) / s;
  for (let c = 0; c < 3; c += 1) out[c] = (whole[c] as number) * k;
  out[3] = Math.cos(by);
}
