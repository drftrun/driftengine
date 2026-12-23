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
import { placedTurn } from '../ikMath.ts';
import type { JointLimits } from '../limits.ts';
import type { Pose } from '../pose.ts';
import type { Skeleton } from '../skeleton.ts';
import { FAR, PART, farInto } from './solid.ts';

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
/** Another's body, for a hand that rests on it and not on whoever has it. */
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
  /** The joint its root is out to the side from. */
  readonly beside: number;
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
  /** What it is said to rest on in this frame, which is `laid`, or null. */
  rest: Laid | null;
  readonly laid: Laid;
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
interface Finger {
  readonly joints: readonly number[];
  /** How each is turned at rest from the one above it, and the line it closes about told as it is then, for one that no limit says it of. */
  readonly rests: readonly quat[];
  readonly lines: readonly vec3[];
  readonly points: Points;
  closed: number;
}
interface Points {
  readonly at: Float32Array;
  readonly joints: Uint16Array;
  readonly count: number;
}
/** A body to ask, and for each of its parts what takes a place in the model into how that part is at rest. */
interface Ground {
  readonly solid: BodySolid;
  readonly into: readonly mat4[];
  /** What each part is within, at rest, six numbers each; where its joint is; and which part it hangs from. */
  readonly boxes: Float32Array;
  readonly places: Float32Array;
  readonly up: Int32Array;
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
const LET_GO = 0.2;
/** How far past what gives is what anybody would see: a hand that was laid is moved off for it, and for nothing less. */
const WRONG = 0.006;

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
    }
    laid.of = rest.of;
    laid.fingers = rest.fingers;
    laid.weight = rest.weight ?? 1;
    limb.rest = laid;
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

  /** The limbs there are, by name. */
  get names(): readonly string[] {
    return [...this.limbs.keys()];
  }

  /** The joints of a limb, from the one it hangs by to its end. */
  jointsOf(name: Name): readonly [root: number, mid: number, tip: number] {
    const { root, mid, tip } = this.named(name);
    return [root, mid, tip];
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
   */
  settle(pose: Pose, dtSec: number): void {
    const { skeleton } = this;
    skeleton.applyPose(pose);
    for (const limb of this.limbs.values()) {
      const { rest } = limb;
      const weight = rest === null ? 0 : Math.max(0, Math.min(1, rest.weight));
      if (rest !== null && weight > 0) this.lay(limb, rest, pose, dtSec, weight);
      this.keepOut(limb, pose, dtSec, (1 - weight) ** 2);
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
    keep(limb, pose);
    let rounds = 0;
    for (; rounds < 6; rounds += 1) {
      this.refresh();
      const deep = this.pressed(limb, WAY);
      /* Eased in: from a little before it is in, and all of what it is once it is that far in. */
      const short = much * (rounds === 0 ? eased(deep.depth) : deep.depth);
      if (!(short > 0.0004)) break;
      const by = Math.min(short, 0.12);
      vec3.scaleAndAdd(NEED, NEED, WAY, by);
      if (deep.isBend) vec3.scaleAndAdd(BEND, BEND, WAY, by);
      this.move(limb, pose, was);
    }
    /* What took more than one push went farther than it had to, by what the later ones added to the first. As little of it as is enough, by halves. */
    if (rounds > 1) {
      vec3.copy(ALL_NEED, NEED);
      vec3.copy(ALL_BEND, BEND);
      let [little, enough] = [0, 1];
      for (let half = 0; half <= 5; half += 1) {
        const part = half === 5 ? enough : (little + enough) / 2;
        vec3.scale(NEED, ALL_NEED, part);
        vec3.scale(BEND, ALL_BEND, part);
        unkeep(limb, pose);
        this.move(limb, pose, was);
        this.refresh();
        if (this.pressed(limb, WAY).depth * much > 0.0004) little = part;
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
    }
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
      this.whereIs(limb.beside, A);
      this.whereIs(limb.root, B);
      vec3.subtract(B, B, A);
      if (vec3.length(B) > 0) vec3.scaleAndAdd(way, way, vec3.normalize(B, B), 1.5 * deep);
      vec3.normalize(way, way);
    }
    PRESSED.depth = Math.max(end, bend);
    PRESSED.isBend = bend > end;
    return PRESSED;
  }

  /** Put a limb's end where it was and as far on as `NEED`, turned as it was, and its bend as far round as `BEND`. */
  private move(limb: Limb, pose: Pose, turn: quat): void {
    vec3.add(TARGET, FROM, NEED);
    this.bends(limb, POLE);
    /* The pole is several times as far out as the bend is, so it goes that much farther round. */
    vec3.scaleAndAdd(POLE, POLE, BEND, 4);
    this.solve(limb, pose, turn);
  }

  private solve(limb: Limb, pose: Pose, turn: quat): void {
    HOW.limits = this.limits;
    HOW.tipTurn = turn;
    solveTwoBone(this.skeleton, pose, limb.root, limb.mid, limb.tip, TARGET, POLE, HOW);
    this.limits?.hold(limb.tip, pose.rotation, limb.tip * 4);
    this.skeleton.applyPose(pose);
  }

  /**
   * Lay a hand down, as much of it as `weight` says. The palm first, and then the arm behind it is brought round whatever it is in, its elbow out; where
   * that has the hand slide, it is laid down again where it slid to. They take turns, since each undoes a little of the other.
   */
  private lay(limb: Limb, rest: Laid, pose: Pose, dtSec: number, weight: number): void {
    const { palm } = limb;
    if (palm === null) return;
    keep(limb, pose);
    const ground = this.under(rest.of);
    if (rest.fingers !== undefined) this.pointing(rest, rest.fingers, GO);
    let best = -Infinity;
    for (let turn = 0; turn < 4; turn += 1) {
      this.palmDown(limb, rest, palm, ground, pose);
      const isSlid = this.goRound(limb, pose);
      /* As much of the palm on it as there is, less whatever of the arm is where anybody would see it is wrong. The best is kept, and not the last. */
      this.refresh();
      const deep = this.pressed(limb, WAY).depth;
      const worth = this.touching(palm, ground, rest.parts) - Math.max(0, deep - WRONG) * 20;
      if (worth > best) {
        best = worth;
        limb.joints.forEach((joint, k) => {
          for (let c = 0; c < 4; c += 1) BEST[k * 4 + c] = pose.rotation[joint * 4 + c] ?? 0;
        });
      }
      if (!isSlid) break;
    }
    limb.joints.forEach((joint, k) => {
      for (let c = 0; c < 4; c += 1) pose.rotation[joint * 4 + c] = BEST[k * 4 + c] ?? 0;
    });
    this.skeleton.applyPose(pose);
    this.close(limb, rest, ground, pose, dtSec);
    blend(limb, pose, weight);
    this.skeleton.applyPose(pose);
  }

  /** Turn an arm's bend out of what it is in, with its hand where it is, or as near to there as lets it. Says whether the hand was moved. */
  private goRound(limb: Limb, pose: Pose): boolean {
    this.whereIs(limb.tip, FROM);
    const was = turnIn(this.skeleton, limb.tip, WAS);
    vec3.set(NEED, 0, 0, 0);
    vec3.set(BEND, 0, 0, 0);
    let isSlid = false;
    for (let round = 0; round < 6; round += 1) {
      this.refresh();
      const deep = this.pressed(limb, WAY);
      if (!(deep.depth > 0.0015)) break;
      const by = Math.min(deep.depth, 0.12);
      if (deep.isBend) vec3.scaleAndAdd(BEND, BEND, WAY, by);
      /* An arm that is straight has no bend to turn out, and one that has gone round and is in it still needs more: its hand comes up toward the shoulder. */
      if (deep.isBend && round > 0) {
        this.whereIs(limb.root, A);
        vec3.subtract(A, A, FROM);
        vec3.scaleAndAdd(NEED, NEED, vec3.normalize(A, A), Math.max(0.004, by));
        isSlid = true;
      }
      if (!deep.isBend || (round > 3 && deep.depth > WRONG)) {
        vec3.scaleAndAdd(NEED, NEED, WAY, by);
        isSlid = isSlid || deep.depth > WRONG;
      }
      this.move(limb, pose, was);
    }
    return isSlid;
  }

  /** The palm of a hand turned to what is under it, round until its fingers point as they were said to, and down on it. */
  private palmDown(limb: Limb, rest: Laid, palm: Points, ground: Ground, pose: Pose): void {
    const { skeleton } = this;
    for (let round = 0; round < 10; round += 1) {
      /* What is under the palm, by the places of it that are nearest to it. */
      if (rest.of === undefined) this.refresh();
      let near = Infinity;
      const parts = this.nearHand(palm, ground, rest.parts);
      for (let i = 0; i < palm.count; i += 1) {
        this.put(palm, i, PLACE);
        const isNear = ask(ground, parts, PLACE, ASKED);
        FARS[i] = isNear ? (ASKED[FAR] as number) : BEYOND;
        for (let c = 0; c < 3; c += 1) OUTS[i * 3 + c] = isNear ? (ASKED[c] as number) : 0;
        if (isNear) near = Math.min(near, ASKED[FAR] as number);
      }
      /* All of it farther off than the grid tells of: by the middle of it, from the nearest place on them. */
      if (near === Infinity) {
        this.whereIs(limb.tip, PLACE);
        vec3.add(PLACE, PLACE, vec3.transformQuat(A, limb.middle, turnIn(skeleton, limb.tip, NOW)));
        fromSkin(ground, rest.parts, PLACE, ASKED);
        near = ASKED[FAR] as number;
        for (let i = 0; i < palm.count; i += 1) {
          FARS[i] = near;
          for (let c = 0; c < 3; c += 1) OUTS[i * 3 + c] = ASKED[c] as number;
        }
      }
      const turn = turnIn(skeleton, limb.tip, NOW);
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
      vec3.normalize(UP, UP);
      /* The palm to it, and then round on it. */
      vec3.negate(DOWN, UP);
      quat.rotationTo(BY, LOOKS, DOWN);
      const off = Math.acos(Math.max(-1, Math.min(1, vec3.dot(LOOKS, DOWN))));
      quat.multiply(NEXT, BY, turn);
      let round_ = 0;
      if (rest.fingers !== undefined) {
        vec3.transformQuat(A, limb.points, NEXT);
        flatten(A, UP);
        vec3.copy(C, GO);
        if (flatten(C, UP)) {
          vec3.cross(B, A, C);
          round_ = Math.atan2(vec3.dot(B, UP), vec3.dot(A, C));
          quat.setAxisAngle(BY, UP, round_);
          quat.multiply(NEXT, BY, NEXT);
        }
      }
      quat.normalize(NEXT, NEXT);
      const gap = down(palm.count, this.press, this.gives);
      this.whereIs(limb.tip, FROM);
      vec3.transformQuat(A, limb.middle, turn);
      vec3.add(TARGET, FROM, A);
      vec3.scaleAndAdd(TARGET, TARGET, UP, -gap);
      vec3.transformQuat(A, limb.middle, NEXT);
      vec3.subtract(TARGET, TARGET, A);
      this.bends(limb, POLE);
      this.solve(limb, pose, NEXT);
      if (Math.abs(gap) < 0.0005 && off < 0.01 && Math.abs(round_) < 0.01) break;
    }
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

  /** Close every finger as far as it goes before it touches, each by itself. */
  private close(limb: Limb, rest: Laid, ground: Ground, pose: Pose, dtSec: number): void {
    const { limits, skeleton } = this;
    for (const finger of limb.fingers) {
      const folded = (closed: number): number => {
        finger.joints.forEach((joint, k) => {
          if (limits === undefined || !limits.has(joint)) {
            quat.setAxisAngle(BY, finger.lines[k] as vec3, closed * CLOSES);
            quat.multiply(BY, finger.rests[k] as quat, BY);
            for (let c = 0; c < 4; c += 1) pose.rotation[joint * 4 + c] = BY[c] ?? 0;
            return;
          }
          const [from, to] = [limits.foldsFrom(joint), limits.foldsTo(joint)];
          /* Open is flat, or as near to it as it goes, and a fist is not quite all the way. */
          const [open, shut] =
            Math.abs(to) > Math.abs(from) ? [Math.max(0, from), to] : [Math.min(0, to), from];
          limits.fold(joint, open + (shut - open) * closed * 0.9, pose.rotation, joint * 4);
        });
        skeleton.applyPose(pose);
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
    return {
      name,
      root,
      mid,
      tip,
      beside: own === root ? Math.max(0, joints[root]?.parent ?? 0) : own,
      joints: [...new Set([root, mid, tip, ...fingers.flatMap((finger) => finger.joints)])],
      pole: told.pole,
      asks,
      long: farthest(asks, vec3.lerp(vec3.create(), boundAt(skeleton, mid), place, 0.7)),
      palm,
      middle,
      looks,
      points,
      fingers,
      asked: Uint8Array.from(solid.joints, (joint) => (hangs(joint, own) ? 0 : 1)),
      moved: vec3.create(),
      bent: vec3.create(),
      movedRate: vec3.create(),
      bentRate: vec3.create(),
      rest: null,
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

/** What of a palm is farther from what it lies on than the grid tells is taken to be this far off it. */
const BEYOND = 0.03;
const AROUND = new Uint8Array(256);
/** From how deep the nearest way out says nothing any more, in metres: a hand that is laid down comes out by its own back, and an arm on its own side. */
const TOO_DEEP = 0.04;
/** How far one place of a hand is from any other of it at most, in metres. */
const HAND = 0.25;
/** How far each joint of a finger closes that no limit says it of, in radians. */
const CLOSES = 1.35;
/** How near the joint between two parts a place still is of both, since each is told by the other's outside where they meet. */
const MEET = 0.1;

const PLACE = vec3.create();
const LOCAL = vec3.create();
const FROM = vec3.create();
const TARGET = vec3.create();
const POLE = vec3.create();
const NEED = vec3.create();
const BEND = vec3.create();
const ALL_NEED = vec3.create();
const ALL_BEND = vec3.create();
const WAY = vec3.create();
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
const MINE = mat4.create();
/** What a clip says of one hand, handed on. `rest` keeps none of it but what is in it. */
const SAID: { -readonly [K in keyof Rest]: Rest[K] } = { on: [], fingers: undefined, weight: 1 };
const NONE: readonly never[] = [];
const FARS = new Float64Array(256);
const SORTED = new Float64Array(256);
const OUTS = new Float64Array(256 * 3);
const KEPT = new Float32Array(256);
const BEST = new Float32Array(256);
/** An answer as `farInto` gives one: its way out in three numbers, then how far it is and whose. */
const ASKED = new Float64Array(5);
const FOUND = new Float64Array(5);
/** A place in one part, as that is at rest. */
const INSIDE = new Float64Array(3);
const PRESSED = { depth: 0, isBend: false };
const HOW: { limits?: JointLimits; tipTurn?: ArrayLike<number> } = {};

/** Which of some parts a limb could be anywhere near, from the middle of it and how far it goes from there: two or three of them, and the rest are not asked. */
function around(
  { into, boxes }: Ground,
  parts: Uint8Array,
  middle: vec3,
  reach: number,
): Uint8Array {
  for (let k = 0; k < into.length; k += 1) {
    AROUND[k] = 0;
    if (parts[k] !== 1) continue;
    vec3.transformMat4(LOCAL, middle, into[k] as mat4);
    let isNear = true;
    for (let c = 0; c < 3; c += 1) {
      const x = LOCAL[c] ?? 0;
      if (x + reach < (boxes[k * 6 + c] ?? 0) || x - reach > (boxes[k * 6 + 3 + c] ?? 0))
        isNear = false;
    }
    if (isNear) AROUND[k] = 1;
  }
  return AROUND;
}

/** Of every part that is asked, the one a place is deepest in or nearest to. The place is in the model as it is posed, and so is its way out. */
function ask(ground: Ground, parts: Uint8Array, at: vec3, hit: Float64Array): boolean {
  const { solid, into, boxes, places, up } = ground;
  const x = at[0];
  const y = at[1];
  const z = at[2];
  let isAny = false;
  for (let k = 0; k < into.length; k += 1) {
    if (parts[k] !== 1) continue;
    const m = into[k] as mat4;
    const px = m[0] * x + m[4] * y + m[8] * z + m[12];
    const py = m[1] * x + m[5] * y + m[9] * z + m[13];
    const pz = m[2] * x + m[6] * y + m[10] * z + m[14];
    const b = k * 6;
    if (px < (boxes[b] ?? 0) || py < (boxes[b + 1] ?? 0) || pz < (boxes[b + 2] ?? 0)) continue;
    if (px > (boxes[b + 3] ?? 0) || py > (boxes[b + 4] ?? 0) || pz > (boxes[b + 5] ?? 0)) continue;
    INSIDE[0] = px;
    INSIDE[1] = py;
    INSIDE[2] = pz;
    if (!farInto(solid, INSIDE, FOUND)) continue;
    const joint = solid.joints[k] ?? -1;
    if (FOUND[PART] !== joint) {
      /* Of the part beside it, where the two of them meet: bent there, a place is outside of what either has for its own. */
      const other = solid.joints.indexOf(FOUND[PART] as number);
      const at_ = up[other] === k ? other : up[k] === other ? k : -1;
      if (at_ < 0) continue;
      const dx = px - (places[at_ * 3] ?? 0);
      const dy = py - (places[at_ * 3 + 1] ?? 0);
      const dz = pz - (places[at_ * 3 + 2] ?? 0);
      if (dx * dx + dy * dy + dz * dz > MEET * MEET) continue;
    }
    if (isAny && (FOUND[FAR] as number) >= (hit[FAR] as number)) continue;
    isAny = true;
    hit[FAR] = FOUND[FAR] as number;
    hit[PART] = joint;
    back(m, FOUND, hit);
  }
  return isAny;
}

/** The nearest place on some parts, from however far off, as `ask` tells it. */
function fromSkin({ solid, into }: Ground, parts: Uint8Array, at: vec3, hit: Float64Array): void {
  const { skin, skinPart } = solid;
  let near = Infinity;
  hit.fill(0);
  hit[FAR] = BEYOND;
  hit[PART] = -1;
  for (let k = 0; k < into.length; k += 1) {
    if (parts[k] !== 1) continue;
    const m = into[k] as mat4;
    vec3.transformMat4(LOCAL, at, m);
    const x = LOCAL[0];
    const y = LOCAL[1];
    const z = LOCAL[2];
    let nearest = -1;
    for (let i = 0; i < skinPart.length; i += 1) {
      if (skinPart[i] !== k) continue;
      const dx = x - (skin[i * 6] as number);
      const dy = y - (skin[i * 6 + 1] as number);
      const dz = z - (skin[i * 6 + 2] as number);
      const d = dx * dx + dy * dy + dz * dz;
      if (d >= near) continue;
      near = d;
      nearest = i * 6;
    }
    if (nearest < 0) continue;
    const long = Math.sqrt(near) || 1;
    hit[FAR] = long;
    hit[PART] = solid.joints[k] ?? -1;
    FOUND[0] = (x - (skin[nearest] as number)) / long;
    FOUND[1] = (y - (skin[nearest + 1] as number)) / long;
    FOUND[2] = (z - (skin[nearest + 2] as number)) / long;
    back(m, FOUND, hit);
  }
}

/** A direction in how a part was at rest, as it is posed: turned back by what brought it there. The first three numbers of each. */
function back(m: mat4, from: Float64Array, out: Float64Array): void {
  const x = from[0] as number;
  const y = from[1] as number;
  const z = from[2] as number;
  const ox = m[0] * x + m[1] * y + m[2] * z;
  const oy = m[4] * x + m[5] * y + m[6] * z;
  const oz = m[8] * x + m[9] * y + m[10] * z;
  const long = Math.sqrt(ox * ox + oy * oy + oz * oz) || 1;
  out[0] = ox / long;
  out[1] = oy / long;
  out[2] = oz / long;
}

function groundOf(solid: BodySolid, skeleton: Skeleton): Ground {
  const n = solid.joints.length;
  const boxes = new Float32Array(n * 6);
  for (let k = 0; k < n; k += 1)
    boxes.set([Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity], k * 6);
  const { cubes, cell, low, at, part } = solid;
  at.forEach((cube, i) => {
    if (cube < 0) return;
    const [cx, cy, cz] = [
      i % cubes[0],
      Math.floor(i / cubes[0]) % cubes[1],
      Math.floor(i / (cubes[0] * cubes[1])),
    ];
    for (let o = 0; o < 512; o += 1) {
      const k = part[cube * 512 + o] ?? 255;
      if (k === 255) continue;
      const p = [cx * 8 + (o & 7), cy * 8 + ((o >> 3) & 7), cz * 8 + (o >> 6)];
      for (let c = 0; c < 3; c += 1) {
        const x = (low[c] ?? 0) + (p[c] ?? 0) * cell;
        boxes[k * 6 + c] = Math.min(boxes[k * 6 + c] ?? 0, x);
        boxes[k * 6 + 3 + c] = Math.max(boxes[k * 6 + 3 + c] ?? 0, x + cell);
      }
    }
  });
  const up = Int32Array.from(solid.joints, (joint) => {
    for (
      let j = skeleton.joints[joint]?.parent ?? -1;
      j >= 0;
      j = skeleton.joints[j]?.parent ?? -1
    ) {
      const k = solid.joints.indexOf(j);
      if (k >= 0) return k;
    }
    return -1;
  });
  const places = new Float32Array(solid.joints.flatMap((joint) => [...boundAt(skeleton, joint)]));
  /* And round the joint of any two that meet, where either is asked for what is the other's. */
  up.forEach((from, k) => {
    for (const part of from < 0 ? [] : [k, from])
      for (let c = 0; c < 3; c += 1) {
        const x = places[k * 3 + c] ?? 0;
        boxes[part * 6 + c] = Math.min(boxes[part * 6 + c] ?? 0, x - MEET);
        boxes[part * 6 + 3 + c] = Math.max(boxes[part * 6 + 3 + c] ?? 0, x + MEET);
      }
  });
  return { solid, into: solid.joints.map(() => mat4.create()), boxes, places, up };
}

/** Where a joint was as the mesh was bound to it, and how it was turned. */
function boundOf(skeleton: Skeleton, joint: number): mat4 {
  const m = mat4.create();
  for (let i = 0; i < 16; i += 1) m[i] = skeleton.inverseBind[joint * 16 + i] ?? 0;
  return mat4.invert(m, m) ?? mat4.create();
}
const boundAt = (skeleton: Skeleton, joint: number): vec3 =>
  mat4.getTranslation(vec3.create(), boundOf(skeleton, joint));
const boundTurn = (skeleton: Skeleton, joint: number): quat => {
  const turn = mat4.getRotation(quat.create(), boundOf(skeleton, joint));
  return quat.normalize(turn, turn);
};

/** How a joint is turned in the model. */
function turnIn(skeleton: Skeleton, joint: number, out: quat): quat {
  for (let i = 0; i < 16; i += 1) MINE[i] = skeleton.world[joint * 16 + i] ?? 0;
  return placedTurn(out, MINE);
}

function rotated(v: vec3, m: ArrayLike<number>, o: number): void {
  const [x, y, z] = [v[0], v[1], v[2]];
  for (let c = 0; c < 3; c += 1)
    v[c] = (m[o + c] ?? 0) * x + (m[o + 4 + c] ?? 0) * y + (m[o + 8 + c] ?? 0) * z;
}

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
 * where that is still farther out. `now` and `rate` are left as they are to be asked again, `need` as what is to be done, and it says whether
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
  const isSlower = vec3.length(A) > vec3.length(need) + 1e-4;
  if (isSlower) {
    vec3.copy(need, A);
    vec3.copy(rate, B);
  } else {
    vec3.scale(rate, vec3.subtract(rate, need, now), 1 / dtSec);
    /* One that came from nowhere, of a clip that was cut to, is not on its way anywhere. */
    if (vec3.length(rate) > 2) vec3.set(rate, 0, 0, 0);
  }
  vec3.copy(now, need);
  return isSlower;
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

/** Places on what some joints hold, as far apart as so many of them are. */
const pointsOf = (solid: BodySolid, joints: ReadonlySet<number>, most: number): Points =>
  spreadOut(
    solid,
    [...solid.skinPart.keys()].filter((i) =>
      joints.has(solid.joints[solid.skinPart[i] ?? 255] ?? -1),
    ),
    most,
  );

/** So many of some places, each as far as there is from those before it. */
function spreadOut(solid: BodySolid, mine: readonly number[], most: number): Points {
  const far = new Float64Array(mine.length).fill(Infinity);
  const taken: number[] = [];
  for (let next = 0; taken.length < Math.min(most, mine.length);) {
    taken.push(mine[next] as number);
    const o = (mine[next] as number) * 6;
    let best = -1;
    mine.forEach((i, k) => {
      const d = [0, 1, 2].reduce(
        (sum, c) => sum + ((solid.skin[i * 6 + c] ?? 0) - (solid.skin[o + c] ?? 0)) ** 2,
        0,
      );
      far[k] = Math.min(far[k] ?? 0, d);
      if ((far[k] ?? 0) > best) [best, next] = [far[k] ?? 0, k];
    });
  }
  return listed(solid, taken);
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

const listed = (solid: BodySolid, which: readonly number[]): Points => ({
  at: new Float32Array(which.flatMap((i) => [...solid.skin.subarray(i * 6, i * 6 + 3)])),
  joints: Uint16Array.from(which, (i) => solid.joints[solid.skinPart[i] ?? 255] ?? 0),
  count: which.length,
});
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
