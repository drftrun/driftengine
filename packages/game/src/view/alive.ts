/**
 * People kept alive as they are drawn: somebody who stands at ease on one leg, a body that breathes and stirs, feet that stay where they
 * stand, a head and limbs that weigh something, and a head that looks at whoever matters.
 *
 * **Drawing only.** It reads where the run has somebody and what they are doing, and writes nothing the run can read: the place of
 * a body, what it hits and what a saved game holds are the same with it and without. So it needs no settling between computers,
 * and what it costs is that a foot in the picture may be a hand's breadth from where a rule that measured the motion would have it.
 *
 * What is said here is only what it means in a game: who is on their feet, who has let go of themselves, which limb strikes and
 * whom a head turns to. The five themselves are the engine's, in `@driftengine/animation`.
 */
import {
  AwakeHead,
  EasyStance,
  Jolt,
  LimbWeight,
  QuietBody,
  SteadyFeet,
  UnevenGround,
  createPose,
} from '@driftengine/animation';
import type { GroundAt, JointLimits, Pose, Skeleton, WallAt } from '@driftengine/animation';
import { BODY_STATIC } from '@driftengine/physics';
import type { Fighter } from '../fight/fighter.ts';
import { heightAt } from '../fight/hits.ts';
import { knownFighter } from '../fight/pair.ts';
import { noTurns } from '../people/handMade.ts';
import { PERSON_GRIP, PERSON_PARTS, restOfRig } from '../people/limits.ts';
import type { Motion } from '../people/motions.ts';
import { applyRow, applyTurns, createPlaced } from '../people/posture.ts';
import type { Placed, Row } from '../people/posture.ts';
import { JOINTS, SKELETON_JOINTS, indexOf } from '../people/rig.ts';
import type { Rig } from '../people/rig.ts';
import type { AnimationData } from '../project/types.ts';
import type { Walker } from '../runtime/character.ts';
import type { Play } from '../runtime/play.ts';
import type { Thing } from '../runtime/thing.ts';
import { ARMS, atEase, attend, firmOf, looseness, onFeet, whoOf } from './bearing.ts';
import { between } from './placing.ts';
import { inTheirWay, underfoot } from './underfoot.ts';

const HIPS = indexOf('hips');
const LEGS = (['left', 'right'] as const).flatMap((side) =>
  (['UpperLeg', 'LowerLeg', 'Foot', 'Toe'] as const).map((one) => indexOf(`${side}${one}`)),
);

/** Past this from whoever watches, in metres, nobody sees a head turn: they are drawn as their motion has them. */
const SEEN = 30;
/** For how many frames whoever is looked at is looked at, at least. */
const LOOKS = 24;
/** What begins in less than this, in seconds, is a blow that somebody takes. */
const STRUCK = 0.06;
/** How long a leg with far to go for it takes, in seconds, and how far that is for any joint of it, in radians. */
const COMES = 11 / 60;
const FAR = 0.55;
/** Whoever has their hips lower than this, of how high they were built, sits, kneels or lies, and has no weight to shift. */
const LOW = 0.75;
/** How far whoever they fight pushes a foot of theirs before it steps aside, in metres. */
const GIVES = 0.03;
/** Of their health, what they have left as they begin to be out of breath for it. */
const WORN = 0.6;

/** What somebody's motion is this frame, as whoever poses them knows it. One object, written to again for each of them. */
export interface Posed {
  motion: Motion;
  handMade: AnimationData | null;
  /** A clip out of a file is being played, which nobody here knows anything of. */
  clip: boolean;
  /** It was set, by the maker or by a rule, and not seen from how they move. */
  asked: boolean;
  /** The legs go one way and the chest looks another, with the arms after it. */
  aims: boolean;
  /** Its hands are on something, as an oar or what it carries, and go just where they are told. */
  holds: boolean;
  /** It does something else than in the last frame. */
  begun: boolean;
  /** How long what it did before takes to go, in seconds, and how much of it is still in `shown`, from 1 down. */
  fade: number;
  left: number;
  /** The posture it has by itself, where it is one; and where it is not, the pose. */
  row: Row | null;
  pose: Pose;
  /** What it would be drawn in, and where. */
  shown: Pose;
  at: Float32Array;
  /** How far over the ground from there they were drawn in the last frame, to be out of whom they fight: see `drawApart`. */
  asideX: number;
  asideZ: number;
}

/** What is kept about one body. */
interface Own {
  readonly ease: EasyStance;
  readonly quiet: QuietBody;
  readonly feet: SteadyFeet;
  readonly weight: LimbWeight;
  readonly head: AwakeHead;
  readonly jolt: Jolt;
  readonly uneven: UnevenGround;
  /** Whether they are on their feet, how much they had taken of blows as they were drawn last, and how fast they were coming down. */
  on: boolean;
  taken: number;
  falls: number;
  /** What they look at, and whether at anything. */
  isSeeing: boolean;
  readonly sees: Float64Array;
  readonly pose: Pose;
  readonly told: Placed;
  /** How its joints were turned as it was drawn last, and as the last motion ended, for legs that have yet to come down. */
  readonly last: Float32Array;
  readonly legs: Float32Array;
  comes: number;
  /** What it stood on last, and whom it looks at and for how many frames more. */
  ground: Thing | null;
  looks: Thing | null;
  looking: number;
  /** The last frame it was drawn in. Nothing is kept over one it was not. */
  frame: number;
}

const feetNow = {
  on: true,
  left: 0,
  told: null as Pose | null,
  ownPlaces: 0,
  wall: undefined as WallAt | undefined,
};
const weightNow = { amount: 1, loose: 0, firm: 0 };
const easeNow = { amount: 0, pace: 1 };
const quietNow = { amount: 1, worn: 0, stands: true, firm: 0 };
const headNow = { awake: 1, follows: 1, to: null as Float64Array | null };
const backNow = {} as { limits: JointLimits | undefined; gives: number | undefined };
const place = new Float64Array(3);
const ground = new Float32Array(16);
const aside = new Float32Array(16);
const standing = new Float64Array(16);

export class Alive {
  private readonly all = new WeakMap<Skeleton, Own>();
  private frame = 0;
  /** Where the picture is seen from, or null where nobody says. */
  eye: ArrayLike<number> | null = null;

  /** `headOf` puts where somebody's head was drawn last into what it is given, and answers false where nobody drew it. */
  constructor(private readonly headOf: (thing: Thing, out: Float64Array) => boolean) {}

  /** Another frame is drawn. */
  next(): void {
    this.frame += 1;
  }

  /** The pose somebody is drawn in: `posed.shown` itself where there is nothing to do to it, or a pose of this one's own. */
  step(
    play: Play,
    thing: Thing,
    rig: Rig,
    skeleton: Skeleton,
    posed: Posed,
    alpha: number,
    dt: number,
  ): Pose {
    const { shown, at } = posed;
    const weight = thing.number('person', 'weight');
    const awake = thing.number('person', 'awake');
    const steady = thing.on('person', 'steady');
    /* Nor while a scene is only looked at: whoever poses somebody by hand has to see what they pose. */
    const breathes = thing.number('person', 'breathes');
    const eases = thing.number('person', 'eases');
    const none = !steady && weight <= 0 && awake <= 0 && breathes <= 0 && eases <= 0;
    if (play.tick === 0 || none || this.unseen(at)) return shown;
    const own = this.ownOf(thing, rig, skeleton);
    const fighter = knownFighter(thing);
    const walker = thing.memory.get('walker') as Walker | undefined;
    const { pose } = own;
    pose.translation.set(shown.translation);
    pose.rotation.set(shown.rotation);
    pose.scale.set(shown.scale);

    if (own.frame !== this.frame - 1) {
      own.feet.settle();
      own.weight.settle();
      own.head.settle();
      own.quiet.settle();
      own.ease.settle();
      own.jolt.forget();
      own.uneven.settle();
      own.taken = fighter?.taken ?? 0;
      own.falls = 0;
      own.comes = 0;
    } else if (posed.begun) own.feet.begin();
    own.frame = this.frame;
    const on = onFeet(thing, fighter, walker, posed);
    const firm = posed.holds ? ARMS : firmOf(fighter, posed);

    const pace = on ? atEase(fighter, posed) : 0;
    easeNow.amount = pace > 0 ? eases : 0;
    easeNow.pace = pace;
    own.ease.step(pose, dt, easeNow);

    quietNow.amount = breathes;
    quietNow.worn = wornOf(thing, fighter);
    quietNow.stands = on && (pose.translation[1] as number) > (rig.at[HIPS]?.[1] ?? 0) * LOW;
    quietNow.firm = firm;
    own.quiet.step(pose, dt, quietNow);

    own.on = on;
    if (weight > 0) {
      this.jolted(thing, fighter, walker, own);
      own.jolt.step(dt);
      own.jolt.apply(pose, at, Math.min(1, weight));
    }

    if (steady) {
      let { left } = posed;
      feetNow.told =
        left <= 0 ? shown : posed.row === null ? posed.pose : this.alone(own, rig, posed.row);
      /* Whoever is hit is bent by the blow at once. A leg that has far to go for it weighs more, and takes its time. */
      if (posed.begun && posed.fade < STRUCK && turnsFar(own.last, feetNow.told)) {
        own.comes = COMES;
        own.legs.set(own.last);
      }
      if (own.comes > 0) {
        own.comes = Math.max(0, own.comes - dt);
        const u = own.comes / COMES;
        const still = u * u * (3 - 2 * u);
        for (const j of LEGS) turnedBack(pose.rotation, own.legs, j * 4, still);
        left = Math.max(left, still);
      }
      if (left <= 0) feetNow.told = null;
      feetNow.left = left;
      /* As the pose comes in, so do the places of its feet. */
      const isOwn = posed.motion.ownPlaces === true && !posed.clip && posed.handMade === null;
      feetNow.ownPlaces = isOwn ? 1 - left : 0;
      feetNow.on = on;
      /* The feet alone know that the body was drawn aside, and step for it if they must. A limb that knew would be left behind by it. */
      const stood = asideOf(at, posed.asideX, posed.asideZ);
      const stands = this.onGround(play, thing, walker, own, stood, alpha);
      /* On whatever goes, their feet are told where they are on that, and walls stand in the world. */
      feetNow.wall = own.ground === null ? inTheirWay(play, thing) : undefined;
      own.feet.step(pose, stands, dt, feetNow);
    }

    weightNow.amount = weight;
    weightNow.loose = looseness(fighter, walker);
    weightNow.firm = firm;
    own.weight.step(pose, at, dt, weightNow);

    attend(fighter, posed, headNow);
    headNow.awake *= awake;
    headNow.follows *= Math.min(1, awake);
    headNow.to = headNow.follows > 0 && this.looksAt(play, thing, fighter, own) ? place : null;
    own.isSeeing = headNow.to !== null;
    if (own.isSeeing) own.sees.set(place);
    own.head.step(pose, at, dt, headNow);
    own.last.set(pose.rotation);
    return pose;
  }

  /**
   * The feet of somebody back where `step` had them stand in this frame, once their joints were kept, their hands laid and the two who fight
   * drawn out of each other: all of that takes a standing foot along. Answers whether it changed the pose. `isPushed` says that what was done last
   * was somebody else in the way of their legs, which a foot steps aside for.
   */
  putBack(
    play: Play,
    thing: Thing,
    skeleton: Skeleton,
    pose: Pose,
    at: Float32Array,
    limits: JointLimits | undefined,
    isPushed: boolean,
    alpha: number,
  ): boolean {
    const own = this.all.get(skeleton);
    if (own === undefined || own.frame !== this.frame || !thing.on('person', 'steady'))
      return false;
    const walker = thing.memory.get('walker') as Walker | undefined;
    backNow.limits = limits;
    backNow.gives = isPushed ? GIVES : undefined;
    return own.feet.putBack(pose, this.onGround(play, thing, walker, own, at, alpha), backNow);
  }

  /**
   * Somebody on the ground as it is, last of all that is done to them: up and down stairs, along a slope, and off the edge of a step. Answers whether it
   * changed the pose.
   */
  laid(
    play: Play,
    thing: Thing,
    skeleton: Skeleton,
    pose: Pose,
    at: Float32Array,
    limits: JointLimits | undefined,
    dt: number,
  ): boolean {
    const own = this.all.get(skeleton);
    if (own === undefined || own.frame !== this.frame || !thing.on('person', 'steady'))
      return false;
    const under = own.on ? underfoot(play, thing, at) : null;
    groundNow.on = under !== null;
    groundNow.ground = under ?? NOWHERE;
    groundNow.limits = limits;
    return own.uneven.lay(pose, at, dt, groundNow);
  }

  /** How steep the ground is that somebody walks over, as they were drawn last: height for each metre along their way. */
  slopeOf(skeleton: Skeleton): number {
    const own = this.all.get(skeleton);
    return own !== undefined && own.on ? own.uneven.slope : 0;
  }

  /** What somebody looks at, a place in the world, or null: for their eyes, which go after it with the head. */
  sees(skeleton: Skeleton): ArrayLike<number> | null {
    const own = this.all.get(skeleton);
    return own !== undefined && own.frame === this.frame && own.isSeeing ? own.sees : null;
  }

  /** A blow that somebody took since the picture before, and a landing. */
  private jolted(
    thing: Thing,
    fighter: Fighter | undefined,
    walker: Walker | undefined,
    own: Own,
  ): void {
    if (walker?.stepped === true) {
      if (!walker.grounded) own.falls = Math.max(0, -walker.controller.velY);
      else if (own.falls > 0) {
        if (own.falls > HARD) own.jolt.land(own.falls);
        own.falls = 0;
      }
    }
    if (fighter === undefined) return;
    const took = fighter.taken - own.taken;
    own.taken = fighter.taken;
    const by = fighter.foe;
    if (took <= 0 || by == null || fighter.state === 'down') return;
    const s = Math.sin(by.heading);
    const c = Math.cos(by.heading);
    const much = Math.min(1.4, 0.35 + took / 30);
    const tall = thing.number('person', 'height') || 1.75;
    struck[0] = thing.x - s * 0.12;
    struck[1] =
      fighter.floor + fighter.y + (by.move === null ? tall * 0.62 : heightAt(by.move, tall));
    struck[2] = thing.z - c * 0.12;
    goes[0] = s * much;
    goes[2] = c * much;
    own.jolt.hit(struck, goes);
  }

  private ownOf(thing: Thing, rig: Rig, skeleton: Skeleton): Own {
    const known = this.all.get(skeleton);
    if (known !== undefined) return known;
    const told = createPlaced(createPose(JOINTS.length));
    applyTurns(rig, STILL, [0, 0, 0], told);
    const own: Own = {
      ease: new EasyStance(SKELETON_JOINTS, PERSON_PARTS, restOfRig(rig), { seed: thing.serial }),
      quiet: new QuietBody(SKELETON_JOINTS, PERSON_PARTS, restOfRig(rig), {
        seed: thing.serial,
        grip: PERSON_GRIP,
      }),
      feet: new SteadyFeet(SKELETON_JOINTS, PERSON_PARTS, told.pose),
      weight: new LimbWeight(SKELETON_JOINTS, PERSON_PARTS),
      head: new AwakeHead(SKELETON_JOINTS, PERSON_PARTS, thing.serial),
      jolt: new Jolt(SKELETON_JOINTS, PERSON_PARTS),
      uneven: new UnevenGround(SKELETON_JOINTS, PERSON_PARTS, told.pose),
      on: false,
      taken: 0,
      falls: 0,
      isSeeing: false,
      sees: new Float64Array(3),
      pose: createPose(JOINTS.length),
      told,
      last: new Float32Array(JOINTS.length * 4),
      legs: new Float32Array(JOINTS.length * 4),
      comes: 0,
      ground: null,
      looks: null,
      looking: 0,
      frame: -2,
    };
    this.all.set(skeleton, own);
    return own;
  }

  /** A posture by itself, with nothing of the one before in it: where its feet go is only known once it is posed. */
  private alone(own: Own, rig: Rig, row: Row): Pose {
    applyRow(rig, row, own.told);
    return own.told.pose;
  }

  private unseen(at: Float32Array): boolean {
    const { eye } = this;
    if (eye === null) return false;
    const x = (at[12] as number) - (eye[0] as number);
    const y = (at[13] as number) - (eye[1] as number);
    const z = (at[14] as number) - (eye[2] as number);
    return x * x + y * y + z * z > SEEN * SEEN;
  }

  /**
   * Where a body is in whatever it stands on. On a lift, a ferry or a cart the ground itself goes, and feet held to the world
   * would be left behind by it and step all the way.
   */
  private onGround(
    play: Play,
    thing: Thing,
    walker: Walker | undefined,
    own: Own,
    at: Float32Array,
    alpha: number,
  ): ArrayLike<number> {
    let on = thing.parent ?? null;
    const body = walker?.controller.groundBody ?? -1;
    if (on === null && body >= 0 && play.solids.world.bodies.type[body] !== BODY_STATIC)
      on = play.solids.ownerOf(body) ?? null;
    if (on !== own.ground) own.feet.settle();
    own.ground = on;
    if (on === null) return at;
    between(on, alpha, ground, 0);
    /* Turned and moved with it, and not made larger: a lift is a box as wide as its scale. */
    for (let c = 0; c < 3; c += 1) {
      const size =
        Math.hypot(
          ground[c * 4] as number,
          ground[c * 4 + 1] as number,
          ground[c * 4 + 2] as number,
        ) || 1;
      for (let r = 0; r < 3; r += 1) ground[c * 4 + r] = (ground[c * 4 + r] as number) / size;
    }
    for (let c = 0; c < 4; c += 1) {
      const last = c === 3;
      const x = (at[c * 4] as number) - (last ? (ground[12] as number) : 0);
      const y = (at[c * 4 + 1] as number) - (last ? (ground[13] as number) : 0);
      const z = (at[c * 4 + 2] as number) - (last ? (ground[14] as number) : 0);
      for (let r = 0; r < 3; r += 1)
        standing[c * 4 + r] =
          (ground[r * 4] as number) * x +
          (ground[r * 4 + 1] as number) * y +
          (ground[r * 4 + 2] as number) * z;
    }
    return standing;
  }

  /** Where the head of whoever somebody looks at is, into `place`, or false where they look at nobody. */
  private looksAt(play: Play, thing: Thing, fighter: Fighter | undefined, own: Own): boolean {
    own.looking -= 1;
    if (own.looking <= 0 || own.looks?.shown !== true) {
      own.looking = LOOKS;
      own.looks = whoOf(play, thing, fighter);
    }
    const { looks } = own;
    if (looks === null) return false;
    if (this.headOf(looks, place)) return true;
    place[0] = looks.x;
    place[1] = looks.y + (looks.components.has('character') ? 1.5 : 0);
    place[2] = looks.z;
    return true;
  }
}

const STILL = noTurns(JOINTS.length);
const NOWHERE = (): number => Number.NaN;
const groundNow = {
  on: false,
  ground: NOWHERE as GroundAt,
  limits: undefined as JointLimits | undefined,
};
const struck = new Float64Array(3);
const goes = new Float64Array(3);
/** Coming down slower than this, in metres a second, is a step and no landing. */
const HARD = 2.2;

/** Where a body is, so far aside over the ground: one place, written over by the next that asks. */
export function asideOf(at: Float32Array, x: number, z: number): Float32Array {
  aside.set(at);
  aside[12] = (at[12] as number) + x;
  aside[14] = (at[14] as number) + z;
  return aside;
}

/** How out of breath somebody is: whoever fights and has little left. */
function wornOf(thing: Thing, fighter: Fighter | undefined): number {
  if (fighter === undefined) return 0;
  const left = fighter.health / Math.max(1, thing.number('fighter', 'health'));
  return Math.min(1, Math.max(0, (WORN - left) / WORN));
}

/** Whether any joint of the legs has farther to go than a blow can take it in a frame or two. */
function turnsFar(was: Float32Array, { rotation }: Pose): boolean {
  for (const j of LEGS) {
    let dot = 0;
    for (let c = j * 4; c < j * 4 + 4; c += 1) dot += (was[c] as number) * (rotation[c] as number);
    if (2 * Math.acos(Math.min(1, Math.abs(dot))) > FAR) return true;
  }
  return false;
}

/** A joint's turn brought back towards what it was, the short way. */
function turnedBack(now: Float32Array, was: Float32Array, o: number, share: number): void {
  let dot = 0;
  for (let c = 0; c < 4; c += 1) dot += (now[o + c] as number) * (was[o + c] as number);
  const sign = dot < 0 ? -1 : 1;
  const angle = Math.acos(Math.min(1, dot * sign));
  const sin = Math.sin(angle);
  const a = sin < 1e-4 ? 1 - share : Math.sin((1 - share) * angle) / sin;
  const b = (sin < 1e-4 ? share : Math.sin(share * angle) / sin) * sign;
  let size = 0;
  for (let c = 0; c < 4; c += 1) {
    const x = (now[o + c] as number) * a + (was[o + c] as number) * b;
    now[o + c] = x;
    size += x * x;
  }
  size = 1 / (Math.sqrt(size) || 1);
  for (let c = 0; c < 4; c += 1) now[o + c] = (now[o + c] as number) * size;
}
