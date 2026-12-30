/**
 * Standing at ease: somebody's weight on one leg, and after a while on the other.
 *
 * Nobody who has nothing to do stands on both feet alike. The weight goes over one of them, the hip of that leg comes up and the shoulder over
 * it goes down, the other knee gives, and when that leg has had enough it is the other's turn. A pose that is held has none of that, and
 * whoever is in it for more than a second or two is a figure of themselves.
 *
 * **It is where the weight goes and not something added to a pose.** Added, somebody posed on one leg already is sent out past their own foot
 * and somebody posed on neither hardly moves. So it is worked out where the middle of the body is, by what each part of anybody weighs, and the
 * hips go until it is over that foot; a pelvis and a chest that lean by themselves are brought most of the way to how they lean for this. The
 * legs are bent so that the feet are where they were, the head stays with what it looks at, and hands that hang go along by half.
 *
 * It needs two feet on the ground, apart, under a body that is upright, and leaves everybody else to their pose: whoever walks, sits, kneels or
 * has a foot up. `QuietBody` over it does the rest of what never stops, and `SteadyFeet` after both.
 *
 * How far everything goes, `EASE`, was set by eye. Recorded people were asked first and do not know: the ones there are stand to attention. **It is less than one thinks**: with four fifths of them on a leg and
 * their feet a pace apart, hips went a hand's length to and fro at every change, and somebody who waited seemed to sway.
 */
import { mulberry32 } from '@driftengine/core';
import type { Joint } from '@driftengine/drft';

import type { Pose } from '../pose.ts';
import { Settling } from '../settling.ts';
import type { Went } from './armAlong.ts';
import { ArmAlong, createWent } from './armAlong.ts';
import { Footing } from './footing.ts';
import type { LegJoints } from './legBend.ts';
import { ankle, ball, bendLeg } from './legBend.ts';
import type { PersonJoints } from './standing.ts';
import {
  joinInto,
  jointOf,
  moveInto,
  places,
  standIn,
  trunkOf,
  turnInto,
  turnOfAxis,
  turns,
  within,
  withinInto,
} from './standing.ts';

const RAD = Math.PI / 180;

/** How somebody stands on one leg: the same for everybody, but for who has their own. */
export const EASE = {
  /** How much of their weight is on it. */
  on: 0.66,
  /** How far up the hip of that leg is, and the shoulder over it down, in degrees. */
  hip: 6,
  shoulder: 4.5,
  /** How far the pelvis turns to that leg, and the chest away from it, in degrees. */
  turns: 5,
  answers: 4,
  /** How long they stay on it, in seconds: at the least, and at the most. */
  stays: [5, 10] as readonly [number, number],
};
/** How far everything goes in somebody who stands at ease, for who `EASE` is not right for. */
export type EaseAmounts = Readonly<typeof EASE>;

/** Who an `EasyStance` is, where that is not just anybody. All of it may be left out. */
export interface EaseSettings {
  /** Any number of whoever this is, so that two beside each other do not go over together. */
  readonly seed?: number;
  /** How far everything goes, where that is not as `EASE` has it. */
  readonly amounts?: Partial<EaseAmounts>;
}

/** What is known of the body on a frame. One object may be kept and written to again. */
export interface EaseNow {
  /** How much of it there is: 1 is anybody at ease, 0 is nobody. */
  readonly amount: number;
  /** How soon they go over to the other leg: 1 is somebody who waits, and 3 somebody who is full of themselves. */
  readonly pace: number;
}

/** How long going over takes, in seconds, and how much later than the hips the chest does. */
const OVER = 1.5;
const LATE = 0.08;
/** How much of a stay the first one is: whoever has just come to stand somewhere goes over sooner. */
const FIRST = 0.55;
/** How much of how a pelvis and a chest lean by themselves is still there: the rest of it is taken for the same thing. */
const LEFT = 0.35;
/** How much of what the chest is turned by the neck, the head and each upper arm are. */
const [NECK, HEAD, ARM] = [0.5, 0.12, 0.55];
/** How far the middle of a body goes for how far its hips do, since the feet stay and the legs only go part of the way. */
const GOES = 0.866;
/** How soon it comes and goes with what it is asked for, and how soon with their feet: gone as they set off, and there again once they stand. */
const COMES_IN = 8.5;
const [LEAVES, STANDS] = [15, 7];
/** How far the hips go at the most, in legs, so that it is the same on somebody small. */
const MOST = 0.08;
/** How much lower they are for it, in legs. */
const LOWER = 0.008;
/** How straight a leg may be made for it, where it was not that straight before. */
const STRAIGHT = 0.995;

/** From one place to another with nothing sudden at either end. */
const goneOver = (x: number): number => {
  const t = within(x, 0, 1);
  return t * t * t * (t * (6 * t - 15) + 10);
};
const bit = new Float64Array(4);
const held = new Float64Array(4);
const axis = new Float64Array(3);

/** A joint that is turned for it: on which other of them it hangs, or -1, what it is, and its share. */
interface Leaning {
  readonly joint: number;
  readonly on: number;
  readonly part: 'trunk' | 'loose';
  readonly share: number;
}

/** One body that stands at ease. */
export class EasyStance {
  private readonly amounts: EaseAmounts;
  private readonly chance: () => number;
  private readonly hips: number;
  private readonly chest: number;
  private readonly footing: Footing;
  private readonly arms: readonly [ArmAlong, ArmAlong];
  /** The joints that are turned for it, each after what it hangs from. */
  private readonly leaning: readonly Leaning[];
  /** What each of those is turned by, in the body. */
  private readonly by: Float64Array;
  /** Which way a pelvis and a chest have their left as they were built. */
  private readonly lefts = new Float64Array(6);
  /** What the pelvis and the chest did for it. */
  private readonly pelvis: Went = createWent();
  private readonly ribs: Went = createWent();
  private known = false;
  private readonly muches = new Settling();
  private readonly gates = new Settling();
  /** Which leg they come from and which they are on, 1 for the left, since when, and how long they stay. */
  private from = 0;
  private to = 0;
  private since = 0;
  private left = 0;

  /** `rest` is the skeleton standing as it was built, with its left on x and looking along z. */
  constructor(
    private readonly joints: readonly Joint[],
    person: PersonJoints,
    rest: Pose,
    { seed = 0, amounts = {} }: EaseSettings = {},
  ) {
    this.amounts = { ...EASE, ...amounts };
    this.chance = mulberry32(Math.round(seed * 6131) + 5);
    const { hips, trunk } = trunkOf(joints, person);
    this.hips = hips;
    this.chest = trunk.at(-1) ?? hips;
    this.footing = new Footing(joints, person, hips);
    const neck = jointOf(joints, person.neck);
    const [one, other] = this.footing.legs;
    const thighs = [one.thigh, other.thigh] as const;
    this.arms = [
      new ArmAlong(joints, person.left, hips, thighs, neck),
      new ArmAlong(joints, person.right, hips, thighs, neck),
    ];
    const turned = [
      { joint: hips, part: 'trunk', share: 0 },
      ...trunk.map((joint, i) => ({
        joint,
        part: 'trunk' as const,
        share: (i + 1) / trunk.length,
      })),
      { joint: neck, part: 'loose', share: NECK },
      { joint: jointOf(joints, person.head), part: 'loose', share: HEAD },
      ...[person.left, person.right].map(({ upperArm }) => ({
        joint: jointOf(joints, upperArm),
        part: 'loose' as const,
        share: ARM,
      })),
    ] as const;
    this.leaning = turned.map((one) => {
      let up = (joints[one.joint] as Joint).parent;
      while (up >= 0 && !turned.some(({ joint }) => joint === up))
        up = (joints[up] as Joint).parent;
      return { ...one, on: turned.findIndex(({ joint }) => joint === up) };
    });
    this.by = new Float64Array(turned.length * 4);
    standIn(joints, rest);
    [this.hips, this.chest].forEach((joint, i) => {
      for (let c = 0; c < 3; c += 1) bit[c] = -(turns[joint * 4 + c] as number);
      bit[3] = turns[joint * 4 + 3] as number;
      turnInto(this.lefts, i * 3, bit, 0, 1, 0, 0);
    });
  }

  /** It is somebody else, or was not seen for a while: nothing of how they stood is left. */
  settle(): void {
    this.known = false;
    this.footing.forget();
    this.muches.put(0);
    this.gates.put(0);
  }

  /** Stand a pose at ease. Answers whether it changed it: one with none of it asked for, or no two feet to stand on, is left as it is to the last bit. */
  step(pose: Pose, dtSec: number, { amount, pace }: EaseNow): boolean {
    const wants = within(amount, 0, 1);
    if (wants === 0 && this.muches.one === 0) {
      this.known = false;
      this.footing.forget();
      return false;
    }
    standIn(this.joints, pose);
    const share = this.footing.take();
    const gate = this.footing.stands(dtSec);
    if (!this.known) {
      this.muches.put(wants);
      this.gates.put(gate);
    }
    this.muches.comes(wants, COMES_IN, dtSec);
    this.gates.comes(gate, gate < this.gates.one ? LEAVES : STANDS, dtSec);
    this.known = true;
    if (wants === 0 && this.muches.one < 1e-4) this.muches.put(0);
    if (gate === 0 && this.gates.one < 1e-4) this.gates.put(0);
    const k = this.muches.one * this.gates.one;
    if (k === 0) {
      this.to = 0;
      return false;
    }
    this.goesOver(share, dtSec, pace);
    this.arms[0].take(this.chest, this.footing.long);
    this.arms[1].take(this.chest, this.footing.long);
    for (let c = 0; c < 3; c += 1) {
      this.pelvis.was[c] = places[this.hips * 3 + c] as number;
      this.ribs.was[c] = places[this.chest * 3 + c] as number;
    }
    this.leans(pose, k);
    this.shifts(pose, k);
    return true;
  }

  /** The leg they are on, and the time for the other. */
  private goesOver(share: number, dtSec: number, pace: number): void {
    if (this.to === 0) {
      /* Whoever is on one of them already is on that one. */
      const leans = Math.abs(share - 0.5) > 0.04 ? share > 0.5 : this.chance() > 0.5;
      this.from = this.to = leans ? 1 : -1;
      this.since = OVER + LATE;
      this.left = this.stay() * FIRST;
      return;
    }
    this.since += dtSec;
    if (this.since < OVER + LATE) return;
    this.left -= dtSec * Math.max(0, pace);
    if (this.left > 0) return;
    this.from = this.to;
    /* Not as far every time. */
    this.to = -Math.sign(this.to) * (0.82 + 0.18 * this.chance());
    this.since = 0;
    this.left = this.stay();
  }
  private stay(): number {
    const { stays } = this.amounts;
    return stays[0] + this.chance() * (stays[1] - stays[0]);
  }
  /** Which leg they are on, and how much: 1 is the left. `late` for what follows the hips. */
  private onIt(late: number): number {
    return this.from + (this.to - this.from) * goneOver((this.since - late) / OVER);
  }

  /** The pelvis tipped and turned with the leg it is on, the trunk answering it, and the head and the arms after them only in part. */
  private leans(pose: Pose, k: number): void {
    const { amounts, by } = this;
    const { x, z } = this.footing;
    const on = this.onIt(0);
    const then = this.onIt(LATE);
    const hip = (amounts.hip * RAD * on - (1 - LEFT) * this.leftUp(0, this.hips)) * k;
    const chest = (-amounts.shoulder * RAD * then - (1 - LEFT) * this.leftUp(1, this.chest)) * k;
    const turn = amounts.turns * RAD * on * k;
    const back = -amounts.answers * RAD * then * k;
    /* Round what is ahead of their feet, and round up. */
    const all = this.leaning;
    for (let i = 0; i < all.length; i += 1) {
      const { part, share } = all[i] as Leaning;
      const lean = part === 'trunk' ? hip + (chest - hip) * share : chest * share;
      const round = part === 'trunk' ? turn + (back - turn) * share : back * share;
      turnOfAxis(by, i * 4, -z * lean, round, x * lean);
    }
    axisOf(this.pelvis, -z * hip, turn, x * hip);
    axisOf(this.ribs, -z * chest, back, x * chest);
    for (let i = 0; i < all.length; i += 1) {
      const { joint, on: up } = all[i] as Leaning;
      const o = joint * 4;
      const { parent } = this.joints[joint] as Joint;
      joinInto(bit, 0, by, i * 4, turns, o);
      if (parent < 0) for (let c = 0; c < 4; c += 1) pose.rotation[o + c] = bit[c] as number;
      else if (up < 0) withinInto(pose.rotation, o, turns, parent * 4, bit, 0);
      else {
        joinInto(held, 0, by, up * 4, turns, parent * 4);
        withinInto(pose.rotation, o, held, 0, bit, 0);
      }
    }
  }
  /** How far up the left of the pelvis or the chest is in the pose that was read, as an angle. */
  private leftUp(which: 0 | 1, joint: number): number {
    const o = which * 3;
    const { lefts } = this;
    turnInto(
      axis,
      0,
      turns,
      joint * 4,
      lefts[o] as number,
      lefts[o + 1] as number,
      lefts[o + 2] as number,
    );
    return Math.asin(within(axis[1] as number, -1, 1));
  }

  /** The hips gone until the weight is over that foot, no higher than the legs reach, and the legs and the arms bent for it. */
  private shifts(pose: Pose, k: number): void {
    const { joints, footing } = this;
    const { legs, long, feet, soles, straight } = footing;
    const on = this.onIt(0);
    standIn(joints, pose);
    const wants = footing.right + (0.5 + (this.amounts.on - 0.5) * on) * footing.apart;
    const go = within(((wants - footing.weighs()) / GOES) * k, -MOST * long, MOST * long);
    const x = footing.x * go;
    const z = footing.z * go;
    let y = -LOWER * long * Math.abs(on) * k;
    let down = 0;
    for (let i = 0; i < 2; i += 1) {
      const h = (legs[i] as LegJoints).thigh * 3;
      const most = long * Math.max(STRAIGHT, Math.min(straight[i] as number, 0.9994));
      const dx = (places[h] as number) + x - (feet[i * 6 + 3] as number);
      const dz = (places[h + 2] as number) + z - (feet[i * 6 + 5] as number);
      const high =
        (feet[i * 6 + 4] as number) + Math.sqrt(Math.max(0, most * most - dx * dx - dz * dz));
      const over = (places[h + 1] as number) + y - high;
      /* The larger of the two with no corner where the one takes over from the other. */
      down = 0.5 * (down + over + Math.sqrt((down - over) ** 2 + ROUND * ROUND));
    }
    y -= Math.max(0, down) * k;
    moveInto(pose, joints, this.hips, x, y, z);
    /* All of them hangs from hips that are now only moved and not turned, so what was read is good but for that. */
    for (let j = 0; j < joints.length; j += 1) {
      places[j * 3] = (places[j * 3] as number) + x;
      places[j * 3 + 1] = (places[j * 3 + 1] as number) + y;
      places[j * 3 + 2] = (places[j * 3 + 2] as number) + z;
    }
    for (let c = 0; c < 3; c += 1) {
      this.pelvis.at[c] = places[this.hips * 3 + c] as number;
      this.ribs.at[c] = places[this.chest * 3 + c] as number;
    }
    this.arms[0].step(pose, this.pelvis, this.ribs);
    this.arms[1].step(pose, this.pelvis, this.ribs);
    for (let i = 0; i < 2; i += 1) {
      const leg = legs[i] as LegJoints;
      for (let c = 0; c < 3; c += 1) {
        ball[c] = feet[i * 6 + c] as number;
        ankle[c] = feet[i * 6 + 3 + c] as number;
      }
      /* Its sole as it was, and not as the pelvis has turned it. */
      for (let c = 0; c < 4; c += 1) {
        turns[leg.foot * 4 + c] = soles[i * 8 + c] as number;
        turns[leg.toe * 4 + c] = soles[i * 8 + 4 + c] as number;
      }
      bendLeg(leg, pose, 0);
    }
  }
}
const ROUND = 0.004;
function axisOf({ by }: Went, x: number, y: number, z: number): void {
  by[0] = x;
  by[1] = y;
  by[2] = z;
}
