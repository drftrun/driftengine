/**
 * Somebody watched as they are drawn, for what nobody does: a hand that is somewhere else in the next picture, a foot that slides while it stands, an arm that shakes, a knee that spins or is past where it goes, a limp.
 *
 * A clip that is right by itself says nothing of what is seen. It is mixed with another, bent onto a mark, laid on a slope and kept out of a coat, and each of those can be right and all of them together
 * throw an elbow across the room for one picture. So **it is the pose that is drawn which is watched**, after everything that is done to it, while a test plays the game, or in the game while it is made. `watchClip` does it to a
 * clip.
 *
 * `see` each picture and `found` at the end: each fault once for each joint, where it is worst, with the second it is at. A test fails with their sentences. **A cut has to be said**, or it is a leap.
 *
 * What it gives up is taste: it says that a hand went at twenty metres a second and not that a walk looks sad. What would make it wrong is somebody who is thrown by an explosion, whom it is not asked of.
 */
import type { AnimationClip, Joint } from '@driftengine/drft';

import { sampleHeld } from '../clip.ts';
import type { JointLimits } from '../limits.ts';
import type { Pose } from '../pose.ts';
import { createPose } from '../pose.ts';
import type { BodyTouch } from '../touch/bodyTouch.ts';
import { centre, inWorld, size, spot, standAt } from './bodyPlace.ts';
import type { HumanLegs } from './humanLegs.ts';
import type { JointRef, PersonJoints } from './standing.ts';
import { jointOf, places, standIn, trunkOf } from './standing.ts';
import type { GroundAt } from './unevenGround.ts';
import { Faults } from './watchFaults.ts';
import { AimWatch } from './watchAim.ts';
import type { Aimed } from './watchAim.ts';
import type { FaultKind, FigureFault, FigureFound } from './watchFaults.ts';
import { GaitWatch } from './watchGait.ts';
import { MOVES, PlaceWatch, allowed } from './watchPlaces.ts';
import { LOW, SlideWatch } from './watchSlide.ts';
import { STIRS, StirWatch } from './watchStirs.ts';
import { TurnWatch } from './watchTurns.ts';

export type { FaultKind, FigureFault, FigureFound } from './watchFaults.ts';

/** What somebody is watched against, and how much of each kind is let by. */
export interface WatchOptions {
  readonly limits?: JointLimits;
  /** What says how deep their hands are in them, with its limbs. */
  readonly touch?: BodyTouch;
  /** How high the ground is. The body's own place unless said. */
  readonly ground?: GroundAt;
  /** What is let by of each, in what its kind is told in. */
  readonly lets?: Partial<Readonly<Record<FaultKind, number>>>;
  /**
   * Joints that nothing is asked of, each with all that hangs from it: cloth, hair, what helps the skin along. **They follow what they hang from, so each fault of an arm is told again by every joint of its sleeve**, and what is shaken on purpose shakes there most. Whether they are numbers is asked all the same.
   */
  readonly leaves?: readonly JointRef[];
  /** What says how a person's legs stand: past what those do by more than is let by of `past`, a leg is told by the name of its thigh. Beside `limits`, which has nothing to say of a knee that points to its side. */
  readonly legs?: HumanLegs;
  /**
   * Told of every fault in every picture it is seen in, while it is seen: to note what somebody was doing at the moment, or to have all of them and not only the worst. `found` has each once for each joint, and only what lasted; what is told here with `isFound` is what that counts, and what is told without it was over too soon. One
   * object is written to again each time, so keep what you want of it. Nothing is made while nothing is wrong.
   */
  readonly onFault?: (fault: FigureFault) => void;
}
/** What is known of them on a picture. */
export interface WatchNow {
  /** On their feet: not in the air, not lying, not hanging. */
  readonly stands: boolean;
  /** They hold still, standing or on a knee, and have for long enough to have come to it: then a joint may go no faster and no slower than a picture ago, but for a hair. */
  readonly isStill?: boolean;
  /** They were put somewhere else, or begin anew, and nothing is asked of how they came here. */
  readonly isCut?: boolean;
  /** The pose they were given before anything was done to it: a movement as it was recorded, or mixed. What is sudden in there, a joint's turn or a fast hand, is the movement's own and is not asked after. */
  readonly told?: Pose;
  /**
   * What is in their hands, read after everything that moves either of them. **A hold is made and then somebody softens the pose**: an inertia or a mix that comes after it draws the arm back to where it was, and
   * what was laid into the first hand is beside the second. At rest nobody sees it; at every shot a gun was ten centimetres out of its hand for six pictures.
   */
  readonly holds?: readonly Hold[];
  /**
   * Limbs that are sent somewhere, and by how much they cannot be there, as `lacksOf` of a body tells it. **A limb goes as far as it can and is drawn all the same**, so a hand that is a finger's breadth from a handle, or folded against a chest for a place it cannot have, is seen and never said.
   */
  readonly reaches?: readonly Reaching[];
  /** What they aim: see `AimWatch`. */
  readonly aims?: readonly Aimed[];
}
/** One limb that is sent somewhere. */
export interface Reaching {
  readonly name: string;
  readonly lacks: { readonly tooFar: number; readonly tooNear: number };
}
/** One hand and what it has. Places are in the world. */
export interface Hold {
  readonly name: string;
  /** The joint that holds, by name or place in the skeleton. */
  readonly joint: JointRef;
  /** Where the thing itself has that joint belong. */
  readonly grip: ArrayLike<number>;
  /** Along a rail or a barrel a hand may be anywhere: which way that goes, of length one, and for how far either way, in metres. */
  readonly along?: ArrayLike<number>;
  readonly slides?: number;
  /** How far it may be off, in millimetres, where that is not what is let by of `drops`: 16 for a hand that only helps, whose elbow never quite straightens. */
  readonly lets?: number;
}

/**
 * What is let by. A joint turns otherwise than a sixtieth of a second ago by six degrees in a walk, by eleven in a run and by twenty-eight in the hardest of the engine's own blows, so thirty is no movement: lower it to
 * twelve for somebody who only walks. A fist at its fastest goes eleven metres a second and a kicked foot eighteen; and beside where it was going, which is as it went, a joint is forty millimetres off in the hardest blow there is, in a
 * sixtieth of a second.
 */
const LETS: Readonly<Record<FaultKind, number>> = {
  leaps: 45,
  races: 20,
  shakes: 2,
  jerks: 30,
  stirs: STIRS,
  slides: 120,
  limps: 15,
  crosses: 10,
  sinks: 20,
  floats: 35,
  past: 5,
  drops: 6,
  misses: 10,
  strays: 4,
  points: 4,
  inside: 14,
  lost: 0,
};
/** Ground so much higher under the heel than under the toes is the edge of a step, in metres. */
const EDGE = 0.04;
/** So often in a row a joint goes there and back before it shakes. */
const SHAKES = 5;
/** Nearer to the last picture than this, in seconds, it is none of its own: a page that draws once more between two steps of a game. */
const SHORTEST = 2e-3;
/** A foot that is deeper in the ground than this does not slide on it: that is told as deep as it is. */
const SUNK = 0.04;
/** So far at a time it is looked beside a place for the way out of the ground, in metres, and which ways. */
const ASIDE = 0.01;
const SIDES = Array.from(
  { length: 8 },
  (_, i) => [Math.cos((i * Math.PI) / 4), Math.sin((i * Math.PI) / 4)] as const,
);
/** Whoever goes faster than this, in metres a second, runs, and is off the ground between two steps for no longer than this, in seconds. */
const RUNS = 2;
const FLIES = 0.3;
/** How far the hips of a walker go up and down, in millimetres: what a limp is told beside. */
const WALKS = 45;

/** Somebody watched as they are drawn, for what nobody does. `see` every picture, and `found` at the end. */
export class FigureWatch {
  /** How many pictures it has looked at. Of nobody who was seen nothing is found either, so a test asks this too. */
  pictures = 0;
  private readonly lets: Readonly<Record<FaultKind, number>>;
  private readonly faults: Faults;
  /** Where every joint is, and where the pose they were given has it. */
  private readonly now: Float64Array;
  private readonly places: PlaceWatch;
  private readonly told: PlaceWatch;
  private isTold = false;
  private seen = 0;
  /** How long the picture before was. */
  private lasted = 0;
  private seconds = 0;
  /** Of pictures that were left out, how long they were. */
  private owes = 0;
  private readonly aims = new AimWatch();
  private readonly toes: readonly number[];
  private readonly built: readonly number[];
  /** How high the joint a foot hangs from is as they were built. */
  private readonly heels: readonly number[];
  private readonly slides = [new SlideWatch(), new SlideWatch()] as const;
  private readonly hips: number;
  /** 1 for a joint nothing is asked of. */
  private readonly leaves: Uint8Array;
  private readonly turns: TurnWatch;
  private readonly given: TurnWatch;
  private readonly gait = new GaitWatch();
  private readonly stirs: StirWatch;
  private readonly isDown: [boolean, boolean] = [false, false];
  private readonly hipsOver: [number, number] = [0, 0];
  private readonly out: [number, number] = [0, 0];
  /** Where the body was, over the ground. */
  private readonly at = new Float64Array(2);

  /** `rest` is the skeleton standing as it was built, its soles on the ground at nought. */
  constructor(
    private readonly joints: readonly Joint[],
    person: PersonJoints,
    rest: Pose,
    private readonly options: WatchOptions = {},
  ) {
    this.lets = { ...LETS, ...options.lets };
    for (const [kind, most] of Object.entries(this.lets))
      if (Number.isNaN(most))
        throw new Error(`FigureWatch: what is let by of ${kind} is no number`);
    this.faults = new Faults(options.onFault);
    this.now = new Float64Array(joints.length * 3);
    this.places = new PlaceWatch(joints.length);
    this.told = new PlaceWatch(joints.length);
    this.hips = trunkOf(joints, person).hips;
    this.leaves = new Uint8Array(joints.length);
    for (const ref of options.leaves ?? []) this.leaves[jointOf(joints, ref)] = 1;
    joints.forEach(({ parent }, j) => {
      if (parent >= 0 && this.leaves[parent] === 1) this.leaves[j] = 1;
    });
    this.turns = new TurnWatch(joints.length);
    this.stirs = new StirWatch(joints.length);
    this.given = new TurnWatch(joints.length);
    this.toes = [person.left, person.right].map(({ toe }) => jointOf(joints, toe));
    standIn(joints, rest);
    this.built = this.toes.map((j) => places[j * 3 + 1] as number);
    this.heels = this.toes.map((j) => {
      const { parent } = joints[j] as Joint;
      return parent < 0 ? 0 : (places[parent * 3 + 1] as number);
    });
  }

  /**
   * One picture more of them, as they are drawn: the pose after everything that is done to it, and where they are. One that came less than two thousandths of a second after the last is left out, and its time is in the next: measured by itself it has speeds out of all proportion.
   */
  see(
    pose: Pose,
    at: ArrayLike<number>,
    dtSec: number,
    { stands, isStill = false, isCut = false, told, holds, reaches, aims }: WatchNow,
  ): void {
    const { joints, faults, options, lets } = this;
    const isTime = Number.isFinite(dtSec) && dtSec >= 0;
    const long = (isTime ? dtSec : 0) + this.owes;
    if (this.seen > 0 && !isCut && long < SHORTEST) {
      this.owes = long;
      if (!isTime) this.lost('how long it was', -1);
      return;
    }
    this.owes = 0;
    this.pictures += 1;
    this.seconds += this.seen === 0 ? 0 : long;
    faults.next(long, this.seconds);
    if (!isTime) faults.says('lost', 'how long it was', -1, 1);
    if (this.isBroken(pose, at, told)) {
      /* What is no number is no place either, and nothing is asked of how they come from there. */
      this.begins();
      return;
    }
    if (isCut) this.begins();
    standAt(at);
    if (told !== undefined) {
      if (!this.isTold) this.told.clear();
      standIn(joints, told);
      this.stand();
      this.told.see(this.now, long, Infinity);
    }
    this.isTold = told !== undefined;
    standIn(joints, pose);
    this.stand();
    this.turned(pose, told, long);
    this.moved(long);
    this.stirs.see(this.now, long);
    if (isStill)
      for (let j = 0; j < joints.length; j += 1) {
        const by = this.stirs.by[j] as number;
        if (this.leaves[j] === 0 && by > lets.stirs) faults.says('stirs', this.nameOf(j), j, by);
      }
    if (stands) this.stood(long);
    else {
      this.gait.clear();
      for (const one of this.slides) one.forget();
    }
    this.at[0] = centre[0] as number;
    this.at[1] = centre[2] as number;
    if (holds !== undefined) for (const hold of holds) this.held(hold);
    if (reaches !== undefined) for (const one of reaches) this.misses(one);
    if (aims !== undefined) for (const one of aims) this.aimed(one, long);
    const { limits, touch, legs } = options;
    if (legs !== undefined) this.legs(legs, pose);
    if (limits !== undefined)
      for (let j = 0; j < joints.length; j += 1) {
        if (this.leaves[j] === 1 || !limits.has(j) || limits.modeOf(j) === 'off') continue;
        const past = limits.pastOf(j, pose.rotation, j * 4);
        if (past > lets.past) faults.says('past', this.nameOf(j), j, past);
      }
    if (touch !== undefined) {
      touch.skeleton.applyPose(pose);
      for (const name of touch.names) {
        const deep = touch.deepest(name).depth * 1000;
        if (deep > lets.inside) faults.says('inside', name, -1, deep);
      }
    }
    this.seen += 1;
    this.lasted = long;
  }

  /** Everything that was wrong so far, the longest and the worst first; nothing where nothing was. */
  found(): readonly FigureFound[] {
    return this.faults.found(this.lets);
  }

  /** The same with each fault told once, by the joint that made it so, the one that turned or the highest that went, with what it took along in `hangs`. For whoever reads it; `found` has every joint by itself. */
  causes(): readonly FigureFound[] {
    return this.faults.causes(
      this.lets,
      this.joints.map(({ parent }) => parent),
    );
  }

  /** Nothing was seen yet. */
  clear(): void {
    this.faults.clear();
    this.begins();
    this.seconds = this.pictures = this.owes = 0;
  }

  /** Nothing is asked of how they came to where they are now. */
  private begins(): void {
    this.aims.forget();
    this.seen = this.lasted = 0;
    this.isTold = false;
    this.faults.breaks();
    this.places.clear();
    this.told.clear();
    this.turns.clear();
    this.given.clear();
    this.stirs.clear();
    this.gait.clear();
    for (const one of this.slides) one.forget();
  }

  private nameOf(j: number): string {
    return this.joints[j]?.name ?? `joint ${j}`;
  }

  /** What is no number of what it was told, by the joint whose own it is: all that hangs from that is nowhere as well. */
  private isBroken(pose: Pose, at: ArrayLike<number>, told: Pose | undefined): boolean {
    let isAny = false;
    let sum = 0;
    for (let c = 0; c < 16; c += 1) sum += at[c] as number;
    if (!Number.isFinite(sum)) {
      isAny = true;
      this.faults.says('lost', 'where they are', -1, 1);
    }
    for (let j = 0; j < this.joints.length; j += 1) {
      if (!isWhole(pose, j)) {
        isAny = true;
        this.faults.says('lost', this.nameOf(j), j, 1);
      }
      if (told === undefined || isWhole(told, j)) continue;
      isAny = true;
      this.faults.says('lost', `${this.nameOf(j)}, as it was told`, j, 1);
    }
    return isAny;
  }
  /** Said of a picture that is left out. */
  private lost(name: string, joint: number): void {
    this.faults.next(0, this.seconds);
    this.faults.says('lost', name, joint, 1);
  }

  /** Every joint of the pose that was read last where it is in the world, into `now`. */
  private stand(): void {
    const { now } = this;
    for (let j = 0; j < this.joints.length; j += 1) {
      inWorld(places[j * 3] as number, places[j * 3 + 1] as number, places[j * 3 + 2] as number);
      for (let c = 0; c < 3; c += 1) now[j * 3 + c] = spot[c] as number;
    }
  }

  /** How suddenly every joint turns otherwise than it did, beside what it was given. */
  private turned(pose: Pose, told: Pose | undefined, dt: number): void {
    const { turns, given, lets } = this;
    turns.see(pose.rotation, dt);
    if (told !== undefined) given.see(told.rotation, dt);
    const far = lets.jerks * allowed(dt, this.lasted);
    for (let j = 0; j < turns.jumps.length; j += 1) {
      if (this.leaves[j] === 1) continue;
      const more =
        (turns.jumps[j] as number) - (told === undefined ? 0 : (given.jumps[j] as number));
      if (more > far) this.faults.says('jerks', this.nameOf(j), j, more);
    }
  }

  /** How every joint came here from the picture before, beside how the pose they were given did. */
  private moved(dt: number): void {
    const { joints, now, places: drawn, told, faults, lets, isTold, leaves } = this;
    /* A joint that is so far to either side of its middle is off the way it was going by four times that. */
    drawn.see(now, dt, lets.shakes * 4);
    /* Two pictures of a slow machine are as far apart as a bend is long by the square of it. */
    const by = allowed(dt, this.lasted);
    const far = lets.leaps * by;
    for (let j = 0; j < joints.length; j += 1) {
      if (leaves[j] === 1) continue;
      const fast = drawn.fast[j] as number;
      if (fast > lets.races) faults.says('races', this.nameOf(j), j, fast);
      /* Told to do something else from this picture on, they go over to it: how the new movement comes is nothing it can be held against, and they may go as far as the hardest there is. */
      const isAnother = isTold && told.another[j] === 1;
      const mm = (drawn.off[j] as number) - (isTold && !isAnother ? (told.own[j] as number) : 0);
      if (mm > (isAnother ? Math.max(far, MOVES * by) : far))
        faults.says('leaps', this.nameOf(j), j, mm);
      if ((drawn.flips[j] as number) >= SHAKES)
        faults.says('shakes', this.nameOf(j), j, (drawn.off[j] as number) / 4);
    }
  }

  /** A limb that is sent where it cannot be, by which end of its reach that is. */
  private misses({ name, lacks: { tooFar, tooNear } }: Reaching): void {
    const [far, near] = [tooFar * 1000, tooNear * 1000];
    if (far > this.lets.misses) this.faults.says('misses', `${name}, too far`, -1, far);
    if (near > this.lets.misses) this.faults.says('misses', `${name}, too near`, -1, near);
  }
  /** How far a hand is from where what it has says it belongs. */
  private held({ name, joint, grip, along, slides = 0, lets = this.lets.drops }: Hold): void {
    const j = jointOf(this.joints, joint);
    let [x, y, z] = [0, 1, 2].map((c) => (this.now[j * 3 + c] as number) - (grip[c] as number)) as [
      number,
      number,
      number,
    ];
    if (along !== undefined) {
      const on = x * (along[0] as number) + y * (along[1] as number) + z * (along[2] as number);
      const more = Math.max(0, Math.abs(on) - slides) * Math.sign(on) - on;
      x += (along[0] as number) * more;
      y += (along[1] as number) * more;
      z += (along[2] as number) * more;
    }
    const mm = Math.sqrt(x * x + y * y + z * z) * 1000;
    if (mm > lets) this.faults.says('drops', name, j, mm);
  }
  private aimed(one: Aimed, long: number): void {
    this.aims.see(one, long, AIMS);
    for (const kind of ['strays', 'points'] as const)
      if (AIMS[kind] > this.lets[kind]) this.faults.says(kind, one.name, -1, AIMS[kind]);
  }
  /** Legs that are nobody's: how far past what a person's do. */
  private legs(legs: HumanLegs, pose: Pose): void {
    for (const which of [0, 1] as const) {
      const past = legs.pastOf(pose, which);
      const thigh = legs.thighOf(which);
      if (past > this.lets.past)
        this.faults.says('past', `${this.nameOf(thigh)}, for a person's leg`, thigh, past);
    }
  }

  /**
   * How deep a place is in the ground: the shortest way out of it, up or to a side, in metres, where up is that far. **A toe that is a centimetre in the face of a step is a centimetre in it**, and was told as in the ground by all of the step's height.
   */
  private deepIn(x: number, y: number, z: number, up: number): number {
    const { ground } = this.options;
    if (ground === undefined) return up;
    for (let out = ASIDE; out < up; out += ASIDE)
      for (const [wx, wz] of SIDES)
        if (ground(x + wx * out, z + wz * out, y + 0.5) <= y + ASIDE) return out;
    return up;
  }

  /** Feet on the ground: neither in it, nor over it, nor going along it. */
  private stood(dt: number): void {
    const { now, toes, built, options, isDown, hipsOver, out, faults, lets } = this;
    const own = centre[1] as number;
    const hips = now[this.hips * 3 + 1] as number;
    let over = Infinity;
    let isLevel = true;
    for (let i = 0 as 0 | 1; i < 2; i = (i + 1) as 0 | 1) {
      const j = toes[i] as number;
      const x = now[j * 3] as number;
      const y = now[j * 3 + 1] as number;
      const z = now[j * 3 + 2] as number;
      const under = options.ground?.(x, z, y + 0.5) ?? own;
      if (!Number.isFinite(under)) {
        /* There is none under this foot. */
        isDown[i] = isLevel = false;
        (this.slides[i] as SlideWatch).forget();
        continue;
      }
      const high = y - under - (built[i] as number);
      over = Math.min(over, high);
      /* One that stands on the edge of a step has its toes over the drop, and its heel or the ball of it on the stone. */
      const heel = (this.joints[j] as Joint).parent;
      if (over > 0 && heel >= 0) {
        const hy = now[heel * 3 + 1] as number;
        const below =
          options.ground?.(now[heel * 3] as number, now[heel * 3 + 2] as number, hy + 0.5) ?? own;
        if (below > under + EDGE)
          over = Math.min(
            over,
            hy - below - (this.heels[i] as number),
            y - below - (built[i] as number),
          );
      }
      isDown[i] = high <= LOW;
      hipsOver[i] = (hips - under) * 1000;
      /* To their left is +x of the body, and the left foot is the first. */
      out[i] =
        ((places[j * 3] as number) - (places[this.hips * 3] as number)) *
        size *
        1000 *
        (i === 0 ? 1 : -1);
      const deep =
        -high * 1000 > lets.sinks ? this.deepIn(x, y - (built[i] as number), z, -high) : 0;
      if (deep * 1000 > lets.sinks) faults.says('sinks', this.nameOf(j), j, deep * 1000);
      /* So far in it is in the face of a step, on its way through, and stands on nothing there. */
      const isIn = high < -SUNK;
      if (isIn) (this.slides[i] as SlideWatch).forget();
      const slides = dt > 0 && !isIn ? (this.slides[i] as SlideWatch).see(x, z, high, dt) : 0;
      if (slides > lets.slides) faults.says('slides', this.nameOf(j), j, slides);
    }
    if (over * 1000 > lets.floats && over < Infinity) {
      const x = (centre[0] as number) - (this.at[0] as number);
      const z = (centre[2] as number) - (this.at[1] as number);
      const runs = this.seen > 0 && dt > 0 && Math.sqrt(x * x + z * z) / dt > RUNS;
      if (runs) faults.says('floats', 'feet', -1, over * 1000, FLIES);
      else faults.says('floats', 'feet', -1, over * 1000);
    }
    const { gait } = this;
    gait.see(isDown, hipsOver, out, isLevel && Math.abs(hipsOver[0] - hipsOver[1]) < 20);
    const limps = lets.limps * Math.max(1, gait.bounce / WALKS);
    if (gait.uneven > limps) faults.says('limps', this.nameOf(this.hips), this.hips, gait.uneven);
    if (gait.apart > lets.limps * 3) faults.says('limps', 'feet', -1, gait.apart);
    for (let i = 0 as 0 | 1; i < 2; i = (i + 1) as 0 | 1) {
      const far = gait.over[i];
      if (far > lets.crosses)
        faults.says('crosses', this.nameOf(toes[i] as number), toes[i] as number, far);
    }
  }
}

/** Whether all that a pose says of a joint is a number. */
function isWhole({ rotation: r, translation: t, scale: s }: Pose, j: number): boolean {
  let sum = 0;
  for (let c = 0; c < 4; c += 1) sum += r[j * 4 + c] as number;
  for (let c = 0; c < 3; c += 1) sum += (t[j * 3 + c] as number) + (s[j * 3 + c] as number);
  return Number.isFinite(sum);
}

/** A clip watched from its beginning to its end, standing where it is made: what is wrong with it as `FigureWatch` finds it. `rest` is the pose of what it says nothing of. */
export function watchClip(
  clip: AnimationClip,
  watch: FigureWatch,
  rest: Pose,
  stands = true,
  rate = 60,
): readonly FigureFound[] {
  const pose = createPose(rest.rotation.length / 4);
  watch.clear();
  const last = Math.max(0, Math.round(clip.durationSec * rate));
  for (let f = 0; f <= last; f += 1) {
    pose.translation.set(rest.translation);
    pose.rotation.set(rest.rotation);
    pose.scale.set(rest.scale);
    sampleHeld(clip, Math.min(f / rate, clip.durationSec), pose);
    watch.see(pose, HERE, 1 / rate, { stands });
  }
  return watch.found();
}
const HERE = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
const AIMS = { strays: 0, points: 0 };
