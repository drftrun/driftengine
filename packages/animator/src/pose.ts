/**
 * A pose, told as where things are and not as how joints turn, and the line a movement goes through a few of them.
 *
 * Places are in metres from where the body stands, to its left, up and ahead, for somebody whose legs are 0.8 metres from hip
 * to ankle, and are carried to a taller or a shorter body by its own. Turns are in degrees. Whatever a pose leaves out is as
 * in the pose before it, or as somebody standing has it.
 */
import { soften, through } from './evened.ts';
import type { V } from './turns.ts';

type Triple = readonly [number, number, number];
type Pair = readonly [number, number];

/** Where a hand is and how it is held. Anything left out is as in the pose before. */
export interface HandPose {
  /** Where the wrist is: to the body's left, up, ahead. */
  readonly at?: Triple;
  /** The same told from its shoulder, in the chest's own directions: out to its side, up, ahead. Instead of `at`. */
  readonly fromShoulder?: Triple;
  /** Which way the elbow points, as a direction: to the left, up, ahead. */
  readonly elbow?: Triple;
  /** How the palm is turned: 0 with the thumb on top, 90 with the palm to the floor. */
  readonly palm?: number;
  /** 0 is open and 1 is a fist. */
  readonly grip?: number;
  /** 1 keeps it to its place in the world whatever the chest does, as one that lands or holds something; 0 lets it go along. */
  readonly held?: number;
}

/** Where a foot stands, or where its ankle is in the air. Anything left out is as in the pose before. */
export interface FootPose {
  /** Where the ball of a foot that stands is: to the left, and ahead. */
  readonly at?: Pair;
  /** Which way it points, in degrees to the left. */
  readonly turn?: number;
  /** How far its heel is up, in degrees. */
  readonly heel?: number;
  /** Where the ankle of a foot off the floor is: to the left, up, ahead. A foot with this is in the air. */
  readonly air?: Triple | null;
  /** In the air, how far the toes hang down, in degrees. */
  readonly hang?: number;
  /** Which way the knee points, as a direction: to the left, up, ahead. */
  readonly knee?: Triple;
}

/** How a person is at one moment, told as where things are. `{}` is as they were in the pose before, or standing where it is the first. */
export interface PersonPose {
  readonly hips?: Triple;
  /** Each of these: turned to the left, leant ahead, leant to the left, in degrees, and not added to each other. */
  readonly pelvis?: Triple;
  readonly chest?: Triple;
  readonly head?: Triple;
  readonly leftHand?: HandPose;
  readonly rightHand?: HandPose;
  readonly leftFoot?: FootPose;
  readonly rightFoot?: FootPose;
}

/** Every number a pose has, by the name of the part and in the order they are worked on. */
export interface Told {
  hips: V;
  pelvis: V;
  chest: V;
  head: V;
  hand: [HandTold, HandTold];
  foot: [FootTold, FootTold];
}
export interface HandTold {
  at: V;
  fromShoulder: V;
  /** 1 where `fromShoulder` is the one that counts. */
  own: number;
  elbow: V;
  palm: number;
  grip: number;
  held: number;
}
export interface FootTold {
  /** Where its ball is: to the left, how far over the floor, ahead. */
  at: V;
  turn: number;
  heel: number;
  air: V;
  off: number;
  hang: number;
  knee: V;
}

/** Somebody standing with nothing to do: the hands by the sides, the feet under the hips. */
export function standing(): Told {
  const hand = (s: number): HandTold => ({
    at: [0.27 * s, 0.8, 0.07],
    fromShoulder: [0.07, -0.5, 0.06],
    own: 1,
    elbow: [0.3 * s, 0, -1],
    palm: 0,
    grip: 0.3,
    held: 0,
  });
  const foot = (s: number): FootTold => ({
    at: [0.1 * s, 0, 0.1],
    turn: 8 * s,
    heel: 0,
    air: [0.1 * s, 0.3, 0],
    off: 0,
    hang: 30,
    knee: [0.12 * s, 0, 1],
  });
  return {
    hips: [0, 0.88, 0],
    pelvis: [0, 0, 0],
    chest: [0, 0, 0],
    head: [0, 2, 0],
    hand: [hand(1), hand(-1)],
    foot: [foot(1), foot(-1)],
  };
}

/** A pose over the one before it, every number said. */
export function toldFrom(before: Told, pose: PersonPose): Told {
  const hand = (was: HandTold, now: HandPose = {}): HandTold => ({
    at: [...(now.at ?? was.at)],
    fromShoulder: [...(now.fromShoulder ?? was.fromShoulder)],
    own: now.fromShoulder !== undefined ? 1 : now.at !== undefined ? 0 : was.own,
    elbow: [...(now.elbow ?? was.elbow)],
    palm: now.palm ?? was.palm,
    grip: now.grip ?? was.grip,
    held: now.held ?? was.held,
  });
  const foot = (was: FootTold, now: FootPose = {}): FootTold => ({
    at: now.at === undefined ? [...was.at] : [now.at[0], 0, now.at[1]],
    turn: now.turn ?? was.turn,
    heel: now.heel ?? was.heel,
    air: [...(now.air ?? was.air)],
    /* Told where it stands, it stands. */
    off: now.air ? 1 : now.air === null || now.at !== undefined ? 0 : was.off,
    hang: now.hang ?? was.hang,
    knee: [...(now.knee ?? was.knee)],
  });
  return {
    hips: [...(pose.hips ?? before.hips)],
    pelvis: [...(pose.pelvis ?? before.pelvis)],
    chest: [...(pose.chest ?? before.chest)],
    head: [...(pose.head ?? before.head)],
    hand: [hand(before.hand[0], pose.leftHand), hand(before.hand[1], pose.rightHand)],
    foot: [foot(before.foot[0], pose.leftFoot), foot(before.foot[1], pose.rightFoot)],
  };
}

/** The same with places carried to a body so much larger. */
export function sized(one: Told, by: number): Told {
  const v = (a: V): V => [a[0] * by, a[1] * by, a[2] * by];
  return {
    ...one,
    hips: v(one.hips),
    hand: one.hand.map((h) => ({
      ...h,
      at: v(h.at),
      fromShoulder: v(h.fromShoulder),
    })) as Told['hand'],
    foot: one.foot.map((f) => ({
      ...f,
      at: v(f.at),
      air: v(f.air),
    })) as Told['foot'],
  };
}

/** The other way round, left for right. */
export function mirroredPose(one: Told): Told {
  const x = (a: V): V => [-a[0], a[1], a[2]];
  const t = (a: V): V => [-a[0], a[1], -a[2]];
  const hand = (h: HandTold): HandTold => ({
    ...h,
    at: x(h.at),
    fromShoulder: [...h.fromShoulder],
    elbow: x(h.elbow),
  });
  const foot = (f: FootTold): FootTold => ({
    ...f,
    at: x(f.at),
    turn: -f.turn,
    air: x(f.air),
    knee: x(f.knee),
  });
  return {
    hips: x(one.hips),
    pelvis: t(one.pelvis),
    chest: t(one.chest),
    head: t(one.head),
    hand: [hand(one.hand[1]), hand(one.hand[0])],
    foot: [foot(one.foot[1]), foot(one.foot[0])],
  };
}

/**
 * How many frames ahead of a pose's own time each part gets there: a body winds up and lets go from the hips, and the chest
 * and the hands come after. The first pose and the last are where they are said to be.
 */
const LEADS: Readonly<Record<string, number>> = { hips: 1.2, pelvis: 1.2, chest: 0.5 };

export interface Key {
  readonly frame: number;
  readonly told: Told;
}

/** The times a part is at each of its poses. */
export function timesOf(keys: readonly Key[], lead: number): number[] {
  const at = keys.map((key) => key.frame);
  for (let i = 1; i < at.length; i += 1) {
    if (i < at.length - 1) at[i] = (at[i] as number) - lead;
    at[i] = Math.max(at[i] as number, (at[i - 1] as number) + 0.5);
  }
  return at;
}

/** One number or a few, a frame, through what `read` finds in each pose. */
export function lineOf(
  keys: readonly Key[],
  frames: number,
  read: (told: Told) => readonly number[],
  part = '',
  leads = 1,
): Float64Array {
  const at = timesOf(keys, (LEADS[part] ?? 0) * leads);
  const rows = keys.map((key) => read(key.told));
  const each = (rows[0] as readonly number[]).length;
  const out = new Float64Array(frames * each);
  for (let c = 0; c < each; c += 1) {
    const y = through(
      at,
      rows.map((row) => row[c] as number),
    );
    for (let f = 0; f < frames; f += 1) out[f * each + c] = y(f);
  }
  return out;
}
export { soften };
