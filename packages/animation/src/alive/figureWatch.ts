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
import type { PersonJoints } from './standing.ts';
import { jointOf, places, standIn, trunkOf } from './standing.ts';
import type { GroundAt } from './unevenGround.ts';
import { Faults } from './watchFaults.ts';
import type { FaultKind, FigureFault, FigureFound } from './watchFaults.ts';
import { GaitWatch } from './watchGait.ts';
import { PlaceWatch } from './watchPlaces.ts';
import { LOW, SlideWatch } from './watchSlide.ts';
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
   * Told of every fault in every picture it is seen in, while it is seen: to note what somebody was doing at the moment, or to have all of them and not only the worst. `found` has each once for each joint, and only what lasted; what is told here with `isFound` is what that counts, and what is told without it was over too soon. One
   * object is written to again each time, so keep what you want of it. Nothing is made while nothing is wrong.
   */
  readonly onFault?: (fault: FigureFault) => void;
}
/** What is known of them on a picture. */
export interface WatchNow {
  /** On their feet: not in the air, not lying, not hanging. */
  readonly stands: boolean;
  /** They were put somewhere else, or begin anew, and nothing is asked of how they came here. */
  readonly isCut?: boolean;
  /** The pose they were given before anything was done to it: a movement as it was recorded, or mixed. What is sudden in there, a joint's turn or a fast hand, is the movement's own and is not asked after. */
  readonly told?: Pose;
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
  slides: 120,
  limps: 15,
  crosses: 10,
  sinks: 20,
  floats: 35,
  past: 5,
  inside: 14,
  lost: 0,
};
/** So often in a row a joint goes there and back before it shakes. */
const SHAKES = 5;
/** Nearer to the last picture than this, in seconds, it is none of its own: a page that draws once more between two steps of a game. */
const SHORTEST = 2e-3;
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
  private seconds = 0;
  /** Of pictures that were left out, how long they were. */
  private owes = 0;
  private readonly toes: readonly number[];
  private readonly built: readonly number[];
  private readonly slides = [new SlideWatch(), new SlideWatch()] as const;
  private readonly hips: number;
  private readonly turns: TurnWatch;
  private readonly given: TurnWatch;
  private readonly gait = new GaitWatch();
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
    this.turns = new TurnWatch(joints.length);
    this.given = new TurnWatch(joints.length);
    this.toes = [person.left, person.right].map(({ toe }) => jointOf(joints, toe));
    standIn(joints, rest);
    this.built = this.toes.map((j) => places[j * 3 + 1] as number);
  }

  /**
   * One picture more of them, as they are drawn: the pose after everything that is done to it, and where they are. One that came less than two thousandths of a second after the last is left out, and its time is in the next: measured by itself it has speeds out of all proportion.
   */
  see(
    pose: Pose,
    at: ArrayLike<number>,
    dtSec: number,
    { stands, isCut = false, told }: WatchNow,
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
    if (stands) this.stood(long);
    else {
      this.gait.clear();
      for (const one of this.slides) one.forget();
    }
    this.at[0] = centre[0] as number;
    this.at[1] = centre[2] as number;
    const { limits, touch } = options;
    if (limits !== undefined)
      for (let j = 0; j < joints.length; j += 1) {
        if (!limits.has(j) || limits.modeOf(j) === 'off') continue;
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
  }

  /** Everything that was wrong so far, the longest and the worst first; nothing where nothing was. */
  found(): readonly FigureFound[] {
    return this.faults.found(this.lets);
  }

  /** Nothing was seen yet. */
  clear(): void {
    this.faults.clear();
    this.begins();
    this.seconds = this.pictures = this.owes = 0;
  }

  /** Nothing is asked of how they came to where they are now. */
  private begins(): void {
    this.seen = 0;
    this.isTold = false;
    this.faults.breaks();
    this.places.clear();
    this.told.clear();
    this.turns.clear();
    this.given.clear();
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
    const far = lets.jerks * Math.max(1, (dt * 60) ** 2);
    for (let j = 0; j < turns.jumps.length; j += 1) {
      const more =
        (turns.jumps[j] as number) - (told === undefined ? 0 : (given.jumps[j] as number));
      if (more > far) this.faults.says('jerks', this.nameOf(j), j, more);
    }
  }

  /** How every joint came here from the picture before, beside how the pose they were given did. */
  private moved(dt: number): void {
    const { joints, now, places: drawn, told, faults, lets, isTold } = this;
    drawn.see(now, dt, lets.shakes);
    /* Two pictures of a slow machine are as far apart as a bend is long by the square of it. */
    const far = lets.leaps * Math.max(1, (dt * 60) ** 2);
    for (let j = 0; j < joints.length; j += 1) {
      const fast = drawn.fast[j] as number;
      if (fast > lets.races) faults.says('races', this.nameOf(j), j, fast);
      const mm = (drawn.off[j] as number) - (isTold ? (told.own[j] as number) : 0);
      if (mm > far) faults.says('leaps', this.nameOf(j), j, mm);
      if ((drawn.flips[j] as number) >= SHAKES)
        faults.says('shakes', this.nameOf(j), j, (drawn.off[j] as number) / 4);
    }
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
      isDown[i] = high <= LOW;
      hipsOver[i] = (hips - under) * 1000;
      /* To their left is +x of the body, and the left foot is the first. */
      out[i] =
        ((places[j * 3] as number) - (places[this.hips * 3] as number)) *
        size *
        1000 *
        (i === 0 ? 1 : -1);
      if (-high * 1000 > lets.sinks) faults.says('sinks', this.nameOf(j), j, -high * 1000);
      const slides = dt > 0 ? (this.slides[i] as SlideWatch).see(x, z, high, dt) : 0;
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
