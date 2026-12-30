/**
 * What never stops in a body.
 *
 * Nobody who is alive stands still. They breathe, their weight goes from one foot to the other, a hand turns over and takes hold again, and
 * every joint gives a little for all of it. A body in which even one of those is quite still looks as if it were stuck on a pole, and a clip
 * held at a pose has all of them still.
 *
 * How much is measured, on people who stood as still as they could: `QUIET`. It goes by how fast each part of the body is going already, so
 * it may be on under every movement: what is on its way somewhere has enough to do, and gets none. It is laid over the pose it is given and
 * is in nothing it goes on from, so nothing can add up; and the legs are bent so that the feet are where they were.
 *
 * What it gives up is somebody who is meant to be a statue, who says so with an `amount` of 0. The head only makes up for the breath under it:
 * its looks are `AwakeHead`'s, and with neither of the two a head is as still as its clip.
 */
import { mulberry32 } from '@driftengine/core';
import type { Joint } from '@driftengine/drft';

import type { Pose } from '../pose.ts';
import { Settling } from '../settling.ts';
import type { LegJoints } from './legBend.ts';
import { ankle, ball, bendLeg, legOf } from './legBend.ts';
import type { ArmNow, GripJoint } from './quietArm.ts';
import { QuietArm } from './quietArm.ts';
import type { QuietAmounts } from './quietWaves.ts';
import { OF_HIPS, QUIET, turnMore, wander } from './quietWaves.ts';
import type { PersonJoints, SideJoints } from './standing.ts';
import { jointOf, moveInto, places, standIn, trunkOf, turns, within } from './standing.ts';

/** Who a `QuietBody` is, where that is not just anybody. All of it may be left out. */
export interface QuietSettings {
  /** Any number of whoever this is, so that two beside each other do not breathe together. */
  readonly seed?: number;
  /** How far each part goes, where that is not as `QUIET` has it. */
  readonly amounts?: Partial<QuietAmounts>;
  /** The joints of the fingers, for hands that let go a little and take hold again. */
  readonly grip?: readonly GripJoint[];
}

/** What is known of the body on a frame. One object may be kept and written to again. */
export interface QuietNow {
  /** How much of it there is: 1 is anybody, and 0 none. */
  readonly amount: number;
  /** How worn out they are, 0 to 1: it is in how they breathe. */
  readonly worn: number;
  /** On their own feet. Lying, held or in the air they breathe and give a little, and their legs do as they are told. */
  readonly stands: boolean;
  /** Limbs that do just as they are told, added together, as hands that hold something: see `LIMBS`. */
  readonly firm: number;
}

const TAU = Math.PI * 2;
/** How soon it comes and goes with what it is asked for. */
const COMES_IN = 10;
/** How fast a joint is going, in radians a second, as it begins to have enough to do, and when it has. */
const SOME = 0.36;
const ENOUGH = 1.8;
/** Breaths in a second, calm and worn out. */
const BREATHS = [0.27, 0.6] as const;
/** What a breath bends the uppermost joint of a trunk by, the one under it, and all under those, in degrees. */
const CHEST = -0.85;
const UNDER = -0.55;
const LOW = 0.25;
/** Somebody who does not stand gives this much of it. */
const LIES = 0.4;

const axis = new Float64Array(3);
const smooth = (x: number): number => {
  const t = within(x, 0, 1);
  return t * t * (3 - 2 * t);
};

/** One body that is never quite still. */
export class QuietBody {
  private readonly amounts: QuietAmounts;
  private readonly chance: () => number;
  /** From the hips up, the last of them the chest. */
  private readonly trunk: readonly number[];
  private readonly neck: number;
  private readonly head: number;
  private readonly hips: number;
  private readonly arms: readonly [QuietArm, QuietArm];
  private readonly legs: readonly [LegJoints, LegJoints];
  /** Each joint's turn as it was built, from the body, and how it was turned in the pose given last. */
  private readonly built: Float64Array;
  private readonly was: Float64Array;
  private readonly now: ArmNow = { time: 0, dtSec: 0, much: 0, lies: 1, breathes: 0 };
  private known = false;
  private time: number;
  private breath: number;
  private readonly muches = new Settling();
  private stands = 0;
  private busy = 0;
  private walks = 0;
  /** Where the weight is, where it goes, how fast, and when it goes somewhere else. */
  private readonly weight = { at: 0, to: 0, speed: 0, next: 1 };

  /** `rest` is the skeleton standing as it was built, with its left on x and looking along z. */
  constructor(
    private readonly joints: readonly Joint[],
    person: PersonJoints,
    rest: Pose,
    { seed = 0, amounts = {}, grip = [] }: QuietSettings = {},
  ) {
    this.amounts = { ...QUIET, ...amounts };
    this.chance = mulberry32(Math.round(seed * 7919) + 11);
    this.time = this.chance() * 100;
    this.breath = this.chance();
    this.neck = jointOf(joints, person.neck);
    this.head = jointOf(joints, person.head);
    const { hips, trunk } = trunkOf(joints, person);
    this.hips = hips;
    this.trunk = trunk;

    standIn(joints, rest);
    this.built = turns.slice(0, joints.length * 4);
    this.was = new Float64Array(joints.length * 4);
    const middle = [this.hips, ...this.trunk];
    const armOf = (side: SideJoints, which: 0 | 1): QuietArm =>
      new QuietArm(joints, side, which, middle, this.built, grip, this.amounts, this.chance);
    this.arms = [armOf(person.left, 0), armOf(person.right, 1)];
    for (const { joint } of grip) {
      const j = jointOf(joints, joint);
      if (!this.arms.some((arm) => arm.holds(j)))
        throw new Error(`QuietBody: ${(joints[j] as Joint).name} is on neither hand`);
    }
    this.legs = [legOf(joints, person.left), legOf(joints, person.right)];
  }

  /** It is somebody else, or was not seen for a while: nothing of what it was doing is left. */
  settle(): void {
    this.known = false;
    this.stands = 0;
    this.muches.put(0);
  }

  /**
   * Lay it over a pose. Answers whether it changed it, which it leaves as it was to the last bit once it is asked for nothing and has
   * come home.
   */
  step(pose: Pose, dtSec: number, { amount, worn, stands, firm }: QuietNow): boolean {
    this.time += dtSec;
    const wants = Math.max(0, amount);
    if (!this.known) this.muches.put(wants);
    this.muches.comes(wants, COMES_IN, dtSec);
    if (wants === 0 && this.muches.one < 1e-4) {
      this.muches.put(0);
      this.known = false;
      return false;
    }
    this.listen(pose, dtSec, stands, firm);
    this.breath += dtSec * (BREATHS[0] + (BREATHS[1] - BREATHS[0]) * within(worn, 0, 1));
    const deep = this.amounts.breath * (0.75 + 1.5 * within(worn, 0, 1)) * this.muches.one;
    const breathes =
      (Math.sin(TAU * this.breath) + 0.22 * Math.sin(2 * TAU * this.breath + 0.8)) *
      deep *
      (1 - 0.7 * this.busy);

    this.shift(dtSec);
    const moves = this.stands * (1 - this.walks) * this.muches.one;
    this.leans(pose, breathes);
    const { now } = this;
    now.time = this.time;
    now.dtSec = dtSec;
    now.much = this.muches.one;
    now.lies = this.lies();
    now.breathes = breathes;
    this.arms[0].step(pose, now);
    this.arms[1].step(pose, now);
    if (moves > 1e-4) this.sways(pose, moves);
    return true;
  }

  /** How fast each part of the pose is going, which is how much it has to do already. */
  private listen(pose: Pose, dtSec: number, stands: boolean, firm: number): void {
    const { rotation } = pose;
    let trunk = this.speed(rotation, this.hips, dtSec);
    for (let i = 0; i < this.trunk.length; i += 1)
      trunk = Math.max(trunk, this.speed(rotation, this.trunk[i] as number, dtSec));
    let legs = 0;
    for (let i = 0; i < 2; i += 1) {
      const leg = this.legs[i] as LegJoints;
      legs = Math.max(
        legs,
        this.speed(rotation, leg.thigh, dtSec),
        this.speed(rotation, leg.shin, dtSec),
      );
      const arm = this.arms[i] as QuietArm;
      const busy = Math.max(
        this.speed(rotation, arm.upper, dtSec),
        this.speed(rotation, arm.fore, dtSec),
      );
      arm.busy = this.eased(arm.busy, enough(busy), dtSec);
      arm.firm = this.eased(arm.firm, (firm & arm.limb) !== 0 ? 1 : 0, dtSec);
    }
    this.busy = this.eased(this.busy, enough(trunk), dtSec);
    this.walks = this.eased(this.walks, enough(legs), dtSec);
    this.stands = this.known
      ? this.stands + ((stands ? 1 : 0) - this.stands) * (1 - Math.exp(-dtSec * 8))
      : stands
        ? 1
        : 0;
    this.known = true;
  }

  /** How fast one joint is turned, in radians a second, from the pose before this one. */
  private speed(rotation: Pose['rotation'], joint: number, dtSec: number): number {
    const o = joint * 4;
    let dot = 0;
    for (let c = 0; c < 4; c += 1) {
      dot += (rotation[o + c] as number) * (this.was[o + c] as number);
      this.was[o + c] = rotation[o + c] as number;
    }
    if (!this.known || dtSec < 1e-5) return 0;
    /* By its sine and not its cosine, which says nothing of a turn as small as these. */
    return (2 * Math.sqrt(Math.max(0, 2 - 2 * Math.min(1, Math.abs(dot))))) / dtSec;
  }

  /** Busy at once, and quiet again in its own time. */
  private eased(was: number, to: number, dtSec: number): number {
    if (!this.known) return to;
    return was + (to - was) * (1 - Math.exp(-dtSec * (to > was ? 22 : 5)));
  }

  /** The trunk, which gives and breathes, and the head over it, which stays level. */
  private leans(pose: Pose, breathes: number): void {
    const { trunk } = this;
    const many = trunk.length;
    const holds = Math.max((this.arms[0] as QuietArm).firm, (this.arms[1] as QuietArm).firm);
    const free = (1 - this.busy) * this.muches.one * (1 - 0.6 * holds) * this.lies();
    const much = (this.amounts.trunk / Math.sqrt(Math.max(1, many))) * 0.58 * free;
    let bent = 0;
    for (let i = 0; i < many; i += 1) {
      const from = many - 1 - i;
      const breath = (from === 0 ? CHEST : from === 1 ? UNDER : LOW / (many - 2)) * breathes;
      bent += breath;
      turnMore(
        pose,
        this.built,
        trunk[i] as number,
        wander((i % 10) * 3, this.time, much) + breath,
        wander((i % 10) * 3 + 1, this.time, much),
        wander((i % 10) * 3 + 2, this.time, much),
      );
    }
    turnMore(pose, this.built, this.neck, -bent * 0.55, 0, 0);
    turnMore(pose, this.built, this.head, -bent * 0.45, 0, 0);
  }

  private lies(): number {
    return LIES + (1 - LIES) * this.stands;
  }

  /** The weight on its way from one foot to the other, on a spring, and now and then sent somewhere else. */
  private shift(dtSec: number): void {
    const { weight } = this;
    weight.next -= dtSec;
    if (weight.next < 0) {
      weight.next += 1.6 + this.chance() * 3;
      weight.to = (this.chance() * 2 - 1) * this.amounts.sways * 2;
    }
    const steps = Math.min(30, Math.ceil(dtSec * 120 - 1e-6));
    const h = dtSec / Math.max(1, steps);
    for (let i = 0; i < steps; i += 1) {
      weight.speed += ((weight.to - weight.at) * 16 - weight.speed * 7) * h;
      weight.at += weight.speed * h;
    }
  }

  /** The hips gone aside with the weight, and the legs bent for it, so that the feet are where they were. */
  private sways(pose: Pose, much: number): void {
    const { hips, joints, amounts, weight } = this;
    standIn(joints, pose);
    const aside = (wander(OF_HIPS, this.time, amounts.sways * 0.7) + weight.at) * much;
    const ahead = (wander(OF_HIPS + 1, this.time, amounts.sways * 0.9) + weight.at * 0.4) * much;
    /* Over one foot they are lower, and never higher than they were: a leg that is out straight has nothing to give. */
    const down =
      (off(wander(OF_HIPS + 2, this.time, amounts.sways * 0.2), amounts.sways * 0.1) +
        off(weight.at, amounts.sways * 0.5) * 0.2) *
      much;
    moveInto(pose, joints, hips, aside, -down, ahead);
    /* The legs hang from hips that were only moved and not turned, so what was read of them is good but for that. */
    axis[0] = aside;
    axis[1] = -down;
    axis[2] = ahead;
    for (let i = 0; i < 2; i += 1) {
      const leg = this.legs[i] as LegJoints;
      for (let c = 0; c < 3; c += 1) {
        const by = axis[c] as number;
        ball[c] = places[leg.toe * 3 + c] as number;
        ankle[c] = places[leg.foot * 3 + c] as number;
        places[leg.thigh * 3 + c] = (places[leg.thigh * 3 + c] as number) + by;
        places[leg.shin * 3 + c] = (places[leg.shin * 3 + c] as number) + by;
        places[leg.foot * 3 + c] = (places[leg.foot * 3 + c] as number) + by;
      }
      bendLeg(leg, pose, 0);
    }
  }
}
/** How far from nought something is, without a corner there: hips that turn about in one picture are a knee that twitches by ten times as much. */
const off = (x: number, wide: number): number => Math.sqrt(x * x + wide * wide) - wide;
const enough = (speed: number): number => smooth((speed - SOME) / (ENOUGH - SOME));
