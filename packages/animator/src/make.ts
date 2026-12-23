/**
 * A movement made from a few poses: the one way in to everything else here.
 *
 * The order the stages are in was learned the hard way. What somebody real did comes before the purpose it is put to, and its ends go
 * over into the pose before a kick is made to open. A knee is given its room before the hip and the ankle share what is left. Then
 * the body is kept out of itself. Tremor is evened out before the feet are put on the floor, since evening takes them off it again,
 * and a face is kept clear of its shoulder in between. Both of those can bring two legs together once more, so the legs come after
 * them. A sole is rolled back last of all: that moves no joint, and every stage before it may lay a shin down over a flat foot.
 */
import { solesKept } from './aside.ts';
import { calmed } from './calm.ts';
import type { Finding } from './check.ts';
import { checkMovement } from './check.ts';
import { cleared } from './clear.ts';
import type { Crowd } from './crowd.ts';
import type { Landing } from './embody.ts';
import { embodied } from './embody.ts';
import { smoothEnds } from './ends.ts';
import { faceCleared } from './face.ts';
import { soleHeld } from './knees.ts';
import { grounded, sharedLegs, unfolded } from './legs.ts';
import type { Movement } from './movement.ts';
import { heldTo } from './held.ts';
import type { Limits } from './held.ts';
import { legsCleared } from './passing.ts';
import type { PersonRig } from './person.ts';
import type { Key, PersonPose, Told } from './pose.ts';
import { sized, standing, toldFrom } from './pose.ts';
import { posed } from './posed.ts';
import type { Meant } from './purpose.ts';
import { purposed } from './purpose.ts';
import { LEG } from './shape.ts';
import type { V } from './turns.ts';

/** A movement to be made: who does it, the poses, and how. */
export interface MovementAsked {
  readonly rig: PersonRig;
  /** Poses and the frames they are reached at, sixty a second, from frame 0. Each is told over the one before it. */
  readonly poses: readonly { readonly at: number; readonly pose: PersonPose }[];
  /** Comes round to where it began. Its last pose is its first again and need not be said. */
  readonly loop?: boolean;
  /** What lands, and when: a blow, a kick, a hand that takes hold. */
  readonly landing?: Landing | undefined;
  /** Where it looks, and how much of the time it does. */
  readonly looks?: { readonly at: V; readonly much?: number };
  /** Recorded people to do it the way somebody did. Without them it is the poses themselves with every joint looked after. */
  readonly crowd?: Crowd | undefined;
  /** How much of it is as it was posed where somebody real does it. */
  readonly meant?: Meant | undefined;
  /** It ends on the floor or is thrown, so nothing is asked of its feet. */
  readonly falls?: boolean;
  /**
   * It is done to them: a blow that is taken, a guard that is hit, a fall. Whoever is hit does not ease out of how they stood, so
   * the frame after the first is somebody hit already. Only their feet go over from where they stood, and in a fall not those.
   */
  readonly struck?: boolean;
  /**
   * How far each joint goes: every one is kept to it, its elbows and knees swung round first so that hands and feet stay where they are, and
   * what could not be is found. Without it a body is as this package alone knows one. `JointLimits` of `@driftengine/animation` is one,
   * made for these joints with none of them turned at rest; one that is off, as a broken arm's is, is left alone.
   */
  readonly limits?: Limits | undefined;
}

/** A movement and what is wrong with it. */
export interface MovementMade {
  readonly movement: Movement;
  /** What a body could not do of it, worst first in each part. Nothing here is put right by itself. */
  readonly findings: readonly Finding[];
}

const KEPT = 12;
/**
 * What somebody real is asked for where nothing lands. Those who were recorded are at a fighting art, so a blow is theirs to do and
 * somebody waving is not: left to them, the arm that has nothing to do comes up to guard.
 */
const EVERYDAY: Meant = { trunk: 1, hands: 0.9, air: 1 };

/** A movement out of poses, and what a body could not do of it. Throws where the poses make no sense: none at all, two at one frame, a landing outside them. */
export function makeMovement({
  rig,
  poses,
  loop = false,
  landing,
  looks,
  crowd,
  meant,
  falls = false,
  struck = false,
  limits,
}: MovementAsked): MovementMade {
  const keys = keysOf(rig, poses, loop);
  const frames = (keys[keys.length - 1] as Key).frame + 1;
  if (landing !== undefined && (landing.frame < 0 || landing.frame >= frames))
    throw new Error(`makeMovement: it lands at frame ${landing.frame} of ${frames}`);
  const target =
    looks === undefined ? undefined : { at: scaled(looks.at, rig), much: looks.much ?? 0.85 };
  /* A loop is done once and a bit more on either side, so that it goes through its own beginning at the pace it has. */
  const wide = loop ? KEPT : 0;
  const asked = posed({
    rig,
    keys: loop ? round(keys, wide) : keys,
    frames: frames + wide * 2,
    looks: target,
    leads: loop ? 0 : 1,
  });
  return finished(asked, wide, { loop, landing, crowd, meant, falls, struck, limits });
}

/** What `livelier` is told: all of `MovementAsked` that is not about poses. */
export interface Livelier extends Pick<
  MovementAsked,
  'loop' | 'landing' | 'crowd' | 'meant' | 'falls' | 'struck' | 'limits'
> {}

/**
 * A movement that is there already, from a clip, a capture or somebody's own keys, done the way recorded people do it and with
 * every joint looked after. A loop's last frame is its first again.
 */
export function livelier(m: Movement, how: Livelier): MovementMade {
  const wide = how.loop === true ? KEPT : 0;
  return finished(around(m, wide), wide, how);
}

/** Everything that comes after the poses. `asked` has `wide` frames more on either side than what is made of it. */
function finished(
  asked: Movement,
  wide: number,
  { loop = false, landing, crowd, meant, falls = false, struck = false, limits }: Livelier,
): MovementMade {
  const lands = landing === undefined ? undefined : { ...landing, frame: landing.frame + wide };
  let now =
    crowd === undefined
      ? asked
      : purposed(asked, embodied(asked, crowd, lands), lands, meant ?? (landing ? {} : EVERYDAY));
  if (loop) now = closed(now, wide);
  else if (crowd !== undefined)
    now = smoothEnds(now, asked, false, struck ? (falls ? 'thrown' : 'struck') : 'eased');
  const stamps = landing?.stamps === true;
  if (landing?.limb === 'foot' && !stamps) now = unfolded(now, landing.side, landing.frame);
  now = sharedLegs(now);
  if (landing !== undefined && stamps) now = soleHeld(now, landing);
  now = kept(now, loop, landing, (one, at) => cleared(one, at, falls));
  if (crowd !== undefined) now = calmed(now, loop, landing);
  now = faceCleared(now);
  const onTheFloor = (one: Movement): Movement =>
    grounded(one, {
      sweeps: landing?.limb === 'foot' ? landing : undefined,
      loop,
      lies: falls,
    });
  now = onTheFloor(now);
  now = kept(now, loop, landing, legsCleared);
  now = kept(now, loop, landing, solesKept);
  if (limits !== undefined)
    for (let go = 0; go < 3; go += 1) {
      /* An ankle that is stopped takes its foot along, and a knee that is swung round may be in the other leg: both are met again, and what that did to a joint is looked at once more. */
      const held = kept(now, loop, landing, (one) => heldTo(one, limits));
      if (held === now) break;
      now = kept(onTheFloor(held), loop, landing, legsCleared);
    }
  return { movement: now, findings: checkMovement(now, { landing, falls, struck, loop, limits }) };
}

/** A stage that begins before it is needed and is let go of after, done to a loop as it goes round and not from end to end. */
function kept(
  m: Movement,
  loop: boolean,
  landing: Landing | undefined,
  stage: (m: Movement, landing?: Landing) => Movement,
): Movement {
  if (!loop) return stage(m, landing);
  const round = around(m, KEPT);
  const done = stage(round, landing && { ...landing, frame: landing.frame + KEPT });
  return done === round ? m : closed(done, KEPT);
}

const scaled = (v: V, rig: PersonRig): V => v.map((x) => (x * rig.leg) / LEG) as V;

/** Every pose said in full, one over the other, on this body, in order, with the first again at the end of a loop. */
export function keysOf(rig: PersonRig, poses: MovementAsked['poses'], loop: boolean): Key[] {
  if (poses.length === 0) throw new Error('makeMovement: there is no pose in it');
  const sorted = [...poses].sort((a, b) => a.at - b.at);
  let told: Told = standing();
  const keys = sorted.map(({ at, pose }): Key => {
    if (!Number.isInteger(at) || at < 0)
      throw new Error(`makeMovement: a pose is at frame ${at}, and frames are whole and from 0`);
    told = toldFrom(told, pose);
    return { frame: at, told: sized(told, rig.leg / LEG) };
  });
  keys.forEach((key, i) => {
    if (i > 0 && key.frame === (keys[i - 1] as Key).frame)
      throw new Error(`makeMovement: two poses are at frame ${key.frame}`);
  });
  const [first, last] = [keys[0] as Key, keys[keys.length - 1] as Key];
  if (first.frame !== 0) keys.unshift({ ...first, frame: 0 });
  if (loop && keys.length > 1) keys[keys.length - 1] = { ...last, told: first.told };
  return keys;
}

/** A loop's poses with those of the round before and the round after, the first of them so many frames in. */
function round(keys: readonly Key[], wide: number): Key[] {
  const n = (keys[keys.length - 1] as Key).frame;
  /* Its last pose is its first again and is said once. */
  const once = keys.slice(0, -1);
  const more = Math.ceil(wide / n);
  return Array.from({ length: more * 2 + 2 }, (_, i) => i - more).flatMap((k) =>
    once.map(({ frame, told }): Key => ({ frame: frame + n * k + wide, told })),
  );
}
/** A loop with its own end before its beginning and its own beginning after its end. */
function around(m: Movement, wide: number): Movement {
  if (wide === 0) return m;
  const each = m.rig.joints.length * 4;
  const n = m.frames - 1;
  const frames = m.frames + wide * 2;
  const turns = new Float64Array(frames * each);
  const hips = new Float64Array(frames * 3);
  for (let f = 0; f < frames; f += 1) {
    const g = (((f - wide) % n) + n) % n;
    turns.set(m.turns.subarray(g * each, (g + 1) * each), f * each);
    hips.set(m.hips.subarray(g * 3, (g + 1) * 3), f * 3);
  }
  return { rig: m.rig, frames, turns, hips };
}
/** The middle of it again, its last few frames gone over into what was before its first. */
function closed(m: Movement, wide: number): Movement {
  const each = m.rig.joints.length * 4;
  const frames = m.frames - wide * 2;
  const cut = (from: number, n: number): Movement => ({
    rig: m.rig,
    frames: n,
    turns: m.turns.slice(from * each, (from + n) * each),
    hips: m.hips.slice(from * 3, (from + n) * 3),
  });
  const out = cut(wide, frames);
  /* The frames before the beginning are the same moments as those at the end. */
  const before = cut(wide - KEPT, KEPT + 1);
  return smoothEnds(out, before, true);
}
