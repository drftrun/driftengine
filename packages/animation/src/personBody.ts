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
 * 4. joints are held to where they go (`JointLimits`), nothing of them leaps that nobody began (`Momentum`), and hands are kept out of the body and on to it (`BodyTouch`);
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
import { Momentum } from './alive/momentum.ts';
import { OwnPace } from './alive/ownPace.ts';
import { FreeArm } from './alive/freeArm.ts';
import { HandTurn } from './alive/handTurn.ts';
import type { Pinch } from './alive/pinch.ts';
import type { Reading } from './alive/reading.ts';
import { Holding } from './alive/holding.ts';
import type { HowToHold } from './alive/holding.ts';
import type { HowToReach } from './alive/armReach.ts';
import { AwakeEyes } from './alive/awakeEyes.ts';
import type { EyesOptions } from './alive/awakeEyes.ts';
import { AwakeHead } from './alive/awakeHead.ts';
import { body as facing, centre, inBody, spot, standAt } from './alive/bodyPlace.ts';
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
import { jointOf, standIn, turnInto, withinInto } from './alive/standing.ts';
import { kneePole } from './alive/kneePole.ts';
import { foldOf } from './alive/legBend.ts';
import { SteadyFeet } from './alive/steadyFeet.ts';
import { Stoop } from './alive/stoop.ts';
import { UnevenGround } from './alive/unevenGround.ts';
import type { GroundAt } from './alive/unevenGround.ts';
import type { WallAt } from './alive/wallBefore.ts';
import { CarryOver } from './carryOver.ts';
import type { CutOptions } from './carryOver.ts';
import { CharacterBody } from './characterBody.ts';
import type { Weighted } from './checkSkin.ts';
import type { JointFollowers } from './followers.ts';
import { BendSide, solveTwoBone } from './ik.ts';
import { sizeOf } from './ikMath.ts';
import { HumanLegs } from './alive/humanLegs.ts';
import type { LegRoom } from './alive/humanLegs.ts';
import type { ReachLacks } from './ikKept.ts';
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
  /** Their legs are ones a person could have, whatever posed them, with their ankles where they were: see `HumanLegs`. For legs that are led by a game's own rules. Not done unless said; `true`, or how far they go where that is another. */
  readonly legs?: boolean | Partial<LegRoom>;
  readonly followers?: JointFollowers;
  /** What keeps their hands out of them and lays them on, with its limbs called `left` and `right`. */
  readonly touch?: BodyTouch;
  /**
   * How sudden what they are told may be before it is a leap, and they come round to it: see `Momentum`. 3 unless said, which no blow is over; 1 for somebody who only walks and runs, and it finds more; 0 is not at all.
   */
  readonly leaps?: number;
  /**
   * How fast they are drawn turning at most, in degrees a second, where a game turns them faster: they are drawn on their way round while the game has them there already, and their feet step under it. 540 is somebody
   * who is in a hurry. As the game has them unless said: see `OwnPace`.
   */
  readonly turns?: number;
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
  /** How much their pose is one that says where its feet are, 0 to 1, as on one knee: bring it up as that comes in, and each foot takes a small step there. See `FeetNow.ownPlaces`. */
  readonly ownPlaces?: number;
  /** What stands in a foot's way: see `WallAt`. Feet go through walls unless said. */
  readonly wall?: WallAt | undefined;
  /** What they look at, a place in the world. */
  readonly looksAt?: ArrayLike<number> | null;
  /** How much of them is on that, 0 to 1: nought is a glance after it, and 1 is reading it or looking where a hand is about to go. Nought unless said, and all of it for what they hold to read themselves. */
  readonly minds?: number;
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
  stoops: number;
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
  /** How much of them goes down for something low, 0 to 1: hips and knees, on feet that stay. All of it unless said, and only where they stand and an arm and a back are not enough. */
  readonly stoops?: number;
}
/** What an arm does that has nothing to do: see `PersonBody.frees`. */
export interface HowToFree {
  readonly weight?: number;
  /** What its hand is on: `'nothing'`, and it hangs, or their own thigh. */
  readonly on?: 'nothing' | 'thigh';
}
const UP: ArrayLike<number> = [0, 1, 0];

/** How sudden what they are told may be, unless said: a blow is under it. And how far let go of themselves they are taken as they come. */
const LEAPS = 3;
const LETS_GO = 0.4;
const LEGS = LIMBS.leftLeg | LIMBS.rightLeg;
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
  /** What keeps any joint of them from being somewhere else in one picture. Its `caught` counts what nobody had begun: 0 in somebody who only does what they are given. */
  readonly momentum: Momentum | null;
  /** Which arms were sent somewhere in this picture. */
  private sent = 0;
  /** Which side each knee was on when its foot was sent somewhere last. */
  /** Which way each knee goes, as its thigh has it. */
  private readonly pace: OwnPace | null;
  private readonly turned = new Float32Array(16);
  private readonly folds: Readonly<Record<'leftFoot' | 'rightFoot', Float64Array>>;
  private readonly lacking = {
    leftFoot: { tooFar: 0, tooNear: 0 },
    rightFoot: { tooFar: 0, tooNear: 0 },
  };
  private readonly knees = { leftFoot: new BendSide(), rightFoot: new BendSide() } as const;
  private readonly head: AwakeHead;
  private readonly ground: UnevenGround;
  private readonly stoop: Stoop;
  private readonly free: Readonly<Record<'left' | 'right', FreeArm>>;
  /** Which arms have nothing to do in the next `show`, how much of that, and where they are to be. */
  private readonly freed = {
    left: { weight: 0, isOnThigh: false },
    right: { weight: 0, isOnThigh: false },
  };
  private readonly over: OverGround | null;
  private readonly eyes: AwakeEyes | null;
  private readonly tails: readonly HangingChain[];
  private readonly arms: Readonly<Record<'left' | 'right', ArmReach>>;
  private readonly hands: Readonly<Record<'left' | 'right', HandTurn>>;
  private readonly holding: Holding;
  private readonly reads = new Float64Array(3);
  /** Where they were drawn last. */
  private readonly drawn = new Float64Array(16);
  /** How large they were drawn last: a palm lies farther from its wrist in somebody larger. */
  private size = 1;
  private readonly legs: Readonly<
    Record<'leftFoot' | 'rightFoot', readonly [number, number, number]>
  >;
  private readonly wishes: Readonly<Record<Reaches, Wish>>;
  private readonly human: HumanLegs | null;
  private readonly followers: JointFollowers | undefined;
  private readonly touch: BodyTouch | undefined;
  private readonly told: Pose;
  private readonly at = new Float64Array(3);
  private isNew = true;
  private lasts = 0;
  private since = 0;
  /** What each part is told, written to again. */
  private readonly standing = { x: 0, y: 0, z: 0, facing: 0 };
  private readonly feetNow = {
    on: false,
    left: 0,
    told: null as Pose | null,
    wall: undefined as WallAt | undefined,
    ownPlaces: 0,
  };
  private readonly quietNow = { amount: 0, worn: 0, stands: false, firm: 0 };
  private readonly easeNow = { amount: 0, pace: 1 };
  private readonly weightNow = { amount: 1, loose: 0, firm: 0 };
  private readonly headNow = {
    awake: 0,
    follows: 0,
    to: null as ArrayLike<number> | null,
    minds: 0,
  };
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
      turns,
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
    const { legs = false } = options;
    this.human =
      legs === false ? null : new HumanLegs(joints, person, rest, legs === true ? {} : legs);
    this.followers = followers;
    this.touch = touch;
    this.carry = new CarryOver(joints);
    this.ease = new EasyStance(joints, person, rest, { seed });
    this.quiet = new QuietBody(joints, person, rest, { seed });
    this.jolt = new Jolt(joints, person);
    this.feet = new SteadyFeet(joints, person, rest);
    this.weight = new LimbWeight(joints, person);
    this.calm = new CalmHands(skeleton, person, this.limits ?? undefined);
    const { leaps = LEAPS } = options;
    this.momentum =
      leaps > 0
        ? new Momentum(skeleton, person, {
            leaps,
            ...(this.limits === null ? {} : { limits: this.limits }),
          })
        : null;
    this.head = new AwakeHead(joints, person, seed);
    this.ground = new UnevenGround(joints, person, rest);
    this.stoop = new Stoop(joints, person, rest);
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
    this.free = {
      left: new FreeArm(joints, person, 'left', rest, this.hands.left),
      right: new FreeArm(joints, person, 'right', rest, this.hands.right),
    };
    this.holding = new Holding(skeleton, person, rest, this.limits ?? undefined);
    this.arms = {
      left: new ArmReach(skeleton, person, 'left', rest, kept),
      right: new ArmReach(skeleton, person, 'right', rest, kept),
    };
    const leg = (side: 'left' | 'right'): readonly [number, number, number] => [
      jointOf(joints, person[side].thigh),
      jointOf(joints, person[side].shin),
      jointOf(joints, person[side].foot),
    ];
    this.pace = turns === undefined ? null : new OwnPace(joints, turns);
    this.legs = { leftFoot: leg('left'), rightFoot: leg('right') };
    standIn(joints, rest);
    this.folds = {
      leftFoot: foldOf(this.legs.leftFoot[0]),
      rightFoot: foldOf(this.legs.rightFoot[0]),
    };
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

  /** How far where a hand or a foot was sent last is out of its reach, in metres: too far for it out straight, or too near for it folded. Both nought where it can have it, and a check fails on it with `WatchNow.reaches`. */
  lacksOf(what: 'left' | 'right' | 'leftFoot' | 'rightFoot'): ReachLacks {
    return what === 'left' || what === 'right' ? this.arms[what].lacks : this.lacking[what];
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
    {
      turn,
      weight = 1,
      trunk = 1,
      palm,
      fingers = UP,
      thick = 0,
      holds = 1,
      stoops = 1,
    }: HowToSend = {},
  ): void {
    const one = this.wishes[what];
    const isHand = what === 'left' || what === 'right';
    /* A foot has no palm: told by one it is turned as its movement has it. */
    one.isTurned = turn !== undefined || (palm !== undefined && isHand);
    one.thick = palm === undefined ? 0 : thick;
    one.holds = holds;
    if (palm !== undefined && isHand) {
      const hand = this.hands[what];
      hand.turn(palm, fingers, one.turn);
      hand.wrist(place, palm, thick, one.turn, one.at, this.size);
    } else {
      for (let c = 0; c < 3; c += 1) one.at[c] = place[c] as number;
      if (turn !== undefined) for (let c = 0; c < 4; c += 1) one.turn[c] = turn[c] as number;
    }
    one.weight = weight;
    one.trunk = trunk;
    one.stoops = stoops;
    one.asked = true;
  }

  /**
   * An arm that has nothing to do, in the next `show` and in that one alone: whatever the movement has it do, it hangs with its weight, or its palm lies on its thigh where that is near level, of somebody who sits, kneels or is down on their heels. For the arm
   * that is left over once the other hand was given something of the game's own. Let `weight` come over a third of a second, and never for a hand that holds something.
   */
  frees(hand: 'left' | 'right', { weight = 1, on = 'nothing' }: HowToFree = {}): void {
    const one = this.freed[hand];
    one.weight = weight;
    one.isOnThigh = on === 'thigh';
  }

  /**
   * Have a hand hold a thin thing, in the next `show` and in that one alone: a card, a key, a sheet of paper. `pinch` is how, found once by `pinchOn`. With `reads` it is turned to whoever reads it, by the forearm and
   * the wrist and as far as those go; `thing` says where it is then, to draw it there.
   */
  holds(hand: 'left' | 'right', pinch: Pinch, how: HowToHold = {}): void {
    this.holding.holds(hand, pinch, how);
  }

  /** How far what a hand shows is from facing whoever reads it, and how far its wrist is bent for that, in degrees. */
  readingOf(hand: 'left' | 'right'): Pick<Reading, 'slant' | 'bent' | 'rolled' | 'angle'> {
    return this.holding.readingOf(hand);
  }

  /** Where the thing in a hand is in the world as they were shown last, as a matrix: its middle where it is pinched, x to its right, y up and z out of its front, where the thumb is. */
  thing(hand: 'left' | 'right', out: Float32Array | Float64Array): void {
    this.holding.thingIn(this.body.shown, hand, PLACE, TURN);
    const m = this.drawn;
    for (let k = 0; k < 3; k += 1) {
      turnInto(AXIS, 0, TURN, 0, k === 0 ? 1 : 0, k === 1 ? 1 : 0, k === 2 ? 1 : 0);
      for (let r = 0; r < 3; r += 1)
        out[k * 4 + r] =
          ((m[r] as number) * (AXIS[0] as number) +
            (m[4 + r] as number) * (AXIS[1] as number) +
            (m[8 + r] as number) * (AXIS[2] as number)) /
          this.size;
      out[k * 4 + 3] = 0;
    }
    for (let r = 0; r < 3; r += 1)
      out[12 + r] =
        (m[r] as number) * (PLACE[0] as number) +
        (m[4 + r] as number) * (PLACE[1] as number) +
        (m[8 + r] as number) * (PLACE[2] as number) +
        (m[12 + r] as number);
    out[15] = 1;
  }

  /** How steep the ground is that they walk or run over, height for each metre along their way: more than nought up. A gait for stairs is mixed in by it. Nought of somebody who stands. */
  get slope(): number {
    return this.ground.slope;
  }

  /** They are struck at a place in the world by something that goes that way, as heavy as that is long: see `Jolt.hit`. */
  hit(place: ArrayLike<number>, by: ArrayLike<number>): void {
    this.jolt.hit(place, by);
  }
  /** A foot was taken so far over the ground by something of the game's own, in the world, and is there from now on: a belt, ice, a shove. Before `show`. See `SteadyFeet.moves`. */
  moves(side: 'left' | 'right', x: number, z: number): void {
    this.feet.moves(side, x, z);
  }
  /** They come down on their feet, so fast, in metres a second. */
  land(speed: number): void {
    this.jolt.land(speed);
  }

  /** All of it, and the skeleton left as they are drawn. `model` is where they stand, as a matrix of one size every way, which they are drawn with. */
  show(inGame: ArrayLike<number>, dtSec: number, now: PersonNow): void {
    const { pose, body, told, standing } = this;
    this.size = Math.sqrt(
      (inGame[0] as number) ** 2 + (inGame[1] as number) ** 2 + (inGame[2] as number) ** 2,
    );
    this.drawn.set(inGame);
    if (body.state === 'down') {
      /* All of them is as they lie. Up again nothing is where it was. */
      this.isNew = true;
      body.show(inGame, dtSec);
      return;
    }
    /* From here on they are where they are drawn, which is where the game has them but for how far round they have come. */
    if (this.isNew) this.pace?.forget();
    this.pace?.step(inGame, dtSec, this.turned);
    const model = this.pace === null ? inGame : this.turned;
    const {
      stands,
      ground,
      looksAt: elsewhere = null,
      idles = 0,
      breathes = 1,
      worn = 0,
      loose = 0,
      firm = 0,
      minds = 0,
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

    /* Whoever reads what they hold looks at it, unless the game has them look elsewhere. */
    const reads = elsewhere === null ? this.holding.looksAt(body.shown, model, this.reads) : 0;
    const looksAt = reads > 0 ? this.reads : elsewhere;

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
    this.feetNow.wall = now.wall;
    this.feetNow.ownPlaces = now.ownPlaces ?? 0;
    this.feet.step(pose, model, dtSec, this.feetNow);
    this.weightNow.loose = loose;
    this.weightNow.firm = firm;
    this.weight.step(pose, model, dtSec, this.weightNow);
    this.headNow.awake = idles;
    this.headNow.follows = looksAt === null ? 0 : 1;
    this.headNow.to = looksAt;
    this.headNow.minds = reads > 0 ? reads : minds;
    this.head.step(pose, model, dtSec, this.headNow);

    if (ground !== undefined) {
      this.groundNow.on = stands;
      this.groundNow.ground = ground;
      this.ground.lay(pose, model, dtSec, this.groundNow);
    }
    this.reached(model, dtSec, stands, firm);
    this.human?.apply(pose);
    this.limits?.apply(pose);
    if (this.momentum !== null) {
      /* Whoever flies or falls is as they are thrown. */
      if (loose > LETS_GO) this.momentum.forget();
      this.skeleton.applyPose(pose);
      /* The feet of somebody who stands are where they were put, in the air as well: that is smooth in the world, and hardly ever in their legs. */
      const holds = (stands ? LEGS : 0) | firm | this.sent;
      this.momentum.step(pose, dtSec, holds, left > 0, model);
    }
    this.touch?.settle(pose, dtSec);
    /* One that was sent somewhere is there. Of the others whatever was done to them is no more than an arm does. */
    this.skeleton.applyPose(pose);
    this.calm.step(pose, dtSec, firm | this.sent);
    this.over?.hold(pose, model, ground, dtSec);
    if (this.eyes !== null) {
      this.eyesNow.to = looksAt;
      this.eyesNow.isSteady = firm !== 0;
      this.eyes.step(pose, model, dtSec, this.eyesNow);
    }
    this.followers?.apply(pose);
    this.hangNow.wind = now.wind ?? STILL;
    for (let i = 0; i < this.tails.length; i += 1)
      (this.tails[i] as HangingChain).step(pose, model, dtSec, this.hangNow);
    this.pace?.apply(pose);
    body.show(inGame, dtSec);
  }

  /** Nothing of where they were is left. */
  private settle(): void {
    this.isNew = false;
    this.pace?.forget();
    this.holding.forget();
    this.carry.forget();
    this.feet.settle();
    this.weight.settle();
    this.calm.settle();
    this.momentum?.forget();
    this.knees.leftFoot.forget();
    this.knees.rightFoot.forget();
    this.head.settle();
    this.quiet.settle();
    this.ease.settle();
    this.ground.settle();
    this.over?.forget();
    this.jolt.forget();
    this.arms.left.forget();
    this.arms.right.forget();
    for (const tail of this.tails) tail.forget();
  }

  /** Whatever is to be somewhere brought there: feet first, since a hand goes by a body that stands. */
  private reached(model: ArrayLike<number>, dtSec: number, stands: boolean, firm: number): void {
    const { pose, skeleton, wishes } = this;
    standAt(model);
    for (const what of FEET) {
      const one = wishes[what];
      if (!one.asked) continue;
      one.asked = false;
      const [root, mid, tip] = this.legs[what];
      this.asBodyHas(one);
      skeleton.applyPose(pose);
      /* Its knee where they have it, and ahead as their thigh does where they have it nowhere. */
      kneePole(skeleton, root, mid, tip, this.folds[what], POLE);
      HOW.weight = one.weight;
      HOW.tipTurn = one.isTurned ? TURN : undefined;
      if (this.limits !== null) HOW.limits = this.limits;
      HOW.side = this.knees[what];
      HOW.lacks = this.lacking[what];
      solveTwoBone(skeleton, pose, root, mid, tip, PLACE, POLE, HOW);
    }
    const down = stands ? this.goesDown() : 0;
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
    this.sent |= this.holding.apply(pose, model, dtSec);
    this.leaves(down, firm, dtSec);
    standAt(model);
  }
  /** Arms that have nothing to do: those the game says, and of somebody who goes down for something the one that is not sent. Behind them in the air, as a trunk that goes over takes it along, it was a wing. */
  private leaves(down: number, firm: number, dtSec: number): void {
    for (const what of HANDS) {
      const one = this.freed[what];
      const is = what === 'left' ? LIMBS.leftArm : LIMBS.rightArm;
      const isBusy = ((this.sent | firm) & is) !== 0;
      const own = isBusy ? 0 : smooth(down / 0.35);
      const weight = isBusy ? 0 : Math.max(one.weight, own);
      const isOnThigh = one.weight > 0 ? one.isOnThigh : own > 0;
      one.weight = 0;
      one.isOnThigh = false;
      if (weight <= 0) continue;
      this.free[what].hangs(this.pose, weight);
      if (!isOnThigh) continue;
      const lies = this.free[what].lies(this.pose, PLACE, TURN) * weight;
      if (lies <= 0) continue;
      REACH.weight = lies;
      REACH.trunk = 0;
      REACH.turn = TURN;
      this.arms[what].reach(this.pose, PLACE, dtSec, REACH);
      this.sent |= lies > 0.5 ? is : 0;
    }
  }
  /** Down for the hand that has to go lowest, before either is sent. */
  private goesDown(): number {
    let low: 'left' | 'right' | null = null;
    for (const what of HANDS) {
      const one = this.wishes[what];
      if (!one.asked || one.stoops * one.weight <= 0) continue;
      if (low === null || (one.at[1] as number) < (this.wishes[low].at[1] as number)) low = what;
    }
    if (low === null) return 0;
    const one = this.wishes[low];
    inBody(one.at);
    PLACE.set(spot);
    return this.stoop.step(
      this.pose,
      low,
      PLACE,
      one.stoops * one.weight,
      this.limits ?? undefined,
    );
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
const AXIS = new Float64Array(3);
const POLE = new Float64Array(3);
const HOW: {
  weight: number;
  tipTurn: ArrayLike<number> | undefined;
  limits?: JointLimits;
  side?: BendSide;
  lacks?: ReachLacks;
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
  stoops: 1,
  asked: false,
});
