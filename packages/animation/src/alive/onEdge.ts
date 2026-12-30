/**
 * Somebody at an edge: hanging from it, going along it hand over hand, and getting up on to it.
 *
 * All of it is told from the edge and not from the body. A game takes the body from under it to upon it in whatever way its rules go, and **a hand that holds is where it holds all the while, and a foot that is down
 * stays there**: what is between is found from those. A recorded climb fits a ledge of one height, and has its hands beside every other.
 *
 * - `hang`: both hands on the edge, under them the body, feet against the wall where there is one. As the body is moved along it one hand holds while the other goes.
 * - `climb`: hands pull and then push, a foot comes up on to it with the knee high, the weight goes over that, and the other leg follows. Any height from a belt to a wall that is hung from.
 *
 * Told for legs of 0.8 metres and as much larger or smaller for others. What it gives up is hurry: it is one way of getting up, and somebody who vaults or is pulled has another. What would make it wrong is an
 * edge one cannot hold or has no room to get up at, which the game says by not asking: `edgeBefore` of `@driftengine/physics` finds one, and tells how much air there is on either side of it.
 */
import { solveTwoBone } from '../ik.ts';
import { JointLimits } from '../limits.ts';
import { personLimits } from '../personLimits.ts';
import type { Pose } from '../pose.ts';
import type { Skeleton } from '../skeleton.ts';
import { personHands } from '../touch/personHands.ts';
import { Settling } from '../settling.ts';
import { ArmReach } from './armReach.ts';
import { asBody, centre, inBody, inWorld, size, spot, standAt } from './bodyPlace.ts';
import { smooth } from './footing.ts';
import type { Grip } from './grip.ts';
import { HandTurn } from './handTurn.ts';
import { gripOn } from './grip.ts';
import type { LegJoints } from './legBend.ts';
import { legOf } from './legBend.ts';
import type { Path } from './pathKeys.ts';
import { alongPath, pathOf } from './pathKeys.ts';
import type { PersonJoints } from './standing.ts';
import {
  aboutInto,
  joinInto,
  jointOf,
  moveInto,
  places,
  standIn,
  trunkOf,
  turnOfMatrix,
  turns,
  within,
  withinInto,
} from './standing.ts';
import { between, unit } from './threes.ts';

/** The edge where they are at it. One object may be kept and written to again. */
export interface Edge {
  /** A place on it, in the world, before them. */
  readonly at: ArrayLike<number>;
  /** Which way is out of the wall, toward who hangs there: level and of length one. */
  readonly out: ArrayLike<number>;
}
/** How they hang in this picture. */
export interface HangingNow {
  /** How much of it is done, 0 to 1: let it come over a tenth of a second. */
  readonly weight: number;
  /** Whether there is a wall under the edge for their feet. */
  readonly hasWall: boolean;
}

/** For legs of 0.8 metres, all of these. Where a wrist is that is hooked over an edge, and one whose palm is pushed down on it: in over it, and up. */
const HOOKED = [-0.05, -0.095] as const;
const PUSHES = [0.22, 0.04] as const;
/** How far in a hand is turned over on to its palm, before it goes in between them. */
const OVER = 0.05;
/** How far to its side each hand holds. */
const HOLDS = 0.21;
/** How far their middle is from the wall as they hang, and in over the edge once they stand. */
const CLEAR = 0.29;
const STANDS = 0.3;
/** How far a hand is behind where it would hold before it goes there, how long it takes, in seconds, and how far it lifts. */
const LATE = 0.1;
const GOES = 0.24;
const LIFTS = 0.08;
/** When the first foot is down on top, and when each hand lets go: the one on the side of that leg first, whose knee is in its way. */
const DOWN = 0.57;
const FOLLOWS = 0.75;
const LANDS = 0.06;
/** Pushed down between the legs that come up on either side of them, the one by the first leg nearer the middle. */
const BETWEEN = [-0.017, 0.16] as const;
/** From there they hang from their shoulders, so far to the middle, down and ahead of them, until arms are where they stand with them. */
const DANGLES = [0.128, 0.49, 0.25] as const;
/** How far to its side a knee points as they come up, with their arms between the two, and once they stand. */
const WIDE = 0.69;
const NARROW = 0.12;
/** How long until one that let go hangs from its shoulder, and how straight an arm is that somebody leans on. */
const HANGS_IN = 0.12;
const STRAIGHT = 0.97;
const LETS = [0.57, 0.565] as const;
/** How far a trunk is bent over at most, in radians, and which of its joints do how much of it. */
const BOW = 1.45;
const HIPS = 0.43;
const BENDS = 1.26;
/** Of who stands up out of a crouch it is hips that do so much of it, and not the back. */
const HINGE = 0.62;
/** By when all of them has left how they were drawn before it, and by when their legs are bent as those of somebody are who climbs. */
const SETS_OUT = 0.14;
const TAKES = 0.08;
/** How far each joint of a finger is bent over an edge that it hooks, in degrees. */
const HOOKS = [78, 25, 12];

const left = new Float64Array(3);
const ahead = new Float64Array(3);
const goal = new Float64Array(3);
const pole = new Float64Array(3);
const told = new Float64Array(5);
const turn = new Float64Array(4);
const facing = new Float64Array(4);
const palm = new Float64Array(4);
const now = new Float64Array(4);
const WITH: { ease: number; tipTurn: Float64Array; weight: number; limits?: JointLimits } = {
  ease: 0.02,
  tipTurn: palm,
  weight: 1,
};
const HOLD: { trunk: number; weight: number; turn: Float64Array } = {
  trunk: 0,
  weight: 1,
  turn: palm,
};

interface Hand {
  readonly reach: ArmReach;
  readonly side: 1 | -1;
  readonly collar: number;
  /** Its fingers over the edge. */
  readonly hooks: Grip;
  /** How it is turned with its palm to a wall and its fingers up, and with its palm down and its fingers ahead, for somebody who faces +z. */
  readonly hooked: Float64Array;
  readonly pushes: Float64Array;
  /** And with its fingers down and its palm to the other one. */
  readonly dangles: Float64Array;
  /** Where it holds in the world, where it held before, and how much of the way it is. */
  readonly at: Float64Array;
  readonly from: Float64Array;
  goes: number;
}

/** Somebody at an edge: `hang` from it, go along it hand over hand, and `climb` up on to it. Hands that hold and feet that are down stay where they are. */
export class OnEdge {
  /** How far under the edge the ground of somebody who hangs there is, how far from the wall they are, and how far in over it they stand once they are up: for the game to put them there, in metres. */
  readonly hangs: number;
  readonly clear: number;
  readonly stands: number;
  /** The leg that goes up first. */
  lead: 'left' | 'right' = 'right';
  /** Whether it was from hanging that the climb began: then all of them was told already. */
  private wasHung = false;
  /** How each joint was turned in the one above it as a climb began. */
  private readonly drawn: Float64Array;
  private readonly limits: JointLimits;
  private readonly hands: readonly [Hand, Hand];
  private readonly legs: readonly [LegJoints, LegJoints];
  private readonly feet: readonly [Float64Array, Float64Array];
  private readonly hips: number;
  private readonly arm: number;
  private readonly trunk: readonly number[];
  private readonly neck: number;
  private readonly head: number;
  private readonly k: number;
  private readonly tall: number;
  private readonly sole: number;
  private isHanging = false;
  private readonly sways = new Settling();
  private readonly braces = new Settling();
  private along = 0;
  /** How far along the edge they were as they set out, where they stand in the end. */
  private beside = 0;
  private wasAt = 0;
  private hipPath: Path = new Float64Array(0);
  private bowPath: Path = new Float64Array(0);
  private footPaths: readonly [Path, Path] = [new Float64Array(0), new Float64Array(0)];
  private handPaths: readonly [Path, Path] = [new Float64Array(0), new Float64Array(0)];

  /** `rest` is the skeleton standing as it was built, looking along +z. `limits` are how far its joints go, a person's unless said. */
  constructor(
    readonly skeleton: Skeleton,
    person: PersonJoints,
    rest: Pose,
    limits?: JointLimits,
  ) {
    const { joints } = skeleton;
    this.drawn = new Float64Array(joints.length * 4);
    this.limits = limits ?? new JointLimits(joints, rest, personLimits(joints, rest, person));
    const { hips, trunk } = trunkOf(joints, person);
    this.hips = hips;
    this.trunk = trunk;
    this.neck = jointOf(joints, person.neck);
    this.head = jointOf(joints, person.head);
    this.legs = [legOf(joints, person.left), legOf(joints, person.right)];
    const palms = personHands(joints, rest, person);
    const reaches = (['left', 'right'] as const).map(
      (side) => new ArmReach(skeleton, person, side, rest, { limits: this.limits }),
    );
    standIn(joints, rest);
    const [{ thigh, shin, foot }] = this.legs;
    this.k = (between(thigh, shin) + between(shin, foot)) / 0.8;
    this.tall = places[hips * 3 + 1] as number;
    this.sole = places[foot * 3 + 1] as number;
    this.feet = [turnsOf(this.legs[0].foot), turnsOf(this.legs[1].foot)];
    this.hands = reaches.map((reach, i): Hand => {
      const side = i === 0 ? 'left' : 'right';
      const { palm: looks, fingers = [] } = palms[side];
      const s = i === 0 ? 1 : -1;
      const hand = new HandTurn(joints, rest, person, side);
      const turned = (points: readonly number[], faces: readonly number[]): Float64Array =>
        hand.turn(faces, points, new Float64Array(4), true);
      standIn(joints, rest);
      return {
        reach,
        side: s,
        collar:
          joints[reach.root]?.parent === (trunk.at(-1) ?? hips)
            ? -1
            : (joints[reach.root]?.parent ?? -1),
        hooks: gripOn(
          joints,
          rest,
          { hand: reach.tip, palm: looks as ArrayLike<number>, fingers },
          null,
          {
            closes: HOOKS,
            thumb: [10, 15, 15],
          },
        ),
        hooked: turned([-0.06 * s, 1, 0.12], [0, -0.12, 1]),
        pushes: turned([-0.25 * s, -0.08, 1], [0, -1, -0.08]),
        dangles: turned([-0.1 * s, -1, 0.15], [-s, 0, 0]),
        at: new Float64Array(3),
        from: new Float64Array(3),
        goes: 1,
      };
    }) as unknown as [Hand, Hand];
    const { root, mid, tip } = reaches[0] as ArmReach;
    this.arm = between(root, mid) + between(mid, tip);
    const arm = this.arm * 0.95;
    const { k } = this;
    this.clear = CLEAR * k;
    this.stands = STANDS * k;
    const flat = (CLEAR + HOOKED[0]) * k;
    this.hangs =
      (places[root * 3 + 1] as number) +
      Math.sqrt(Math.max(0, arm * arm - flat * flat)) -
      HOOKED[1] * k;
  }

  /** They take hold anew the next time they are asked to hang. */
  forget(): void {
    this.isHanging = false;
    for (const { reach } of this.hands) reach.forget();
  }

  /** On by `dtSec` while they hang there: `pose` is what the rest of them does, and `m` where the body is, as a matrix of one size every way, facing the wall. */
  hang(
    pose: Pose,
    m: ArrayLike<number>,
    edge: Edge,
    dtSec: number,
    { weight, hasWall }: HangingNow,
  ): void {
    const { hands } = this;
    this.stand(pose, m, edge);
    const k = this.k * size;
    const much = within(weight, 0, 1);
    /* How far along the edge they are, from the place that is told of it, and how fast that goes. */
    const lx = -(edge.out[2] as number);
    const lz = edge.out[0] as number;
    const s =
      ((centre[0] as number) - (edge.at[0] as number)) * lx +
      ((centre[2] as number) - (edge.at[2] as number)) * lz;
    const far = (centre[0] as number) * lx + (centre[2] as number) * lz;
    if (!this.isHanging) {
      this.along = 0;
      this.sways.put(0);
      this.braces.put(0);
      for (const hand of hands) {
        this.holdsAt(hand, edge, s + hand.side * HOLDS * k, k);
        hand.from.set(hand.at);
        hand.goes = 1;
        hand.reach.forget();
      }
    } else if (dtSec > 0)
      this.along +=
        (within((far - this.wasAt) / dtSec, -2, 2) - this.along) * (1 - Math.exp(-14 * dtSec));
    this.isHanging = true;
    this.wasAt = far;
    const [one, two] = hands;
    if (one.goes >= 1 && two.goes >= 1) {
      /* Whichever is farther behind, as far ahead of them as they are on their way. */
      const on = within(this.along * 0.28, -0.12 * k, 0.12 * k);
      const late = (hand: Hand): number =>
        s +
        hand.side * HOLDS * k +
        on -
        (((hand.at[0] as number) - (edge.at[0] as number)) * lx +
          ((hand.at[2] as number) - (edge.at[2] as number)) * lz);
      const [a, b] = [late(one), late(two)];
      const hand = Math.abs(a) >= Math.abs(b) ? one : two;
      if (Math.max(Math.abs(a), Math.abs(b)) > LATE * k) {
        hand.from.set(hand.at);
        this.holdsAt(hand, edge, s + hand.side * HOLDS * k + on, k);
        hand.goes = 0;
      }
    }
    let middle = 0;
    let lifts = 0;
    for (const hand of hands) {
      hand.goes = Math.min(1, hand.goes + dtSec / GOES);
      const t = smooth(hand.goes);
      for (let c = 0; c < 3; c += 1) {
        const at =
          (hand.from[c] as number) + ((hand.at[c] as number) - (hand.from[c] as number)) * t;
        middle += (at - (centre[c] as number)) * (c === 0 ? lx : c === 2 ? lz : 0) * 0.5;
      }
      lifts = Math.max(lifts, Math.sin(Math.PI * hand.goes));
    }
    /* Under the hands that hold, and up a little into each reach. */
    this.sways.comes(middle * 0.75, 20, dtSec);
    this.braces.comes(hasWall ? 1 : 0, 15, dtSec);
    if (!(much > 0)) return;
    this.shifted(pose, this.sways.one * much, 0, lifts * 0.03 * k * much);
    aboutInto(
      turn,
      0,
      ahead[0] as number,
      ahead[1] as number,
      ahead[2] as number,
      this.sways.one * 0.7 * much,
    );
    this.turns(pose, this.hips, turn);
    if (this.braces.one > 1e-4)
      this.legs.forEach((leg, i) => {
        const side = i === 0 ? 1 : -1;
        this.placed(
          edge,
          s + this.sways.one + side * 0.115 * k,
          -0.17 * k,
          -this.hangs * size + (this.sole + 0.07 * this.k) * size,
        );
        this.foot(pose, leg, i, side, 0.12, 0.35, this.braces.one * much);
      });
    for (const hand of hands) {
      const t = smooth(hand.goes);
      const up = Math.sin(Math.PI * hand.goes);
      for (let c = 0; c < 3; c += 1)
        goal[c] =
          (hand.from[c] as number) +
          ((hand.at[c] as number) - (hand.from[c] as number)) * t +
          (c === 1 ? up * LIFTS * k : (edge.out[c] as number) * up * 0.03 * k);
      this.hand(pose, hand, 0, much, dtSec);
    }
    this.skeleton.applyPose(pose);
  }

  /**
   * Up from here: from hanging, or from the ground before a lower one. It sets out from how the skeleton was posed last, which is how they were drawn, so whoever stands there is shown once before it. `m` is where the
   * body was then.
   */
  begin(m: ArrayLike<number>, edge: Edge): void {
    const { joints } = this.skeleton;
    /* All of them as they were drawn, for what no hand and no foot says: their back, their head, arms on their way and which way a knee points. */
    for (let j = 0; j < joints.length; j += 1) {
      turnOfMatrix(this.skeleton.world.subarray(j * 16, j * 16 + 16), turn);
      for (let c = 0; c < 4; c += 1) this.drawn[j * 4 + c] = turn[c] as number;
    }
    for (let j = joints.length - 1; j >= 0; j -= 1) {
      const { parent } = joints[j] as (typeof joints)[number];
      if (parent >= 0) withinInto(this.drawn, j * 4, this.drawn, parent * 4, this.drawn, j * 4);
    }
    standAt(m);
    const k = this.k * size;
    const { world } = this.skeleton;
    /** Where a joint is as the edge has it: to its left, in over it, and up. */
    const at = (j: number): [number, number, number] => {
      inWorld(
        world[j * 16 + 12] as number,
        world[j * 16 + 13] as number,
        world[j * 16 + 14] as number,
      );
      const [x, y, z] = [0, 1, 2].map((c) => (spot[c] as number) - (edge.at[c] as number)) as [
        number,
        number,
        number,
      ];
      const [ox, oz] = [edge.out[0] as number, edge.out[2] as number];
      return [-x * oz + z * ox, -(x * ox + z * oz), y];
    };
    const [x, d, h] = at(this.hips);
    const feet = this.legs.map(({ foot }) => at(foot)) as [
      [number, number, number],
      [number, number, number],
    ];
    /* The one that is nearer to it, or the right. */
    const lead = feet[0][2] > feet[1][2] + 0.05 * k ? 0 : 1;
    this.lead = lead === 0 ? 'left' : 'right';
    const isHung = this.isHanging;
    const over = x + (lead === 0 ? -0.09 : 0.09) * k;
    const pulls = Math.max(-0.12 * k, h + 0.02 * k);
    /* A foot comes up on to it only once their hips are well over it, held there by straight arms: beside a hip there is no way for it. */
    this.hipPath = pathOf([
      [0, x, d, h],
      [0.1, x, Math.min(d, -0.28 * k), h + (isHung ? 0.02 : -0.03) * k],
      [0.31, over, -0.28 * k, pulls],
      [0.4, over, -0.24 * k, 0.19 * k],
      [0.48, over, -0.28 * k, 0.38 * k],
      [0.56, over, -0.155 * k, 0.34 * k],
      [0.65, over, -0.16 * k, 0.5 * k],
      [0.74, (over + x) / 2, 0.24 * k, 0.59 * k],
      [0.87, x, 0.24 * k, 0.74 * k],
      [1, x, this.stands * size, this.tall * size],
    ]);
    this.bowPath = pathOf([
      [0, 0],
      [0.08, 0],
      [0.31, 0.5 * BOW],
      [0.47, BOW],
      [0.58, 0.98 * BOW],
      [0.74, 0.74 * BOW],
      [0.87, 0.42 * BOW],
      [1, 0],
    ]);
    const ankle = this.sole * size;
    this.footPaths = feet.map(([fx, fd, fh], i) => {
      const side = i === 0 ? 1 : -1;
      const ends = [x + side * 0.11 * k, this.stands * size, ankle];
      const low = pulls - 0.62 * k;
      if (i === lead)
        return pathOf([
          [0, fx, fd, fh, 0],
          [0.1, fx, fd, fh, 0.1],
          [0.3, x + side * 0.15 * k, -0.22 * k, low, 0.5],
          [0.4, x + side * 0.22 * k, -0.25 * k, -0.34 * k, 0.6],
          [0.465, x + side * 0.215 * k, -0.24 * k, 0.03 * k, 0.4],
          [0.515, x + side * 0.18 * k, 0.06 * k, 0.088 * k, 0.25],
          [DOWN, ...ends, 0],
          [1, ...ends, 0],
        ]);
      return pathOf([
        [0, fx, fd, fh, 0],
        [0.12, fx, fd, fh, 0.15],
        [0.33, x + side * 0.13 * k, -0.22 * k, low, 0.7],
        [0.52, x + side * 0.13 * k, -0.22 * k, -0.48 * k, 0.8],
        [0.6, x + side * 0.17 * k, -0.23 * k, -0.14 * k, 0.8],
        [0.655, x + side * 0.21 * k, -0.18 * k, 0.14 * k, 0.6],
        [0.7, x + side * 0.18 * k, 0.1 * k, 0.2 * k, 0.2],
        [FOLLOWS, ...ends, 0],
        [1, ...ends, 0],
      ]);
    }) as unknown as [Path, Path];
    this.handPaths = this.hands.map((hand, i) => {
      const [hx, hd, hh] = at(hand.reach.tip);
      const wide = x + hand.side * (HOLDS + 0.02) * k;
      const [hookD, hookH] = [HOOKED[0] * k, HOOKED[1] * k];
      const [pushD, pushH] = [PUSHES[0] * k, PUSHES[1] * k];
      /* Hung, it holds where it held. From the ground it goes there first, and takes longer for it the farther that is. */
      const goes = within(
        0.1 + 0.12 * (Math.hypot(wide - hx, hookD - hd, hookH - hh) / k),
        0.16,
        0.27,
      );
      const first = isHung
        ? [
            [0, hx, hd, hh, 1, 0],
            [0.24, hx, hd, hh, 1, 0],
          ]
        : [
            [0, hx, hd, hh, 0, 0],
            [
              goes * 0.45,
              (hx + wide) / 2,
              (hd + hookD) / 2 - 0.06 * k,
              (hh + hookH) / 2 + 0.05 * k,
              0.6,
              0,
            ],
            [goes, wide, hookD, hookH, 1, 0],
            [0.285, wide, hookD, hookH, 1, 0],
          ];
      const held = isHung ? hx : wide;
      const own = x + hand.side * (i === lead ? BETWEEN[0] : BETWEEN[1]) * k;
      return pathOf([
        ...first,
        [0.34, held, OVER * k, pushH, 1, 1],
        [0.395, (held + own) / 2, ((OVER + PUSHES[0]) / 2) * k, pushH + 0.03 * k, 1, 1],
        [0.45, own, pushD, pushH, 1, 1],
        [0.48, own, pushD, pushH, 1, 1],
        [1, own, pushD, pushH, 1, 1],
      ]);
    }) as unknown as [Path, Path];
    this.isHanging = false;
    this.wasHung = isHung;
    this.beside = x;
  }

  /** `t` of the way up, 0 to 1. `pose` is how they stand once they are, which it ends in, and `m` where the body is meanwhile, however it goes there. */
  climb(pose: Pose, m: ArrayLike<number>, edge: Edge, t: number): void {
    const { hips, trunk, legs } = this;
    this.stand(pose, m, edge);
    const from = this.wasHung ? 0 : 1 - smooth(t / SETS_OUT);
    /* All of it goes over into how they stand at the end. */
    const own = smooth((t - 0.86) / 0.14);
    /* Which is upon it, wherever the game has the body by then. */
    this.stoodUp(edge, hips, HIPS_AT);
    for (let i = 0; i < 2; i += 1) {
      const { foot } = legs[i] as LegJoints;
      this.stoodUp(edge, foot, STOOD[i] as Float64Array);
      for (let c = 0; c < 4; c += 1) (TURNED[i] as Float64Array)[c] = turns[foot * 4 + c] as number;
    }
    if (from > 0) {
      for (let j = 0; j < this.skeleton.joints.length; j += 1)
        towardInto(pose.rotation, this.drawn, j * 4, from);
      standIn(this.skeleton.joints, pose);
    }
    alongPath(this.hipPath, 3, t, told);
    this.placed(edge, told[0] as number, told[1] as number, told[2] as number);
    for (let c = 0; c < 3; c += 1)
      goal[c] = (goal[c] as number) + ((HIPS_AT[c] as number) - (goal[c] as number)) * own;
    inBody(goal);
    const h = hips * 3;
    moveInto(
      pose,
      this.skeleton.joints,
      hips,
      (spot[0] as number) - (places[h] as number),
      (spot[1] as number) - (places[h + 1] as number),
      (spot[2] as number) - (places[h + 2] as number),
    );
    alongPath(this.bowPath, 1, t, told);
    const bow = told[0] as number;
    /* Over about the line to their left, and what they look with up again. */
    const over = (joint: number, by: number): void => {
      aboutInto(turn, 0, left[0] as number, left[1] as number, left[2] as number, by);
      standIn(this.skeleton.joints, pose);
      this.turns(pose, joint, turn);
    };
    const share = HIPS * (1 - smooth((t - 0.44) / 0.1)) + HINGE * smooth((t - 0.6) / 0.14);
    over(hips, bow * share);
    for (const j of trunk) over(j, Math.min(BENDS, bow * (1 - share)) / trunk.length);
    over(this.neck, bow * -0.36);
    over(this.head, bow * -0.34);
    /* Down to hands that hold, for whoever's arms are short: a hand is on the stone and not over it. */
    let lacks = 0;
    this.hands.forEach((hand, i) => {
      const holds = 1 - smooth((t - this.lets(i)) / HANGS_IN);
      if (holds <= 0 || t < 0.3) return;
      alongPath(this.handPaths[i] as Path, 5, t, told);
      this.placed(edge, told[0] as number, told[1] as number, told[2] as number);
      const at = hand.reach.root * 3;
      inWorld(places[at] as number, places[at + 1] as number, places[at + 2] as number);
      const flat = Math.hypot(
        (spot[0] as number) - (goal[0] as number),
        (spot[2] as number) - (goal[2] as number),
      );
      const long = this.arm * size * STRAIGHT;
      const most = (goal[1] as number) + Math.sqrt(Math.max(0, long * long - flat * flat));
      lacks = Math.max(lacks, ((spot[1] as number) - most) * holds * smooth((t - 0.3) / 0.1));
    });
    if (lacks > 0) {
      moveInto(pose, this.skeleton.joints, hips, 0, -lacks / size, 0);
      standIn(this.skeleton.joints, pose);
    }
    legs.forEach((leg, i) => {
      const side = i === 0 ? 1 : -1;
      alongPath(this.footPaths[i] as Path, 4, t, told);
      const pitch = told[3] as number;
      const high = told[2] as number;
      this.placed(edge, told[0] as number, told[1] as number, high);
      const stood = STOOD[i] as Float64Array;
      /* It comes down where they will stand, and is not moved again. */
      const lands = (this.lead === 'left') === (i === 0) ? DOWN : FOLLOWS;
      const there = Math.max(own, smooth((t - lands) / LANDS + 1));
      for (let c = 0; c < 3; c += 1)
        goal[c] = (goal[c] as number) + ((stood[c] as number) - (goal[c] as number)) * there;
      this.foot(
        pose,
        leg,
        i,
        side,
        pitch * (1 - own),
        smooth(high / (0.3 * this.k * size) + 0.8),
        /* Its knee is where it was drawn as it begins, and by and by where one goes that climbs. */
        this.wasHung ? 1 : smooth(t / TAKES),
        /* Out while the arms are between them, and ahead over its foot as they stand up. */
        WIDE + (NARROW - WIDE) * smooth((t - 0.74) / 0.22),
        there,
      );
    });
    this.hands.forEach((hand, i) => {
      alongPath(this.handPaths[i] as Path, 5, t, told);
      const weight = (told[3] as number) * (1 - smooth((t - 0.88) / 0.12));
      const flat = told[4] as number;
      if (weight < 0.005) return;
      this.placed(edge, told[0] as number, told[1] as number, told[2] as number);
      const dangles = smooth((t - this.lets(i)) / HANGS_IN);
      if (dangles > 0) {
        standIn(this.skeleton.joints, pose);
        const at = hand.reach.root * 3;
        inWorld(places[at] as number, places[at + 1] as number, places[at + 2] as number);
        const [aside, down, forth] = DANGLES;
        const { out } = edge;
        const k = this.k * size;
        spot[0] =
          (spot[0] as number) +
          ((out[2] as number) * hand.side * aside - (out[0] as number) * forth) * k;
        spot[1] = (spot[1] as number) - down * k;
        spot[2] =
          (spot[2] as number) -
          ((out[0] as number) * hand.side * aside + (out[2] as number) * forth) * k;
        for (let c = 0; c < 3; c += 1)
          goal[c] = (goal[c] as number) + ((spot[c] as number) - (goal[c] as number)) * dangles;
      }
      this.hand(pose, hand, flat, weight, 1 / 60, dangles);
    });
    this.skeleton.applyPose(pose);
  }

  /** When a hand lets go. */
  private lets(i: number): number {
    return LETS[(this.lead === 'left') === (i === 0) ? 0 : 1];
  }

  /** The body where it is, and which way the edge lies as it has that, and how it is turned to face it. */
  private stand(pose: Pose, m: ArrayLike<number>, { out }: Edge): void {
    standIn(this.skeleton.joints, pose);
    standAt(m);
    asBody(-(out[2] as number), 0, out[0] as number);
    left.set(spot);
    unit(left);
    asBody(-(out[0] as number), 0, -(out[2] as number));
    ahead.set(spot);
    unit(ahead);
    aboutInto(facing, 0, 0, 1, 0, Math.atan2(ahead[0] as number, ahead[2] as number));
  }

  /** A place of the edge in the world, into `goal`: to its left, in over it, and up. */
  private placed({ at, out }: Edge, x: number, d: number, h: number): void {
    goal[0] = (at[0] as number) - (out[2] as number) * x - (out[0] as number) * d;
    goal[1] = (at[1] as number) + h;
    goal[2] = (at[2] as number) + (out[0] as number) * x - (out[2] as number) * d;
  }
  private holdsAt(hand: Hand, edge: Edge, x: number, k: number): void {
    this.placed(edge, x, HOOKED[0] * k, HOOKED[1] * k);
    hand.at.set(goal);
  }
  /** Where a joint of the pose that was read is once they stand up there, in the world. */
  private stoodUp(edge: Edge, j: number, out: Float64Array): void {
    let x = 0;
    let d = 0;
    for (let c = 0; c < 3; c += 1) {
      x += (places[j * 3 + c] as number) * (left[c] as number);
      d += (places[j * 3 + c] as number) * (ahead[c] as number);
    }
    this.placed(
      edge,
      this.beside + x * size,
      (this.stands + d) * size,
      (places[j * 3 + 1] as number) * size,
    );
    out.set(goal);
  }

  /** The hips moved by so much: to the left of the edge, in over it, and up. In metres of the world. */
  private shifted(pose: Pose, x: number, d: number, h: number): void {
    moveInto(
      pose,
      this.skeleton.joints,
      this.hips,
      ((left[0] as number) * x + (ahead[0] as number) * d) / size,
      ((left[1] as number) * x + (ahead[1] as number) * d + h) / size,
      ((left[2] as number) * x + (ahead[2] as number) * d) / size,
    );
    standIn(this.skeleton.joints, pose);
  }

  /** One joint turned in the body, by what is in `by`, with the pose read before. */
  private turns(pose: Pose, j: number, by: Float64Array): void {
    const { joints } = this.skeleton;
    joinInto(now, 0, by, 0, turns, j * 4);
    const parent = joints[j]?.parent ?? -1;
    if (parent < 0) for (let c = 0; c < 4; c += 1) pose.rotation[j * 4 + c] = now[c] as number;
    else withinInto(pose.rotation, j * 4, turns, parent * 4, now, 0);
    standIn(joints, pose);
  }

  /** A foot with its ankle at `goal` in the world, its toes down by so much, the knee ahead by `forth` and out to its side by `sideways`, and turned as it `stands` in the end by so much of that. */
  private foot(
    pose: Pose,
    leg: LegJoints,
    i: number,
    side: number,
    down: number,
    forth: number,
    weight: number,
    sideways = 0.5,
    stands = 0,
  ): void {
    inBody(goal);
    goal.set(spot);
    standIn(this.skeleton.joints, pose);
    const h = leg.thigh * 3;
    const { k } = this;
    for (let c = 0; c < 3; c += 1)
      pole[c] =
        (places[h + c] as number) +
        ((left[c] as number) * side * sideways +
          (ahead[c] as number) * (0.25 + 0.35 * forth) +
          (c === 1 ? forth : 0)) *
          k;
    aboutInto(turn, 0, 1, 0, 0, down);
    joinInto(palm, 0, facing, 0, turn, 0);
    joinInto(palm, 0, palm, 0, this.feet[i] as Float64Array, 0);
    /* Down as it will stand, or its toes go out in the picture after the last. */
    if (stands > 0) mixed(palm, palm, TURNED[i] as Float64Array, stands);
    WITH.weight = weight;
    WITH.limits = this.limits;
    solveTwoBone(this.skeleton, pose, leg.thigh, leg.shin, leg.foot, goal, pole, WITH);
  }

  /** A hand at `goal` in the world: hooked over the edge with its palm to the wall or, the more `flat`, put down on it. */
  private hand(
    pose: Pose,
    hand: Hand,
    flat: number,
    weight: number,
    dtSec: number,
    dangles = 0,
  ): void {
    const { reach, side, collar } = hand;
    inBody(goal);
    goal.set(spot);
    standIn(this.skeleton.joints, pose);
    if (collar >= 0) {
      /* A shoulder goes up to a hand that holds something over it. */
      const up = smooth(
        ((goal[1] as number) - (places[reach.root * 3 + 1] as number)) / (0.35 * this.k),
      );
      aboutInto(
        turn,
        0,
        ahead[0] as number,
        ahead[1] as number,
        ahead[2] as number,
        side * 0.45 * up * weight,
      );
      this.turns(pose, collar, turn);
    }
    mixed(palm, hand.hooked, hand.pushes, flat);
    if (dangles > 0) mixed(palm, palm, hand.dangles, dangles);
    joinInto(palm, 0, facing, 0, palm, 0);
    HOLD.weight = weight;
    reach.reach(pose, goal, dtSec, HOLD);
    hand.hooks.apply(pose, weight * (1 - flat));
  }
}
/** Where both feet are as they stand, for the end of a climb. */
const STOOD = [new Float64Array(3), new Float64Array(3)];
const TURNED = [new Float64Array(4), new Float64Array(4)];
const HIPS_AT = new Float64Array(3);

const turnsOf = (j: number): Float64Array => turns.slice(j * 4, j * 4 + 4);
/** A turn brought so much of the way to another, the short way round. */
function towardInto(out: Float32Array, to: Float64Array, o: number, share: number): void {
  let dot = 0;
  for (let c = 0; c < 4; c += 1) dot += (out[o + c] as number) * (to[o + c] as number);
  let long = 0;
  for (let c = 0; c < 4; c += 1) {
    out[o + c] =
      (out[o + c] as number) * (1 - share) + (to[o + c] as number) * (dot < 0 ? -share : share);
    long += (out[o + c] as number) ** 2;
  }
  long = Math.sqrt(long) || 1;
  for (let c = 0; c < 4; c += 1) out[o + c] = (out[o + c] as number) / long;
}
function mixed(out: Float64Array, a: Float64Array, b: Float64Array, share: number): void {
  let dot = 0;
  for (let c = 0; c < 4; c += 1) dot += (a[c] as number) * (b[c] as number);
  let long = 0;
  for (let c = 0; c < 4; c += 1) {
    out[c] = (a[c] as number) * (1 - share) + (b[c] as number) * (dot < 0 ? -share : share);
    long += (out[c] as number) ** 2;
  }
  long = Math.sqrt(long) || 1;
  for (let c = 0; c < 4; c += 1) out[c] = (out[c] as number) / long;
}
