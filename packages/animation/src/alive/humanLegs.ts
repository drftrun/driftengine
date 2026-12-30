/**
 * Legs that a person could have, as the last word on both of them in a picture, whatever posed them.
 *
 * `JointLimits` keeps a joint to how far it goes and lets the foot come along, which is right for an arm and wrong for a leg: a thigh that is brought in by ten degrees
 * takes a foot off the stair it stands on. So here **the ankle is kept and the knee goes round**. How far the knee is bent is told by how far the ankle is from the hip and by nothing else; which way it
 * points is how far the thigh is turned about its own length, and it is that which is brought within what a hip does. Only where a hip could not have the ankle there at all, too far out, across or up, does the ankle come along.
 *
 * Two things were learned the slow way by the game this comes from. A limit is come to more and more slowly over its last degrees, or a leg that runs into one stops between two pictures. And **a thigh and
 * a shin are not in one line as anybody is built**, seen from in front, by some four degrees: taken for square to its hinge, a leg that was right already had its knee moved by four centimetres in a deep bend. So
 * how the skeleton was built is where all of it is counted from.
 *
 * **Where the numbers come from.** A thigh turned about itself and spread is what recorded people who walk, run and turn on the spot do, and a few degrees more; clinical tables let both go farther, to 40 or 45, which looks like nobody standing. With the thigh drawn up
 * a hip opens, and there it is what the tables say. Lifted ahead and back, and how far a knee folds, are out of those tables as well, which are ten degrees and more apart from each other. How far a foot turns on its shin is by eye. A dancer is the same with other numbers: `room`.
 *
 * What it costs is a few microseconds a leg. What would make it wrong is somebody whose hips are broken, whom it is not asked of.
 */
import type { Joint } from '@driftengine/drft';
import type { Pose } from '../pose.ts';
import { leaves, softly, towardRoom, turnedWithin } from './hipRoom.ts';
import type { PersonJoints } from './standing.ts';
import {
  jointOf,
  joinInto,
  places,
  standIn,
  trunkOf,
  turnInto,
  turns,
  withinInto,
} from './standing.ts';

const RAD = Math.PI / 180;
/** How far each goes, in degrees. */
export interface LegRoom {
  /** The thigh about its own length: in, out while it hangs, and out when it is drawn up as to sit cross-legged. */
  readonly turned: readonly [inward: number, outward: number, drawnUp: number];
  /** Across the other one, out to its side while it hangs, and drawn up. */
  readonly spread: readonly [across: number, outward: number, drawnUp: number];
  readonly lifted: readonly [ahead: number, back: number];
  /** The least a knee is bent, since one that is out straight has no side to bend to, and the most. */
  readonly knee: readonly [least: number, most: number];
  /** The foot on its shin, from straight ahead of that: in and out. */
  readonly foot: readonly [inward: number, outward: number];
}
/** How far the legs of most people go, in degrees. A dancer or somebody old is the same with other numbers. */
export const LEG_ROOM: LegRoom = {
  turned: [12, 16, 42],
  spread: [21, 30, 45],
  lifted: [122, 30],
  knee: [3, 145],
  foot: [14, 26],
};

/** How a leg stands, in degrees and in a person's own terms: out, up ahead and folded are above nought. */
export interface LegStands {
  turned: number;
  spread: number;
  lifted: number;
  bent: number;
  /** How far the shin goes to the side of its hinge, which no knee does. */
  sideways: number;
  foot: number;
}

const READ: LegStands = { turned: 0, spread: 0, lifted: 0, bent: 0, sideways: 0, foot: 0 };
/** How far out of the room there is a thigh may point and be brought in by its angles alone, in degrees: farther off those lose their meaning. */
const BESIDE = 11;
const v3 = (): Float64Array => new Float64Array(3);
const q4 = (): Float64Array => new Float64Array([0, 0, 0, 1]);
const [thigh, shin, line, hinge, swung, ankle, W, from] = Array.from({ length: 8 }, v3) as [
  Float64Array,
  Float64Array,
  Float64Array,
  Float64Array,
  Float64Array,
  Float64Array,
  Float64Array,
  Float64Array,
];
const [P, S, R, L, M, UP, LOW, BOOT, PELVIS] = Array.from({ length: 9 }, q4) as [
  Float64Array,
  Float64Array,
  Float64Array,
  Float64Array,
  Float64Array,
  Float64Array,
  Float64Array,
  Float64Array,
  Float64Array,
];
const X = new Float64Array([1, 0, 0]);

const dot = (a: Float64Array, b: Float64Array): number =>
  (a[0] as number) * (b[0] as number) +
  (a[1] as number) * (b[1] as number) +
  (a[2] as number) * (b[2] as number);
function cross(a: Float64Array, b: Float64Array, out: Float64Array): void {
  const x = (a[1] as number) * (b[2] as number) - (a[2] as number) * (b[1] as number);
  const y = (a[2] as number) * (b[0] as number) - (a[0] as number) * (b[2] as number);
  out[2] = (a[0] as number) * (b[1] as number) - (a[1] as number) * (b[0] as number);
  out[0] = x;
  out[1] = y;
}
function unit(a: Float64Array): number {
  const l = Math.sqrt(dot(a, a)) || 1;
  for (let k = 0; k < 3; k += 1) a[k] = (a[k] as number) / l;
  return l;
}
function undone(a: Float64Array, out: Float64Array): void {
  for (let c = 0; c < 3; c += 1) out[c] = -(a[c] as number);
  out[3] = a[3] as number;
}
const turned = (q: Float64Array, v: Float64Array, out: Float64Array): void =>
  turnInto(out, 0, q, 0, v[0] as number, v[1] as number, v[2] as number);
function about(axis: Float64Array, angle: number, out: Float64Array): void {
  const s = Math.sin(angle / 2);
  for (let c = 0; c < 3; c += 1) out[c] = (axis[c] as number) * s;
  out[3] = Math.cos(angle / 2);
}
/** The shortest turn from one way to another. */
function onto(a: Float64Array, b: Float64Array, out: Float64Array): void {
  const w = 1 + dot(a, b);
  if (w < 1e-5) {
    about(X, Math.PI, out);
    return;
  }
  cross(a, b, W);
  const l = Math.sqrt(dot(W, W) + w * w);
  for (let c = 0; c < 3; c += 1) out[c] = (W[c] as number) / l;
  out[3] = w / l;
}
const smooth = (t: number): number => {
  const u = Math.max(0, Math.min(1, t));
  return u * u * (3 - 2 * u);
};
const held = (x: number): number => Math.max(-1, Math.min(1, x));

interface Leg {
  readonly side: 1 | -1;
  readonly thigh: number;
  readonly shin: number;
  readonly foot: number;
  readonly above: number;
  /** Which way each bone goes as it was built, of length one, and how long both are. */
  readonly bones: readonly [Float64Array, Float64Array];
  readonly long: readonly [number, number];
  /** How far out its foot pointed as it was built, in radians: boots are modelled so. */
  readonly out: number;
}

/** One of somebody's skeleton. `rest` is it standing as it was built, looking along +z. */
export class HumanLegs {
  private readonly legs: readonly Leg[];
  private readonly hips: number;
  /** How each joint of them was turned as they were built, undone. */
  private readonly built: Float64Array;
  private readonly room: LegRoom;

  constructor(
    private readonly joints: readonly Joint[],
    person: PersonJoints,
    rest: Pose,
    room: Partial<LegRoom> = {},
  ) {
    this.room = { ...LEG_ROOM, ...room };
    this.hips = trunkOf(joints, person).hips;
    standIn(joints, rest);
    this.built = turns.slice(0, joints.length * 4);
    this.legs = (['left', 'right'] as const).map((name) => {
      const [up, low, foot] = [person[name].thigh, person[name].shin, person[name].foot].map(
        (ref) => jointOf(joints, ref),
      ) as [number, number, number];
      const bone = (a: number, b: number): Float64Array =>
        Float64Array.from(
          [0, 1, 2],
          (c) => (places[b * 3 + c] as number) - (places[a * 3 + c] as number),
        );
      const bones = [bone(up, low), bone(low, foot)] as const;
      return {
        side: name === 'left' ? 1 : -1,
        thigh: up,
        shin: low,
        foot,
        above: (joints[up] as Joint).parent,
        bones,
        long: [unit(bones[0]), unit(bones[1])],
        out: outOf(bone(foot, jointOf(joints, person[name].toe)), name === 'left' ? 1 : -1),
      };
    });
  }

  /** How far a joint is turned from how it was built, in the world of the body, into `out`: of the pose that was read last. */
  private since(joint: number, out: Float64Array): void {
    for (let c = 0; c < 4; c += 1)
      L[c] = (this.built[joint * 4 + c] as number) * (c === 3 ? 1 : -1);
    joinInto(out, 0, turns, joint * 4, L, 0);
  }

  /**
   * How far a thigh is lifted ahead, told as far either way from the middle of what a hip does. **Straight up is 180 ahead and 180 behind**, and told from nought it was behind: a leg thrown up along its trunk was put at its end behind them in that one picture, its knee more than a metre away.
   */
  private liftedOf(along: Float64Array): number {
    const [ahead, back] = this.room.lifted;
    const middle = ((ahead - back) / 2) * RAD;
    const is = Math.atan2(along[2] as number, -(along[1] as number));
    return is < middle - Math.PI ? is + 2 * Math.PI : is > middle + Math.PI ? is - 2 * Math.PI : is;
  }

  /** Bring a thigh along `along` near to where a hip has one, on the ball round it: see `towardRoom`. */
  private nears(along: Float64Array, side: number): number {
    const { lifted, spread } = this.room;
    const [ahead, back] = lifted;
    return towardRoom(
      along,
      side,
      ((ahead - back) / 2) * RAD,
      ((ahead + back) / 2 + BESIDE) * RAD,
      (spread[0] + BESIDE) * RAD,
      (Math.max(spread[1], spread[2]) + BESIDE) * RAD,
    );
  }

  /** How far a thigh along `along` is turned out, whose knee has its hinge along `axis`. */
  private turnedOut(along: Float64Array, axis: Float64Array, { side, bones: [bone] }: Leg): number {
    onto(bone, along, S);
    turned(S, X, swung);
    cross(swung, axis, W);
    return -side * Math.atan2(dot(W, along), dot(swung, axis));
  }
  /** How far a foot points out from straight ahead of its shin. */
  private footOn({ side, out, bones: [, bone] }: Leg): number {
    undone(LOW, L);
    joinInto(M, 0, L, 0, BOOT, 0);
    const angle = 2 * Math.atan2(-dot(M, bone), M[3] as number);
    const is = side * angle + out;
    return Math.atan2(Math.sin(is), Math.cos(is));
  }

  /** A leg read off a pose, for a check: 0 is the left one. */
  reads(pose: Pose, which: 0 | 1, out: LegStands): LegStands {
    standIn(this.joints, pose);
    const leg = this.legs[which] as Leg;
    this.read(leg);
    turned(R, leg.bones[0], thigh);
    turned(R, X, hinge);
    joinInto(M, 0, P, 0, LOW, 0);
    turned(M, leg.bones[1], shin);
    out.turned = this.turnedOut(thigh, hinge, leg) / RAD;
    out.spread = Math.asin(held((thigh[0] as number) * leg.side)) / RAD;
    out.lifted = this.liftedOf(thigh) / RAD;
    out.sideways = Math.asin(held(dot(shin, hinge))) / RAD;
    cross(thigh, shin, W);
    out.bent = Math.atan2(dot(W, hinge), dot(thigh, shin)) / RAD;
    out.foot = this.footOn(leg) / RAD;
    return out;
  }
  /** How many degrees the worst of it is past what a person's leg does: 0 for one that is a person's. */
  pastOf(pose: Pose, which: 0 | 1): number {
    const { turned: about, spread, lifted, knee, foot } = this.room;
    const is = this.reads(pose, which, READ);
    const drawn = smooth((is.lifted - 25) / 42);
    const past = (x: number, low: number, high: number): number => Math.max(low - x, x - high, 0);
    return Math.max(
      /* A leg that is all but straight does not say how its thigh is turned. */
      is.bent < 12 ? 0 : past(is.turned, -about[0], about[1] + (about[2] - about[1]) * drawn),
      past(is.spread, -spread[0], spread[1] + (spread[2] - spread[1]) * drawn),
      past(is.lifted, -lifted[1], lifted[0]),
      past(is.bent, 0, knee[1]),
      past(is.sideways, -6, 6),
      past(is.foot, -foot[0], foot[1]),
    );
  }
  thighOf(which: 0 | 1): number {
    return (this.legs[which] as Leg).thigh;
  }
  /** The hips undone into `P`, the leg's three turns, and the thigh's from the hips into `R`. */
  private read(leg: Leg): void {
    this.since(this.hips, PELVIS);
    undone(PELVIS, P);
    this.since(leg.thigh, UP);
    this.since(leg.shin, LOW);
    this.since(leg.foot, BOOT);
    joinInto(R, 0, P, 0, UP, 0);
  }

  /** Both legs of `pose` as a person could have them, in place, `weight` of the way. */
  apply(pose: Pose, weight = 1): void {
    if (weight <= 0) return;
    for (const leg of this.legs) {
      standIn(this.joints, pose);
      this.kept(leg, pose, weight);
    }
  }

  private kept(leg: Leg, pose: Pose, weight: number): void {
    const { room } = this;
    const { side, bones, long } = leg;
    const [l1, l2] = long;
    this.read(leg);
    turned(R, bones[0], thigh);
    joinInto(M, 0, P, 0, LOW, 0);
    turned(M, bones[1], shin);
    for (let k = 0; k < 3; k += 1) line[k] = (thigh[k] as number) * l1 + (shin[k] as number) * l2;
    /* As long as a leg with a knee in it can be, and no shorter than one that is folded up. */
    const reach = (bent: number): number =>
      Math.sqrt(l1 * l1 + l2 * l2 + 2 * l1 * l2 * Math.cos(bent * RAD));
    const far = Math.max(reach(room.knee[1]), Math.min(reach(room.knee[0]), unit(line)));
    const bent = Math.acos(held((far * far - l1 * l1 - l2 * l2) / (2 * l1 * l2)));
    /* The hinge is square to where the knee is bent, and the less that shows the more by how the thigh is turned. A knee that is bent the wrong way says nothing. */
    turned(R, X, swung);
    cross(thigh, shin, hinge);
    const shows = Math.sqrt(dot(hinge, hinge));
    const trust =
      smooth((shows - 0.08) / 0.3) *
      smooth((dot(hinge, swung) / Math.max(1e-6, shows) + 0.5) / 0.4);
    /* Not quite square to either bone, by as much as they were built out of line. */
    const [rx, dx, along] = [bones[0][0] as number, bones[1][0] as number, dot(thigh, shin)];
    const den = Math.max(0.02, 1 - along * along);
    const [b, c] = [(rx - dx * along) / den, (dx - rx * along) / den];
    const a = Math.sqrt(Math.max(0, 1 - b * b - c * c - 2 * b * c * along)) / Math.max(1e-6, shows);
    for (let k = 0; k < 3; k += 1)
      hinge[k] =
        ((hinge[k] as number) * a + (thigh[k] as number) * b + (shin[k] as number) * c) * trust +
        (swung[k] as number) * (1 - trust);
    const off = dot(hinge, thigh);
    for (let k = 0; k < 3; k += 1) hinge[k] = (hinge[k] as number) - (thigh[k] as number) * off;
    unit(hinge);
    /* One that points where no hip has it is brought near there first, whole, with its knee on the side it was. */
    from.set(thigh);
    const brought = this.nears(thigh, side);
    if (brought > 0) {
      onto(from, thigh, L);
      turned(L, hinge, hinge);
      turned(L, line, line);
    }
    /* A hip that is bent opens: in a crouch knees go out, so that one shin passes the other. */
    const drawn = smooth((this.liftedOf(thigh) - 25 * RAD) / (42 * RAD));
    const between = ([, out, up]: readonly [number, number, number]): number =>
      (out + (up - out) * drawn) * RAD;
    /* Of one that was brought half way round nothing says any longer how it was turned. */
    const [inward, outward] = [-room.turned[0] * RAD, between(room.turned)];
    const says = leaves(brought, 60 * RAD, 125 * RAD);
    const asked = this.turnedOut(thigh, hinge, leg);
    const kept = turnedWithin(asked, inward, outward);
    const round = Math.abs(Math.atan2(Math.sin(asked - kept), Math.cos(asked - kept)));
    const out = kept * says + ((inward + outward) / 2) * (1 - says);
    /* Then all of the leg swings, turned like that, until its ankle is where it was. */
    const built =
      Math.atan2(-(bones[1][2] as number), -(bones[1][1] as number)) -
      Math.atan2(-(bones[0][2] as number), -(bones[0][1] as number));
    about(X, bent - built, M);
    const keeps = leaves(brought, 0, 45 * RAD) * leaves(round, 30 * RAD, 80 * RAD);
    if (keeps < 1) {
      /* And the farther it was brought the more its ankle is where a leg like that has it, and not where it was. */
      hangs(out, side, bones[0]);
      joinInto(L, 0, R, 0, M, 0);
      turned(L, bones[1], shin);
      for (let k = 0; k < 3; k += 1)
        ankle[k] = (thigh[k] as number) * l1 + (shin[k] as number) * l2;
      unit(ankle);
      for (let k = 0; k < 3; k += 1)
        line[k] = (line[k] as number) * keeps + (ankle[k] as number) * (1 - keeps);
      unit(line);
    }
    from.set(thigh);
    for (let i = 0; i < 10; i += 1) {
      hangs(out, side, bones[0]);
      joinInto(L, 0, R, 0, M, 0);
      turned(L, bones[1], shin);
      for (let k = 0; k < 3; k += 1)
        ankle[k] = (thigh[k] as number) * l1 + (shin[k] as number) * l2;
      unit(ankle);
      if (dot(ankle, line) > 0.9999995) break;
      onto(ankle, line, L);
      turned(L, thigh, thigh);
      unit(thigh);
      this.nears(thigh, side);
    }
    /* An ankle is worth a swing of so much, and is let go of for more: to have it a thigh was swung from behind them to before them. */
    const swings =
      leaves(Math.acos(held(dot(from, thigh))), 40 * RAD, 90 * RAD) *
      leaves(Math.acos(held(dot(ankle, line))), 1 * RAD, 8 * RAD);
    if (swings < 1) {
      for (let k = 0; k < 3; k += 1)
        thigh[k] = (from[k] as number) * (1 - swings) + (thigh[k] as number) * swings;
      unit(thigh);
    }
    this.nears(thigh, side);
    const spread = softly(
      Math.asin(held((thigh[0] as number) * side)),
      -room.spread[0] * RAD,
      between(room.spread),
    );
    const lifted = softly(this.liftedOf(thigh), -room.lifted[1] * RAD, room.lifted[0] * RAD);
    thigh[0] = Math.sin(spread) * side;
    thigh[1] = -Math.cos(lifted) * Math.cos(spread);
    thigh[2] = Math.sin(lifted) * Math.cos(spread);
    hangs(out, side, bones[0]);
    joinInto(L, 0, R, 0, M, 0);
    joinInto(UP, 0, PELVIS, 0, R, 0);
    joinInto(LOW, 0, PELVIS, 0, L, 0);
    const is = this.footOn(leg);
    const goes = softly(is, -room.foot[0] * RAD, room.foot[1] * RAD);
    if (Math.abs(is - goes) > 1e-4) {
      turned(LOW, bones[1], swung);
      about(swung, -(goes - is) * side, L);
      joinInto(M, 0, L, 0, BOOT, 0);
      BOOT.set(M);
    }
    /* Back from how far each is turned since it was built to how it is turned, and into what it hangs from. */
    for (const [turn, joint] of [
      [UP, leg.thigh],
      [LOW, leg.shin],
      [BOOT, leg.foot],
    ] as const)
      joinInto(turn, 0, turn, 0, this.built, joint * 4);
    this.writes(pose, leg.thigh, turns, leg.above * 4, UP, weight, leg.above < 0);
    this.writes(pose, leg.shin, UP, 0, LOW, weight);
    this.writes(pose, leg.foot, LOW, 0, BOOT, weight);
  }

  private writes(
    pose: Pose,
    joint: number,
    above: Float64Array,
    at: number,
    turn: Float64Array,
    weight: number,
    isRoot = false,
  ): void {
    if (isRoot) S.set(turn);
    else withinInto(S, 0, above, at, turn, 0);
    const o = joint * 4;
    let dot4 = 0;
    for (let c = 0; c < 4; c += 1) dot4 += (S[c] as number) * (pose.rotation[o + c] as number);
    let l = 0;
    for (let c = 0; c < 4; c += 1) {
      S[c] =
        (pose.rotation[o + c] as number) * (1 - weight) +
        (S[c] as number) * (dot4 < 0 ? -weight : weight);
      l += (S[c] as number) ** 2;
    }
    l = Math.sqrt(l) || 1;
    for (let c = 0; c < 4; c += 1) pose.rotation[o + c] = (S[c] as number) / l;
  }
}

/** How far out to its own side a foot points that goes that way, seen from above. Nought for one that points down. */
const outOf = ([x, , z]: Float64Array, side: number): number =>
  Math.hypot(x as number, z as number) < 1e-4 ? 0 : Math.atan2((x as number) * side, z as number);

/** A thigh along `thigh`, turned out by so much, into `R`: hung there the shortest way and then turned about its own length. */
function hangs(out: number, side: number, bone: Float64Array): void {
  onto(bone, thigh, S);
  about(thigh, -out * side, L);
  joinInto(R, 0, L, 0, S, 0);
}
