/**
 * All of what is done to somebody's body in a frame, in the one order that works, and in a tick where they fall.
 *
 * Each of these is a module of its own and stays one: a hand that reaches, joints that go only so far, joints that follow another, a
 * ragdoll. Together they have an order, and it is not a matter of taste. A limb that reaches after its joints were held is past them again;
 * a follower told before the joint it follows is held follows where that one never was; a fall that begins from the pose and not from the
 * movement stops dead before it drops. So a game writes the animation into `pose`, says what reaches where, and shows it, and this does
 * the rest.
 *
 * **A joint is the animation's or it is loose**, which is all that being hit, falling and getting up are. A loose one is the ragdoll's, and
 * so is whatever hangs from it: an arm, and the rest walks on and carries it; every joint, and they have fallen. One that comes back does it
 * over a time, from how it lies. Nothing is loose until it is let go, and somebody made without a ragdoll never is.
 *
 * What it does not do is choose: which clip, when a blow fells, how long to lie there. Those are the game's.
 */
import { mat4, quat, vec3 } from 'gl-matrix';
import type { DollStates, JointGave, PhysicsWorld, Ragdoll } from '@driftengine/core';

import type { JointRef } from './alive/standing.ts';
import { jointOf } from './alive/standing.ts';
import type { JointFollowers } from './followers.ts';
import { solveTwoBone } from './ik.ts';
import type { ReachOptions } from './ik.ts';
import { placedTurn } from './ikMath.ts';
import type { ReachLacks } from './ikKept.ts';
import type { JointLimits } from './limits.ts';
import type { Pose } from './pose.ts';
import { createPose, restPose } from './pose.ts';
import type { Skeleton } from './skeleton.ts';
import type { BodyTouch, Rest } from './touch/bodyTouch.ts';

/** A limb that reaches: the joint it hangs by, the one it bends at and its end. */
export interface LimbJoints {
  readonly root: JointRef;
  readonly mid: JointRef;
  readonly tip: JointRef;
  /** Which way its bend points where nothing else says so, in the model: ahead for a knee, back for an elbow. */
  readonly pole: ArrayLike<number>;
}
/** What somebody's body is made of. All of it but the pose they rest in may be left out, and what is left out is not done. */
export interface CharacterBodyOptions<Limb extends string = string> {
  readonly rest: Pose;
  /** The limbs that `reach` moves, by whatever names the game has for them. */
  readonly limbs?: Readonly<Record<Limb, LimbJoints>>;
  readonly limits?: JointLimits;
  readonly followers?: JointFollowers;
  /** What keeps their hands out of the rest of them and lays them on it, by the same names as `limbs` or by others. */
  readonly touch?: BodyTouch;
  /** Their ragdoll, made once from the same joints. It is out of the way until something of it is loose. */
  readonly doll?: Ragdoll;
  /** And which of its joints gave: one that did is loose for as long as it is not whole. */
  readonly states?: DollStates;
  /** Keep the ragdoll in the world while they stand as well, carried along, so that a ray finds the bone it hits and an arm knocks a glass over. */
  readonly solid?: boolean;
  /** Which way they look in the model at rest. Along +z unless said. */
  readonly front?: ArrayLike<number>;
}
/** How a joint is let go. */
export interface LetGo {
  /** How hard it still tries for the animation, 0 to 1: limp at 0, staggering at 0.2. */
  readonly strength?: number;
  /** How fast they are pushed as they go, in metres a second, on top of how they were moving. */
  readonly push?: ArrayLike<number>;
}
/** How somebody lies, for who has to stand them up again. */
export interface Lying {
  /** Where the joint their ragdoll begins at is: their hips. */
  x: number;
  y: number;
  z: number;
  /** The turn about the vertical, in radians, that has them look the way they will once they are up. */
  yaw: number;
  /** On their back, and not on their face. */
  faceUp: boolean;
}
interface Wish {
  readonly root: number;
  readonly mid: number;
  readonly tip: number;
  readonly pole: ArrayLike<number>;
  readonly target: vec3;
  /** The limb's own, written over each time it reaches. */
  readonly how: {
    limits?: JointLimits;
    weight: number;
    tipTurn?: ArrayLike<number>;
    ease: number;
    readonly lacks: ReachLacks;
  };
  asked: boolean;
}

/**
 * Somebody's body, from the animation they were given to the joints they are drawn with. Each frame: write `pose`, `reach` for whatever is
 * reached for, `show`. Each tick, where they have a ragdoll: `beforeStep`, the world's own step, `afterStep`. And `fall`, `loosen` and `rise`
 * when the game says so.
 */
export class CharacterBody<Limb extends string = string> {
  /** Theirs to be animated: written by the game each frame, before `show`. */
  readonly pose: Pose;
  /** What was shown last: the animation where it is theirs, and how they lie where it is not. */
  readonly shown: Pose;
  private readonly wishes: Partial<Record<Limb, Wish>> = {};
  private readonly count: number;
  /** Which joints are the ragdoll's, how hard each tries, how far each has come back of 1, and how much of it a second. */
  private readonly loose: Uint8Array;
  private readonly strength: Float32Array;
  private readonly held: Float32Array;
  private readonly rate: Float32Array;
  private readonly driven: Float32Array;
  /** How they lie now, and how they lay when they began to get up. */
  private readonly lying: Pose;
  private readonly lay: Pose;
  private readonly layAt = vec3.create();
  private readonly layTurn = quat.create();
  /** The joint the ragdoll begins at, which is told in the world. −1 without one. */
  private readonly first: number;
  /** Every joint in the world as it was shown last, and the time before, and how long that was. */
  private readonly now: Float32Array;
  private readonly before: Float32Array;
  /** Each joint's part of `now`, and of what the skeleton has it at: made once, since a part of an array is an object of its own. */
  private readonly nowOf: readonly Float32Array[];
  private readonly posedOf: readonly Float32Array[];
  private lastSec = 0;
  private times = 0;
  private isAway = false;
  private readonly model = mat4.create();

  constructor(
    readonly skeleton: Skeleton,
    private readonly options: CharacterBodyOptions<Limb>,
  ) {
    const n = skeleton.jointCount;
    this.count = n;
    const { limbs, doll } = options;
    for (const name of Object.keys(limbs ?? {}) as Limb[]) {
      const limb = (limbs as Record<Limb, LimbJoints>)[name];
      const [root, mid, tip] = [limb.root, limb.mid, limb.tip].map((ref) =>
        jointOf(skeleton.joints, ref),
      );
      this.wishes[name] = {
        root: root as number,
        mid: mid as number,
        tip: tip as number,
        pole: limb.pole,
        target: vec3.create(),
        how: { weight: 1, ease: 0, lacks: { tooFar: 0, tooNear: 0 } },
        asked: false,
      };
    }
    if (doll !== undefined && doll.joints !== n)
      throw new Error(`CharacterBody: a ragdoll of ${doll.joints} joints on a skeleton of ${n}`);
    const bone = doll?.bodyOf.findIndex((body) => body >= 0) ?? -1;
    this.first = bone < 0 ? -1 : (skeleton.joints[bone]?.parent ?? -1);
    this.pose = createPose(n);
    copyPose(options.rest, this.pose);
    this.shown = createPose(n);
    copyPose(options.rest, this.shown);
    this.lying = createPose(n);
    this.lay = createPose(n);
    restPose(n, this.lay);
    this.loose = new Uint8Array(n);
    this.strength = new Float32Array(n);
    this.held = new Float32Array(n).fill(1);
    this.rate = new Float32Array(n);
    this.driven = new Float32Array(n);
    this.now = new Float32Array(doll === undefined ? 0 : n * 16);
    this.before = new Float32Array(doll === undefined ? 0 : n * 16);
    const parts = (all: Float32Array): Float32Array[] =>
      Array.from({ length: doll === undefined ? 0 : n }, (_, j) =>
        all.subarray(j * 16, j * 16 + 16),
      );
    this.nowOf = parts(this.now);
    this.posedOf = parts(skeleton.world);
  }

  /**
   * Have a limb's end be somewhere in the world, in the next `show` and in that one alone. One that is loose tries for it as hard as it
   * tries for anything, which is not at all where it is limp.
   */
  reach(limb: Limb, target: ArrayLike<number>, options: ReachOptions = PLAIN): void {
    const wish = this.wishes[limb];
    if (wish === undefined) throw new Error(`CharacterBody: nobody said which joints ${limb} is`);
    vec3.set(wish.target, target[0] ?? 0, target[1] ?? 0, target[2] ?? 0);
    wish.how.limits = options.limits ?? this.options.limits;
    wish.how.weight = options.weight ?? 1;
    wish.how.tipTurn = options.tipTurn;
    wish.how.ease = options.ease ?? 0;
    wish.asked = true;
  }

  /** How far where a limb was sent last is out of its reach, in metres: too far for it out straight, or too near for it folded as far as it goes. Both nought where it can have it. */
  lacksOf(limb: Limb): ReachLacks {
    const wish = this.wishes[limb];
    if (wish === undefined) throw new Error(`CharacterBody: nobody said which joints ${limb} is`);
    return wish.how.lacks;
  }

  /** Have a hand lie on some part of them, or of another, in the next `show` and in that one alone. See `BodyTouch.rest`. */
  rest(limb: string, rest: Rest): void {
    const { touch } = this.options;
    if (touch === undefined)
      throw new Error(
        'CharacterBody: nobody said what of it touches what, so nothing of it can rest on anything',
      );
    touch.rest(limb, rest);
  }

  /**
   * Put the body in the pose the game wrote, with everything done to it that is: limbs that reach, joints that are held, hands that are laid down and kept out, those that follow,
   * and whatever is loose as it lies. `model` is where they stand, which is what they are drawn with too, fallen or not.
   */
  show(model: ArrayLike<number>, dtSec: number): void {
    const { pose, shown, skeleton } = this;
    const { limits, followers, touch, doll } = this.options;
    for (let i = 0; i < 16; i += 1) this.model[i] = model[i] ?? 0;
    for (const name in this.wishes) {
      const wish = this.wishes[name];
      if (wish === undefined || !wish.asked) continue;
      wish.asked = false;
      if (mat4.invert(INTO, this.model) === null) continue;
      vec3.transformMat4(TARGET, wish.target, INTO);
      solveTwoBone(skeleton, pose, wish.root, wish.mid, wish.tip, TARGET, wish.pole, wish.how);
    }
    limits?.apply(pose);
    touch?.settle(pose, dtSec);
    followers?.apply(pose);
    copyPose(pose, shown);
    if (doll !== undefined) this.lie(doll, dtSec);
    skeleton.applyPose(shown);
    if (doll === undefined) return;
    if (this.times > 0) this.before.set(this.now);
    for (let j = 0; j < this.count; j += 1) {
      mat4.multiply(this.nowOf[j] as Float32Array, this.model, this.posedOf[j] as Float32Array);
    }
    if (this.times === 0) this.before.set(this.now);
    this.times += 1;
    this.lastSec = dtSec;
  }

  /** Before the world is stepped, every tick: what is theirs is carried to where it was shown, and what is loose tries as hard as it does. */
  beforeStep(world: PhysicsWorld, dtSec: number): void {
    const { doll, states, solid = false } = this.options;
    if (doll === undefined || this.times === 0) return;
    if (states?.given === true)
      for (let j = 0; j < this.count; j += 1)
        if (states.stateOf(j) !== 'whole' && this.loose[j] === 0) this.letGo(world, j);
    if (!solid && !this.isAnyLoose()) {
      if (!this.isAway) doll.away(world);
      this.isAway = true;
      return;
    }
    this.isAway = false;
    doll.carry(world, this.now, dtSec, this.loose);
    let tries = false;
    for (let j = 0; j < this.count; j += 1) {
      const hard = this.loose[j] === 1 ? (this.strength[j] ?? 0) * (states?.holds[j] ?? 1) : 0;
      this.driven[j] = hard;
      if (hard > 0) tries = true;
    }
    if (!tries) return;
    /* The one joint that is told in the world and not from another. */
    copyPose(this.pose, this.lying);
    if (this.first >= 0) {
      this.above(this.pose);
      placedTurn(TURN, ABOVE);
      setTurn(
        this.lying,
        this.first,
        quat.multiply(TURN, TURN, turnOf(this.pose, this.first, OTHER)),
      );
    }
    doll.drive(world, this.lying, this.driven);
  }

  /** After it is stepped: any joint that bore more than it bears gives, and `gave` hears of it. Only what is loose, or hangs from what is, bears anything. */
  afterStep(world: PhysicsWorld, gave?: (one: JointGave) => void): void {
    if (this.isAnyLoose()) this.options.states?.step(world, gave);
  }

  /** Let go of one joint and all that hangs from it: a hand that was hit, an arm that hangs. It goes on as it was moving. */
  loosen(world: PhysicsWorld, joint: JointRef, how: LetGo = {}): void {
    this.letGo(world, jointOf(this.skeleton.joints, joint), how);
  }

  /** Let go of all of them: they fall, the way they were going. */
  fall(world: PhysicsWorld, how: LetGo = {}): void {
    this.letGo(world, -1, how);
  }

  /**
   * Take everything back that is loose, over a time, from how it lies to whatever is animated by then. Put the model where they are to stand
   * first, by `lies`: how they lie is remembered in the world and does not move with it. A joint that is not whole stays loose.
   */
  rise(seconds: number, joint?: JointRef): void {
    const { doll, states } = this.options;
    if (doll === undefined || !this.isAnyLoose()) return;
    const only = joint === undefined ? -1 : jointOf(this.skeleton.joints, joint);
    for (let j = 0; j < this.count; j += 1) {
      if (this.loose[j] === 0 || (only >= 0 && !this.hangs(j, only))) continue;
      if (this.isBroken(j, states)) continue;
      this.loose[j] = 0;
      this.held[j] = seconds > 0 ? 0 : 1;
      this.rate[j] = seconds > 0 ? 1 / seconds : 0;
      for (let c = 0; c < 3; c += 1)
        this.lay.translation[j * 3 + c] = this.shown.translation[j * 3 + c] ?? 0;
      for (let c = 0; c < 4; c += 1)
        this.lay.rotation[j * 4 + c] = this.shown.rotation[j * 4 + c] ?? 0;
      if (j !== this.first) continue;
      const m = this.nowOf[j] as Float32Array;
      vec3.set(this.layAt, m[12] ?? 0, m[13] ?? 0, m[14] ?? 0);
      placedTurn(this.layTurn, m);
    }
  }

  /** Whether they stand, have something loose, have fallen, or are getting up. */
  get state(): 'up' | 'hanging' | 'down' | 'rising' {
    if (this.first >= 0 && this.loose[this.first] === 1) return 'down';
    if (this.held.some((held, j) => held < 1 && this.loose[j] === 0)) return 'rising';
    return this.isAnyLoose() ? 'hanging' : 'up';
  }

  /** How they lie, into `out`, by the joint their head is: where to put whoever gets up, which way they look, and from which side. */
  lies(head: JointRef, out: Lying): Lying {
    const [hips, up] = [Math.max(0, this.first), jointOf(this.skeleton.joints, head)];
    const m = this.now;
    out.x = m[hips * 16 + 12] ?? 0;
    out.y = m[hips * 16 + 13] ?? 0;
    out.z = m[hips * 16 + 14] ?? 0;
    /* Their front, as their hips are turned from how they rest. */
    const front = this.options.front ?? FRONT;
    vec3.set(TARGET, front[0] ?? 0, front[1] ?? 0, front[2] ?? 0);
    restTurn(this.skeleton, this.options.rest, hips, TURN);
    vec3.transformQuat(TARGET, TARGET, quat.conjugate(TURN, TURN));
    placedTurn(TURN, this.nowOf[hips] ?? this.model);
    vec3.transformQuat(TARGET, TARGET, TURN);
    const along = (TARGET[1] ?? 0) > 0 ? -1 : 1;
    const x = along * ((m[up * 16 + 12] ?? 0) - out.x);
    const z = along * ((m[up * 16 + 14] ?? 0) - out.z);
    /* On their back they rise the way their feet lie, and on their face the way their head does; upright, the way they look. */
    const isFlat = Math.hypot(x, z) > Math.abs((m[up * 16 + 13] ?? 0) - out.y);
    const [ax, az] = isFlat ? [x, z] : [TARGET[0] ?? 0, TARGET[2] ?? 0];
    out.yaw = Math.atan2(ax, az) - Math.atan2(front[0] ?? 0, front[2] ?? 0);
    out.faceUp = (TARGET[1] ?? 0) > 0;
    return out;
  }

  /** Which joint a body of the world is the bone of, by the joint that turns it, or −1 where it is not theirs: what a ray hit. */
  jointHit(body: number): number {
    const { doll } = this.options;
    const bone = doll?.bodyOf.indexOf(body) ?? -1;
    return body < 0 || bone < 0 ? -1 : (doll?.parents[bone] ?? -1);
  }

  private isAnyLoose(): boolean {
    for (let j = 0; j < this.count; j += 1) if (this.loose[j] === 1) return true;
    return false;
  }
  private hangs(j: number, from: number): boolean {
    for (let up = j; up >= 0; up = this.skeleton.joints[up]?.parent ?? -1)
      if (up === from) return true;
    return false;
  }
  private isBroken(j: number, states: DollStates | undefined): boolean {
    if (states === undefined) return false;
    for (let up = j; up >= 0; up = this.skeleton.joints[up]?.parent ?? -1)
      if (states.stateOf(up) !== 'whole') return true;
    return false;
  }

  private letGo(world: PhysicsWorld, joint: number, { strength = 0, push }: LetGo = {}): void {
    const { doll } = this.options;
    if (doll === undefined)
      throw new Error('CharacterBody: nobody gave it a ragdoll, so nothing of it can be loose');
    if (this.times === 0)
      throw new Error(
        'CharacterBody: it falls from where it was shown last, and it was never shown',
      );
    /* What they still hold is taken along the last of the way they came, which leaves it going as fast as they went. */
    doll.carry(world, this.before, 0, this.loose);
    doll.carry(world, this.now, this.lastSec, this.loose);
    this.isAway = false;
    if (push !== undefined)
      for (let j = 0; j < doll.bodyOf.length; j += 1) {
        const bone = doll.bodyOf[j] ?? -1;
        /* By the joint that turns it, which a tip has as every other bone has. */
        if (bone < 0 || (joint >= 0 && !this.hangs(doll.parents[j] ?? -1, joint))) continue;
        const { velX, velY, velZ } = world.bodies;
        world.setVelocity(
          bone,
          (velX[bone] ?? 0) + (push[0] ?? 0),
          (velY[bone] ?? 0) + (push[1] ?? 0),
          (velZ[bone] ?? 0) + (push[2] ?? 0),
        );
      }
    for (let j = 0; j < this.count; j += 1) {
      if (joint >= 0 && !this.hangs(j, joint)) continue;
      this.loose[j] = 1;
      this.held[j] = 0;
      this.rate[j] = 0;
      this.strength[j] = strength;
    }
    doll.carry(world, this.now, this.lastSec, this.loose);
  }

  /** Put how they lie over the pose, where a joint is loose or is on its way back. */
  private lie(doll: Ragdoll, dtSec: number): void {
    const { shown, lying, lay, held } = this;
    let isAny = false;
    for (let j = 0; j < this.count; j += 1) {
      if (this.loose[j] === 0 && (held[j] ?? 1) < 1)
        held[j] = Math.min(1, (held[j] ?? 0) + dtSec * (this.rate[j] ?? 0));
      if ((held[j] ?? 1) < 1) isAny = true;
    }
    if (!isAny) return;
    copyPose(this.pose, lying);
    doll.writePose(lying);
    for (let j = 0; j < this.count; j += 1) {
      const back = held[j] ?? 1;
      if (back >= 1) continue;
      const isLoose = this.loose[j] === 1;
      const from = isLoose ? lying : lay;
      vec3.set(
        PLACE,
        from.translation[j * 3] ?? 0,
        from.translation[j * 3 + 1] ?? 0,
        from.translation[j * 3 + 2] ?? 0,
      );
      turnOf(from, j, TURN);
      if (j === this.first) {
        /* Told in the world, whichever way the model was moved since. */
        if (isLoose) vec3.set(PLACE, doll.rootX(), doll.rootY(), doll.rootZ());
        else {
          vec3.copy(PLACE, this.layAt);
          quat.copy(TURN, this.layTurn);
        }
        this.above(this.pose);
        placedTurn(OTHER, ABOVE);
        quat.multiply(TURN, quat.conjugate(OTHER, OTHER), TURN);
        if (mat4.invert(INTO, ABOVE) !== null) vec3.transformMat4(PLACE, PLACE, INTO);
      }
      /* Slow to leave the ground and slow to arrive. */
      const t = back * back * (3 - 2 * back);
      quat.slerp(TURN, TURN, turnOf(shown, j, OTHER), t);
      setTurn(shown, j, TURN);
      for (let c = 0; c < 3; c += 1) {
        const to = shown.translation[j * 3 + c] ?? 0;
        shown.translation[j * 3 + c] = (PLACE[c] ?? 0) + (to - (PLACE[c] ?? 0)) * t;
      }
    }
  }

  /** What the first joint of the ragdoll hangs from, in the world: the model, and whatever joints there are above it. Into `ABOVE`. */
  private above(pose: Pose): void {
    mat4.identity(ABOVE);
    for (
      let up = this.skeleton.joints[this.first]?.parent ?? -1;
      up >= 0;
      up = this.skeleton.joints[up]?.parent ?? -1
    ) {
      vec3.set(
        TARGET,
        pose.translation[up * 3] ?? 0,
        pose.translation[up * 3 + 1] ?? 0,
        pose.translation[up * 3 + 2] ?? 0,
      );
      vec3.set(
        SIZE,
        pose.scale[up * 3] ?? 1,
        pose.scale[up * 3 + 1] ?? 1,
        pose.scale[up * 3 + 2] ?? 1,
      );
      mat4.fromRotationTranslationScale(WORLD, turnOf(pose, up, OTHER), TARGET, SIZE);
      mat4.multiply(ABOVE, WORLD, ABOVE);
    }
    mat4.multiply(ABOVE, this.model, ABOVE);
  }
}

const PLAIN: ReachOptions = {};
const FRONT = [0, 0, 1];
const INTO = mat4.create();
const WORLD = mat4.create();
const ABOVE = mat4.create();
const TARGET = vec3.create();
const PLACE = vec3.create();
const SIZE = vec3.create();
const TURN = quat.create();
const OTHER = quat.create();

const turnOf = (pose: Pose, j: number, out: quat): quat =>
  quat.set(
    out,
    pose.rotation[j * 4] ?? 0,
    pose.rotation[j * 4 + 1] ?? 0,
    pose.rotation[j * 4 + 2] ?? 0,
    pose.rotation[j * 4 + 3] ?? 1,
  );
function setTurn(pose: Pose, j: number, q: quat): void {
  for (let c = 0; c < 4; c += 1) pose.rotation[j * 4 + c] = q[c] ?? 0;
}
function copyPose(from: Pose, to: Pose): void {
  to.translation.set(from.translation);
  to.rotation.set(from.rotation);
  to.scale.set(from.scale);
}
/** How a joint is turned in the model at rest. */
function restTurn(skeleton: Skeleton, rest: Pose, joint: number, out: quat): void {
  quat.identity(out);
  for (let up = joint; up >= 0; up = skeleton.joints[up]?.parent ?? -1)
    quat.multiply(out, turnOf(rest, up, OTHER), out);
}
