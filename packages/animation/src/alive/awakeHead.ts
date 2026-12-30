/**
 * A head that is awake.
 *
 * Somebody who waits is never quite still above the shoulders: the head goes a little aside and back, dips, tips over, and all the
 * while it comes back to what it looks at. And it goes after whoever matters to it, up as they jump and down as they drop, as far as
 * a neck does without the body.
 *
 * Measured on people who box: beside their own chest a head usually turns ten degrees, tips six and nods four. An `awake` of 1 gives
 * about half of that, since a movement and its weight have the rest. More than that is a nodding toy. And it goes there slowly over a body
 * that stands still, some three degrees in half a second, and twice as fast over one that is moving about, as people were seen to.
 *
 * **That is a glance. Whoever `minds` a thing is on it**: reads what is in their hands, looks at what they are about to pick up. Their face goes there by the shortest way from where it points, shared by neck and head, and the eyes do the last of it. Told as
 * so much round and so much down, a letter right under somebody's face is anywhere to their side, and the head twists round to nothing.
 *
 * Somebody whose neck is not upright is left alone, whatever is asked: a head that looks about by itself is right for whoever
 * stands or sits, and horrible on whoever lies there. What would make that wrong is somebody awake in a bed, whom a movement of
 * their own has to say it for.
 */
import type { Joint } from '@driftengine/drft';

import { sizeOf } from '../ikMath.ts';
import type { Pose } from '../pose.ts';
import { Settling, settle } from '../settling.ts';
import type { PersonJoints } from './standing.ts';
import {
  aboutInto,
  awayInto,
  joinInto,
  jointOf,
  places,
  standIn,
  turnInto,
  turnOfMatrix,
  turns,
  within,
  withinInto,
  wrapped,
} from './standing.ts';

const RAD = Math.PI / 180;
/** How far it goes by itself, in radians: round, over to a side, and down. */
const ROUND = 7 * RAD;
const OVER = 6.2 * RAD;
const DOWN = 4 * RAD;
/** And how far after somebody: round, and up or down. Whoever is farther round than `BESIDE` is behind them and not looked at. */
const AFTER = 13 * RAD;
const UP = 15 * RAD;
const BESIDE = 1.2;
/** For whoever minds a thing: how much of the way is left to the eyes and how far those do it, how far a face is from the way its chest looks at most, and how much of it the neck does. All but the shares in radians. */
const EYES = [0.4, 0.28] as const;
const FROM_CHEST = 1;
const NECK_MINDS = 0.45;
/** Where the eyes are from the joint of the head, up and ahead, in metres. */
const EYES_UP = 0.09;
const EYES_AHEAD = 0.08;
/** How soon a face is on what it minds: slower to begin than to go on, as a head is that weighs five kilos. */
const TURNS = 9;
/** How soon it wakes, and looks after what it only glances at. */
const [WAKES, GLANCES] = [8.5, 12];
/** How much of where it goes the neck does; and of going over to a side, where the head turns back over it: it is moved and not only leant. */
const NECK = 0.5;
const LEANS = 0.8;
const LEANT = 0.67;
/** How fast its own looks go over a chest that is still, and over one that turns: slower than `SLOW` it is still, in radians a second. */
const PACE = [0.7, 1.9] as const;
const SLOW = 8 * RAD;
const FAST = 26 * RAD;

/** What is known of the body on a frame. One object may be kept and written to again. */
export interface HeadNow {
  /** How much it does by itself, 0 to 1 and a little over. */
  readonly awake: number;
  /** How much of it goes after what it looks at, 0 to 1. */
  readonly follows: number;
  /** What it looks at, a place in the world, or null. */
  readonly to: ArrayLike<number> | null;
  /** How much of them is on that, 0 to 1: nought is a glance after it, and 1 is reading it, or looking where a hand is about to go. Nought unless said. */
  readonly minds?: number;
}

const body = new Float64Array(4);
const way = new Float64Array(3);
const lean = new Float64Array(4);
const whole = new Float64Array(4);
const one = new Float64Array(4);
const neckNow = new Float64Array(4);
const headNow = new Float64Array(4);
const gone = new Float64Array(3);

/** Something that wanders and never comes round the same way twice. */
const drift = (t: number, k: number): number =>
  0.62 * Math.sin(t * 2.3 + k * 1.7) * Math.cos(t * 0.71 + k) + 0.38 * Math.sin(t * 4.1 + k * 2.9);
const held = (x: number, most: number): number => most * Math.tanh(x / most);

/** The head of one body: small looks of its own, and a turn after whatever it is told to look at. */
export class AwakeHead {
  private readonly neck: number;
  private readonly head: number;
  private time: number;
  private readonly wakes = new Settling();
  /** To their left and up. */
  private readonly glances = new Settling(2);
  private readonly glance = new Float64Array(2);
  /** How far the face is turned to what it minds, as a line in the world and how far about it, and how fast that goes. */
  private readonly mind = new Float64Array(3);
  private readonly goes = new Float64Array(3);
  /** How what the neck hangs from was turned in the world last, whether that is known, and how much of a body in motion it is on. */
  private readonly was = new Float64Array(4);
  private known = false;
  private stirs = 0;

  /** `seed` is any number of whoever this is, so that two beside each other do not nod together. */
  constructor(
    private readonly joints: readonly Joint[],
    { neck, head }: Pick<PersonJoints, 'neck' | 'head'>,
    seed = 0,
  ) {
    this.neck = jointOf(joints, neck);
    this.head = jointOf(joints, head);
    if ((joints[this.head] as Joint).parent !== this.neck)
      throw new Error('AwakeHead: the head does not hang from the neck');
    this.time = seed * 37.7;
  }

  /** The body was put somewhere else, or is somebody else: it looks nowhere yet. */
  settle(): void {
    this.stirs = 0;
    this.wakes.put(0);
    this.glances.put(0);
    this.mind.fill(0);
    this.goes.fill(0);
    this.known = false;
  }

  /**
   * Put it into a pose. `at` is where the body is in the world, as a matrix of one size every way. Answers whether it changed the
   * pose, which it leaves as it was to the last bit once it is asked for nothing and has come home.
   */
  step(
    pose: Pose,
    at: ArrayLike<number>,
    dtSec: number,
    { awake, follows, to, minds = 0 }: HeadNow,
  ): boolean {
    this.time += dtSec * (PACE[0] + (PACE[1] - PACE[0]) * this.stirs);
    const asleep = awake <= 0 && (follows <= 0 || to === null);
    const { mind, goes } = this;
    const left = sizeOf(mind[0] as number, mind[1] as number, mind[2] as number);
    if (
      asleep &&
      this.wakes.one +
        Math.abs(this.glances.is[0] as number) +
        Math.abs(this.glances.is[1] as number) +
        left <
        1e-3
    ) {
      this.wakes.put(0);
      this.glances.put(0);
      mind.fill(0);
      goes.fill(0);
      this.known = false;
      return false;
    }
    const { joints, neck, head } = this;
    standIn(joints, pose);
    const size = turnOfMatrix(at, body);
    const above = (joints[neck] as Joint).parent;

    /* How upright the neck is, from what it hangs from to the head. */
    const from = (above < 0 ? neck : above) * 3;
    turnInto(
      way,
      0,
      body,
      0,
      (places[head * 3] as number) - (places[from] as number),
      (places[head * 3 + 1] as number) - (places[from + 1] as number),
      (places[head * 3 + 2] as number) - (places[from + 2] as number),
    );
    const tall = sizeOf(way[0] as number, way[1] as number, way[2] as number) || 1;
    const upright = within(((way[1] as number) / tall - 0.4) / 0.35, 0, 1);
    this.wakes.comes(awake * upright, WAKES, dtSec);

    if (above < 0) one.set(body);
    else joinInto(one, 0, body, 0, turns, above * 4);
    this.stir(one, dtSec);
    joinInto(neckNow, 0, body, 0, turns, neck * 4);
    joinInto(headNow, 0, body, 0, turns, head * 4);
    /* Which way it looks as the movement has it, and how far that is from what it looks at. */
    turnInto(way, 0, headNow, 0, 0, 0, 1);
    const fx = way[0] as number;
    const fy = way[1] as number;
    const fz = way[2] as number;
    const flat = sizeOf(fx, 0, fz) || 1;
    let aside = 0;
    let up = 0;
    if (to !== null && follows > 0) {
      turnInto(
        way,
        0,
        body,
        0,
        (places[head * 3] as number) * size,
        (places[head * 3 + 1] as number) * size,
        (places[head * 3 + 2] as number) * size,
      );
      const dx = (to[0] as number) - (way[0] as number) - (at[12] as number);
      const dy = (to[1] as number) - (way[1] as number) - (at[13] as number);
      const dz = (to[2] as number) - (way[2] as number) - (at[14] as number);
      const round = wrapped(Math.atan2(dx, dz) - Math.atan2(fx, fz));
      if (Math.abs(round) < BESIDE) {
        aside = held(round * 0.7, AFTER) * follows * upright;
        const high = Math.atan2(dy, Math.max(0.3, sizeOf(dx, 0, dz)));
        up = held((high - Math.asin(within(fy, -1, 1))) * 0.7, UP) * follows * upright;
      }
    }
    /* What is minded takes the glance's place. */
    const on = to !== null && follows > 0 ? within(minds, 0, 1) * follows * upright : 0;
    this.glance[0] = aside * (1 - on);
    this.glance[1] = up * (1 - on);
    this.glances.comes(this.glance, GLANCES, dtSec);
    this.turnTo(to, on, at, size, above, fx, fy, fz, dtSec);

    const t = this.time;
    const wy = drift(t, 0) * ROUND * this.wakes.one;
    const wr = drift(t * 0.9, 3) * OVER * this.wakes.one;
    const wn = (0.5 + 0.5 * drift(t * 0.8, 7)) * DOWN * this.wakes.one;
    /* Round straight up, down about what is across where it looks, and over about where it looks. */
    const ax = fz / flat;
    const az = -fx / flat;
    const px = fx / flat;
    const pz = fz / flat;
    about3(
      lean,
      ((this.glances.is[0] as number) + wy) * NECK,
      ax,
      az,
      wn - (this.glances.is[1] as number) * NECK,
      px,
      pz,
      wr * LEANS,
    );
    about3(
      whole,
      (this.glances.is[0] as number) + wy,
      ax,
      az,
      wn * 0.5 - (this.glances.is[1] as number),
      px,
      pz,
      wr * LEANT,
    );
    joinInto(neckNow, 0, lean, 0, neckNow, 0);
    joinInto(headNow, 0, whole, 0, headNow, 0);
    const turn = sizeOf(mind[0] as number, mind[1] as number, mind[2] as number);
    if (turn > 1e-6) {
      const mx = (mind[0] as number) / turn;
      const my = (mind[1] as number) / turn;
      const mz = (mind[2] as number) / turn;
      aboutInto(one, 0, mx, my, mz, turn * NECK_MINDS);
      joinInto(neckNow, 0, one, 0, neckNow, 0);
      aboutInto(one, 0, mx, my, mz, turn);
      joinInto(headNow, 0, one, 0, headNow, 0);
    }
    if (above < 0) joinInto(one, 0, body, 0, IDENTITY, 0);
    else joinInto(one, 0, body, 0, turns, above * 4);
    withinInto(pose.rotation, neck * 4, one, 0, neckNow, 0);
    withinInto(pose.rotation, head * 4, neckNow, 0, headNow, 0);
    return true;
  }

  /** The face on its way to what it minds, `on` of it: from where it points in the pose by the shortest way there, but for what the eyes do and what no neck does. */
  private turnTo(
    to: ArrayLike<number> | null,
    on: number,
    at: ArrayLike<number>,
    size: number,
    above: number,
    fx: number,
    fy: number,
    fz: number,
    dtSec: number,
  ): void {
    const { head, mind, goes } = this;
    gone.fill(0);
    if (to !== null && on > 0) {
      turnInto(way, 0, headNow, 0, 0, EYES_UP * size, EYES_AHEAD * size);
      const ex = way[0] as number;
      const ey = way[1] as number;
      const ez = way[2] as number;
      turnInto(
        way,
        0,
        body,
        0,
        (places[head * 3] as number) * size,
        (places[head * 3 + 1] as number) * size,
        (places[head * 3 + 2] as number) * size,
      );
      let dx = (to[0] as number) - (way[0] as number) - ex - (at[12] as number);
      let dy = (to[1] as number) - (way[1] as number) - ey - (at[13] as number);
      let dz = (to[2] as number) - (way[2] as number) - ez - (at[14] as number);
      const long = sizeOf(dx, dy, dz) || 1;
      dx /= long;
      dy /= long;
      dz /= long;
      const all = Math.acos(within(fx * dx + fy * dy + fz * dz, -1, 1));
      /* Which way the chest looks, or the whole of them where the neck hangs from nothing. */
      if (above < 0) turnInto(way, 0, body, 0, 0, 0, 1);
      else {
        joinInto(one, 0, body, 0, turns, above * 4);
        turnInto(way, 0, one, 0, 0, 0, 1);
      }
      const from = Math.acos(
        within((way[0] as number) * dx + (way[1] as number) * dy + (way[2] as number) * dz, -1, 1),
      );
      const eyes = Math.max(Math.min(EYES[1], all * EYES[0]), from - FROM_CHEST);
      const turn = Math.max(0, all - eyes) * on;
      const lx = fy * dz - fz * dy;
      const ly = fz * dx - fx * dz;
      const lz = fx * dy - fy * dx;
      const l = sizeOf(lx, ly, lz);
      if (l > 1e-4) {
        gone[0] = (lx / l) * turn;
        gone[1] = (ly / l) * turn;
        gone[2] = (lz / l) * turn;
      }
    }
    /* Softly off and softly there. */
    for (let c = 0; c < 3; c += 1) settle(mind, goes, c, gone[c] as number, TURNS, dtSec);
  }

  /** How fast what it is on is turning, which is how lively a head is. Nobody's chest turns about in a frame: they were put there. */
  private stir(now: Float64Array, dtSec: number): void {
    if (this.known && dtSec > 1e-5) {
      awayInto(gone, 0, this.was, 0, now, 0);
      const fast = sizeOf(gone[0] as number, gone[1] as number, gone[2] as number) / dtSec;
      this.stirs +=
        (within((fast - SLOW) / (FAST - SLOW), 0, 1) - this.stirs) * (1 - Math.exp(-dtSec * 2));
    }
    this.was.set(now);
    this.known = true;
  }
}
const IDENTITY = new Float64Array([0, 0, 0, 1]);

/** Round straight up, then about one level axis, then about the other. */
function about3(
  out: Float64Array,
  round: number,
  ax: number,
  az: number,
  down: number,
  px: number,
  pz: number,
  over: number,
): void {
  aboutInto(out, 0, 0, 1, 0, round);
  aboutInto(one, 0, ax, 0, az, down);
  joinInto(out, 0, one, 0, out, 0);
  aboutInto(one, 0, px, 0, pz, over);
  joinInto(out, 0, one, 0, out, 0);
}
