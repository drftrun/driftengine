/**
 * What of somebody touches somebody, themselves or another: a hand that is kept out of a hip, and one that is laid on it.
 *
 * Every joint of an arm can be right and its hand be inside of a coat. So they are solid (`BodySolid`), a few hundred places on each arm ask how
 * deep they are in the rest, and what is too deep is brought out by moving the hand, with the elbow going round as it may.
 *
 * **Resting on something is said and never guessed.** That a hand is near a hip does not tell whether it is on it or on its way past, and
 * guessing by how near it is leaves it in the air. Said to rest, it is laid down as a hand is: the palm turns to what is under it, the hand
 * goes round until the fingers point the way they were said to, it comes down, and each finger closes by itself until it touches.
 *
 * **Pushing out is eased.** It begins a little before there is anything to push out of and lets go slowly, since a hand that is moved in one
 * frame and let go in the next is a twitch. A hand that is kept out is therefore on the surface for a moment after it need not be.
 */
import type { AnimationClip, BodySolid } from '@driftengine/drft';
import { mat4, quat, vec3 } from 'gl-matrix';

import type { JointRef } from '../alive/standing.ts';
import { jointOf } from '../alive/standing.ts';
import { bindPose } from '../bindPose.ts';
import { readTwoBone, solveTwoBone } from '../ik.ts';
import { onto, placedTurn } from '../ikMath.ts';
import type { JointLimits } from '../limits.ts';
import type { Pose } from '../pose.ts';
import type { Skeleton } from '../skeleton.ts';
import { crossed } from './crossed.ts';
import {
  BEYOND,
  around,
  ask,
  boundAt,
  boundTurn,
  fromSkin,
  groundOf,
  pointsOf,
  rotated,
  spreadOut,
  turnIn,
} from './ground.ts';
import type { Ground, Points } from './ground.ts';
import {
  OFF,
  WRONGS,
  again,
  better,
  createLaying,
  follow,
  forget,
  movedTo,
  offer,
  rests,
} from './laying.ts';
import type { Laying } from './laying.ts';
import { FAR, PART } from './solid.ts';
import { createWayOut, goesRound } from './wayOut.ts';
import type { WayOut } from './wayOut.ts';

/** A limb that is kept out of a body and may be laid on one. */
export interface TouchLimb {
  readonly root: JointRef;
  readonly mid: JointRef;
  readonly tip: JointRef;
  /** Which way its bend points where nothing says so, in the model: back for an elbow. */
  readonly pole: ArrayLike<number>;
  /** The joint the limb begins at for this, whose whole side is not asked of: a collarbone. Its `root` unless said. */
  readonly own?: JointRef;
  /**
   * Which way its palm looks in the model at rest, or a sole: roughly, since the flat of the hand itself says the rest of it. What has none can
   * be kept out of things and not laid on them.
   */
  readonly palm?: ArrayLike<number>;
  /**
   * Each finger's joints, from the hand out. They close about the line their limits fold them by, and one without limits over its palm, as far
   * as a finger does.
   */
  readonly fingers?: readonly (readonly JointRef[])[];
}
/** Another's body, for a hand that rests on it and not on whoever has it. It is read as it was posed last, so **whoever is held is shown first**, on the ground and with their joints held, and whoever holds them after: the other way round a hand is laid where they were. */
export interface Another {
  readonly touch: BodyTouch;
  /** Where they stand, and where whoever rests on them does. */
  readonly model: ArrayLike<number>;
  readonly mine: ArrayLike<number>;
}
/** What a limb rests on. */
export interface Rest {
  /** The parts it may lie on, by joint: a hand on a hip is on the hips, and on the thigh under it too. */
  readonly on: readonly JointRef[];
  readonly of?: Another;
  /** Which way its fingers point, told as the first of `on` is at rest and turning with it. The way they point already unless said. */
  readonly fingers?: ArrayLike<number>;
  /** How much of it: 0 is not at all and 1 is on it. Let it come and go over a quarter of a second. */
  readonly weight?: number;
}
/** What a body's own touching goes by. */
export interface TouchOptions {
  readonly limits?: JointLimits;
  /** How far flesh and cloth give before anything is moved, in metres. 0.006 unless said. */
  readonly gives?: number;
  /** How hard a hand that rests presses in. 0.003 unless said. */
  readonly press?: number;
}
/** How deep a limb is in a body. */
export interface Depth {
  /** In metres, less than 0 where it is outside. It is −1 where it is near nothing. */
  depth: number;
  /** The joint whose part it is in, or −1. */
  into: number;
  /** And the one of the limb's own that is. */
  by: number;
}

interface Limb {
  readonly name: string;
  readonly root: number;
  readonly mid: number;
  readonly tip: number;
  /** The joint its root is out to the side from, and which way that is, told in that joint. */
  readonly beside: number;
  readonly aside: vec3;
  /** How far anything of it below its bend is from most of the way to its end. */
  readonly long: number;
  /** Every joint of it that is moved. */
  readonly joints: readonly number[];
  readonly pole: ArrayLike<number>;
  /** Places on it, as they are at rest: from the elbow down for what is kept out, and those of the palm. */
  readonly asks: Points;
  readonly palm: Points | null;
  /** The middle of the palm, which way it looks and which way the fingers point, as the hand is at rest. */
  readonly middle: vec3;
  readonly looks: vec3;
  readonly points: vec3;
  readonly fingers: readonly Finger[];
  /** For every part of a body, whether this limb is asked of it. */
  readonly asked: Uint8Array;
  /** How far its end and its bend were moved in the frame before. */
  readonly moved: vec3;
  readonly bent: vec3;
  /** And how fast that was changing, in metres a second. */
  readonly movedRate: vec3;
  readonly bentRate: vec3;
  /** Which way it came out in the frame before. */
  readonly out: WayOut;
  /** The parts of a body that are its first bone. */
  readonly upper: Uint8Array;
  /** The limb it is crossed with, whether it is on top of that, and how its joints are turned for either, once that is found. */
  crossed: Limb | null;
  isTop: boolean;
  /** Which of all that was ever said to rest this was. */
  said: number;
  readonly folded: { top: Float32Array | null; below: Float32Array | null };
  /** The joint it hangs from that is its own, or −1: a collarbone, which goes with an arm that is crossed, and how that is turned for it. */
  readonly collar: number;
  readonly collarFolded: Float32Array;
  /** Whether it can be: arms that are not a person's are laid on each other as any limb is. */
  isFoldable: boolean;
  /** Where it lay as it began to be crossed, or as it ceased to be, and how much of the way from there it has gone. */
  readonly begun: Float32Array;
  folds: number;
  /** Whether the way it lies is that of one that is crossed. */
  isFolded: boolean;
  /** What it is said to rest on in this frame, which is `laid`, or null. */
  rest: Laid | null;
  readonly laid: Laid;
  /** How much of a rest there was in the frame before, and whether what is left of one is on its way off. */
  goes: number;
  isLeaving: boolean;
  /** Where it lies on that, from frame to frame; how its joints were animated in this one, and how they were left in the one before. */
  readonly laying: Laying;
  /** Another place that is looked at beside it, and how far that has come. */
  readonly other: Laying;
  /** Where it is while somebody else keeps it off themselves, and what of them does: see `keepOff`. */
  readonly fending: Laying;
  readonly stops: {
    whose: BodySolid | null;
    by: readonly JointRef[] | undefined;
    parts: Uint8Array;
  };
  looked: number;
  /** How often in a row that found nothing better than where it was. */
  stuck: number;
  /** Its hand and its elbow on that, and how the hand is turned: see `remember`. */
  readonly lies: vec3;
  readonly elbow: vec3;
  readonly turned: quat;
  /** For every place that is asked of it, whether it is beyond the limb's end joint. */
  readonly isEnd: Uint8Array;
  readonly raw: Float32Array;
  readonly last: Float32Array;
}
/** What a limb rests on, found: kept from one frame to the next. */
interface Laid {
  /** What was said to be under it, copied: whoever says it may write the same list anew every frame, or change the one they have. */
  readonly on: JointRef[];
  whose: BodySolid | null;
  parts: Uint8Array;
  rider: number;
  of: Another | undefined;
  fingers: ArrayLike<number> | undefined;
  weight: number;
}
/** What of a body is no limb below its bend, by places on it, and which of its parts are that, and which are no limb at all. */
interface Trunk {
  readonly points: Points;
  readonly parts: Uint8Array;
  readonly bare: Uint8Array;
}
interface Finger {
  readonly joints: readonly number[];
  /** How each is turned at rest from the one above it, and the line it closes about told as it is then, for one that no limit says it of. */
  readonly rests: readonly quat[];
  readonly lines: readonly vec3[];
  readonly points: Points;
  closed: number;
}

/** How long something that rests takes to come on and to go, in seconds. */
const COMES = 0.26;
/** How much of a rest there is at a moment, of 1: all of it from when it is said to be there until when it is said to go. */
export function restWeight(from: number, to: number, seconds: number): number {
  const t = Math.max(0, Math.min(1, (seconds - from) / COMES + 1, (to - seconds) / COMES + 1));
  return t * t * (3 - 2 * t);
}

/** How near a place has to be to count as touching, in metres. */
export const TOUCHES = 0.008;
/** How much of a palm has to touch for a hand to be on something. A fingertip that does with the palm in the air is not. */
export const TOUCHING_SHARE = 0.55;
/** How far before it is needed a push begins, and how long it takes to let go, in metres and seconds. */
const AHEAD = 0.008;
/** How much of the nearest way there is at least in the way it goes, for how far that is. */
const LEAST = 0.3;
/** For how many pushes it is held to that at most, and from how deep it is all the way, in metres. */
const HELD = 3;
const HELD_DEEP = 0.03;
const within = (x: number): number => Math.max(0, Math.min(1, x));
/** How often what it is moved by is halved to have as little of it as is enough: a hand's breadth to a millimetre. */
const HALVES = 7;
/** And how often it is looked at again on its way back. */
const ROUND_AGAIN = 3;
const LET_GO = 0.2;

/**
 * Keeps the limbs of one body out of the rest of it, and lays them on what they are said to rest on. Once a frame, after the joints are held: `rest` for
 * each that rests, then `settle`. `CharacterBody` does it in its place.
 */
export class BodyTouch<Name extends string = string> {
  private readonly limbs = new Map<string, Limb>();
  private readonly ground: Ground;
  private readonly gives: number;
  private readonly press: number;
  private readonly limits: JointLimits | undefined;
  private isThorough = false;
  private said = 0;
  private isFound = false;
  /** What is no limb below its bend: places on it, and which parts it is. Found when it is first asked for. */
  private trunkFound: Trunk | null = null;
  /** What takes a place in this model into whoever was rested on last. */
  private theirs: { readonly of: Ground; readonly seen: Ground } | null = null;

  constructor(
    readonly skeleton: Skeleton,
    readonly solid: BodySolid,
    limbs: Readonly<Record<Name, TouchLimb>>,
    { limits, gives = 0.006, press = 0.003 }: TouchOptions = {},
  ) {
    this.limits = limits;
    this.gives = gives;
    this.press = press;
    this.ground = groundOf(solid, skeleton);
    for (const [name, limb] of Object.entries<TouchLimb>(limbs))
      this.limbs.set(name, this.limbOf(name, limb));
  }

  private get trunk(): Points {
    return this.trunkOf().points;
  }
  private get trunkParts(): Uint8Array {
    return this.trunkOf().parts;
  }
  private trunkOf(): Trunk {
    if (this.trunkFound !== null) return this.trunkFound;
    const { joints } = this.skeleton;
    const isBelow = (joint: number, from: 'root' | 'mid'): boolean => {
      for (let up = joint; up >= 0; up = joints[up]?.parent ?? -1)
        for (const limb of this.limbs.values()) if (up === limb[from]) return true;
      return false;
    };
    const mine = this.solid.joints.filter((joint) => !isBelow(joint, 'mid'));
    this.trunkFound = {
      points: pointsOf(this.solid, new Set(mine), TRUNK),
      parts: Uint8Array.from(this.solid.joints, (joint) => (mine.includes(joint) ? 1 : 0)),
      bare: Uint8Array.from(this.solid.joints, (joint) => (isBelow(joint, 'root') ? 0 : 1)),
    };
    return this.trunkFound;
  }

  /** Have a limb lie on something in the next `settle`, and in that one alone. */
  rest(name: Name, rest: Rest): void {
    const limb = this.named(name);
    if (limb.palm === null)
      throw new Error(
        `BodyTouch: nobody said which way the palm of ${name} looks, so it cannot be laid on anything`,
      );
    const { skeleton, solid } = rest.of?.touch ?? this;
    const { laid } = limb;
    /* The same parts of the same body are found once, and not again every frame it lies there. */
    if (laid.whose !== solid || !isSame(laid.on, rest.on)) {
      const joints = rest.on.map((ref) => jointOf(skeleton.joints, ref));
      laid.parts = partsOf(solid, joints);
      laid.rider = joints[0] ?? 0;
      laid.on.splice(0, Infinity, ...rest.on);
      laid.whose = solid;
      limb.laying.isKnown = false;
    }
    laid.of = rest.of;
    laid.fingers = rest.fingers;
    laid.weight = rest.weight ?? 1;
    limb.rest = laid;
    this.said += 1;
    limb.said = this.said;
  }

  /** Have everything rest that a clip says does at a moment of it, in the next `settle`: each comes and goes over a quarter of a second. */
  restIn(clip: AnimationClip, seconds: number, share = 1): void {
    for (const { joint, on, from, to, fingers } of clip.rests ?? NONE) {
      const weight = share * restWeight(from, to, seconds);
      if (!(weight > 0)) continue;
      SAID.on = on;
      SAID.fingers = fingers;
      SAID.weight = weight;
      for (const limb of this.limbs.values())
        if (limb.tip === joint) this.rest(limb.name as Name, SAID);
    }
  }

  /** Whether a clip has a limb crossed with another at a moment of it: each rests on the other then, its first joint among what it rests on. */
  areCrossed(clip: AnimationClip, name: Name, seconds: number): boolean {
    const isOn = (one: Limb, other: Limb): boolean =>
      (clip.rests ?? NONE).some(
        ({ joint, on, from, to }) =>
          joint === one.tip && on.includes(other.root) && restWeight(from, to, seconds) > 0,
      );
    const limb = this.named(name);
    for (const other of this.limbs.values())
      if (other !== limb && isOn(limb, other) && isOn(other, limb)) return true;
    return false;
  }

  /** Whether any of them lies on something, or is on its way off it: for who asks for `settle` only while there is something to settle. */
  get isLaid(): boolean {
    for (const limb of this.limbs.values()) if (limb.rest !== null || limb.goes > 0) return true;
    return false;
  }

  /** The limbs there are, by name. */
  get names(): readonly string[] {
    return [...this.limbs.keys()];
  }

  /**
   * Nothing of the pictures before is kept: where a hand lay, what it was kept off and how fast it was going there. For somebody who is somewhere else at once, or whose movement is gone over
   * again from its beginning: else how it comes out hangs on what was done with them before.
   */
  forget(): void {
    for (const limb of this.limbs.values()) {
      for (const one of [limb.laying, limb.other, limb.fending]) one.isKnown = false;
      for (const one of [limb.moved, limb.bent, limb.movedRate, limb.bentRate]) vec3.zero(one);
      /* And where it was last outside of whom it was kept off, which way it came out of them and how its hand was turned: an arm that is in somebody in the first picture is drawn from there. */
      for (const one of [limb.lies, limb.elbow, limb.out.side]) vec3.zero(one);
      quat.identity(limb.turned);
      limb.out.isIn = false;
      limb.last.fill(0);
      for (const finger of limb.fingers) finger.closed = 0;
      limb.isLeaving = limb.isFolded = false;
      limb.goes = limb.folds = limb.looked = limb.stuck = 0;
      limb.rest = null;
    }
  }

  /** The joints of a limb, from the one it hangs by to its end. */
  jointsOf(name: Name): readonly [root: number, mid: number, tip: number] {
    const { root, mid, tip } = this.named(name);
    return [root, mid, tip];
  }

  /** The places on the palm of a limb, as they were built, or null for one whose palm nobody told. */
  palmOf(name: Name): Points | null {
    return this.named(name).palm;
  }

  /** Let a limb into a part of them, or not again: a hand in a pocket, a sleeve that is meant to be in a coat. */
  letInto(name: Name, part: JointRef, isLet: boolean): void {
    const joint = jointOf(this.skeleton.joints, part);
    const k = this.solid.joints.indexOf(joint);
    if (k >= 0) this.named(name).asked[k] = isLet ? 0 : 1;
  }

  /**
   * Lay what rests and bring out what is too deep, one limb after another, in a pose whose joints are held already. The skeleton is left in that
   * pose. One after another and not all at once, because two arms that rest on each other would each go after where the other was.
   *
   * `isThorough` looks for the best place there is in every frame, for a clip that is put right once and played often: ten times as long, which is
   * nothing before a game and too much in one.
   */
  settle(pose: Pose, dtSec: number, isThorough = false): void {
    this.isThorough = isThorough;
    const { skeleton } = this;
    /* Whatever else rests is where it lay in the frame before while the first of them is laid: of two arms that are crossed each lies on the other. */
    for (const limb of this.limbs.values()) {
      if (limb.rest === null) continue;
      read(limb, pose, limb.raw);
      if (limb.laying.isKnown) write(limb, pose, limb.last);
    }
    skeleton.applyPose(pose);
    for (const limb of this.limbs.values()) this.crossing(limb);
    /* How they lie may have been found just now, in a pose of its own. */
    if (this.isFound) skeleton.applyPose(pose);
    this.isFound = false;
    for (const limb of this.limbs.values()) {
      const { rest } = limb;
      const weight = rest === null ? 0 : Math.max(0, Math.min(1, rest.weight));
      const goes = Math.max(0, limb.goes - dtSec / COMES);
      let much = weight;
      if (rest !== null && weight > 0) {
        /* Told to rest again while it was on its way off, it goes on from there. */
        if (limb.isLeaving) much = Math.max(weight, goes);
        limb.isLeaving = limb.isLeaving && goes > weight;
        if (limb.crossed === null) this.lay(limb, rest, pose, dtSec, much);
        else this.cross(limb, pose, dtSec, much);
        limb.goes = much;
      } else {
        much = goes;
        limb.goes = goes;
        limb.isLeaving = goes > 0;
        if (goes > 0) this.leave(limb, pose, goes * goes * (3 - 2 * goes));
        else limb.laying.isKnown = limb.isFolded = false;
      }
      this.keepOut(limb, pose, dtSec, (1 - much) ** 2);
      limb.rest = null;
    }
  }

  /** How deep a limb is in the rest of them, in the pose the skeleton is in. By its second deepest place: one by itself is a seam. */
  deepest(name: Name): Depth {
    const limb = this.named(name);
    this.refresh();
    const found: Depth = { depth: -1, into: -1, by: -1 };
    let first = -1;
    const parts = this.nearArm(limb);
    for (let i = 0; i < limb.asks.count; i += 1) {
      this.put(limb.asks, i, PLACE);
      if (!ask(this.ground, parts, PLACE, ASKED)) continue;
      const depth = -(ASKED[FAR] as number);
      if (depth > first) {
        found.depth = first;
        first = depth;
        found.into = ASKED[PART] as number;
        found.by = limb.asks.joints[i] ?? -1;
      } else if (depth > found.depth) found.depth = depth;
    }
    return found;
  }

  /** How much of a limb's palm touches some parts, of 1, in the pose the skeleton is in. `TOUCHING_SHARE` of it is a hand that is on something. */
  share(name: Name, on: readonly JointRef[], of?: Another): number {
    const limb = this.named(name);
    if (limb.palm === null) return 0;
    const { ground, parts } = this.groundFor(on, of);
    return this.touching(limb.palm, ground, parts);
  }

  /** How far what a joint of theirs holds is from some parts, at its nearest, in the pose the skeleton is in. Infinity where it is near none of it. */
  farOf(part: JointRef, on: readonly JointRef[], of?: Another): number {
    const joint = jointOf(this.skeleton.joints, part);
    const points = pointsOf(this.solid, new Set([joint]), 60);
    const { ground, parts } = this.groundFor(on, of);
    return this.nearestOf(points, ground, parts);
  }

  /**
   * Where what a joint of theirs holds is nearest to somebody, or deepest in them: how far that is, less than nought inside, the place in this one's model, and which way is out of the other there. Null where it is near
   * none of them. In the poses the two skeletons are in.
   */
  meets(part: JointRef, another: Another): { far: number; place: vec3; out: vec3 } | null {
    const points = pointsOf(this.solid, new Set([jointOf(this.skeleton.joints, part)]), 60);
    const ground = this.under(another);
    const parts = this.nearHand(points, ground, ANY);
    let near: { far: number; place: vec3; out: vec3 } | null = null;
    for (let i = 0; i < points.count; i += 1) {
      this.put(points, i, PLACE);
      if (!ask(ground, parts, PLACE, ASKED) || !((ASKED[FAR] as number) < (near?.far ?? Infinity)))
        continue;
      near = {
        far: ASKED[FAR] as number,
        place: vec3.clone(PLACE),
        out: vec3.fromValues(ASKED[0] as number, ASKED[1] as number, ASKED[2] as number),
      };
    }
    return near;
  }

  private named(name: string): Limb {
    const limb = this.limbs.get(name);
    if (limb === undefined) throw new Error(`BodyTouch: nobody said which joints ${name} is`);
    return limb;
  }

  private groundFor(
    on: readonly JointRef[],
    of: Another | undefined,
  ): { ground: Ground; parts: Uint8Array } {
    const { skeleton, solid } = of?.touch ?? this;
    const parts = partsOf(
      solid,
      on.map((ref) => jointOf(skeleton.joints, ref)),
    );
    return { ground: this.under(of), parts };
  }

  /** The body that is rested on, as it is now, told in the model of whoever rests on it. */
  private under(of: Another | undefined): Ground {
    if (of === undefined) {
      this.refresh();
      return this.ground;
    }
    of.touch.refresh();
    /* From mine to theirs, and then into each part of them. */
    for (let i = 0; i < 16; i += 1) {
      THEIRS[i] = of.model[i] ?? 0;
      MINE[i] = of.mine[i] ?? 0;
    }
    if (mat4.invert(THEIRS, THEIRS) === null) return of.touch.ground;
    mat4.multiply(THEIRS, THEIRS, MINE);
    const { ground } = of.touch;
    /* Made for the first frame on somebody, and written over in every other. */
    if (this.theirs?.of !== ground)
      this.theirs = { of: ground, seen: { ...ground, into: ground.into.map(() => mat4.create()) } };
    const { seen } = this.theirs;
    for (let k = 0; k < ground.into.length; k += 1)
      mat4.multiply(seen.into[k] as mat4, ground.into[k] as mat4, THEIRS);
    return seen;
  }

  /** What takes a place back into how each part was at rest, of the pose the skeleton is in. */
  private refresh(): void {
    const { palette } = this.skeleton;
    for (let k = 0; k < this.ground.into.length; k += 1) {
      const into = this.ground.into[k] as mat4;
      const o = (this.solid.joints[k] ?? 0) * 16;
      for (let i = 0; i < 16; i += 1) into[i] = palette[o + i] ?? 0;
      mat4.invert(into, into);
    }
  }

  /**
   * Whether a limb is crossed with another: each is said to rest on the other, on its first bone among what is said. **The one that comes to rest last is
   * on top**, and of two that do at once the one that was said last.
   */
  private crossing(limb: Limb): void {
    const was = limb.crossed;
    limb.crossed = null;
    for (const other of this.limbs.values())
      if (other !== limb && liesOn(limb, other) && liesOn(other, limb)) limb.crossed = other;
    const { crossed: other } = limb;
    if (other === null || was === other) return;
    limb.isTop = limb.goes > 0 === other.goes > 0 ? limb.said > other.said : other.goes > 0;
    const [top, below] = limb.isTop ? [limb, other] : [other, limb];
    if (top.folded.top === null) this.findFolded(top, below);
    if (!limb.isFoldable) limb.crossed = null;
  }

  /**
   * Find now how two limbs lie that are crossed, `top` over `below`, and not as they first are: it takes some hundredths of a second, once for each way
   * round, which is a frame that is late in the middle of a game and nothing before one.
   */
  foresee(top: Name, below: Name): void {
    const [over, under] = [this.named(top), this.named(below)];
    if (over.folded.top === null) this.findFolded(over, under);
  }

  /** A limb that is crossed with another, as far as `weight` says: as it was found to be for that, in the joints above it as those are now. */
  private cross(limb: Limb, pose: Pose, dtSec: number, weight: number): void {
    /* One that lay there some other way goes over into it, and is not there at once. */
    if (!limb.isFolded) {
      limb.begun.set(limb.last);
      limb.folds = limb.laying.isKnown ? 0 : 1;
      limb.isFolded = true;
      limb.laying.isKnown = false;
    }
    write(limb, pose, limb.raw);
    keep(limb, pose);
    write(limb, pose, limb.folded[limb.isTop ? 'top' : 'below'] as Float32Array);
    if (limb.folds < 1) {
      limb.folds = Math.min(1, limb.folds + dtSec / COMES);
      towards(limb, pose, limb.begun, 1 - limb.folds ** 2 * (3 - 2 * limb.folds));
    }
    read(limb, pose, limb.last);
    blend(limb, pose, weight);
    this.carriesCollar(limb, pose, weight);
    this.skeleton.applyPose(pose);
  }
  /** A collarbone as it is under an arm that is crossed, so much of the way: an arm that was found on one that lies still is off by what this one moves. */
  private carriesCollar({ collar, collarFolded: to }: Limb, pose: Pose, much: number): void {
    if (collar < 0) return;
    const o = collar * 4;
    const r = pose.rotation;
    quat.set(NOW, r[o] ?? 0, r[o + 1] ?? 0, r[o + 2] ?? 0, r[o + 3] ?? 1);
    quat.set(NEXT, to[0] ?? 0, to[1] ?? 0, to[2] ?? 0, to[3] ?? 1);
    quat.slerp(NOW, NOW, NEXT, much);
    for (let c = 0; c < 4; c += 1) r[o + c] = NOW[c] as number;
  }

  /** One that was crossed and rests on alone, since the other has gone: from where it is, and not from nowhere. */
  private unfolds(limb: Limb, rider: mat4): void {
    const { laying } = limb;
    const { pose } = LAID as Required<Trying>;
    forget(laying);
    write(limb, pose, limb.last);
    this.readOff(laying.at);
    this.skeleton.applyPose(pose);
    this.stands(limb, rider);
    laying.shown.set(laying.at);
    laying.wrong = Infinity;
    laying.isKnown = true;
    limb.isFolded = false;
  }

  /** Find how two limbs of this body are when they are crossed, once. */
  private findFolded(top: Limb, below: Limb): void {
    const { skeleton, ground, limits } = this;
    const { bare } = this.trunkOf();
    const hands = (pose: Pose): void => {
      this.gathered(top, pose);
      this.gathered(below, pose);
    };
    this.isFound = true;
    const { pose, wrong } = crossed({ skeleton, ground, bare, limits, hands }, top, below);
    for (const [limb, which] of [
      [top, 'top'],
      [below, 'below'],
    ] as const) {
      const found = new Float32Array(limb.joints.length * 4);
      read(limb, pose, found);
      limb.folded[which] = found;
      const { collar } = limb;
      if (collar >= 0) limb.collarFolded.set(pose.rotation.subarray(collar * 4, collar * 4 + 4));
      limb.isFoldable = wrong < NO_WAY;
    }
  }

  /** The parts of them that what is below a limb's bend could be in. */
  private nearArm(limb: Limb): Uint8Array {
    this.whereIs(limb.mid, A);
    this.whereIs(limb.tip, B);
    /* A hand goes on past its joint by as much again as a third of a forearm. */
    vec3.lerp(A, A, B, 0.7);
    return around(this.ground, limb.asked, A, limb.long);
  }

  /** Where a place on them is, in the pose the skeleton is in. */
  private put({ at, joints }: Points, i: number, out: vec3): void {
    const o = (joints[i] ?? 0) * 16;
    const m = this.skeleton.palette;
    const x = at[i * 3] ?? 0;
    const y = at[i * 3 + 1] ?? 0;
    const z = at[i * 3 + 2] ?? 0;
    out[0] = (m[o] ?? 0) * x + (m[o + 4] ?? 0) * y + (m[o + 8] ?? 0) * z + (m[o + 12] ?? 0);
    out[1] = (m[o + 1] ?? 0) * x + (m[o + 5] ?? 0) * y + (m[o + 9] ?? 0) * z + (m[o + 13] ?? 0);
    out[2] = (m[o + 2] ?? 0) * x + (m[o + 6] ?? 0) * y + (m[o + 10] ?? 0) * z + (m[o + 14] ?? 0);
  }

  /** The parts that some places of a hand could be near, by the first of them. */
  private nearHand(points: Points, ground: Ground, parts: Uint8Array): Uint8Array {
    if (points.count === 0) return parts;
    this.put(points, 0, A);
    return around(ground, parts, A, HAND);
  }

  /** How much of some places touches some parts, of 1. */
  private touching(points: Points, ground: Ground, all: Uint8Array): number {
    let n = 0;
    const parts = this.nearHand(points, ground, all);
    for (let i = 0; i < points.count; i += 1) {
      this.put(points, i, PLACE);
      if (ask(ground, parts, PLACE, ASKED) && Math.abs(ASKED[FAR] as number) < TOUCHES) n += 1;
    }
    return n / points.count;
  }

  private nearestOf(points: Points, ground: Ground, all: Uint8Array): number {
    let near = Infinity;
    const parts = this.nearHand(points, ground, all);
    for (let i = 0; i < points.count; i += 1) {
      this.put(points, i, PLACE);
      if (ask(ground, parts, PLACE, ASKED)) near = Math.min(near, ASKED[FAR] as number);
    }
    return near;
  }

  /** Bring out what is too deep, by moving the end of the limb and going round with its bend. `much` of it: a hand that is laid down is seen to there. */
  private keepOut(limb: Limb, pose: Pose, dtSec: number, much: number): void {
    const { skeleton } = this;
    this.whereIs(limb.tip, FROM);
    const was = turnIn(skeleton, limb.tip, WAS);
    vec3.set(NEED, 0, 0, 0);
    vec3.set(BEND, 0, 0, 0);
    this.bends(limb, HAD);
    keep(limb, pose);
    let rounds = 0;
    let isAside = false;
    let first = 0;
    for (; rounds < 6; rounds += 1) {
      this.refresh();
      const deep = this.pressed(limb, WAY);
      if (rounds === 0) {
        first = deep.depth;
        this.round(limb, first, dtSec);
      }
      /* Eased in: from a little before it is in, and all of what it is once it is that far in. */
      const short = much * (rounds === 0 ? eased(deep.depth) : deep.depth);
      if (!(short > 0.0004)) break;
      /*
       * By a way that is not the nearest it is farther. The one it is remembered to have come out by takes it to that side of them, and from there the
       * nearest is on that side too: held to, it leads nowhere for an arm that is in a trunk and in a thigh at once.
       */
      const held = rounds === 0 ? 1 : rounds < HELD ? within(deep.depth / HELD_DEEP) : 0;
      vec3.scale(B, OUT, held);
      if (rounds > 0) vec3.add(B, B, WAY);
      if (vec3.length(B) > 1e-3) vec3.normalize(B, B);
      else vec3.copy(B, WAY);
      const straight = vec3.dot(WAY, B);
      if (straight < 0.98) isAside = true;
      const by = Math.min(short / Math.max(LEAST, straight), 0.12);
      vec3.copy(WAY, B);
      vec3.scaleAndAdd(NEED, NEED, WAY, by);
      if (deep.isBend) vec3.scaleAndAdd(BEND, BEND, WAY, by);
      this.move(limb, pose, was);
    }
    /*
     * What took more than one push went farther than it had to, by what the later ones added to the first, and so did one that went by a way that is
     * not the nearest. As little of it as is enough, by halves.
     */
    if (rounds > 1 || isAside) {
      vec3.copy(ALL_NEED, NEED);
      vec3.copy(ALL_BEND, BEND);
      let [little, enough] = [0, 1];
      for (let half = 0; half <= HALVES; half += 1) {
        const part = half === HALVES ? enough : (little + enough) / 2;
        vec3.scale(NEED, ALL_NEED, part);
        vec3.scale(BEND, ALL_BEND, part);
        unkeep(limb, pose);
        this.move(limb, pose, was);
        this.refresh();
        const left = this.pressed(limb, WAY).depth;
        if (half === HALVES && left > TOO_DEEP && left > first / 2) {
          /* Nothing brings it out, as in a body whose joints are all in one place. It is left where it is, or it would be on its way back from there for as long. */
          vec3.set(NEED, 0, 0, 0);
          vec3.set(BEND, 0, 0, 0);
          unkeep(limb, pose);
        }
        if (left * much > 0.0004) little = part;
        else enough = part;
      }
    }
    /* Out as it was eased in, and back in its own time: slower than what it is kept out of goes, and from the speed it is going at. */
    /* What is laid down is held where it lies, and not by what it was kept out of on its way there. */
    if (much < 1)
      for (const v of [limb.moved, limb.bent, limb.movedRate, limb.bentRate])
        vec3.scale(v, v, much);
    const isSlower = letGo(limb.moved, limb.movedRate, NEED, dtSec);
    if (letGo(limb.bent, limb.bentRate, BEND, dtSec) || isSlower) {
      if (rounds > 0) unkeep(limb, pose);
      this.move(limb, pose, was);
      /* What was brought round them goes back round them, and not through. */
      for (let k = 0; k < ROUND_AGAIN; k += 1) {
        this.refresh();
        const deep = this.pressed(limb, WAY);
        const by = Math.min(deep.depth, 0.12) * much;
        if (!(by > 0.0004)) break;
        vec3.scaleAndAdd(NEED, NEED, WAY, by);
        if (deep.isBend) vec3.scaleAndAdd(BEND, BEND, WAY, by);
        this.move(limb, pose, was);
      }
      vec3.copy(limb.moved, NEED);
      vec3.copy(limb.bent, BEND);
    }
  }

  /** Which way a limb goes that was found to be so deep, with `WAY` the nearest, into `OUT`. */
  private round(limb: Limb, depth: number, dtSec: number): void {
    vec3.copy(OUT, WAY);
    const { out } = limb;
    if (!(depth > -AHEAD)) {
      out.isIn = false;
      return;
    }
    const turn = turnIn(this.skeleton, limb.beside, NOW);
    vec3.transformQuat(out.side, out.side, turn);
    goesRound(out, OUT, depth, vec3.length(limb.moved), dtSec);
    vec3.transformQuat(out.side, out.side, quat.conjugate(BACK, turn));
  }

  /** How far a limb is in farther than it may be, which way is out for all of it, and whether it is its bend that is in the way. */
  private pressed(limb: Limb, way: vec3): { depth: number; isBend: boolean } {
    vec3.set(way, 0, 0, 0);
    let [end, bend] = [-1, -1];
    const parts = this.nearArm(limb);
    for (let i = 0; i < limb.asks.count; i += 1) {
      this.put(limb.asks, i, PLACE);
      if (!ask(this.ground, parts, PLACE, ASKED)) continue;
      const depth = -(ASKED[FAR] as number) - this.gives;
      if (limb.asks.joints[i] === limb.mid) bend = Math.max(bend, depth);
      else end = Math.max(end, depth);
      const w = Math.max(0, depth + AHEAD) ** 2;
      if (w > 0)
        for (let c = 0; c < 3; c += 1) way[c] = (way[c] as number) + (ASKED[c] as number) * w;
    }
    if (vec3.length(way) > 0) vec3.normalize(way, way);
    /* From the middle of them every way out is as near, and an arm comes out on its own side: the way from its collarbone to its shoulder. */
    const deep = Math.min(1, (Math.max(end, bend) - TOO_DEEP) / TOO_DEEP);
    if (deep > 0) {
      vec3.transformQuat(B, limb.aside, turnIn(this.skeleton, limb.beside, NOW));
      vec3.scaleAndAdd(way, way, B, 1.5 * deep);
      vec3.normalize(way, way);
    }
    PRESSED.depth = Math.max(end, bend);
    PRESSED.isBend = bend > end;
    return PRESSED;
  }

  /** Put a limb's end where it was and as far on as `NEED`, turned as it was, and its bend as far round as `BEND` from where that was before any of it: from where the last push left it, an elbow stood farther out for one that was found in two. */
  private move(limb: Limb, pose: Pose, turn: quat): void {
    vec3.add(TARGET, FROM, NEED);
    vec3.copy(POLE, HAD);
    /* The pole is several times as far out as the bend is, so it goes that much farther round. */
    vec3.scaleAndAdd(POLE, POLE, BEND, 4);
    this.solve(limb, pose, turn);
  }

  private solve(limb: Limb, pose: Pose, turn: quat): void {
    HOW.limits = this.limits;
    HOW.tipTurn = turn;
    solveTwoBone(this.skeleton, pose, limb.root, limb.mid, limb.tip, TARGET, POLE, HOW);
    this.limits?.hold(limb.tip, pose.rotation, limb.tip * 4);
    this.skeleton.applyPose(pose, limb.tip);
  }

  /**
   * Lay a hand down, as much of it as `weight` says: from where it lay in the frame before, a little better, and shown as it gets there. What is
   * better is one number (`wrongAt`), since a palm that is laid first and an arm that is brought out after it undo each other for ever.
   */
  private lay(limb: Limb, rest: Laid, pose: Pose, dtSec: number, weight: number): void {
    const { palm, laying } = limb;
    if (palm === null) return;
    write(limb, pose, limb.raw);
    keep(limb, pose);
    this.skeleton.applyPose(pose);
    const ground = this.under(rest.of);
    this.refresh();
    if (rest.fingers !== undefined) this.pointing(rest, rest.fingers, GO);
    this.bends(limb, POLE);
    vec3.copy(ELBOW, POLE);
    this.whereIs(limb.tip, FROM);
    vec3.add(PLACE, FROM, vec3.transformQuat(A, limb.middle, turnIn(this.skeleton, limb.tip, NOW)));
    /* That looks at the palm: from inside of them the nearest of all may be on another side than the one it is meant for. */
    vec3.transformQuat(LOOKS, limb.looks, NOW);
    if (!fromSkin(ground, rest.parts, PLACE, ASKED, LOOKS))
      fromSkin(ground, rest.parts, PLACE, ASKED);
    for (let c = 0; c < 3; c += 1)
      NEAREST[c] = (PLACE[c] as number) - (ASKED[c] as number) * (ASKED[FAR] as number);

    LAID.limb = limb;
    LAID.rest = rest;
    LAID.palm = palm;
    LAID.ground = ground;
    LAID.pose = pose;
    /*
     * All of the looking at once only where all of it is seen at once. One that comes on over a quarter of a second has that long to be found in, and
     * a frame that did it all would be one that is late.
     */
    const rider = this.riding(rest, ground);
    if (limb.isFolded) this.unfolds(limb, rider);
    const isNew = !laying.isKnown;
    if (isNew) {
      forget(laying);
      forget(limb.other);
      limb.looked = 0;
      laying.wrong = Infinity;
    } else this.carried(limb, laying, rider);
    /* What was a good place as it came on may be a bad one by the time all of it is there, so a thorough look goes on for as long as it lies: one other place in each frame, and round again. */
    if (this.isThorough && limb.looked >= LOOKS_AT * STEPS) limb.looked = 0;
    WAS_AT.set(laying.at);
    if (again(laying, this.wrongAt)) {
      /* All at once it lies badly, since what it lies on is somewhere else: it is looked for all round, as at first. */
      if (laying.seconds === 0) limb.looked = 0;
      const was = laying.wrong;
      this.proposed(laying, isNew ? LANDINGS : 1);
      better(laying, this.wrongAt);
      if (laying.wrong === was) rests(laying);
    }
    const isBad = isNew || laying.seconds === 0;
    const isAll = isBad && (this.isThorough || (isNew && weight > 0.2));
    this.look(limb, isAll ? LOOKS_AT * STEPS : this.isThorough ? STEPS : A_FRAME);
    /* Twice in a row nothing near is better: that is so however often it is asked. */
    for (let k = 0, no = 0; (isAll || this.isThorough) && k < STEPS && no < 2; k += 1)
      no = better(laying, this.wrongAt) ? 0 : no + 1;
    if (isNew || laying.at.some(isMoved)) this.remember(limb, rider);
    follow(laying, dtSec);
    this.placeAt(laying.shown);
    this.close(limb, rest, ground, pose, dtSec);
    blend(limb, pose, weight);
    read(limb, pose, limb.last);
    this.skeleton.applyPose(pose, limb.root);
  }

  /**
   * Keep the limbs of whoever this is out of somebody else's body, from the bend of each to its end, in a pose that is settled already: a fist stops at
   * whom it hits. The skeleton is left in that pose. Whether any limb was moved.
   *
   * **It goes on from where it was last outside**, and is drawn from there to where it is animated for as far as they let it. A fist is animated through
   * a body in two frames, and from past its middle the shortest way out is out of its back.
   *
   * `stoppedBy` says of a limb what of them stops it, by joint, where that is not all of them: a kick to a belly goes past a knee that is in its way, and
   * the knee has to give.
   *
   * `dtSec` is how long it is since the frame before: one that nothing holds any more goes back to where it is animated as fast as a limb goes, and was there in one frame, a kick by most of a metre.
   */
  keepOff(
    pose: Pose,
    another: Another,
    stoppedBy?: Readonly<Partial<Record<Name, readonly JointRef[]>>>,
    dtSec = 1 / 60,
  ): boolean {
    const { skeleton } = this;
    skeleton.applyPose(pose);
    const ground = this.under(another);
    this.refresh();
    let isAny = false;
    for (const limb of this.limbs.values()) {
      read(limb, pose, limb.raw);
      LAID.limb = limb;
      LAID.pose = pose;
      LAID.ground = ground;
      this.stopped(limb, another.touch, stoppedBy?.[limb.name as Name]);
      const { fending } = limb;
      /* Where it was is told by whoever has it: held to whom it meets, an arm is swung about by somebody who falls. */
      const rider = AS_IT_IS;
      const isIn = this.deepIn(limb, ground, EVERY) > this.gives;
      if (!isIn && !fending.isKnown) {
        this.stands(limb, rider);
        continue;
      }
      keep(limb, pose);
      this.whereIs(limb.tip, FROM);
      this.bends(limb, ELBOW);
      if (!fending.isKnown) forget(fending);
      vec3.copy(STOOD, limb.lies);
      this.carried(limb, fending, rider, 2);
      HELD_OFF.set(fending.at);
      this.nearly(limb, ground);
      fending.wrong = Infinity;
      fending.seconds = 0;
      again(fending, this.wrongOff);
      /* Where it is animated, at once, where nothing is between: it is let go of, or they have come over the place it was kept at. */
      if (isIn && this.drawnBack(limb, ground, LANDS)) offer(fending, LANDS, this.wrongOff);
      const isHome = !isIn && this.homeward(fending, dtSec);
      if (!isIn && !isHome && this.isClear(limb, ground)) offer(fending, ZERO, this.wrongOff);
      for (let k = 0; !isHome && k < FENDS; k += 1)
        if (!better(fending, this.wrongOff, SMALL, this.doesOff)) break;
      if (!isIn) lets(HELD_OFF, fending.at, LETS_GO * dtSec);
      this.placeAt(fending.at, false);
      this.stands(limb, rider);
      /* Back where it is animated, it is let go of. */
      let off = 0;
      for (let k = 0; k < OFF; k += 1) off = Math.max(off, Math.abs(fending.at[k] as number));
      fending.isKnown = isIn || off > 0.02;
      if (!fending.isKnown) {
        unkeep(limb, pose);
        skeleton.applyPose(pose, limb.root);
      } else isAny = true;
    }
    return isAny;
  }

  /**
   * How deep somebody's trunk is in another's, by its second deepest place, in metres and less than 0 where the two are apart: all of either but what is
   * below the bends of their limbs, which `keepOff` sees to. In the poses the two skeletons are in.
   */
  overlaps(another: Another): number {
    const ground = this.under(another);
    const theirs = another.touch.trunkParts;
    let [first, second] = [-1, -1];
    for (let i = 0; i < this.trunk.count; i += 1) {
      this.put(this.trunk, i, PLACE);
      if (!ask(ground, theirs, PLACE, ASKED)) continue;
      const deep = -(ASKED[FAR] as number);
      if (deep > first) [first, second] = [deep, first];
      else if (deep > second) second = deep;
    }
    return second;
  }

  /** How deep a limb is in somebody else, by its deepest place, in metres; −1 where it is near nothing. In the poses the two skeletons are in. */
  deepestIn(name: Name, another: Another): number {
    const limb = this.named(name);
    this.stopped(limb, another.touch, undefined);
    return this.deepIn(limb, this.under(another));
  }

  /** How deep a limb is in somebody, by its deepest place. */
  private deepIn(limb: Limb, ground: Ground, every = 1): number {
    let most = -1;
    const parts = this.nearIn(limb, ground);
    for (let i = 0; i < limb.asks.count; i += every) {
      this.put(limb.asks, i, PLACE);
      if (ask(ground, parts, PLACE, ASKED)) most = Math.max(most, -(ASKED[FAR] as number));
    }
    return most;
  }

  /** Which parts of somebody stop a limb. Found once for as long as the same are named. */
  private stopped(limb: Limb, whose: BodyTouch, by: readonly JointRef[] | undefined): void {
    const { stops } = limb;
    if (stops.whose === whose.solid && stops.by === by) return;
    stops.whose = whose.solid;
    stops.by = by;
    if (by === undefined) stops.parts = ANY;
    else
      stops.parts = partsOf(
        whose.solid,
        by.map((ref) => jointOf(whose.skeleton.joints, ref)),
      );
  }

  /** The parts of somebody else that what is below a limb's bend could be in: any that stop it. */
  private nearIn(limb: Limb, ground: Ground): Uint8Array {
    this.whereIs(limb.mid, A);
    this.whereIs(limb.tip, B);
    vec3.lerp(A, A, B, 0.7);
    return around(ground, limb.stops.parts, A, limb.long);
  }

  /**
   * A limb as it is animated, and drawn in toward where it hangs until the end of it is out of them: where a blow meets somebody on its way. The way it
   * came is not always that. A foot that goes up under a knee is stopped by it, and the belly it was meant for is hit all the same.
   */
  private drawnBack(limb: Limb, ground: Ground, out: Float64Array): boolean {
    const { fending } = limb;
    this.placeAt(ZERO, false);
    this.whereIs(limb.root, A);
    vec3.subtract(A, A, FROM);
    const long = vec3.length(A);
    if (long < 1e-3) return false;
    vec3.scale(A, A, BACKS / long);
    const parts = limb.stops.parts;
    let by = 0;
    for (; by < BACK_MOST; by += 1) {
      let isOut = true;
      for (let i = 0; isOut && i < limb.asks.count; i += 2) {
        if (limb.isEnd[i] !== 1) continue;
        this.put(limb.asks, i, PLACE);
        vec3.scaleAndAdd(PLACE, PLACE, A, by);
        if (ask(ground, parts, PLACE, ASKED) && -(ASKED[FAR] as number) > this.gives) isOut = false;
      }
      if (isOut) break;
    }
    if (by === 0 || by === BACK_MOST) return false;
    vec3.scaleAndAdd(HELD_AT, FROM, A, by);
    turnIn(this.skeleton, limb.tip, HELD_TURN);
    this.whereIs(limb.mid, HELD_BEND);
    forget(CARRIED);
    CARRIED.wrong = Infinity;
    again(CARRIED, this.wrongHeld);
    for (let k = 0; k < CARRIES && CARRIED.wrong > HOLDS; k += 1)
      if (!better(CARRIED, this.wrongHeld, undefined, this.doesHeld)) break;
    out.set(CARRIED.at);
    /* Which places are asked of is known for both now, and how wrong it is where it was by the same. */
    this.nearlyAt(limb, ground, out, fending.at);
    fending.wrong = Infinity;
    again(fending, this.wrongOff);
    return true;
  }

  /** Bring a limb that is animated where nobody is some of the way back to that, where that takes it into nobody. Whether it did. */
  private homeward(fending: Laying, dtSec: number): boolean {
    this.wrongOff(fending.at, SPARE);
    const was = this.inSome();
    for (let k = 0; k < OFF; k += 1)
      LANDS[k] = (fending.at[k] as number) * HOMEWARD ** (dtSec * 60);
    this.wrongOff(LANDS, SPARE);
    if (this.inSome() > Math.max(0, was)) return false;
    fending.at.set(LANDS);
    return true;
  }
  /** How deep the deepest place of a limb was that `wrongOff` told of last. */
  private inSome(): number {
    let most = -1;
    for (let n = 0; n < LAID.some; n += 1) most = Math.max(most, DEEPS[n] as number);
    return most;
  }

  /** Whether nothing of somebody is between where the end of a limb was and where it is animated; or it was in them already, and there is nothing to keep. */
  private isClear(limb: Limb, ground: Ground): boolean {
    for (let k = 0; k <= WAYS; k += 1) {
      vec3.lerp(PLACE, STOOD, FROM, k / WAYS);
      const deep = ask(ground, limb.stops.parts, PLACE, ASKED) ? -(ASKED[FAR] as number) : -1;
      if (k === 0 && deep > 0.02) return true;
      if (deep > 0) return false;
    }
    return true;
  }

  /** Which places of a limb are in somebody or could be by the time it is looked for: the others are not asked of again in this frame. */
  private nearly(limb: Limb, ground: Ground): void {
    this.nearlyAt(limb, ground, limb.fending.at);
  }
  private nearlyAt(limb: Limb, ground: Ground, one: Float64Array, other?: Float64Array): void {
    ISNEAR.fill(0);
    for (let k = 0; k < (other === undefined ? 1 : 2); k += 1) {
      this.placeAt(k === 0 ? one : (other as Float64Array), false);
      const parts = this.nearIn(limb, ground);
      for (let i = 0; i < limb.asks.count; i += EVERY) {
        if (ISNEAR[i] === 1) continue;
        this.put(limb.asks, i, PLACE);
        if (ask(ground, parts, PLACE, ASKED)) ISNEAR[i] = 1;
      }
    }
    LAID.some = 0;
    for (let i = 0; i < limb.asks.count; i += 1)
      if (ISNEAR[i] === 1) {
        SOME[LAID.some] = i;
        LAID.some += 1;
      }
  }

  /** What is wrong with a limb that is so far off how it is animated: each place of it that is in them, or in whoever has it, and how far off that is. */
  private readonly wrongOff = (off: Float64Array, out: Float64Array): number => {
    const { limb, ground, some } = LAID as Required<Trying>;
    this.placeAt(off, false);
    let n = 0;
    const theirs = this.nearIn(limb, ground);
    for (; n < some; n += 1) {
      this.put(limb.asks, SOME[n] as number, PLACE);
      const deep = ask(ground, theirs, PLACE, ASKED) ? -(ASKED[FAR] as number) - this.gives : 0;
      /* It is felt a little before it is in, or what only touches would be nothing until the step that takes it in, and no way along them found. */
      out[n] = eased(deep) * DEEP;
      DEEPS[n] = deep;
      for (let c = 0; c < 3; c += 1) {
        AT[n * 3 + c] = PLACE[c] as number;
        WAYS_OUT[n * 3 + c] = ASKED[c] as number;
      }
    }
    /* To where it is animated, and for less to where it was: from the one it goes to the other over a few frames, and in none of them all at once. */
    this.whereIs(limb.tip, A);
    for (let c = 0; c < 3; c += 1) {
      out[n + c] = ((A[c] as number) - (FROM[c] as number)) * AWAY;
      out[n + 3 + c] = ((A[c] as number) - (STOOD[c] as number)) * STAYS;
    }
    n += 6;
    for (let k = 0; k < OFF; k += 1) out[n + k] = (off[k] as number) * TURNED;
    return n + OFF;
  };

  /** What a little of each turn of a limb does to all that `wrongOff` told of it last: by how each joint goes, with its limits in it, and which way out is. */
  private readonly doesOff = (off: Float64Array, out: Float64Array): void => {
    const { limb, some } = LAID as Required<Trying>;
    this.whereIs(limb.tip, TARGET);
    for (let k = 0; k < 3; k += 1) {
      const joint = k === 0 ? limb.root : k === 1 ? limb.mid : limb.tip;
      this.whereIs(joint, C);
      for (let c = 0; c < 3; c += 1) {
        const col = (k * 3 + c) * WRONGS;
        this.wayOf(off, k, c, B);
        for (let n = 0; n < some; n += 1) {
          const i = SOME[n] as number;
          let does = 0;
          const deep = DEEPS[n] as number;
          if (deep > -AHEAD && (k < 2 || limb.isEnd[i] === 1)) {
            const o = n * 3;
            const x = (AT[o] as number) - C[0];
            const y = (AT[o + 1] as number) - C[1];
            const z = (AT[o + 2] as number) - C[2];
            does =
              (B[1] * z - B[2] * y) * (WAYS_OUT[o] as number) +
              (B[2] * x - B[0] * z) * (WAYS_OUT[o + 1] as number) +
              (B[0] * y - B[1] * x) * (WAYS_OUT[o + 2] as number);
          }
          out[col + n] = -does * DEEP * Math.min(1, (deep + AHEAD) / (2 * AHEAD));
        }
        vec3.subtract(A, TARGET, C);
        vec3.cross(A, B, A);
        for (let d = 0; d < 3; d += 1) {
          out[col + some + d] = (A[d] as number) * AWAY;
          out[col + some + 3 + d] = (A[d] as number) * STAYS;
        }
        for (let j = 0; j < OFF; j += 1) out[col + some + 6 + j] = j === k * 3 + c ? TURNED : 0;
      }
    }
  };

  /** Which way one of the three joints of a limb goes for a little more of one of its turns, in the model, by the radian and with its limits in it. */
  private wayOf(off: Float64Array, k: number, c: number, out: vec3): void {
    const { limb } = LAID as Required<Trying>;
    const joint = k === 0 ? limb.root : k === 1 ? limb.mid : limb.tip;
    this.turnedBy(off, k, NOW);
    quat.conjugate(NOW, NOW);
    const was = off[k * 3 + c] as number;
    off[k * 3 + c] = was + LITTLE;
    this.turnedBy(off, k, NEXT);
    off[k * 3 + c] = was;
    quat.multiply(NEXT, NOW, NEXT);
    const by = (2 / LITTLE) * (NEXT[3] < 0 ? -1 : 1);
    vec3.set(out, NEXT[0] * by, NEXT[1] * by, NEXT[2] * by);
    rotated(out, this.skeleton.world, joint * 16);
  }

  /** What a little of each turn of an arm does to all that `wrongHeld` told of it last. */
  private readonly doesHeld = (off: Float64Array, out: Float64Array): void => {
    const { limb } = LAID as Required<Trying>;
    quat.conjugate(BACK, HELD_TURN);
    for (let k = 0; k < 3; k += 1) {
      this.whereIs(k === 0 ? limb.root : k === 1 ? limb.mid : limb.tip, C);
      this.whereIs(limb.tip, TARGET);
      vec3.subtract(TARGET, TARGET, C);
      this.whereIs(limb.mid, POLE);
      vec3.subtract(POLE, POLE, C);
      for (let c = 0; c < 3; c += 1) {
        const col = (k * 3 + c) * WRONGS;
        this.wayOf(off, k, c, B);
        vec3.cross(A, B, TARGET);
        for (let d = 0; d < 3; d += 1) out[col + d] = (A[d] as number) * 20;
        vec3.cross(A, B, POLE);
        for (let d = 0; d < 3; d += 1) out[col + 3 + d] = k === 0 ? (A[d] as number) * 4 : 0;
        vec3.transformQuat(A, B, BACK);
        for (let d = 0; d < 3; d += 1) out[col + 6 + d] = (A[d] as number) * 2;
      }
    }
  };

  /** Take a hand off what it lay on that is not said to rest any more: so much of how it lay is left over how it is animated. */
  private leave(limb: Limb, pose: Pose, much: number): void {
    keep(limb, pose);
    if (limb.isFolded) {
      write(limb, pose, limb.last);
      blend(limb, pose, much);
      this.carriesCollar(limb, pose, much);
      this.skeleton.applyPose(pose);
      return;
    }
    LAID.limb = limb;
    LAID.pose = pose;
    this.placeAt(limb.laying.shown);
    for (const finger of limb.fingers) this.fold(finger, Math.max(0, finger.closed), pose);
    blend(limb, pose, much);
    this.skeleton.applyPose(pose, limb.root);
  }

  /**
   * What a hand holds its place on: the part it lies on, as what takes a place into how that is at rest. **The trunk where that part is their own other
   * arm**, since of two arms that are crossed each would be carried off by the other.
   */
  private riding(rest: Laid, ground: Ground): mat4 {
    if (rest.of !== undefined)
      return ground.into[Math.max(0, rest.whose?.joints.indexOf(rest.rider) ?? 0)] as mat4;
    let joint = rest.rider;
    for (const limb of this.limbs.values())
      for (let up = joint; up >= 0; up = this.skeleton.joints[up]?.parent ?? -1)
        if (up === limb.root) joint = limb.beside;
    const { palette } = this.skeleton;
    for (let i = 0; i < 16; i += 1) RIDER[i] = palette[joint * 16 + i] ?? 0;
    return mat4.invert(RIDER, RIDER) ?? RIDER;
  }

  /** Where the hand lies on what it lies on, and where its elbow is from there: told by the part it is on, `rider`, as that is at rest. */
  private remember(limb: Limb, rider: mat4): void {
    this.placeAt(limb.laying.at);
    /* As far as its joints went, and not as far as they were asked to: past the end of a joint more of it does nothing, until it is told from there. */
    this.readOff(limb.laying.at);
    this.stands(limb, rider);
  }
  private stands(limb: Limb, rider: mat4): void {
    this.whereIs(limb.tip, A);
    vec3.transformMat4(limb.lies, A, rider);
    this.whereIs(limb.mid, A);
    vec3.transformMat4(limb.elbow, A, rider);
    quat.multiply(limb.turned, placedTurn(BY, rider), turnIn(this.skeleton, limb.tip, NOW));
  }

  /**
   * The hand where it lies, though its arm is animated somewhere else by now: it is on the hip that it holds and not on the way of an arm. Whether that
   * is still right is asked after.
   */
  private carried(limb: Limb, laying: Laying, rider: mat4, times = CARRIES): void {
    if (mat4.invert(MINE, rider) === null) return;
    vec3.transformMat4(HELD_AT, limb.lies, MINE);
    vec3.transformMat4(HELD_BEND, limb.elbow, MINE);
    quat.multiply(HELD_TURN, placedTurn(BY, MINE), limb.turned);
    quat.normalize(HELD_TURN, HELD_TURN);
    /*
     * On from how the arm was, by little steps, and not worked out anew: an arm that is out straight has no bend to say how it is rolled, and may come
     * back rolled half round with its hand turned back by as much. That is the same arm to look at, and nothing that can be gone to smoothly.
     */
    forget(CARRIED);
    CARRIED.at.set(laying.at);
    CARRIED.wrong = Infinity;
    again(CARRIED, this.wrongHeld);
    for (let k = 0; k < times && CARRIED.wrong > HOLDS; k += 1)
      if (!better(CARRIED, this.wrongHeld, undefined, this.doesHeld)) break;
    if (laying === limb.laying) {
      this.placeAt(CARRIED.at, false);
      this.readOff(CARRIED.at);
    }
    movedTo(laying, CARRIED.at);
  }

  /** How far an arm that is so far off how it is animated has its hand from where it is held, how that is turned, and for less its elbow. */
  private readonly wrongHeld = (off: Float64Array, out: Float64Array): number => {
    const { limb } = LAID as Required<Trying>;
    this.placeAt(off, false);
    this.whereIs(limb.tip, A);
    this.whereIs(limb.mid, B);
    for (let c = 0; c < 3; c += 1) {
      out[c] = ((A[c] as number) - (HELD_AT[c] as number)) * 20;
      out[3 + c] = ((B[c] as number) - (HELD_BEND[c] as number)) * 4;
    }
    turnIn(this.skeleton, limb.tip, NOW);
    quat.conjugate(BY, HELD_TURN);
    quat.multiply(BY, BY, NOW);
    const side = BY[3] < 0 ? -4 : 4;
    for (let c = 0; c < 3; c += 1) out[6 + c] = (BY[c] as number) * side;
    return 9;
  };

  /**
   * Look elsewhere as well, for so many steps: from one place of what it is to lie on after another, each bettered for a while, and taken where that
   * comes to be better than where it lies. In a frame it is a few steps of that, while the hand is still on its way.
   */
  private look(limb: Limb, steps: number): void {
    const { laying, other } = limb;
    for (let k = 0; k < steps && limb.looked < LOOKS_AT * STEPS; k += 1) {
      if (limb.looked % STEPS === 0) {
        forget(other);
        other.wrong = Infinity;
        if (this.startAt(LANDS, limb.looked / STEPS)) offer(other, LANDS, this.wrongAt);
        limb.stuck = 0;
      } else if (limb.stuck < 2) limb.stuck = better(other, this.wrongAt) ? 0 : limb.stuck + 1;
      limb.looked += 1;
      if (limb.looked % STEPS === 0) offer(laying, other.at, this.wrongAt);
    }
  }

  /** Places that are likely better than where it lies: its palm to what is under it and down on that, so many times over. */
  private proposed(laying: Laying, landings: number): void {
    LANDS.set(laying.at);
    this.wrongAt(LANDS, SPARE);
    for (let round = 0; round < landings; round += 1) {
      this.landing(LANDS);
      offer(laying, LANDS, this.wrongAt);
    }
  }

  /** Turn the arm that is being laid so far off how it was animated, its shoulder, its elbow and its wrist, each as far as it goes. */
  private placeAt(off: Float64Array, isOpen = true): void {
    const { limb, pose } = LAID as Required<Trying>;
    unkeep(limb, pose);
    /* Its fingers open, which is what they close from: judged as they lie, they close, the hand gives way to them, and they close again. */
    if (isOpen) for (const finger of limb.fingers) this.fold(finger, 0, pose);
    for (let k = 0; k < 3; k += 1) {
      const joint = k === 0 ? limb.root : k === 1 ? limb.mid : limb.tip;
      this.turnedBy(off, k, NEXT);
      for (let c = 0; c < 4; c += 1) pose.rotation[joint * 4 + c] = NEXT[c] as number;
    }
    this.skeleton.applyPose(pose, limb.root);
  }

  /** One of the three joints of the limb that is being laid, turned so far off how it was animated and as far as it goes. */
  private turnedBy(off: Float64Array, k: number, out: quat): void {
    const { limb } = LAID as Required<Trying>;
    const joint = k === 0 ? limb.root : k === 1 ? limb.mid : limb.tip;
    const x = off[k * 3] as number;
    const y = off[k * 3 + 1] as number;
    const z = off[k * 3 + 2] as number;
    const angle = Math.sqrt(x * x + y * y + z * z);
    const s = angle > 1e-9 ? Math.sin(angle / 2) / angle : 0.5;
    quat.set(BY, x * s, y * s, z * s, Math.cos(angle / 2));
    /* The first three of a limb's joints are these, as `limbOf` lists them. */
    for (let c = 0; c < 4; c += 1) TURN[c] = KEPT[k * 4 + c] as number;
    quat.multiply(out, TURN, BY);
    quat.normalize(out, out);
    if (this.limits === undefined) return;
    for (let c = 0; c < 4; c += 1) ONE[c] = out[c] as number;
    this.limits.hold(joint, ONE, 0);
    for (let c = 0; c < 4; c += 1) out[c] = ONE[c] as number;
  }

  /** How far off how it was animated an arm is as it is in the pose now: what `placeAt` takes, read back. */
  private readOff(off: Float64Array): void {
    const { limb, pose } = LAID as Required<Trying>;
    for (let k = 0; k < 3; k += 1) {
      const joint = k === 0 ? limb.root : k === 1 ? limb.mid : limb.tip;
      const o = joint * 4;
      const r = pose.rotation;
      /* The first three of a limb's joints are these, as `limbOf` lists them. */
      quat.set(
        BY,
        -(KEPT[k * 4] as number),
        -(KEPT[k * 4 + 1] as number),
        -(KEPT[k * 4 + 2] as number),
        KEPT[k * 4 + 3] as number,
      );
      quat.set(NEXT, r[o] as number, r[o + 1] as number, r[o + 2] as number, r[o + 3] as number);
      quat.multiply(BY, BY, NEXT);
      quat.normalize(BY, BY);
      if (BY[3] < 0) quat.scale(BY, BY, -1);
      const sin = Math.sqrt(Math.max(0, 1 - BY[3] * BY[3]));
      const by = sin > 1e-9 ? (2 * Math.atan2(sin, BY[3])) / sin : 2;
      for (let c = 0; c < 3; c += 1) off[k * 3 + c] = (BY[c] as number) * by;
    }
  }

  /**
   * What is wrong with a hand that lies so far off how it was animated, each thing of its own into `out`: every place of its palm that is in the air or
   * in them, every place of the arm that is deeper in them than anybody sees, where its fingers point and were said to, and, for less, how far all
   * of that is from how it was animated. What `landing` goes by is left in `FARS` and `OUTS`. Made once, since it is handed
   * on in every frame.
   */
  private readonly wrongAt = (off: Float64Array, out: Float64Array): number => {
    const { limb, rest, palm, ground } = LAID as Required<Trying>;
    this.placeAt(off);
    const { skeleton, gives, press } = this;
    this.measure(palm, ground, rest.parts, limb);
    let n = 0;
    const each = Math.sqrt(1 / palm.count);
    for (let i = 0; i < palm.count; i += 1) {
      const far = (FARS[i] as number) + press;
      /* Whoever is far off counts for hardly more than one that is a little: much of a palm lies on a round hip, and the rest of it does not. */
      const by = far > 0 ? far / HALF : Math.min(0, far + SINKS) / DENT;
      out[n] = Math.sqrt(Math.log(1 + by * by)) * each;
      n += 1;
    }
    const parts = this.nearArm(limb);
    for (let i = 0; i < limb.asks.count; i += 1) {
      this.put(limb.asks, i, PLACE);
      const deep = ask(this.ground, parts, PLACE, ASKED) ? -(ASKED[FAR] as number) - gives : 0;
      out[n] = Math.max(0, deep - UNSEEN) * DEEP;
      n += 1;
    }
    if (rest.fingers !== undefined) {
      vec3.transformQuat(A, limb.points, turnIn(skeleton, limb.tip, NOW));
      for (let c = 0; c < 3; c += 1) out[n + c] = ((A[c] as number) - (GO[c] as number)) * POINTS;
      n += 3;
    }
    /* From the place on them that is nearest to where its palm was animated: a hand in the air has to come down, and not to go along them as well. */
    this.whereIs(limb.tip, A);
    vec3.add(A, A, vec3.transformQuat(B, limb.middle, turnIn(skeleton, limb.tip, NOW)));
    for (let c = 0; c < 3; c += 1)
      out[n + c] = ((A[c] as number) - (NEAREST[c] as number)) * NEARBY;
    n += 3;
    for (let k = 0; k < OFF; k += 1) out[n + k] = (off[k] as number) * AS_WAS;
    return n + OFF;
  };

  /** How far each place of a palm is from what is under it, and which way out that is. Whether the grid told of any of them, or only the skin did. */
  private measure(palm: Points, ground: Ground, all: Uint8Array, limb: Limb): boolean {
    let isAny = false;
    const parts = this.nearHand(palm, ground, all);
    for (let i = 0; i < palm.count; i += 1) {
      this.put(palm, i, PLACE);
      const isNear = ask(ground, parts, PLACE, ASKED);
      FARS[i] = isNear ? (ASKED[FAR] as number) : BEYOND;
      for (let c = 0; c < 3; c += 1) OUTS[i * 3 + c] = isNear ? (ASKED[c] as number) : 0;
      isAny = isAny || isNear;
    }
    if (isAny) return true;
    /* All of it farther off than the grid tells of: by the middle of it, from the nearest place on them. */
    this.whereIs(limb.tip, PLACE);
    vec3.add(
      PLACE,
      PLACE,
      vec3.transformQuat(A, limb.middle, turnIn(this.skeleton, limb.tip, NOW)),
    );
    fromSkin(ground, all, PLACE, ASKED);
    for (let i = 0; i < palm.count; i += 1) {
      FARS[i] = ASKED[FAR] as number;
      for (let c = 0; c < 3; c += 1) OUTS[i * 3 + c] = ASKED[c] as number;
    }
    return false;
  }

  /** From how the hand was tried last: its palm turned to what is under it, round until its fingers point as they were said to, and down on it. */
  private landing(off: Float64Array): void {
    const { limb, rest, palm } = LAID as Required<Trying>;
    let near = Infinity;
    for (let i = 0; i < palm.count; i += 1) near = Math.min(near, FARS[i] as number);
    const turn = turnIn(this.skeleton, limb.tip, NOW);
    vec3.transformQuat(LOOKS, limb.looks, turn);
    vec3.set(UP, 0, 0, 0);
    for (let i = 0; i < palm.count; i += 1) {
      const w = Math.exp((near - (FARS[i] ?? 0)) / 0.015);
      for (let c = 0; c < 3; c += 1) UP[c] = (UP[c] ?? 0) + w * (OUTS[i * 3 + c] ?? 0);
    }
    /*
     * From deep inside of them the nearest way out may be another side of them than the one it is meant for, and its own back says which that is:
     * unless its palm looks the other way altogether, and then it says nothing.
     */
    if (near < -TOO_DEEP && vec3.dot(UP, LOOKS) < 0.2 * vec3.length(UP)) vec3.negate(UP, LOOKS);
    if (vec3.length(UP) < 1e-9) return;
    vec3.normalize(UP, UP);
    vec3.negate(DOWN, UP);
    quat.rotationTo(BY, LOOKS, DOWN);
    quat.multiply(NEXT, BY, turn);
    if (rest.fingers !== undefined) {
      vec3.transformQuat(A, limb.points, NEXT);
      flatten(A, UP);
      vec3.copy(C, GO);
      if (flatten(C, UP)) {
        vec3.cross(B, A, C);
        quat.setAxisAngle(BY, UP, Math.atan2(vec3.dot(B, UP), vec3.dot(A, C)));
        quat.multiply(NEXT, BY, NEXT);
      }
    }
    /* Its palm goes down from where it is. */
    this.whereIs(limb.tip, TARGET);
    vec3.add(TARGET, TARGET, vec3.transformQuat(B, limb.middle, turn));
    vec3.scaleAndAdd(TARGET, TARGET, UP, -down(palm.count, this.press, this.gives));
    vec3.subtract(TARGET, TARGET, vec3.transformQuat(B, limb.middle, NEXT));
    this.reach(off);
  }

  /** The arm that is being laid, with its hand at `TARGET` and turned as `NEXT` is, as near to that as it goes: what `placeAt` takes for it. */
  private reach(off: Float64Array): void {
    const { limb, pose } = LAID as Required<Trying>;
    unkeep(limb, pose);
    quat.normalize(NOW, NEXT);
    quat.copy(WAS, NOW);
    this.solve(limb, pose, WAS);
    this.readOff(off);
  }

  /**
   * The palm laid flat on one place of the outside of what it is to lie on, as `which` picks it among those that are not far from where it was
   * animated. What is best near one of them is seldom best near another, so a few are looked at.
   */
  private startAt(off: Float64Array, which: number): boolean {
    const { limb, rest, ground } = LAID as Required<Trying>;
    const { skin, skinPart } = ground.solid;
    const many = skinPart.length;
    vec3.set(C, 0, 0, 0);
    let best = Infinity;
    let taken = -1;
    /* A dozen places by a stride that comes to all of them, and of those the nearest: near is likely, and never always the same one. */
    for (let i = 0, k = 0; i < many && k < PICKS; i += 1) {
      const p = (which * 7919 + i * 104729) % many;
      const part = skinPart[p] as number;
      if (rest.parts[part] !== 1) continue;
      k += 1;
      const o = p * 6;
      const m = ground.into[part] as mat4;
      mat4.invert(MINE, m);
      vec3.set(A, skin[o] as number, skin[o + 1] as number, skin[o + 2] as number);
      vec3.transformMat4(A, A, MINE);
      const d = vec3.squaredDistance(A, FROM);
      if (d >= best) continue;
      best = d;
      taken = p;
      vec3.copy(DOWN, A);
      vec3.set(UP, skin[o + 3] as number, skin[o + 4] as number, skin[o + 5] as number);
      rotated(UP, MINE, 0);
    }
    if (taken < 0) return false;
    vec3.normalize(UP, UP);
    vec3.copy(C, DOWN);
    this.placeAt(ZERO);
    const turn = turnIn(this.skeleton, limb.tip, NOW);
    vec3.transformQuat(LOOKS, limb.looks, turn);
    vec3.negate(DOWN, UP);
    onto(BY, LOOKS, DOWN);
    quat.multiply(NEXT, BY, turn);
    if (rest.fingers !== undefined) {
      vec3.transformQuat(A, limb.points, NEXT);
      flatten(A, UP);
      vec3.copy(LOCAL, GO);
      if (flatten(LOCAL, UP)) {
        vec3.cross(B, A, LOCAL);
        quat.setAxisAngle(BY, UP, Math.atan2(vec3.dot(B, UP), vec3.dot(A, LOCAL)));
        quat.multiply(NEXT, BY, NEXT);
      }
    }
    vec3.subtract(TARGET, C, vec3.transformQuat(B, limb.middle, NEXT));
    this.reach(off);
    return true;
  }

  /** Which way the fingers were said to point, in the model: told as what they lie on is at rest, and turned with it. */
  private pointing(rest: Laid, fingers: ArrayLike<number>, out: vec3): void {
    const { palette } = rest.of?.touch.skeleton ?? this.skeleton;
    vec3.set(out, fingers[0] ?? 0, fingers[1] ?? 0, fingers[2] ?? 0);
    rotated(out, palette, rest.rider * 16);
    if (rest.of !== undefined) {
      rotated(out, rest.of.model, 0);
      for (let i = 0; i < 16; i += 1) MINE[i] = rest.of.mine[i] ?? 0;
      if (mat4.invert(MINE, MINE) !== null) rotated(out, MINE, 0);
    }
    vec3.normalize(out, out);
  }

  /** How many fingers a limb was told to have. */
  fingersOf(name: Name): number {
    return this.named(name).fingers.length;
  }

  /**
   * How far each finger of a hand is closed for it to lie on somebody, each by itself, into `out`: 1 is a fist, 0 is flat, and less
   * than that is bent back from the hand a little, as a finger is that something hard is under. One that meets nobody hangs. The hand is where
   * `pose` has it, and both skeletons as they are posed. `parts` are those of them it may lie on.
   *
   * **Judged a bone at a time**: where a palm lies a finger touches with its root whatever it does, and one that was closed until it touched stood off in the air.
   */
  fingersOn(name: Name, another: Another, pose: Pose, out: Float64Array, parts: Uint8Array): void {
    const { skeleton } = this;
    const limb = this.named(name);
    const ground = this.under(another);
    limb.fingers.forEach((finger, i) => {
      const costs = (closed: number): number => {
        this.fold(finger, closed, pose);
        skeleton.applyPose(pose, limb.tip);
        /* As many as there are bones of it that are off them or in them, and in them is worse. */
        return (
          this.lies(finger.points, ground, parts) +
          (closed < HANGS ? 0.012 : 0.004) * Math.abs(closed - HANGS)
        );
      };
      const step = (1 + BENT_BACK) / FOLDS;
      let [best, least] = [HANGS, costs(HANGS)];
      for (let k = 0; k <= FOLDS; k += 1) {
        const is = costs(-BENT_BACK + step * k);
        if (is < least) [best, least] = [-BENT_BACK + step * k, is];
      }
      for (const by of [step / 2, step / 4, step / 8])
        for (const closed of [best - by, best + by]) {
          if (closed < -BENT_BACK || closed > 1) continue;
          const is = costs(closed);
          if (is < least) [best, least] = [closed, is];
        }
      out[i] = best;
    });
    this.together(limb, out);
    this.foldFingers(name, out, pose);
  }

  /** No finger by itself up or shut where the others are not: what is under one alone, the corner of a bag, had it stand up through that. A thumb goes its own way. */
  private together(limb: Limb, closed: Float64Array): void {
    const { fingers, points } = limb;
    if (fingers.length < 4) return;
    const along = fingers.map(({ joints: [first, next] }) => {
      if (first === undefined || next === undefined) return 1;
      vec3.subtract(C, boundAt(this.skeleton, next), boundAt(this.skeleton, first));
      return vec3.dot(vec3.normalize(C, C), points);
    });
    const thumb = along.indexOf(Math.min(...along));
    const others = fingers.map((_, i) => i).filter((i) => i !== thumb);
    const sorted = others.map((i) => closed[i] as number).sort((a, b) => a - b);
    const middle =
      ((sorted[(sorted.length - 1) >> 1] as number) + (sorted[sorted.length >> 1] as number)) / 2;
    for (const i of others)
      closed[i] = Math.max(middle - ALONE, Math.min(middle + ALONE, closed[i] as number));
  }

  /** How far the bones of a finger are from lying on somebody, all of them together and in metres: each by its nearest place, and three times that where it is in them. */
  private lies(points: Points, ground: Ground, all: Uint8Array): number {
    const parts = this.nearHand(points, ground, all);
    let sum = 0;
    let least = OFF_THEM;
    for (let i = 0; i < points.count; i += 1) {
      this.put(points, i, PLACE);
      if (ask(ground, parts, PLACE, ASKED)) least = Math.min(least, ASKED[FAR] as number);
      if (i + 1 < points.count && points.joints[i + 1] === points.joints[i]) continue;
      sum += least < -LIES ? 3 * (-LIES - least) : Math.max(0, least);
      least = OFF_THEM;
    }
    return sum;
  }

  /** The fingers of a hand closed so far, as `fingersOn` says it. */
  foldFingers(name: Name, closed: ArrayLike<number>, pose: Pose): void {
    const limb = this.named(name);
    limb.fingers.forEach((finger, i) => this.fold(finger, closed[i] ?? 0, pose));
    this.skeleton.applyPose(pose);
    this.sideBySide(limb, pose);
  }

  /** The joints of all fingers of a limb. */
  fingerJoints(name: Name): readonly number[] {
    return this.named(name).fingers.flatMap(({ joints }) => joints);
  }

  /** A finger closed so far, from open at 0 to a fist at 1, and less than 0 where its first joint is bent back. */
  private fold(finger: Finger, told: number, pose: Pose): void {
    const { limits } = this;
    for (let k = 0; k < finger.joints.length; k += 1) {
      const joint = finger.joints[k] as number;
      const closed = k === 0 ? told : Math.max(0, told);
      if (limits === undefined || !limits.has(joint)) {
        quat.setAxisAngle(BY, finger.lines[k] as vec3, closed * CLOSES);
        quat.multiply(BY, finger.rests[k] as quat, BY);
        for (let c = 0; c < 4; c += 1) pose.rotation[joint * 4 + c] = BY[c] ?? 0;
        continue;
      }
      const [from, to] = [limits.foldsFrom(joint), limits.foldsTo(joint)];
      /* Open is flat, or as near to it as it goes, and a fist is not quite all the way. */
      const [open, shut] =
        Math.abs(to) > Math.abs(from) ? [Math.max(0, from), to] : [Math.min(0, to), from];
      limits.fold(joint, open + (shut - open) * closed * 0.9, pose.rotation, joint * 4);
    }
  }

  /** The fingers of a hand that has nothing in it: hardly closed, and side by side, where they were built spread. */
  private gathered(limb: Limb, pose: Pose): void {
    const { skeleton } = this;
    for (const finger of limb.fingers) this.fold(finger, EASY, pose);
    /* All of them: the pose may be one that is tried and not the one that is shown. */
    skeleton.applyPose(pose);
    this.sideBySide(limb, pose);
  }

  /** The fingers of a hand together as they are folded, where they were built spread. The skeleton is as the pose is. */
  private sideBySide(limb: Limb, pose: Pose): void {
    const { skeleton } = this;
    const turn = turnIn(skeleton, limb.tip, NOW);
    vec3.transformQuat(LOOKS, limb.looks, turn);
    vec3.transformQuat(GO, limb.points, turn);
    if (!flatten(GO, LOOKS)) return;
    for (const { joints } of limb.fingers) {
      const [first, next] = joints;
      if (first === undefined || next === undefined) continue;
      this.whereIs(first, A);
      this.whereIs(next, B);
      vec3.subtract(C, B, A);
      /* A thumb is not one of them. */
      if (!flatten(C, LOOKS) || vec3.dot(C, GO) < BESIDE) continue;
      const by = Math.atan2(vec3.dot(vec3.cross(A, C, GO), LOOKS), vec3.dot(C, GO));
      /* About the way the palm looks, told in the joint the finger hangs from. */
      quat.setAxisAngle(BY, limb.looks, by * GATHERS);
      const o = first * 4;
      const r = pose.rotation;
      quat.set(NEXT, r[o] ?? 0, r[o + 1] ?? 0, r[o + 2] ?? 0, r[o + 3] ?? 1);
      quat.multiply(NEXT, BY, NEXT);
      for (let c = 0; c < 4; c += 1) r[o + c] = NEXT[c] as number;
    }
    skeleton.applyPose(pose, limb.tip);
  }

  /** Close every finger as far as it goes before it touches, each by itself. */
  private close(limb: Limb, rest: Laid, ground: Ground, pose: Pose, dtSec: number): void {
    const { skeleton } = this;
    for (const finger of limb.fingers) {
      const folded = (closed: number): number => {
        this.fold(finger, closed, pose);
        skeleton.applyPose(pose, limb.tip);
        if (rest.of === undefined) this.refresh();
        return this.nearestOf(finger.points, ground, rest.parts);
      };
      /* From open: the first of so many that touches, or the one that comes nearest, and between it and the last by halves. */
      let [best, nearest] = [0, Infinity];
      for (let step = 0; step <= 8; step += 1) {
        const far = folded(step / 8);
        if (far < nearest - 1e-5) [best, nearest] = [step / 8, far];
        if (far >= 0.001) continue;
        let [open, shut] = [Math.max(0, (step - 1) / 8), step / 8];
        for (let half = 0; half < 4 && step > 0; half += 1) {
          const middle = (open + shut) / 2;
          if (folded(middle) < 0.001) shut = middle;
          else open = middle;
        }
        best = shut;
        break;
      }
      /* What is under a hand changes from one frame to the next, and a finger that jumps from open to shut for it is a twitch too. */
      const to = finger.closed < 0 ? best : best + (finger.closed - best) * Math.exp(-dtSec / 0.06);
      finger.closed = to;
      folded(to);
    }
  }

  /** Where a limb's bend is, far enough out to be a pole, or where it was said to be where it is straight. */
  private bends(limb: Limb, out: vec3): void {
    if (readTwoBone(this.skeleton, limb.root, limb.mid, limb.tip, A, out)) return;
    for (let c = 0; c < 3; c += 1) out[c] = (out[c] ?? 0) + (limb.pole[c] ?? 0);
  }

  private whereIs(joint: number, out: vec3): void {
    const { world } = this.skeleton;
    vec3.set(
      out,
      world[joint * 16 + 12] ?? 0,
      world[joint * 16 + 13] ?? 0,
      world[joint * 16 + 14] ?? 0,
    );
  }

  private limbOf(name: string, told: TouchLimb): Limb {
    const { skeleton, solid } = this;
    const { joints } = skeleton;
    const [root, mid, tip] = [told.root, told.mid, told.tip].map((ref) => jointOf(joints, ref)) as [
      number,
      number,
      number,
    ];
    const own = told.own === undefined ? root : jointOf(joints, told.own);
    const hangs = (joint: number, from: number): boolean => {
      for (let up = joint; up >= 0; up = joints[up]?.parent ?? -1) if (up === from) return true;
      return false;
    };
    const below = (from: number): Set<number> =>
      new Set(joints.flatMap((_, j) => (hangs(j, from) ? [j] : [])));
    const hand = pointsOf(solid, below(tip), 80);
    const arm = pointsOf(solid, new Set([...below(mid)].filter((j) => !hangs(j, tip))), 60);
    const place = boundAt(skeleton, tip);
    const looks = vec3.fromValues(told.palm?.[0] ?? 0, told.palm?.[1] ?? 0, told.palm?.[2] ?? 0);
    const palm = told.palm === undefined ? null : palmOf(solid, tip, looks);
    const middle = vec3.create();
    if (palm !== null) {
      if (palm.count === 0)
        throw new Error(`BodyTouch: nothing of ${name} looks the way its palm is said to`);
      for (let i = 0; i < palm.at.length; i += 1)
        middle[i % 3] = (middle[i % 3] ?? 0) + (palm.at[i] ?? 0) / palm.count;
      vec3.subtract(middle, middle, place);
    }
    const atRest = bindPose(joints, skeleton.inverseBind).rotation;
    const fingers = (told.fingers ?? []).map((finger): Finger => {
      const all = finger.map((ref) => jointOf(joints, ref));
      const first = boundAt(skeleton, all[0] ?? tip);
      const end = boundAt(skeleton, all[all.length - 1] ?? tip);
      /* Along itself, or out from the hand for one that is all of a hand's fingers in one. */
      const along = vec3.subtract(vec3.create(), end, all.length > 1 ? first : place);
      const line = vec3.cross(vec3.create(), along, looks);
      if (vec3.length(line) > 1e-6) vec3.normalize(line, line);
      else vec3.set(line, 1, 0, 0);
      return {
        joints: all,
        rests: all.map((j) =>
          quat.fromValues(
            atRest[j * 4] ?? 0,
            atRest[j * 4 + 1] ?? 0,
            atRest[j * 4 + 2] ?? 0,
            atRest[j * 4 + 3] ?? 1,
          ),
        ),
        lines: all.map((j) =>
          vec3.transformQuat(
            vec3.create(),
            line,
            quat.invert(quat.create(), boundTurn(skeleton, j)),
          ),
        ),
        points: pointsOf(solid, new Set(all.flatMap((j) => [...below(j)])), 40),
        closed: -1,
      };
    });
    /* From the hand to the middle of where its fingers begin, or of all that hangs from it. */
    const points = vec3.create();
    const ends =
      fingers.length > 0
        ? fingers.map(({ joints: [first] }) => first ?? tip)
        : [...below(tip)].filter((j) => joints[j]?.parent === tip);
    for (const j of ends)
      vec3.scaleAndAdd(
        points,
        points,
        vec3.subtract(A, boundAt(skeleton, j), place),
        1 / ends.length,
      );
    if (vec3.length(points) < 1e-6) vec3.copy(points, middle);
    vec3.normalize(points, points);
    const inBind = quat.invert(quat.create(), boundTurn(skeleton, tip));
    for (const v of [middle, looks, points]) vec3.transformQuat(v, v, inBind);
    const asks = joined(arm, hand);
    const beside = own === root ? Math.max(0, joints[root]?.parent ?? 0) : own;
    const moved = [...new Set([root, mid, tip, ...fingers.flatMap((finger) => finger.joints)])];
    return {
      name,
      root,
      mid,
      tip,
      beside,
      aside: asideOf(skeleton, beside, root),
      joints: moved,
      pole: told.pole,
      asks,
      long: farthest(asks, vec3.lerp(vec3.create(), boundAt(skeleton, mid), place, 0.7)),
      palm,
      middle,
      looks,
      points,
      fingers,
      asked: Uint8Array.from(solid.joints, (joint) => (hangs(joint, own) ? 0 : 1)),
      upper: Uint8Array.from(solid.joints, (joint) =>
        hangs(joint, root) && !hangs(joint, mid) ? 1 : 0,
      ),
      crossed: null,
      isTop: false,
      said: 0,
      folded: { top: null, below: null },
      collar: own === root ? -1 : own,
      collarFolded: new Float32Array(4),
      isFoldable: true,
      begun: new Float32Array(moved.length * 4),
      folds: 1,
      isFolded: false,
      moved: vec3.create(),
      bent: vec3.create(),
      movedRate: vec3.create(),
      bentRate: vec3.create(),
      out: createWayOut(),
      rest: null,
      goes: 0,
      isLeaving: false,
      laying: createLaying(),
      other: createLaying(),
      fending: createLaying(),
      stops: { whose: null, by: undefined, parts: ANY },
      looked: 0,
      stuck: 0,
      lies: vec3.create(),
      elbow: vec3.create(),
      turned: quat.create(),
      isEnd: Uint8Array.from({ length: asks.count }, (_, i) =>
        hangs(asks.joints[i] ?? 0, tip) ? 1 : 0,
      ),
      raw: new Float32Array(moved.length * 4),
      last: new Float32Array(moved.length * 4),
      laid: {
        on: [],
        whose: null,
        parts: new Uint8Array(0),
        rider: 0,
        of: undefined,
        fingers: undefined,
        weight: 1,
      },
    };
  }
}

/** From how deep the nearest way out says nothing any more, in metres: a hand that is laid down comes out by its own back, and an arm on its own side. */
const TOO_DEEP = 0.04;
/** How far one place of a hand is from any other of it at most, in metres. */
const HAND = 0.25;
/** How wrong two that are crossed are where they cannot be: see `crossed`. */
const NO_WAY = 30;
/** How far a finger is bent back at the most by what is under it, of all it closes; how far one is closed that meets nobody; and in so many steps it is looked for. */
const [BENT_BACK, HANGS, FOLDS] = [0.3, 0.22, 10];
/** So deep in them a bone of a finger lies on them, and farther off than this it is not told how far, in metres. */
const [LIES, OFF_THEM] = [0.003, 0.05];
/** How far a finger is open or shut beyond the middle of the others, of all it closes. */
const ALONE = 0.22;
/** How far closed the fingers of a hand are that has nothing in it. */
const EASY = 0.18;
/** And how much of the way they are brought together, of those that point as the hand does by this cosine. */
const GATHERS = 0.8;
const BESIDE = 0.8;
/** How far each joint of a finger closes that no limit says it of, in radians. */
const CLOSES = 1.35;
/** How often a palm is turned to what is under it and put down on that, at first. */
const LANDINGS = 4;
/**
 * What is wrong with a hand that rests, each so that 1 is much: a place of its palm so far off them and so far in them, in metres, and how much deeper
 * than it is pressed it may be; a place of the arm for every metre that it is in them, past what nobody sees; its fingers pointing square to where they
 * were said to; and, so that it comes to lie near where it was animated, every metre along them from the place that is nearest to that, and every radian
 * its joints are.
 */
const HALF = 0.01;
const DENT = 0.005;
const SINKS = 0.002;
const UNSEEN = 0.002;
const DEEP = 60;
const POINTS = 0.8;
const NEARBY = 12;
const AS_WAS = 0.25;
/** And with a limb that is kept off somebody: every metre it is from where it is animated, and every radian. */
const AWAY = 3;
const TURNED = 0.12;
/** So many other places, each bettered so many times, and so many of those steps in a frame. */
const LOOKS_AT = 8;
const STEPS = 8;
const A_FRAME = 4;
/** Out of so many places the nearest is the one to begin from. */
const PICKS = 5;
/** What is being laid now, for `wrongAt`, which is asked of it over and over. */
interface Trying {
  limb?: Limb;
  rest?: Laid;
  palm?: Points;
  ground?: Ground;
  pose?: Pose;
  /** How many of its places are asked of: see `nearly`. */
  some: number;
}
const LAID: Trying = { some: 0 };

const SPARE = new Float64Array(WRONGS);
const LANDS = new Float64Array(OFF);
const ZERO = new Float64Array(OFF);
const ANY = new Uint8Array(256).fill(1);
/** How often a limb that is kept off somebody is looked for in a frame. */
const FENDS = 2;
/** One in so many of a limb's places is asked of where it is kept off somebody: they are a centimetre and a half apart, and a blow is a moment. */
const EVERY = 2;
/** How far a joint of it goes in one of those at the most, in radians, and at how many places the way it goes by itself is looked at. */
const SMALL = 0.16;
const WAYS = 6;
const AS_IT_IS = mat4.create();
const STOOD = vec3.create();
/** Where a hand is held, its elbow, and how it is turned; and an arm on its way to that. */
const HELD_AT = vec3.create();
const HELD_BEND = vec3.create();
const HELD_TURN = quat.create();
const BACK = quat.create();
const CARRIED = createLaying();
/** In so many steps at the most, and until it is this near: a twentieth of a millimetre. */
const CARRIES = 4;
const HOLDS = 1e-6;
const NEAREST = vec3.create();
/** How much of where it was in the frame before there is in where a limb goes that is kept off somebody, beside `AWAY`. */
const STAYS = 4;
/** What a frame leaves of how far off a limb is that is on its way back. */
const HOMEWARD = 0.72;
/** And how fast any joint of it is turned for that at most, in radians a second. */
const LETS_GO = 11;
const HELD_OFF = new Float64Array(OFF);
const SOME = new Uint16Array(256);
const ISNEAR = new Uint8Array(256);
/** A limb is drawn back by so much at a time, in metres, and so often at the most. */
const BACKS = 0.045;
const BACK_MOST = 10;
/** Of those, how deep each is, where, and which way out, as `wrongOff` found them last. */
const DEEPS = new Float64Array(256);
const AT = new Float64Array(256 * 3);
const WAYS_OUT = new Float64Array(256 * 3);
/** So much of a turn, in radians, tells which way a joint goes for it. */
const LITTLE = 1e-3;
const TURN = quat.create();
const ONE = new Float32Array(4);
/** So many places on a trunk are asked how deep they are in another. */
const TRUNK = 120;
const WAS_AT = new Float64Array(OFF);
const isMoved = (x: number, k: number): boolean => x !== WAS_AT[k];

const PLACE = vec3.create();
/** Where the elbow was animated. */
const ELBOW = vec3.create();
const LOCAL = vec3.create();
const FROM = vec3.create();
const TARGET = vec3.create();
const POLE = vec3.create();
/** And where the bend of a limb pointed before it was kept out of anything. */
const HAD = vec3.create();
const NEED = vec3.create();
const BEND = vec3.create();
const ALL_NEED = vec3.create();
const ALL_BEND = vec3.create();
const WAY = vec3.create();
const OUT = vec3.create();
const UP = vec3.create();
const DOWN = vec3.create();
const LOOKS = vec3.create();
const GO = vec3.create();
const [A, B, C] = [vec3.create(), vec3.create(), vec3.create()];
const WAS = quat.create();
const NOW = quat.create();
const NEXT = quat.create();
const BY = quat.create();
const THEIRS = mat4.create();
const RIDER = mat4.create();
const MINE = mat4.create();
/** What a clip says of one hand, handed on. `rest` keeps none of it but what is in it. */
const SAID: { -readonly [K in keyof Rest]: Rest[K] } = { on: [], fingers: undefined, weight: 1 };
const NONE: readonly never[] = [];
const FARS = new Float64Array(256);
const SORTED = new Float64Array(256);
const OUTS = new Float64Array(256 * 3);
const KEPT = new Float32Array(256);
/** An answer as `farInto` gives one: its way out in three numbers, then how far it is and whose. */
const ASKED = new Float64Array(5);
const PRESSED = { depth: 0, isBend: false };
const HOW: { limits?: JointLimits; tipTurn?: ArrayLike<number> } = {};

/** A direction along a surface, and whether there is any of it that is. */
function flatten(v: vec3, up: vec3): boolean {
  vec3.scaleAndAdd(v, v, up, -vec3.dot(v, up));
  if (vec3.length(v) < 0.05) return false;
  vec3.normalize(v, v);
  return true;
}

/** How far a push goes: none until a little before there is any to push out of, and all of it a little after. */
function eased(depth: number): number {
  if (depth <= -AHEAD) return 0;
  return depth >= AHEAD ? depth : (depth + AHEAD) ** 2 / (4 * AHEAD);
}

/**
 * Where a push that was so far, and changing so fast, is now that so much of it is needed: as much as is, or what it comes back to by itself
 * where that is still farther out that way. `now` and `rate` are left as they are to be asked again, `need` as what is to be done, and it says whether
 * that is more than was needed. It comes back as a spring does that never goes past, so that it neither starts nor stops at once.
 */
function letGo(now: vec3, rate: vec3, need: vec3, dtSec: number): boolean {
  if (!(dtSec > 0)) return false;
  const w = 2 / LET_GO;
  const x = w * dtSec;
  const e = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x);
  for (let c = 0; c < 3; c += 1) {
    const change = (now[c] ?? 0) - (need[c] ?? 0);
    const by = ((rate[c] ?? 0) + w * change) * dtSec;
    A[c] = (need[c] ?? 0) + (change + by) * e;
    B[c] = ((rate[c] ?? 0) - w * by) * e;
  }
  /*
   * It is as far out as is needed the way that it is needed, whatever it was. What it still has beside that is let go of like the rest: dropped where
   * the way out goes round somebody, it was a hand's breadth in one frame.
   */
  const long = vec3.length(need);
  const out = long > 1e-6 ? long - vec3.dot(A, need) / long : 0;
  const isShort = out > 0;
  if (isShort) vec3.scaleAndAdd(A, A, need, out / long);
  if (isShort) {
    vec3.scale(rate, vec3.subtract(rate, A, now), 1 / dtSec);
    /* One that came from nowhere, of a clip that was cut to, is not on its way anywhere. */
    if (vec3.length(rate) > 2) vec3.set(rate, 0, 0, 0);
  } else vec3.copy(rate, B);
  const isMore = vec3.distance(A, need) > 1e-4;
  if (isMore) vec3.copy(need, A);
  vec3.copy(now, need);
  return isMore;
}

/** How far off a limb is, brought from what it was no nearer to what it is to be than so far for any of its joints. */
function lets(was: Float64Array, to: Float64Array, most: number): void {
  let far = 0;
  for (let k = 0; k < OFF; k += 3)
    far = Math.max(
      far,
      Math.hypot(
        (to[k] as number) - (was[k] as number),
        (to[k + 1] as number) - (was[k + 1] as number),
        (to[k + 2] as number) - (was[k + 2] as number),
      ),
    );
  if (far <= most) return;
  for (let k = 0; k < OFF; k += 1)
    to[k] = (was[k] as number) + (((to[k] as number) - (was[k] as number)) * most) / far;
}
/** The way from one joint to another as they were built, told in the first: level, where they are not one over the other, since a shoulder is up from a chest too. */
function asideOf(skeleton: Skeleton, from: number, to: number): vec3 {
  const way = vec3.subtract(vec3.create(), boundAt(skeleton, to), boundAt(skeleton, from));
  const up = way[1];
  way[1] = 0;
  if (vec3.length(way) < Math.abs(up) * 0.3) way[1] = up;
  vec3.normalize(way, way);
  return vec3.transformQuat(way, way, quat.invert(quat.create(), boundTurn(skeleton, from)));
}

/**
 * How far a palm comes down, by how far each place of it is: so that as much of it as may touches at once, and none is in deeper than gives. On
 * a flat it is pressed in by a little, and on a round hip it is most of a hand and not the last corner of it.
 */
function down(count: number, press: number, gives: number): number {
  SORTED.set(FARS.subarray(0, count));
  SORTED.subarray(0, count).sort();
  const reach = TOUCHES * 0.85;
  let [best, from, to] = [-Infinity, 0, 0];
  for (let lo = 0, hi = 0; lo < count; lo += 1) {
    while (hi < count && (SORTED[hi] ?? 0) <= (SORTED[lo] ?? 0) + gives + reach) hi += 1;
    /* One that is left deeper than that costs what two that touch are worth. */
    const worth = hi - lo - 2 * lo;
    if (worth > best) [best, from, to] = [worth, lo, hi - 1];
  }
  const wish = (SORTED[(from + to) >> 1] ?? 0) + press;
  return Math.max((SORTED[to] ?? 0) - reach, Math.min((SORTED[from] ?? 0) + gives, wish));
}

/** Whether a limb is said to rest on the first bone of another of the same body. */
function liesOn({ rest }: Limb, { upper }: Limb): boolean {
  if (rest === null || rest.of !== undefined) return false;
  for (let k = 0; k < upper.length; k += 1) if (upper[k] === 1 && rest.parts[k] === 1) return true;
  return false;
}

/** Whether two lists name the same joints in the same order. */
function isSame(a: readonly JointRef[], b: readonly JointRef[]): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i += 1) if (a[i] !== b[i]) return false;
  return true;
}

function partsOf(solid: BodySolid, joints: readonly number[]): Uint8Array {
  const parts = Uint8Array.from(solid.joints, (joint) => (joints.includes(joint) ? 1 : 0));
  if (!parts.includes(1))
    throw new Error(
      'BodyTouch: none of what is to be rested on is a part of them that has an outside',
    );
  return parts;
}

/** The places on a hand that look the way its palm does. `looks` is set to how the flat of the hand really faces, where that is near what was said. */
function palmOf(solid: BodySolid, hand: number, looks: vec3): Points {
  const part = solid.joints.indexOf(hand);
  vec3.normalize(looks, looks);
  /* The way most of its outside faces, or away from: what is left of any way after being asked of every place on it, over and over. */
  const flat = vec3.clone(looks);
  for (let round = 0; round < 24; round += 1) {
    vec3.set(A, 0, 0, 0);
    solid.skinPart.forEach((k, i) => {
      if (k !== part) return;
      vec3.set(
        B,
        solid.skin[i * 6 + 3] ?? 0,
        solid.skin[i * 6 + 4] ?? 0,
        solid.skin[i * 6 + 5] ?? 0,
      );
      vec3.scaleAndAdd(A, A, B, vec3.dot(B, flat));
    });
    if (vec3.length(A) > 0) vec3.normalize(flat, A);
  }
  if (vec3.dot(flat, looks) > 0.5) vec3.copy(looks, flat);
  const all = [...solid.skinPart.keys()].filter(
    (i) =>
      solid.skinPart[i] === part &&
      [0, 1, 2].reduce((sum, c) => sum + (solid.skin[i * 6 + 3 + c] ?? 0) * (looks[c] ?? 0), 0) >
        0.6,
  );
  return spreadOut(solid, all, 56);
}

/** How far the farthest of some places is from one, and a little for the hand that is bent another way than it was built. */
function farthest({ at, count }: Points, from: vec3): number {
  let far = 0;
  for (let i = 0; i < count; i += 1)
    far = Math.max(
      far,
      vec3.distance(from, [at[i * 3] ?? 0, at[i * 3 + 1] ?? 0, at[i * 3 + 2] ?? 0]),
    );
  return far * 1.25;
}
const joined = (a: Points, b: Points): Points => ({
  at: new Float32Array([...a.at, ...b.at]),
  joints: Uint16Array.from([...a.joints, ...b.joints]),
  count: a.count + b.count,
});

/** How a limb is turned, out of a pose and into one. */
function read({ joints }: Limb, pose: Pose, out: Float32Array): void {
  for (let k = 0; k < joints.length; k += 1)
    for (let c = 0; c < 4; c += 1)
      out[k * 4 + c] = pose.rotation[(joints[k] as number) * 4 + c] as number;
}
function write({ joints }: Limb, pose: Pose, from: Float32Array): void {
  for (let k = 0; k < joints.length; k += 1)
    for (let c = 0; c < 4; c += 1)
      pose.rotation[(joints[k] as number) * 4 + c] = from[k * 4 + c] as number;
}

/** Remember how a limb is turned, put it back, or leave it so much of the way from there to where it is. */
function keep(limb: Limb, pose: Pose): void {
  limb.joints.forEach((joint, k) => {
    for (let c = 0; c < 4; c += 1) KEPT[k * 4 + c] = pose.rotation[joint * 4 + c] ?? 0;
  });
}
function unkeep(limb: Limb, pose: Pose): void {
  blend(limb, pose, 0);
}
function blend(limb: Limb, pose: Pose, weight: number): void {
  if (weight >= 1) return;
  limb.joints.forEach((joint, k) => {
    quat.set(
      NOW,
      KEPT[k * 4] ?? 0,
      KEPT[k * 4 + 1] ?? 0,
      KEPT[k * 4 + 2] ?? 0,
      KEPT[k * 4 + 3] ?? 1,
    );
    if (weight > 0) {
      const o = joint * 4;
      quat.set(
        NEXT,
        pose.rotation[o] ?? 0,
        pose.rotation[o + 1] ?? 0,
        pose.rotation[o + 2] ?? 0,
        pose.rotation[o + 3] ?? 1,
      );
      quat.slerp(NOW, NOW, NEXT, weight);
    }
    for (let c = 0; c < 4; c += 1) pose.rotation[joint * 4 + c] = NOW[c] ?? 0;
  });
}
/** A limb as it is in a pose, so much of the way from there to how it was. */
function towards({ joints }: Limb, pose: Pose, was: Float32Array, much: number): void {
  for (let k = 0; k < joints.length; k += 1) {
    const o = (joints[k] as number) * 4;
    const r = pose.rotation;
    quat.set(NOW, r[o] ?? 0, r[o + 1] ?? 0, r[o + 2] ?? 0, r[o + 3] ?? 1);
    quat.set(NEXT, was[k * 4] ?? 0, was[k * 4 + 1] ?? 0, was[k * 4 + 2] ?? 0, was[k * 4 + 3] ?? 1);
    quat.slerp(NOW, NOW, NEXT, much);
    for (let c = 0; c < 4; c += 1) r[o + c] = NOW[c] as number;
  }
}
