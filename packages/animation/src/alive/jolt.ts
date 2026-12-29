/**
 * A blow or a landing that runs through somebody, on top of whatever they do: a face that is thrown back over its neck, a body that folds round a fist, knees
 * that give under who comes down from a wall. It is what a ragdoll is taken for in the first fifth of a second, without one: the movement goes on
 * under it and is what they come back to.
 *
 * It goes by where they are struck and which way, and by nothing else. **What is near to it gives most**, and what is farther gives less and later.
 * Struck high somebody bends away from it, and struck in the middle they fold over it, since what is above stays where it was. Off the middle line it turns
 * them as well. An arm that is struck gives by itself, with a little of it going on into the trunk.
 *
 * **Blows do not add up.** Ten at once bend nobody farther than the heaviest does, one after another do not either, and a machine that shows ten of them in one picture
 * would else roll somebody up until their head is under their thigh.
 *
 * What it gives up is whatever is about them: somebody who is thrown against a wall goes into it. What would make it wrong is a blow that fells: that is a
 * movement of its own, or `CharacterBody.fall`, and this goes over its beginning.
 */
import type { Joint } from '@driftengine/drft';

import { sizeOf } from '../ikMath.ts';
import type { Pose } from '../pose.ts';
import { asBody, inWorld, size, spot, standAt } from './bodyPlace.ts';
import { smooth } from './footing.ts';
import type { LegJoints } from './legBend.ts';
import { ankle, ball, bendLeg, legOf } from './legBend.ts';
import type { PersonJoints } from './standing.ts';
import {
  aboutInto,
  joinInto,
  jointOf,
  moveInto,
  places,
  standIn,
  trunkOf,
  turns,
  within,
  withinInto,
} from './standing.ts';
import { cross, dot, unit } from './threes.ts';

const RAD = Math.PI / 180;
/** The most that somebody is bent and turned by a blow of 1, at their head, in degrees; folded where they are struck in the middle, and what is above that. */
const AWAY = 25;
const TURNS = 22;
const FOLDS = [12, 6] as const;
/** What a limb that is struck gives at its first joint and at its bend, and how much of the blow goes on into the trunk. */
const GIVES = [28, 22] as const;
const GOES_ON = 0.25;
/** How far the hips go down for a blow to the middle, and for each metre a second that they come down with, in metres for legs of 0.8; and never farther. */
const SINKS = 0.06;
const LANDS = 0.04;
const LOWEST = 0.26;
/** How far they bend ahead for a landing that takes the hips all the way down, in degrees. */
const STOOPS = 26;
/** The heaviest blow there is. */
const HEAVIEST = 1.6;
/** How quick the springs are, in radians a second, nearest to where they are struck and farthest from it, and how soon they are still, of 1. */
const [QUICK, LATE] = [17, 12];
const LOW = 11;
const STILL = 0.45;
/** What of the speed a spring is given over its quickness it comes to at its farthest: `exp(-STILL * a / b) `, with `b` the root of 1 − STILL² and `a` the angle whose cosine STILL is. */
const PEAK = Math.exp((-STILL * Math.acos(STILL)) / Math.sqrt(1 - STILL * STILL));
/** How thick what may be struck is about its bones, in metres: what is struck is what it is nearest to by that. */
const THICK = { trunk: 0.13, limb: 0.05 };
/** So far off their middle line a blow turns them all it can, in metres. */
const ASIDE = 0.1;
/** Less than this of anything is nothing, in radians and metres. */
const NOTHING = 1e-4;

const along = new Float64Array(3);
const push = new Float64Array(3);
const arm = new Float64Array(3);
const about = new Float64Array(3);
const turn = new Float64Array(4);
const from = new Float64Array(3);
const feet = new Float64Array(12);

/** A blow or a landing that runs through somebody on top of whatever they do. `hit` and `land` say what happened, `step` goes on with it, `apply` puts it into a pose. */
export class Jolt {
  private readonly hips: number;
  /** The trunk from the hips up, the neck and the head; and each limb from its first joint to its end, arms first. */
  private readonly trunk: readonly number[];
  private readonly limbs: readonly (readonly [number, number, number])[];
  private readonly legs: readonly [LegJoints, LegJoints];
  /** What moves: three springs for each joint of the trunk and for two of each limb, about an axis of the world, and one for the hips. */
  private readonly joint: readonly number[];
  private readonly is: Float64Array;
  private readonly goes: Float64Array;
  private readonly quick: Float64Array;
  private low = 0;
  private falls = 0;
  /** Where each joint was in the world as it was drawn last, how long the legs are, and whether they were drawn. */
  private readonly drawn: Float64Array;
  private long = 0.8;
  private isDrawn = false;

  constructor(
    private readonly joints: readonly Joint[],
    person: PersonJoints,
  ) {
    const { hips, trunk } = trunkOf(joints, person);
    this.hips = hips;
    this.trunk = [...trunk, jointOf(joints, person.neck), jointOf(joints, person.head)];
    const sides = [person.left, person.right];
    this.limbs = [
      ...sides.map((s) => [s.upperArm, s.forearm, s.hand] as const),
      ...sides.map((s) => [s.thigh, s.shin, s.foot] as const),
    ].map((limb) => limb.map((ref) => jointOf(joints, ref)) as [number, number, number]);
    this.legs = [legOf(joints, person.left), legOf(joints, person.right)];
    this.joint = [...this.trunk, ...this.limbs.flatMap(([root, mid]) => [root, mid])];
    const n = this.joint.length;
    this.is = new Float64Array(n * 3);
    this.goes = new Float64Array(n * 3);
    this.quick = new Float64Array(n).fill(QUICK);
    this.drawn = new Float64Array(joints.length * 3);
  }

  /** How far up the trunk a joint of it is, of 1 at the head. */
  private up(i: number): number {
    return (i + 1) / this.trunk.length;
  }

  /** Whether there is anything of one left in them. */
  get isMoving(): boolean {
    if (Math.abs(this.low) > NOTHING || Math.abs(this.falls) > NOTHING * 10) return true;
    for (let k = 0; k < this.is.length; k += 1)
      if (
        Math.abs(this.is[k] as number) > NOTHING ||
        Math.abs(this.goes[k] as number) > NOTHING * 10
      )
        return true;
    return false;
  }

  /** Nothing of it is left: they were put somewhere else, or begin anew. */
  forget(): void {
    this.is.fill(0);
    this.goes.fill(0);
    this.low = this.falls = 0;
  }

  /**
   * They are struck at `place` in the world, by something that goes the way `by` does and is as heavy as that is long: 1 for one that fells an ordinary person
   * nearly, 0.3 for a slap. As they were drawn last, by `apply`.
   */
  hit(place: ArrayLike<number>, by: ArrayLike<number>): void {
    if (!this.isDrawn) return;
    for (let c = 0; c < 3; c += 1) push[c] = by[c] as number;
    const much = Math.min(HEAVIEST, unit(push));
    if (much < 1e-6) return;
    const limb = this.struck(place);
    if (limb >= 0) {
      const [root, mid, tip] = this.limbs[limb] as readonly [number, number, number];
      const i = this.trunk.length + limb * 2;
      const part = within(this.partOf(mid, tip, place), 0, 1);
      const isPast = part > 0;
      /* Above its bend a limb is struck from its first joint alone. */
      this.swings(
        i,
        root,
        isPast ? mid : -1,
        tip,
        much * GIVES[0] * RAD * (isPast ? 1 : this.partOf(root, mid, place)),
        much,
      );
      if (isPast) this.swings(i + 1, mid, tip, -1, much * GIVES[1] * RAD * part, much);
      /* What goes on goes by the joint it hangs from. */
      for (let c = 0; c < 3; c += 1) from[c] = this.drawn[root * 3 + c] as number;
      this.trunkGoes(from, much * GOES_ON, much);
    } else this.trunkGoes(place, much, much);
  }

  /** They come down on their feet, so fast, in metres a second. */
  land(speed: number): void {
    const least = (LANDS * Math.max(0, speed) * LOW) / PEAK;
    this.sinks(least);
  }

  /** On by `dtSec`. `pace` is how fast it goes: less while a fight holds still for the blow, which is the moment that it is seen. */
  step(dtSec: number, pace = 1): void {
    const dt = dtSec * pace;
    if (!(dt > 0)) return;
    for (let i = 0; i < this.joint.length; i += 1) {
      springs(this.quick[i] as number, dt);
      for (let c = i * 3; c < i * 3 + 3; c += 1) {
        const x = this.is[c] as number;
        const v = this.goes[c] as number;
        this.is[c] = x * S[0] + v * S[1];
        this.goes[c] = x * S[2] + v * S[3];
      }
    }
    springs(LOW, dt);
    const x = this.low;
    this.low = x * S[0] + this.falls * S[1];
    this.falls = x * S[2] + this.falls * S[3];
  }

  /**
   * Puts it on a pose, after the movement and before hands and feet are seen to: `at` is where the body is, as a matrix of one size every way, and `weight` how
   * much of it is shown. A pose there is nothing of it in is left as it was to the last bit.
   */
  apply(pose: Pose, at: ArrayLike<number>, weight = 1): void {
    const { joints, joint, hips, drawn } = this;
    standIn(joints, pose);
    standAt(at);
    const [{ thigh, shin, foot }] = this.legs;
    this.long = (between(thigh, shin) + between(shin, foot)) * size;
    if (this.isMoving && weight > 0) {
      const k = this.long / 0.8;
      const low = Math.max(0, this.low) * weight * k;
      if (low > NOTHING) {
        this.legs.forEach((leg, i) => {
          for (let c = 0; c < 3; c += 1) {
            feet[i * 6 + c] = places[leg.toe * 3 + c] as number;
            feet[i * 6 + 3 + c] = places[leg.foot * 3 + c] as number;
          }
        });
        moveInto(pose, joints, hips, 0, -low / size, 0);
        standIn(joints, pose);
        this.legs.forEach((leg, i) => {
          for (let c = 0; c < 3; c += 1) {
            ball[c] = feet[i * 6 + c] as number;
            ankle[c] = feet[i * 6 + 3 + c] as number;
          }
          bendLeg(leg, pose, 0);
        });
        standIn(joints, pose);
      }
      /* Each about its own axis as everything was, so that what hangs from it goes along with it. */
      const stoops =
        low > NOTHING ? (STOOPS * RAD * low) / (LOWEST * k) / (this.trunk.length - 2) : 0;
      for (let i = 0; i < joint.length; i += 1) {
        asBody(
          this.is[i * 3] as number,
          this.is[i * 3 + 1] as number,
          this.is[i * 3 + 2] as number,
        );
        /* A way of the world told in the body is as much shorter as that is larger. */
        about.set(spot);
        for (let c = 0; c < 3; c += 1) about[c] = (about[c] as number) * size * weight;
        if (i < this.trunk.length - 2) about[0] = (about[0] as number) + stoops;
        const by = unit(about);
        if (by < NOTHING) continue;
        const j = joint[i] as number;
        aboutInto(turn, 0, about[0] as number, about[1] as number, about[2] as number, by);
        joinInto(turn, 0, turn, 0, turns, j * 4);
        const { parent } = joints[j] as Joint;
        if (parent < 0) for (let c = 0; c < 4; c += 1) pose.rotation[j * 4 + c] = turn[c] as number;
        else withinInto(pose.rotation, j * 4, turns, parent * 4, turn, 0);
      }
      standIn(joints, pose);
    }
    for (let j = 0; j < joints.length; j += 1) {
      inWorld(places[j * 3] as number, places[j * 3 + 1] as number, places[j * 3 + 2] as number);
      for (let c = 0; c < 3; c += 1) drawn[j * 3 + c] = spot[c] as number;
    }
    this.isDrawn = true;
  }

  /** The trunk of who is struck at a place, by so much of a blow of `whole`. `push` is which way. */
  private trunkGoes(place: ArrayLike<number>, much: number, whole: number): void {
    const { drawn, trunk, hips } = this;
    const head = trunk[trunk.length - 1] as number;
    for (let c = 0; c < 3; c += 1)
      along[c] = (drawn[head * 3 + c] as number) - (drawn[hips * 3 + c] as number);
    const long = unit(along);
    for (let c = 0; c < 3; c += 1) arm[c] = (place[c] as number) - (drawn[hips * 3 + c] as number);
    const at = within(dot(arm, along) / Math.max(long, 1e-6), 0, 1.1);
    /* Off the middle line it turns them, and across it bends them. */
    const on = dot(arm, along);
    for (let c = 0; c < 3; c += 1) arm[c] = (arm[c] as number) - on * (along[c] as number);
    cross(arm, push, about);
    const aside = within(dot(about, along) / (ASIDE * (this.long / 0.8)), -1, 1);
    cross(along, push, about);
    const isHigh = smooth((at - 0.5) / 0.3);
    for (let i = 0; i < trunk.length; i += 1) {
      const up = this.up(i);
      const near = Math.exp(-(((up - at - 0.1) / 0.3) ** 2));
      const away =
        AWAY * high(up) * isHigh - (FOLDS[1] + (FOLDS[0] - FOLDS[1]) * near) * (1 - isHigh);
      const turned = TURNS * high(up) * aside * (0.35 + 0.65 * isHigh);
      const quick = QUICK + (LATE - QUICK) * within(Math.abs(up - at), 0, 1);
      this.gives(i, away * RAD * much, turned * RAD * much, quick, whole);
    }
    if (isHigh < 1) this.sinks((SINKS * much * (1 - isHigh) * LOW) / PEAK);
  }

  /** One joint of the trunk about the way it bends, which is in `about`, and about their own line, which is in `along`. */
  private gives(i: number, bent: number, turned: number, quick: number, whole: number): void {
    this.quick[i] = quick;
    for (let c = 0; c < 3; c += 1)
      arm[c] = (about[c] as number) * bent + (along[c] as number) * turned;
    this.adds(i, unit(arm), whole);
  }

  /** One joint of a limb, for what is pushed at its end: `end`, or half way between that and `past`. */
  private swings(i: number, j: number, end: number, past: number, by: number, much: number): void {
    const { drawn } = this;
    const e = end >= 0 ? end : past;
    for (let c = 0; c < 3; c += 1)
      arm[c] = (drawn[e * 3 + c] as number) - (drawn[j * 3 + c] as number);
    unit(arm);
    cross(arm, push, about);
    this.quick[i] = QUICK;
    arm.set(about);
    this.adds(i, unit(arm) * by, much);
  }

  /**
   * One joint on its way about `arm`, to come as far as `by` from rest, as `much` of a blow does it. The heaviest blow of the kind is as far as any of them take
   * it: from part of the way there it is given as much less as it has gone, and nothing where it goes that fast already.
   */
  private adds(i: number, by: number, much: number): void {
    if (by < 1e-9) return;
    const at = i * 3;
    const fast = (this.quick[i] as number) / PEAK;
    const most = (by * HEAVIEST) / much;
    let there = 0;
    let goes = 0;
    for (let c = 0; c < 3; c += 1) {
      there += (this.is[at + c] as number) * (arm[c] as number);
      goes += (this.goes[at + c] as number) * (arm[c] as number);
    }
    const room = most * fast * Math.max(0, 1 - Math.max(0, there) / most);
    const more = within(room - goes, 0, by * fast);
    for (let c = 0; c < 3; c += 1)
      this.goes[at + c] = (this.goes[at + c] as number) + (arm[c] as number) * more;
  }

  private sinks(by: number): void {
    const room = ((LOWEST * LOW) / PEAK) * Math.max(0, 1 - Math.max(0, this.low) / LOWEST);
    this.falls = Math.min(room, this.falls + by);
  }

  /** Which limb a place is on, or −1 for the trunk and the head. */
  private struck(place: ArrayLike<number>): number {
    const k = this.long / 0.8;
    let near = Infinity;
    let which = -1;
    let from = this.hips;
    for (const j of this.trunk) {
      near = Math.min(near, this.farFrom(from, j, place) - THICK.trunk * k);
      from = j;
    }
    /* A head is over its joint. */
    near = Math.min(near, this.farFrom(from, from, place) - (THICK.trunk + 0.05) * k);
    this.limbs.forEach(([root, mid, tip], i) => {
      const far =
        Math.min(this.farFrom(root, mid, place), this.farFrom(mid, tip, place)) - THICK.limb * k;
      if (far >= near) return;
      near = far;
      which = i;
    });
    return which;
  }

  /** How far along the bone from one joint to another a place is, of 1, and how far it is from it. */
  private partOf(a: number, b: number, place: ArrayLike<number>): number {
    let on = 0;
    let long = 0;
    for (let c = 0; c < 3; c += 1) {
      const bone = (this.drawn[b * 3 + c] as number) - (this.drawn[a * 3 + c] as number);
      on += bone * ((place[c] as number) - (this.drawn[a * 3 + c] as number));
      long += bone * bone;
    }
    return long < 1e-9 ? 0 : on / long;
  }
  private farFrom(a: number, b: number, place: ArrayLike<number>): number {
    const k = within(this.partOf(a, b, place), 0, 1);
    let far = 0;
    for (let c = 0; c < 3; c += 1) {
      const from = this.drawn[a * 3 + c] as number;
      far += ((place[c] as number) - from - ((this.drawn[b * 3 + c] as number) - from) * k) ** 2;
    }
    return Math.sqrt(far);
  }
}

/** How much of what a head does a joint of the trunk does, so far up. */
const high = (up: number): number => up * up;

/** What a spring that is let go of does in `dt`, exactly: what is left of where it was and of how fast it went, into both. */
const S: [number, number, number, number] = [1, 0, 0, 1];
function springs(quick: number, dt: number): void {
  const w = quick * Math.sqrt(1 - STILL * STILL);
  const e = Math.exp(-STILL * quick * dt);
  const c = Math.cos(w * dt) * e;
  const s = Math.sin(w * dt) * e;
  const d = (STILL * quick) / w;
  S[0] = c + d * s;
  S[1] = s / w;
  S[2] = (-quick * quick * s) / w;
  S[3] = c - d * s;
}

const between = (a: number, b: number): number =>
  sizeOf(
    (places[a * 3] as number) - (places[b * 3] as number),
    (places[a * 3 + 1] as number) - (places[b * 3 + 1] as number),
    (places[a * 3 + 2] as number) - (places[b * 3 + 2] as number),
  );
