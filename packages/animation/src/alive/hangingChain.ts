/**
 * A row of joints that hangs from somebody: a ponytail, a braid, the end of a belt, a strap, an antenna. It is left behind when they go and comes after,
 * swings, lies on their back and slides off a shoulder.
 *
 * **It keeps its length and it has a stop.** Each joint is as far from the one before as it was built, and turned no farther from where the movement has
 * it than `swings` lets it: little where it grows and more to its end. Hair that all bends at the neck stands out like a broom, and a braid
 * without a stop is over a face the first time somebody falls.
 *
 * What it lies on are bars, lines with a thickness, which is a body as far as a braid can tell: `personBars` has them for a person. **What is pushed aside
 * is not thrown aside**: a shoulder that comes up under it moves it and leaves it no faster, or it flies.
 *
 * It is worked out in steps of a hundred and twentieth of a second, a whole number of them a picture, so it swings the same at thirty pictures a second and at
 * a hundred and forty four. `sampleSpring` is the other way about: a function of the time alone, for a clip that is dragged backwards, and knows of no body.
 *
 * What it gives up is one row knowing of another: a head of thirty braids lies in itself. What would make it wrong is a cloth, which has two ways to go;
 * a garment is for that.
 */
import type { Joint } from '@driftengine/drft';

import { sizeOf } from '../ikMath.ts';
import type { Pose } from '../pose.ts';
import { asBody, inWorld, size, spot, standAt } from './bodyPlace.ts';
import type { JointRef } from './standing.ts';
import {
  joinInto,
  jointOf,
  ontoInto,
  places,
  standIn,
  turnInto,
  turns,
  within,
  withinInto,
} from './standing.ts';

/** What a row lies on and does not go through: a line from one joint to another, and how far about it. */
export interface Bar {
  readonly from: JointRef;
  readonly to: JointRef;
  readonly thick: number;
  /** Where it begins, told in the first of them, and where it ends, in the second. At the joints themselves unless said. */
  readonly begins?: ArrayLike<number>;
  readonly ends?: ArrayLike<number>;
}
/** What hangs, what it lies on, and how it swings. */
export interface HangOptions {
  /** From the one that is tied to the last, each hanging from the one before. */
  readonly joints: readonly JointRef[];
  /** How far it goes on after the last of them, in metres, which that one is turned for. As far as from the one before it unless said. */
  readonly past?: number;
  /** How hard it is drawn back to where the movement has it: 0 for a chain or a strap, 26 unless said, for hair that is tied. */
  readonly stiff?: number;
  /** How soon what it swings beside whoever has it is lost, a second. 5.5 unless said. */
  readonly calms?: number;
  /** How much of how fast it goes through the air that takes, a second. 1.4 unless said. */
  readonly air?: number;
  /** How far the first of them and the last are turned from where the movement has them at most, in degrees. 24 and 55 unless said. */
  readonly swings?: readonly [first: number, last: number];
  /** How thick it is, about its joints. 0.018 unless said. */
  readonly thick?: number;
  readonly bars?: readonly Bar[];
}
/** What is about it on a frame. */
export interface HangNow {
  /** How the air goes where they are, in metres a second. */
  readonly wind?: ArrayLike<number>;
  /** How high the ground is there, in the world. */
  readonly floor?: number;
}

const STEP = 1 / 120;
const GRAVITY = 9.8;
/** How fast what it lies on puts it aside, in metres a second. */
const SLIDES = 1;
/** After so long without a picture it begins anew, and where they were put so far off. */
const STALL = 0.25;
/** So many steps it takes to hang still. */
const HUNG = 150;
const AWAY = 0.8;
/** How often a place is looked at again that is brought out of one bar and may be in another by that. */
const LAYS = 12;
const STILL: HangNow = {};
const AT_ONCE = new Float64Array(3);

const way = new Float64Array(3);
const off = new Float64Array(3);
const about = new Float64Array(4);

/** A row of joints that hangs from somebody, as a ponytail does: left behind, coming after, keeping its length and lying on the body. `step` each picture, after all that turns the body. */
export class HangingChain {
  private readonly row: readonly number[];
  /** Places there are: one for each joint and one for its end. */
  private readonly n: number;
  private readonly past: number;
  private readonly stiff: number;
  private readonly calms: number;
  private readonly air: number;
  private readonly thick: number;
  /** The cosine of how far each stretch may be off, and the sine. */
  private readonly stops: Float64Array;
  private readonly sides: Float64Array;
  private readonly bars: readonly {
    readonly from: number;
    readonly to: number;
    readonly thick: number;
    readonly begins: ArrayLike<number>;
    readonly ends: ArrayLike<number>;
  }[];
  /** Where the movement has each place in the world. */
  private readonly own: Float64Array;
  /** Where each is, how fast, and where it would hang if it never swung, the picture before and now: as the movement has it, but on what it lies on. */
  private readonly at: Float64Array;
  private readonly fast: Float64Array;
  private readonly from: Float64Array;
  private readonly to: Float64Array;
  private readonly long: Float64Array;
  /** The ends of the bars, then and now, six numbers each. */
  private readonly barsFrom: Float64Array;
  private readonly barsTo: Float64Array;
  /** How each joint is turned in the end, from the body. */
  private readonly turned: Float64Array;
  private isSet = false;

  constructor(
    private readonly joints: readonly Joint[],
    {
      joints: row,
      past = -1,
      stiff = 26,
      calms = 5.5,
      air = 1.4,
      swings = [24, 55],
      thick = 0.018,
      bars = [],
    }: HangOptions,
  ) {
    this.row = row.map((ref) => jointOf(joints, ref));
    this.row.forEach((j, i) => {
      if (i > 0 && joints[j]?.parent !== this.row[i - 1])
        throw new Error(
          `HangingChain: ${joints[j]?.name} does not hang from ${joints[this.row[i - 1] as number]?.name}`,
        );
    });
    if (this.row.length < 2 && !(past > 0))
      throw new Error(
        'HangingChain: of one joint alone nobody knows how far it goes on: say so with `past`',
      );
    const n = this.row.length + 1;
    this.n = n;
    this.past = past;
    this.stiff = stiff;
    this.calms = calms;
    this.air = air;
    this.thick = thick;
    const angles = Array.from({ length: n }, (_, i) => {
      const t = n > 2 ? Math.max(0, i - 1) / (n - 2) : 0;
      return ((swings[0] + (swings[1] - swings[0]) * t) * Math.PI) / 180;
    });
    this.stops = Float64Array.from(angles, Math.cos);
    this.sides = Float64Array.from(angles, Math.sin);
    this.bars = bars.map((bar) => ({
      from: jointOf(joints, bar.from),
      to: jointOf(joints, bar.to),
      thick: bar.thick,
      begins: bar.begins ?? AT_ONCE,
      ends: bar.ends ?? AT_ONCE,
    }));
    this.own = new Float64Array(n * 3);
    this.at = new Float64Array(n * 3);
    this.fast = new Float64Array(n * 3);
    this.from = new Float64Array(n * 3);
    this.to = new Float64Array(n * 3);
    this.long = new Float64Array(n);
    this.barsFrom = new Float64Array(bars.length * 6);
    this.barsTo = new Float64Array(bars.length * 6);
    this.turned = new Float64Array(this.row.length * 4);
  }

  /** It hangs as the movement has it from the next `step` on: after a cut, or when they come into sight. */
  forget(): void {
    this.isSet = false;
  }

  /**
   * On by `dtSec`, and the joints turned for it in `pose`, which is done but for this: after hands and feet, and after `OverGround`. `at` is where the
   * body is, as a matrix of one size every way.
   */
  step(pose: Pose, at: ArrayLike<number>, dtSec: number, { wind, floor }: HangNow = STILL): void {
    const { row, n, own, from, to, barsFrom, barsTo } = this;
    from.set(to);
    barsFrom.set(barsTo);
    standIn(this.joints, pose);
    standAt(at);
    for (let i = 0; i < row.length; i += 1) this.puts(own, i * 3, row[i] as number);
    const last = (row.length - 1) * 3;
    this.end(last);
    for (let b = 0; b < this.bars.length; b += 1) {
      const bar = this.bars[b] as (typeof this.bars)[number];
      this.puts(barsTo, b * 6, bar.from, bar.begins);
      this.puts(barsTo, b * 6 + 3, bar.to, bar.ends);
    }
    for (let i = 1; i < n; i += 1) this.long[i] = between(own, i * 3, own, i * 3 - 3);
    this.lies(floor);
    if (!this.isSet || between(from, 0, to, 0) > AWAY * size || dtSec > STALL) {
      this.at.set(to);
      this.fast.fill(0);
      this.isSet = true;
      /* It hangs already as they are first seen, and does not come down before one's eyes. */
      from.set(to);
      barsFrom.set(barsTo);
      for (let s = 0; s < HUNG; s += 1) this.once(1, STEP, STILL.wind, floor);
      this.fast.fill(0);
    } else if (dtSec > 0) {
      const steps = Math.max(1, Math.round(dtSec / STEP));
      for (let s = 1; s <= steps; s += 1) this.once(s / steps, dtSec / steps, wind, floor);
    }
    this.turns(pose);
  }

  /** A place told in a joint where it is in the world. */
  private puts(into: Float64Array, o: number, j: number, from: ArrayLike<number> = AT_ONCE): void {
    turnInto(way, 0, turns, j * 4, from[0] as number, from[1] as number, from[2] as number);
    inWorld(
      (places[j * 3] as number) + (way[0] as number),
      (places[j * 3 + 1] as number) + (way[1] as number),
      (places[j * 3 + 2] as number) + (way[2] as number),
    );
    for (let c = 0; c < 3; c += 1) into[o + c] = spot[c] as number;
  }

  /** Where the movement has its end: on from the last joint as far as it goes, the way that one hangs from the one before as it was built. */
  private end(o: number): void {
    const { own, row } = this;
    const j = row[row.length - 1] as number;
    if (row.length > 1) {
      const long = between(own, o, own, o - 3);
      const by = this.past >= 0 ? (this.past * size) / Math.max(long, 1e-9) : 1;
      /* As the last one is turned: a last joint that a movement bends has its end go with it. */
      const up = row[row.length - 2] as number;
      withinInto(about, 0, turns, up * 4, turns, j * 4);
      for (let c = 0; c < 3; c += 1)
        way[c] = (places[j * 3 + c] as number) - (places[up * 3 + c] as number);
      joinInto(about, 0, turns, up * 4, about, 0);
      back[0] = -(turns[up * 4] as number);
      back[1] = -(turns[up * 4 + 1] as number);
      back[2] = -(turns[up * 4 + 2] as number);
      back[3] = turns[up * 4 + 3] as number;
      turnInto(way, 0, back, 0, way[0] as number, way[1] as number, way[2] as number);
      turnInto(way, 0, turns, j * 4, way[0] as number, way[1] as number, way[2] as number);
      inWorld(
        (places[j * 3] as number) + (way[0] as number) * by,
        (places[j * 3 + 1] as number) + (way[1] as number) * by,
        (places[j * 3 + 2] as number) + (way[2] as number) * by,
      );
    } else {
      turnInto(way, 0, turns, j * 4, 0, -this.past, 0);
      inWorld(
        (places[j * 3] as number) + (way[0] as number),
        (places[j * 3 + 1] as number) + (way[1] as number),
        (places[j * 3 + 2] as number) + (way[2] as number),
      );
    }
    for (let c = 0; c < 3; c += 1) own[o + 3 + c] = spot[c] as number;
  }

  /** Where it would hang if it never swung: as the movement has it, brought out of what that has it in, which a head that is thrown back does with a braid. */
  private lies(floor = -Infinity): void {
    const { own, to, n } = this;
    const least = floor + this.thick * size;
    for (let c = 0; c < 3; c += 1) to[c] = own[c] as number;
    for (let i = 1; i < n; i += 1) {
      const p = i * 3;
      for (let c = 0; c < 3; c += 1)
        to[p + c] = (to[p - 3 + c] as number) + (own[p + c] as number) - (own[p - 3 + c] as number);
      for (let k = 0; k < LAYS; k += 1) {
        let isIn = false;
        for (let b = 0; b < this.bars.length; b += 1)
          if (this.out(to, p, b, 1, Infinity)) isIn = true;
        if (!isIn) break;
        const by = (this.long[i] as number) / Math.max(between(to, p, to, p - 3), 1e-9);
        for (let c = 0; c < 3; c += 1) {
          const q = to[p - 3 + c] as number;
          to[p + c] = q + ((to[p + c] as number) - q) * by;
        }
      }
      this.lifts(to, i, least);
    }
  }

  private once(t: number, h: number, wind: ArrayLike<number> | undefined, floor = -Infinity): void {
    const { at, fast, from, to, n } = this;
    for (let c = 0; c < 3; c += 1) {
      const now = (from[c] as number) + ((to[c] as number) - (from[c] as number)) * t;
      fast[c] = (now - (at[c] as number)) / h;
      at[c] = now;
    }
    const keeps = Math.exp(-this.calms * h);
    const takes = 1 - Math.exp(-this.air * h);
    for (let i = 1; i < n; i += 1) {
      const p = i * 3;
      const ox = at[p] as number;
      const oy = at[p + 1] as number;
      const oz = at[p + 2] as number;
      for (let c = 0; c < 3; c += 1) {
        const home =
          (from[p + c] as number) + ((to[p + c] as number) - (from[p + c] as number)) * t;
        let v =
          (fast[p + c] as number) +
          ((home - (at[p + c] as number)) * this.stiff - (c === 1 ? GRAVITY : 0)) * h;
        v = (fast[c] as number) + (v - (fast[c] as number)) * keeps;
        v += ((wind?.[c] ?? 0) - v) * takes;
        at[p + c] = (at[p + c] as number) + v * h;
      }
      this.holds(i, t);
      const bx = at[p] as number;
      const by = at[p + 1] as number;
      const bz = at[p + 2] as number;
      for (let b = 0; b < this.bars.length; b += 1) this.out(at, p, b, t, SLIDES * size * h);
      off[0] = (at[p] as number) - bx;
      off[1] = (at[p + 1] as number) - by;
      off[2] = (at[p + 2] as number) - bz;
      this.holds(i, t);
      this.lifts(at, i, floor + this.thick * size);
      /* What is left of a push is that it no longer goes into what pushed it. */
      let vx = ((at[p] as number) - ox - (off[0] as number)) / h;
      let vy = ((at[p + 1] as number) - oy - (off[1] as number)) / h;
      let vz = ((at[p + 2] as number) - oz - (off[2] as number)) / h;
      const pushed = sizeOf(off[0] as number, off[1] as number, off[2] as number);
      if (pushed > 1e-9) {
        const into =
          Math.min(0, vx * (off[0] as number) + vy * (off[1] as number) + vz * (off[2] as number)) /
          (pushed * pushed);
        vx -= (off[0] as number) * into;
        vy -= (off[1] as number) * into;
        vz -= (off[2] as number) * into;
      }
      fast[p] = vx;
      fast[p + 1] = vy;
      fast[p + 2] = vz;
    }
  }

  /** Up to the ground, and as much farther along it as it is up, the way it went. One that hangs straight down goes to one side. */
  private lifts(at: Float64Array, i: number, least: number): void {
    const p = i * 3;
    if ((at[p + 1] as number) >= least) return;
    const long = this.long[i] as number;
    const up = within(least - (at[p - 2] as number), -long, long);
    let x = (at[p] as number) - (at[p - 3] as number);
    let z = (at[p + 2] as number) - (at[p - 1] as number);
    let flat = sizeOf(x, 0, z);
    if (flat < 1e-6) {
      x = flat = 1;
      z = 0;
    }
    const along = Math.sqrt(long * long - up * up) / flat;
    at[p] = (at[p - 3] as number) + x * along;
    at[p + 1] = (at[p - 2] as number) + up;
    at[p + 2] = (at[p - 1] as number) + z * along;
  }

  /** As far from the one before as it is, and turned no farther from where the movement has it than it may be. */
  private holds(i: number, t: number): void {
    const { at, from, to } = this;
    const p = i * 3;
    const q = p - 3;
    const long = this.long[i] as number;
    if (long < 1e-9) return;
    let dot = 0;
    let far = 0;
    let home = 0;
    for (let c = 0; c < 3; c += 1) {
      const then = (from[p + c] as number) - (from[q + c] as number);
      way[c] = then + ((to[p + c] as number) - (to[q + c] as number) - then) * t;
      off[c] = (at[p + c] as number) - (at[q + c] as number);
      home += (way[c] as number) ** 2;
      far += (off[c] as number) ** 2;
      dot += (way[c] as number) * (off[c] as number);
    }
    home = Math.sqrt(home) || 1e-9;
    far = Math.sqrt(far) || 1e-9;
    dot /= home * far;
    const most = this.stops[i] as number;
    let a = 0;
    let b = 1;
    if (dot < most) {
      /* Out as far as it may, on the side it is on. */
      let side = 0;
      for (let c = 0; c < 3; c += 1)
        side += ((off[c] as number) / far - ((way[c] as number) / home) * dot) ** 2;
      b = (this.sides[i] as number) / (Math.sqrt(side) || 1e-9);
      a = most - dot * b;
    }
    for (let c = 0; c < 3; c += 1)
      at[p + c] =
        (at[q + c] as number) +
        (((way[c] as number) / home) * a + ((off[c] as number) / far) * b) * long;
  }

  /** One place out of one bar, by so much at most. Whether it was in it. */
  private out(at: Float64Array, p: number, b: number, t: number, most: number): boolean {
    const { barsFrom, barsTo } = this;
    const o = b * 6;
    let along = 0;
    let long = 0;
    for (let c = 0; c < 3; c += 1) {
      const a =
        (barsFrom[o + c] as number) + ((barsTo[o + c] as number) - (barsFrom[o + c] as number)) * t;
      const e =
        (barsFrom[o + 3 + c] as number) +
        ((barsTo[o + 3 + c] as number) - (barsFrom[o + 3 + c] as number)) * t;
      way[c] = e - a;
      off[c] = (at[p + c] as number) - a;
      along += (way[c] as number) * (off[c] as number);
      long += (way[c] as number) ** 2;
    }
    const k = within(along / Math.max(long, 1e-12), 0, 1);
    for (let c = 0; c < 3; c += 1) off[c] = (off[c] as number) - (way[c] as number) * k;
    const far = sizeOf(off[0] as number, off[1] as number, off[2] as number);
    const least = ((this.bars[b] as { thick: number }).thick + this.thick) * size;
    if (far >= least || far < 1e-9) return false;
    const by = Math.min(least - far, most) / far;
    for (let c = 0; c < 3; c += 1) at[p + c] = (at[p + c] as number) + (off[c] as number) * by;
    return true;
  }

  /** Each joint turned the short way from how the movement points it to how it hangs. */
  private turns(pose: Pose): void {
    const { row, at, own, turned } = this;
    for (let i = 0; i < row.length; i += 1) {
      const j = row[i] as number;
      const p = i * 3;
      asBody(
        (own[p + 3] as number) - (own[p] as number),
        (own[p + 4] as number) - (own[p + 1] as number),
        (own[p + 5] as number) - (own[p + 2] as number),
      );
      way.set(spot);
      asBody(
        (at[p + 3] as number) - (at[p] as number),
        (at[p + 4] as number) - (at[p + 1] as number),
        (at[p + 5] as number) - (at[p + 2] as number),
      );
      ontoInto(
        about,
        0,
        way[0] as number,
        way[1] as number,
        way[2] as number,
        spot[0] as number,
        spot[1] as number,
        spot[2] as number,
      );
      joinInto(turned, i * 4, about, 0, turns, j * 4);
      if (i > 0) withinInto(pose.rotation, j * 4, turned, i * 4 - 4, turned, i * 4);
      else {
        const { parent } = this.joints[j] as Joint;
        if (parent >= 0) withinInto(pose.rotation, j * 4, turns, parent * 4, turned, 0);
        else for (let c = 0; c < 4; c += 1) pose.rotation[j * 4 + c] = turned[c] as number;
      }
    }
  }
}
const back = new Float64Array(4);

const between = (a: Float64Array, i: number, b: Float64Array, k: number): number =>
  sizeOf(
    (a[i] as number) - (b[k] as number),
    (a[i + 1] as number) - (b[k + 1] as number),
    (a[i + 2] as number) - (b[k + 2] as number),
  );
