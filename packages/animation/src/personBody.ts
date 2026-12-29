/**
 * A person, whole: everything this package does to somebody between the movement they were given and the picture, in the one order that works, from one object.
 *
 * ```ts
 * const ana = new PersonBody(skeleton, { person, rest, skin: { meshes, inverseBind } });
 * // each frame:
 * sampleClip(walk, seconds, ana.pose);
 * ana.reach('left', rail);                                  // in the world, for this frame
 * ana.show(model, dt, { stands: true, ground, looksAt });
 * renderer.setSkinPalette(skeleton.palette);
 * ```
 *
 * Each part is a module of its own and may be had alone. Together they have an order, and most of what looks wrong with a character is that order: a hand that was put on a rail before the hips came down for the lower foot is under
 * the rail; a foot that was laid on a stair before the ankle was held is in it; eyes that were turned before the head look past whoever they look at. It is this:
 *
 * 1. the movement before goes on into this one (`CarryOver`), and they stand at ease, breathe and are jolted (`EasyStance`, `QuietBody`, `Jolt`);
 * 2. their feet stay where they stand (`SteadyFeet`), their limbs weigh something and their head turns (`LimbWeight`, `AwakeHead`);
 * 3. all of them comes on to the ground as it is (`UnevenGround`), and only then do hands go where they are to be (`ArmReach`, and legs);
 * 4. joints are held to where they go, and hands out of the body and on to it (`JointLimits`, `BodyTouch`);
 * 5. nothing of them is in the ground (`OverGround`), and their eyes are on what they look at (`AwakeEyes`);
 * 6. what follows a joint follows it, what hangs from them swings (`JointFollowers`, `HangingChain`), and what is loose lies as it fell (`CharacterBody`).
 *
 * What a game mixes itself, an upper body over the legs, a stride that goes aside, an aim, goes into `pose` before `show`.
 *
 * What it gives up is choosing: which clip, when, for how long. What would make it wrong is somebody of four legs, for whom the parts that know of no person are there.
 */
import type { DollStates, Ragdoll } from '@driftengine/core';

import { ArmReach } from './alive/armReach.ts';
import { CalmHands } from './alive/calmHands.ts';
import { HandTurn } from './alive/handTurn.ts';
import type { HowToReach } from './alive/armReach.ts';
import { AwakeEyes } from './alive/awakeEyes.ts';
import type { EyesOptions } from './alive/awakeEyes.ts';
import { AwakeHead } from './alive/awakeHead.ts';
import { asBody, body as facing, centre, inBody, spot, standAt } from './alive/bodyPlace.ts';
import { EasyStance } from './alive/easyStance.ts';
import { smooth } from './alive/footing.ts';
import { HangingChain } from './alive/hangingChain.ts';
import type { HangOptions } from './alive/hangingChain.ts';
import { Jolt } from './alive/jolt.ts';
import { LIMBS, LimbWeight } from './alive/limbWeight.ts';
import { OverGround, bodyOutline } from './alive/overGround.ts';
import type { Outline } from './alive/overGround.ts';
import { personBars } from './alive/personBars.ts';
import { QuietBody } from './alive/quietBody.ts';
import type { PersonJoints } from './alive/standing.ts';
import { jointOf, withinInto } from './alive/standing.ts';
import { SteadyFeet } from './alive/steadyFeet.ts';
import { UnevenGround } from './alive/unevenGround.ts';
import type { GroundAt } from './alive/unevenGround.ts';
import { CarryOver } from './carryOver.ts';
import type { CutOptions } from './carryOver.ts';
import { CharacterBody } from './characterBody.ts';
import type { Weighted } from './checkSkin.ts';
import type { JointFollowers } from './followers.ts';
import { BendSide, solveTwoBone } from './ik.ts';
import { sizeOf } from './ikMath.ts';
import { JointLimits } from './limits.ts';
import { personLimits } from './personLimits.ts';
import type { Pose } from './pose.ts';
import { createPose } from './pose.ts';
import type { Skeleton } from './skeleton.ts';
import type { BodyTouch } from './touch/bodyTouch.ts';

/** What reaches: a hand, or a foot. */
export type Reaches = 'left' | 'right' | 'leftFoot' | 'rightFoot';

/** Who they are, and what is done for them. Whatever is left out is not done. */
export interface PersonBodyOptions {
  readonly person: PersonJoints;
  /** The skeleton standing as it was built, looking along +z, its soles on the ground at nought. */
  readonly rest: Pose;
  /** Whose they are, so that no two people breathe, blink and shift their weight together. */
  readonly seed?: number;
  /** What their skin and what they wear is made of, as it is bound: what keeps them out of the ground, and what a tail lies on, goes by it. Without it neither is done. */
  readonly skin?: {
    readonly meshes: readonly (Weighted & { readonly positions: ArrayLike<number> })[];
    readonly inverseBind: ArrayLike<number>;
    /** The joints that are parts of them, where there are helpers among the rest. */
    readonly parts?: readonly number[];
  };
  /** How far their joints go. A person's unless said, eased; null is not at all. */
  readonly limits?: JointLimits | null;
  readonly followers?: JointFollowers;
  /** What keeps their hands out of them and lays them on, with its limbs called `left` and `right`. */
  readonly touch?: BodyTouch;
  /** Their eyes, where those are joints. */
  readonly eyes?: Omit<EyesOptions, 'seed'>;
  /** What hangs from them: a ponytail, the ends of a belt. What it lies on is their own body where there is a skin. */
  readonly tails?: readonly HangOptions[];
  /** Their ragdoll and which of its joints gave: see `CharacterBody`, which has it. */
  readonly doll?: Ragdoll;
  readonly states?: DollStates;
  readonly solid?: boolean;
}

/** What is known of them on a frame. One object may be kept and written to again. */
export interface PersonNow {
  /** On their feet: not in the air, not sitting, not held up by anything. */
  readonly stands: boolean;
  /** How high the ground is, where it is not flat at their feet. */
  readonly ground?: GroundAt | undefined;
  /** What they look at, a place in the world. */
  readonly looksAt?: ArrayLike<number> | null;
  /** How much they wait, 0 to 1: they shift their weight and look about. Nought while they are at something. */
  readonly idles?: number;
  /** How much they breathe and stir, 0 to 1. 1 unless said. */
  readonly breathes?: number;
  /** How worn out they are, 0 to 1. */
  readonly worn?: number;
  /** How far they have let go of themselves, 0 to 1: a little as they are hit, more in the air. */
  readonly loose?: number;
  /** Limbs that do just as they are told, of `LIMBS` added together: the one that strikes, both arms of somebody who aims. */
  readonly firm?: number;
  readonly wind?: ArrayLike<number>;
}

interface Wish {
  readonly at: Float64Array;
  readonly turn: Float64Array;
  isTurned: boolean;
  thick: number;
  holds: number;
  weight: number;
  trunk: number;
  asked: boolean;
}

/** How a hand or a foot is sent somewhere: see `PersonBody.reach`. */
export interface HowToSend extends Omit<HowToReach, 'pole'> {
  /** Which way its palm looks, in the world: down on a rail, ahead on a wall. */
  readonly palm?: ArrayLike<number> | undefined;
  /** Which way its fingers point, as near as the palm leaves them. Up unless said. */
  readonly fingers?: ArrayLike<number>;
  /** How far the thing it lies on goes from `place` to the palm, in metres: half of what a rail is thick. */
  readonly thick?: number;
  /** How far its fingers are round that, 0 to 1. All the way unless said, where it is thick at all. */
  readonly holds?: number;
}
const UP: ArrayLike<number> = [0, 1, 0];

/** So far in one frame is somewhere else, in metres, and faster than this, in metres a second. */
const PUT = 1;
const FLIES = 60;

/** A person from the movement they were given to the picture, with everything this package does for them in the one order that works. Write a movement into `pose`, say what reaches, and `show` it. */
export class PersonBody {
  /** Theirs to be moved: written by the game each frame, before `show`. */
  readonly pose: Pose;
  /** What has their ragdoll: `fall`, `loosen`, `rise`, `beforeStep`, `afterStep` and the rest of it. */
  readonly body: CharacterBody;
  readonly limits: JointLimits | null;
  readonly outline: Outline | null;
  private readonly carry: CarryOver;
  private readonly ease: EasyStance;
  private readonly quiet: QuietBody;
  private readonly jolt: Jolt;
  private readonly feet: SteadyFeet;
  private readonly weight: LimbWeight;
  private readonly calm: CalmHands;
  /** Which arms were sent somewhere in this picture. */
  private sent = 0;
  /** Which side each knee was on when its foot was sent somewhere last. */
  private readonly knees = { leftFoot: new BendSide(), rightFoot: new BendSide() } as const;
  private readonly head: AwakeHead;
  private readonly ground: UnevenGround;
  private readonly over: OverGround | null;
  private readonly eyes: AwakeEyes | null;
  private readonly tails: readonly HangingChain[];
  private readonly arms: Readonly<Record<'left' | 'right', ArmReach>>;
  private readonly hands: Readonly<Record<'left' | 'right', HandTurn>>;
  /** How large they were drawn last: a palm lies farther from its wrist in somebody larger. */
  private size = 1;
  private readonly legs: Readonly<
    Record<'leftFoot' | 'rightFoot', readonly [number, number, number]>
  >;
  private readonly wishes: Readonly<Record<Reaches, Wish>>;
  private readonly followers: JointFollowers | undefined;
  private readonly touch: BodyTouch | undefined;
  private readonly told: Pose;
  private readonly at = new Float64Array(3);
  private isNew = true;
  private lasts = 0;
  private since = 0;
  /** What each part is told, written to again. */
  private readonly standing = { x: 0, y: 0, z: 0, facing: 0 };
  private readonly feetNow = { on: false, left: 0, told: null as Pose | null };
  private readonly quietNow = { amount: 0, worn: 0, stands: false, firm: 0 };
  private readonly easeNow = { amount: 0, pace: 1 };
  private readonly weightNow = { amount: 1, loose: 0, firm: 0 };
  private readonly headNow = { awake: 0, follows: 0, to: null as ArrayLike<number> | null };
  private readonly eyesNow = { to: null as ArrayLike<number> | null, isSteady: false };
  private readonly groundNow = { on: false, ground: FLAT as GroundAt };
  private readonly hangNow: { wind: ArrayLike<number>; floor: number } = {
    wind: STILL,
    floor: -Infinity,
  };

  constructor(
    readonly skeleton: Skeleton,
    options: PersonBodyOptions,
  ) {
    const {
      person,
      rest,
      seed = 1,
      skin,
      followers,
      touch,
      eyes,
      tails = [],
      doll,
      states,
      solid,
    } = options;
    const { joints } = skeleton;
    this.body = new CharacterBody(skeleton, {
      rest,
      ...(doll === undefined ? {} : { doll }),
      ...(states === undefined ? {} : { states }),
      ...(solid === undefined ? {} : { solid }),
    });
    this.pose = this.body.pose;
    this.told = createPose(joints.length);
    if (options.limits === undefined) {
      this.limits = new JointLimits(joints, rest, personLimits(joints, rest, person));
      this.limits.setMode('soft');
    } else this.limits = options.limits;
    this.followers = followers;
    this.touch = touch;
    this.carry = new CarryOver(joints);
    this.ease = new EasyStance(joints, person, rest, { seed });
    this.quiet = new QuietBody(joints, person, rest, { seed });
    this.jolt = new Jolt(joints, person);
    this.feet = new SteadyFeet(joints, person, rest);
    this.weight = new LimbWeight(joints, person);
    this.calm = new CalmHands(skeleton, person, this.limits ?? undefined);
    this.head = new AwakeHead(joints, person, seed);
    this.ground = new UnevenGround(joints, person, rest);
    this.outline =
      skin === undefined
        ? null
        : bodyOutline(skin.meshes, skin.inverseBind, {
            parents: joints.map(({ parent }) => parent),
            ...(skin.parts === undefined ? {} : { parts: skin.parts }),
          });
    this.over = this.outline === null ? null : new OverGround(skeleton, person, this.outline);
    this.eyes = eyes === undefined ? null : new AwakeEyes(joints, { ...eyes, seed }, rest);
    const bars =
      this.outline === null || tails.length === 0
        ? []
        : personBars(joints, person, rest, this.outline);
    this.tails = tails.map((tail) => new HangingChain(joints, { bars, ...tail }));
    const kept = this.limits === null ? {} : { limits: this.limits };
    this.hands = {
      left: new HandTurn(joints, rest, person, 'left'),
      right: new HandTurn(joints, rest, person, 'right'),
    };
    this.arms = {
      left: new ArmReach(skeleton, person, 'left', rest, kept),
      right: new ArmReach(skeleton, person, 'right', rest, kept),
    };
    const leg = (side: 'left' | 'right'): readonly [number, number, number] => [
      jointOf(joints, person[side].thigh),
      jointOf(joints, person[side].shin),
      jointOf(joints, person[side].foot),
    ];
    this.legs = { leftFoot: leg('left'), rightFoot: leg('right') };
    this.wishes = { left: wish(), right: wish(), leftFoot: wish(), rightFoot: wish() };
  }

  /** What was shown last. */
  get shown(): Pose {
    return this.body.shown;
  }

  /** How far a hand that was sent somewhere is from there, in metres: 0 where it has it. */
  shortOf(hand: 'left' | 'right'): number {
    return this.arms[hand].short;
  }

  /** What the game writes from the next frame on is another movement: this one goes on into it. */
  begins(how: CutOptions = {}): void {
    this.carry.cut(how);
    const { seconds = 0.15 } = how;
    this.lasts = typeof seconds === 'number' ? seconds : 0.15;
    this.since = 0;
    this.feet.begin();
  }

  /** They were put somewhere else, or are seen for the first time in a while. Farther than anybody goes in a frame it is done by itself. */
  placed(): void {
    this.isNew = true;
  }

  /**
   * Have a hand or a foot be somewhere in the world, in the next `show` and in that one alone. `turn` is how it is turned in the world.
   *
   * A hand may be told by its `palm` instead, which way that looks, and `place` is then where the middle of the thing is that it lies on: a rail, a
   * table, somebody's shoulder. `fingers` is which way they point and `thick` how thick the thing is from its middle.
   */
  reach(
    what: Reaches,
    place: ArrayLike<number>,
    { turn, weight = 1, trunk = 1, palm, fingers = UP, thick = 0, holds = 1 }: HowToSend = {},
  ): void {
    const one = this.wishes[what];
    one.isTurned = turn !== undefined || palm !== undefined;
    one.thick = palm === undefined ? 0 : thick;
    one.holds = holds;
    if (palm !== undefined && (what === 'left' || what === 'right')) {
      const hand = this.hands[what];
      hand.turn(palm, fingers, one.turn);
      hand.wrist(place, palm, thick, one.turn, one.at, this.size);
    } else {
      for (let c = 0; c < 3; c += 1) one.at[c] = place[c] as number;
      if (turn !== undefined) for (let c = 0; c < 4; c += 1) one.turn[c] = turn[c] as number;
    }
    one.weight = weight;
    one.trunk = trunk;
    one.asked = true;
  }

  /** They are struck at a place in the world by something that goes that way, as heavy as that is long: see `Jolt.hit`. */
  hit(place: ArrayLike<number>, by: ArrayLike<number>): void {
    this.jolt.hit(place, by);
  }
  /** They come down on their feet, so fast, in metres a second. */
  land(speed: number): void {
    this.jolt.land(speed);
  }

  /** All of it, and the skeleton left as they are drawn. `model` is where they stand, as a matrix of one size every way, which they are drawn with. */
  show(model: ArrayLike<number>, dtSec: number, now: PersonNow): void {
    const { pose, body, told, standing } = this;
    this.size = Math.sqrt(
      (model[0] as number) ** 2 + (model[1] as number) ** 2 + (model[2] as number) ** 2,
    );
    if (body.state === 'down') {
      /* All of them is as they lie. Up again nothing is where it was. */
      this.isNew = true;
      body.show(model, dtSec);
      return;
    }
    const {
      stands,
      ground,
      looksAt = null,
      idles = 0,
      breathes = 1,
      worn = 0,
      loose = 0,
      firm = 0,
    } = now;
    standAt(model);
    const went = sizeOf(
      (centre[0] as number) - (this.at[0] as number),
      (centre[1] as number) - (this.at[1] as number),
      (centre[2] as number) - (this.at[2] as number),
    );
    if (this.isNew || went > Math.max(PUT, FLIES * dtSec)) this.settle();
    this.at.set(centre);
    standing.x = centre[0] as number;
    standing.y = centre[1] as number;
    standing.z = centre[2] as number;
    standing.facing = Math.atan2(model[8] as number, model[10] as number);

    told.translation.set(pose.translation);
    told.rotation.set(pose.rotation);
    told.scale.set(pose.scale);
    this.since += dtSec;
    const left = this.carry.isGoing && this.lasts > 0 ? 1 - smooth(this.since / this.lasts) : 0;
    this.carry.apply(pose, dtSec, standing);

    this.easeNow.amount = stands ? idles : 0;
    this.ease.step(pose, dtSec, this.easeNow);
    this.quietNow.amount = breathes;
    this.quietNow.worn = worn;
    this.quietNow.stands = stands;
    this.quietNow.firm = firm;
    this.quiet.step(pose, dtSec, this.quietNow);
    this.jolt.step(dtSec);
    this.jolt.apply(pose, model);

    this.feetNow.on = stands;
    this.feetNow.left = left;
    this.feetNow.told = left > 0 ? told : null;
    this.feet.step(pose, model, dtSec, this.feetNow);
    this.weightNow.loose = loose;
    this.weightNow.firm = firm;
    this.weight.step(pose, model, dtSec, this.weightNow);
    this.headNow.awake = idles;
    this.headNow.follows = looksAt === null ? 0 : 1;
    this.headNow.to = looksAt;
    this.head.step(pose, model, dtSec, this.headNow);

    if (ground !== undefined) {
      this.groundNow.on = stands;
      this.groundNow.ground = ground;
      this.ground.lay(pose, model, dtSec, this.groundNow);
    }
    this.reached(model, dtSec);
    this.limits?.apply(pose);
    this.touch?.settle(pose, dtSec);
    /* One that was sent somewhere is there. Of the others whatever was done to them is no more than an arm does. */
    this.skeleton.applyPose(pose);
    this.calm.step(pose, dtSec, firm | this.sent);
    this.over?.hold(pose, model, ground);
    if (this.eyes !== null) {
      this.eyesNow.to = looksAt;
      this.eyesNow.isSteady = firm !== 0;
      this.eyes.step(pose, model, dtSec, this.eyesNow);
    }
    this.followers?.apply(pose);
    this.hangNow.wind = now.wind ?? STILL;
    for (let i = 0; i < this.tails.length; i += 1)
      (this.tails[i] as HangingChain).step(pose, model, dtSec, this.hangNow);
    body.show(model, dtSec);
  }

  /** Nothing of where they were is left. */
  private settle(): void {
    this.isNew = false;
    this.carry.forget();
    this.feet.settle();
    this.weight.settle();
    this.calm.settle();
    this.knees.leftFoot.forget();
    this.knees.rightFoot.forget();
    this.head.settle();
    this.quiet.settle();
    this.ease.settle();
    this.ground.settle();
    this.jolt.forget();
    this.arms.left.forget();
    this.arms.right.forget();
    for (const tail of this.tails) tail.forget();
  }

  /** Whatever is to be somewhere brought there: feet first, since a hand goes by a body that stands. */
  private reached(model: ArrayLike<number>, dtSec: number): void {
    const { pose, skeleton, wishes } = this;
    standAt(model);
    for (const what of FEET) {
      const one = wishes[what];
      if (!one.asked) continue;
      one.asked = false;
      const [root, mid, tip] = this.legs[what];
      this.asBodyHas(one);
      skeleton.applyPose(pose);
      /* A knee goes ahead. */
      asBody(model[8] as number, 0, model[10] as number);
      for (let c = 0; c < 3; c += 1)
        POLE[c] =
          (skeleton.world[root * 16 + 12 + c] as number) +
          (spot[c] as number) +
          (c === 1 ? 0.2 : 0);
      HOW.weight = one.weight;
      HOW.tipTurn = one.isTurned ? TURN : undefined;
      if (this.limits !== null) HOW.limits = this.limits;
      HOW.side = this.knees[what];
      solveTwoBone(skeleton, pose, root, mid, tip, PLACE, POLE, HOW);
    }
    this.sent = 0;
    for (const what of HANDS) {
      const one = wishes[what];
      if (!one.asked) continue;
      this.sent |= what === 'left' ? LIMBS.leftArm : LIMBS.rightArm;
      one.asked = false;
      this.asBodyHas(one);
      REACH.weight = one.weight;
      REACH.trunk = one.trunk;
      REACH.turn = one.isTurned ? TURN : undefined;
      this.arms[what].reach(pose, PLACE, dtSec, REACH);
      if (one.thick > 0) this.hands[what].round(one.thick).apply(pose, one.weight * one.holds);
      standAt(model);
    }
  }
  /** What one was told in the world as the body has it, into `PLACE` and `TURN`. */
  private asBodyHas(one: Wish): void {
    inBody(one.at);
    PLACE.set(spot);
    if (!one.isTurned) return;
    withinInto(TURN, 0, facing, 0, one.turn, 0);
  }
}

const FLAT = (): number => Number.NaN;
const STILL: ArrayLike<number> = [0, 0, 0];
const FEET = ['leftFoot', 'rightFoot'] as const;
const HANDS = ['left', 'right'] as const;
const PLACE = new Float64Array(3);
const TURN = new Float64Array(4);

const POLE = new Float64Array(3);
const HOW: {
  weight: number;
  tipTurn: ArrayLike<number> | undefined;
  limits?: JointLimits;
  side?: BendSide;
} = {
  weight: 1,
  tipTurn: undefined,
};
const REACH: { weight: number; trunk: number; turn: ArrayLike<number> | undefined } = {
  weight: 1,
  trunk: 1,
  turn: undefined,
};
const wish = (): Wish => ({
  at: new Float64Array(3),
  turn: new Float64Array(4),
  isTurned: false,
  thick: 0,
  holds: 1,
  weight: 1,
  trunk: 1,
  asked: false,
});
