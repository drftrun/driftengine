/**
 * Somebody watched as they are drawn, for what nobody does: a hand that is somewhere else in the next picture, a foot that slides while it stands, an arm that shakes, a knee that is past where it goes.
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
import { inWorld, spot, standAt } from './bodyPlace.ts';
import type { PersonJoints } from './standing.ts';
import { jointOf, places, standIn } from './standing.ts';
import type { GroundAt } from './unevenGround.ts';

/** What is looked for in what is drawn, and what each is told in. */
export type FaultKind =
  /** Somewhere else in one picture, in millimetres from where it was going. */
  | 'leaps'
  /** Faster than a person's goes, in metres a second. */
  | 'races'
  /** There and back from each picture to the next, in millimetres. */
  | 'shakes'
  /** On the ground and going along it, in millimetres a second. */
  | 'slides'
  /** In the ground, or a body that stands with both feet over it, in millimetres. */
  | 'sinks'
  | 'floats'
  /** Past its limit, in degrees. */
  | 'past'
  /** A limb in the rest of them, in millimetres. */
  | 'inside'
  /** Not a number. */
  | 'lost';
/** One thing that was found: which joint, how much, when, and a sentence for a test to fail with. */
export interface FigureFound {
  readonly kind: FaultKind;
  /** The joint, or the limb, by name. */
  readonly name: string;
  /** How much where it is worst, in what its kind is told in, and when that was. */
  readonly much: number;
  readonly seconds: number;
  /** For how many pictures it was so at all. */
  readonly pictures: number;
  readonly says: string;
}
/** What somebody is watched against, and how much of each kind is let by. */
export interface WatchOptions {
  readonly limits?: JointLimits;
  /** What says how deep their hands are in them, with its limbs. */
  readonly touch?: BodyTouch;
  /** How high the ground is. The body's own place unless said. */
  readonly ground?: GroundAt;
  /** What is let by of each, in what its kind is told in. */
  readonly lets?: Partial<Readonly<Record<FaultKind, number>>>;
}
/** What is known of them on a picture. */
export interface WatchNow {
  /** On their feet: not in the air, not lying, not hanging. */
  readonly stands: boolean;
  /** They were put somewhere else, or begin anew, and nothing is asked of how they came here. */
  readonly isCut?: boolean;
}

/**
 * What is let by. A fist at its fastest goes eleven metres a second and a kicked foot eighteen; and beside where it was going, which is as it went, a joint is forty millimetres off in the hardest blow there is, in a
 * sixtieth of a second.
 */
const LETS: Readonly<Record<FaultKind, number>> = {
  leaps: 45,
  races: 20,
  shakes: 2,
  slides: 120,
  sinks: 20,
  floats: 35,
  past: 5,
  inside: 14,
  lost: 0,
};
/** How many pictures of it there have to be: one or two of some are a blur. */
const LASTS: Readonly<Record<FaultKind, number>> = {
  leaps: 1,
  races: 1,
  shakes: 5,
  slides: 3,
  sinks: 3,
  floats: 12,
  past: 3,
  inside: 3,
  lost: 1,
};
const UNIT: Readonly<Record<FaultKind, string>> = {
  leaps: 'mm off the way it was going',
  races: 'm/s',
  shakes: 'mm there and back between pictures',
  slides: 'mm/s along the ground it stands on',
  sinks: 'mm in the ground',
  floats: 'mm over the ground',
  past: 'degrees past where it goes',
  inside: 'mm inside of them',
  lost: 'is not a number',
};
/** So low over where it was built to stand, in metres, a foot is on the ground. */
const LOW = 0.012;

interface Fault {
  much: number;
  seconds: number;
  pictures: number;
  run: number;
  longest: number;
}

/** Somebody watched as they are drawn, for what nobody does. `see` every picture, and `found` at the end. */
export class FigureWatch {
  private readonly lets: Readonly<Record<FaultKind, number>>;
  private readonly faults = new Map<
    string,
    Fault & { readonly kind: FaultKind; readonly name: string }
  >();
  /** Where every joint was, the picture before and the one before that, and how long that picture was. */
  private readonly now: Float64Array;
  private readonly was: Float64Array;
  private readonly before: Float64Array;
  private readonly there: Float64Array;
  private readonly flips: Uint8Array;
  private seen = 0;
  private lastSec = 0;
  private seconds = 0;
  private readonly toes: readonly number[];
  private readonly built: readonly number[];
  private readonly said = new Set<string>();

  /** `rest` is the skeleton standing as it was built, its soles on the ground at nought. */
  constructor(
    private readonly joints: readonly Joint[],
    person: PersonJoints,
    rest: Pose,
    private readonly options: WatchOptions = {},
  ) {
    this.lets = { ...LETS, ...options.lets };
    const n = joints.length * 3;
    this.now = new Float64Array(n);
    this.was = new Float64Array(n);
    this.before = new Float64Array(n);
    this.there = new Float64Array(n);
    this.flips = new Uint8Array(joints.length);
    this.toes = [person.left, person.right].map(({ toe }) => jointOf(joints, toe));
    standIn(joints, rest);
    this.built = this.toes.map((j) => places[j * 3 + 1] as number);
  }

  /** One picture more of them, as they are drawn: the pose after everything that is done to it, and where they are. */
  see(pose: Pose, at: ArrayLike<number>, dtSec: number, { stands, isCut = false }: WatchNow): void {
    const { joints, now, was, before, options } = this;
    this.seconds += this.seen === 0 ? 0 : dtSec;
    this.said.clear();
    before.set(was);
    was.set(now);
    standIn(joints, pose);
    standAt(at);
    for (let j = 0; j < joints.length; j += 1) {
      inWorld(places[j * 3] as number, places[j * 3 + 1] as number, places[j * 3 + 2] as number);
      for (let c = 0; c < 3; c += 1) now[j * 3 + c] = spot[c] as number;
      if (
        !Number.isFinite(
          (spot[0] as number) +
            (spot[1] as number) +
            (spot[2] as number) +
            (pose.rotation[j * 4] as number),
        )
      )
        this.says('lost', this.nameOf(j), 1);
    }
    if (isCut) this.seen = 0;
    if (this.seen >= 1 && dtSec > 0) this.moved(dtSec);
    if (stands) this.stood(dtSec);
    const { limits, touch } = options;
    if (limits !== undefined)
      for (let j = 0; j < joints.length; j += 1) {
        if (!limits.has(j) || limits.modeOf(j) === 'off') continue;
        const past = limits.pastOf(j, pose.rotation, j * 4);
        if (past > this.lets.past) this.says('past', this.nameOf(j), past);
      }
    if (touch !== undefined) {
      touch.skeleton.applyPose(pose);
      for (const name of touch.names) {
        const deep = touch.deepest(name).depth * 1000;
        if (deep > this.lets.inside) this.says('inside', name, deep);
      }
    }
    /* What was not so in this picture is not so any more. */
    for (const [key, fault] of this.faults) if (!this.said.has(key)) fault.run = 0;
    this.seen += 1;
    this.lastSec = dtSec;
  }

  /** Everything that was wrong so far, the longest and the worst first; nothing where nothing was. */
  found(): readonly FigureFound[] {
    return [...this.faults.values()]
      .filter(({ kind, longest }) => longest >= LASTS[kind])
      .map(({ kind, name, much, seconds, pictures }) => {
        const told = much >= 100 || kind === 'slides' ? much.toFixed(0) : much.toFixed(1);
        const says =
          kind === 'lost'
            ? `"${name}" ${UNIT.lost} at ${seconds.toFixed(2)} s`
            : `"${name}" ${kind}: ${told} ${UNIT[kind]} at ${seconds.toFixed(2)} s, in ${pictures} picture${pictures === 1 ? '' : 's'}`;
        return { kind, name, much, seconds, pictures, says };
      })
      .sort(
        (a, b) => b.much / Math.max(this.lets[b.kind], 1) - a.much / Math.max(this.lets[a.kind], 1),
      );
  }

  /** Nothing was seen yet. */
  clear(): void {
    this.faults.clear();
    this.seen = 0;
    this.seconds = 0;
    this.flips.fill(0);
  }

  private nameOf(j: number): string {
    return this.joints[j]?.name ?? `joint ${j}`;
  }

  /** How every joint came here from the picture before. */
  private moved(dt: number): void {
    const { joints, now, was, before, there, flips } = this;
    /* Two pictures of a slow machine are as far apart as a bend is long by the square of it. */
    const far = this.lets.leaps * Math.max(1, (dt * 60) ** 2);
    for (let j = 0; j < joints.length; j += 1) {
      let went = 0;
      let off = 0;
      let back = 0;
      let long = 0;
      const o = j * 3;
      for (let c = 0; c < 3; c += 1) {
        const by = (now[o + c] as number) - (was[o + c] as number);
        went += by * by;
        if (this.seen < 2) continue;
        /* Where it would be if it had gone on as it was going. */
        const on =
          (((was[o + c] as number) - (before[o + c] as number)) * dt) /
          Math.max(this.lastSec, 1e-6);
        const past = by - on;
        off += past * past;
        back += past * (there[o + c] as number);
        long += (there[o + c] as number) ** 2;
        there[o + c] = past;
      }
      const fast = Math.sqrt(went) / dt;
      if (fast > this.lets.races) this.says('races', this.nameOf(j), fast);
      if (this.seen < 2) continue;
      const mm = Math.sqrt(off) * 1000;
      if (mm > far) this.says('leaps', this.nameOf(j), mm);
      /* Off its way against how it was off it a picture ago, over and over: no movement does that, and a shake does nothing else. */
      const is =
        mm > this.lets.shakes &&
        back < -0.5 * Math.sqrt(off * long) &&
        Math.sqrt(long) * 1000 > this.lets.shakes;
      flips[j] = is ? Math.min(255, (flips[j] as number) + 1) : 0;
      if ((flips[j] as number) >= LASTS.shakes)
        this.says('shakes', this.nameOf(j), mm / 4, LASTS.shakes);
    }
  }

  /** Feet on the ground: neither in it, nor over it, nor going along it. */
  private stood(dt: number): void {
    const { now, was, toes, built, options } = this;
    let over = Infinity;
    toes.forEach((j, i) => {
      const [x, y, z] = [now[j * 3] as number, now[j * 3 + 1] as number, now[j * 3 + 2] as number];
      inWorld(0, 0, 0);
      const own = spot[1] as number;
      const under = options.ground?.(x, z, y + 0.5) ?? own;
      if (Number.isNaN(under)) return;
      const high = y - under - (built[i] as number);
      over = Math.min(over, high);
      if (-high * 1000 > this.lets.sinks) this.says('sinks', this.nameOf(j), -high * 1000);
      if (this.seen < 1 || !(dt > 0) || high > LOW) return;
      const went = Math.hypot(x - (was[j * 3] as number), z - (was[j * 3 + 2] as number));
      if ((was[j * 3 + 1] as number) - under - (built[i] as number) > LOW) return;
      if ((went / dt) * 1000 > this.lets.slides)
        this.says('slides', this.nameOf(j), (went / dt) * 1000);
    });
    if (over * 1000 > this.lets.floats && over < Infinity) this.says('floats', 'feet', over * 1000);
  }

  private says(kind: FaultKind, name: string, much: number, run = 1): void {
    const key = `${kind} ${name}`;
    this.said.add(key);
    let fault = this.faults.get(key);
    if (fault === undefined) {
      fault = { kind, name, much: 0, seconds: 0, pictures: 0, run: 0, longest: 0 };
      this.faults.set(key, fault);
    }
    fault.pictures += 1;
    fault.run = Math.max(run, fault.run + 1);
    fault.longest = Math.max(fault.longest, fault.run);
    if (much > fault.much) [fault.much, fault.seconds] = [much, this.seconds];
  }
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
