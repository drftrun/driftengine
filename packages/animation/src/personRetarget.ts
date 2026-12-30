/**
 * A movement of one person on another, whatever either's skeleton is: bound with their arms out or down, with two joints in the back or five, with every bone turned in a way of its own, taller, or of another make altogether.
 *
 * `retargetPose` copies the turns of joints that have one name, which is right between two characters of one skeleton. Between any two others it is a shoulder that is off by forty five degrees, since a turn is told
 * from how a joint was bound. This goes **by which way the bones point**: each limb of the one points where that of the other does, and is turned about itself by as much. A back is bent and turned by as much over all of
 * it, however many joints that is.
 *
 * - The hips go as far as their legs are longer or shorter, and the feet come where that puts them: one that stands goes on standing.
 * - `isMirrored` has the left do what the right did.
 * - Where the movement knows of no collar bones they go with the arms, as anybody's do: a shoulder that stays down while its arm goes up looks broken.
 *
 * What it gives up is touch: a hand that was on a hip is beside a broader one. `fitClip` lays it on again, and has nothing in anything. What would make it wrong is somebody bound sitting.
 */
import type { AnimationClip, Joint, JointTrack } from '@driftengine/drft';

import type { PersonJoints, SideJoints } from './alive/standing.ts';
import {
  aboutInto,
  joinInto,
  jointOf,
  places,
  standIn,
  trunkOf,
  turnInto,
  turns,
  withinInto,
} from './alive/standing.ts';
import { unit } from './alive/threes.ts';
import { smooth } from './alive/footing.ts';
import type { LegJoints } from './alive/legBend.ts';
import { ankle, ball, bendLeg, legOf } from './alive/legBend.ts';
import { sampleHeld } from './clip.ts';
import { sizeOf } from './ikMath.ts';
import type { Pose } from './pose.ts';
import { createPose } from './pose.ts';

/** Somebody's skeleton: how it was bound, standing upright, and which joint is which part of them. */
export interface RetargetPerson {
  readonly joints: readonly Joint[];
  readonly rest: Pose;
  readonly person: PersonJoints;
}
/** How a movement is brought over. */
export interface PersonRetargetOptions {
  /** The left does what the right did. */
  readonly isMirrored?: boolean;
  /** Feet come where theirs were, as much nearer or farther as the legs are. True unless said. */
  readonly feet?: boolean;
}

/** How far a collar bone goes with an arm: from so far up on, in radians, and how far at most, up and ahead. */
const LIFTS = 0.5;
const UP = 0.42;
const AHEAD = 0.3;
const MIRROR = [1, -1, -1, 1];

/** One joint that is turned: which of theirs it goes by, or which two and how much of the second, and what it is on top of that. */
interface Turned {
  readonly joint: number;
  readonly a: number;
  readonly b: number;
  readonly part: number;
  /** From how it was bound to how theirs was, as far as which way it points goes, and then as it was bound. */
  readonly own: Float64Array;
}

const way = new Float64Array(3);
const q = new Float64Array(4);
const done = new Float64Array(4);
const other = new Float64Array(4);
const above = new Float64Array(4);

/** The movement of one person on another, whatever either's skeleton is, by which way the bones point. `retargetPersonClip` does a whole clip. */
export class PersonRetarget {
  /** Theirs and mine: read by `retargetPersonClip`. */
  readonly from: RetargetPerson;
  readonly to: RetargetPerson;
  private readonly all: readonly Turned[];
  /** How each of theirs was bound, undone, and how each is turned since. */
  private readonly undone: Float64Array;
  private readonly since: Float64Array;
  /** From the way they look to the way I do, and which of theirs is which once left and right are changed about. */
  private readonly over = new Float64Array(4);
  private readonly isMirrored: boolean;
  private readonly hips: readonly [number, number];
  private readonly hipsAt: readonly [Float64Array, Float64Array];
  private readonly long: number;
  /**
   * How much higher my hips are over my feet than theirs, for how each of us was bound and nothing else: a skeleton that was built with its legs apart has
   * its hips lower than anybody who stands on them, by six centimetres in a well known set of recordings, and whoever took that for their size walked over the floor.
   */
  private readonly built: number;
  private readonly legs: readonly {
    readonly theirs: LegJoints;
    readonly mine: LegJoints;
    readonly low: number;
  }[];
  private readonly collars: readonly {
    readonly joint: number;
    readonly arm: number;
    readonly side: 1 | -1;
  }[];
  private readonly hinges: readonly Hinge[];
  private readonly mine: Float64Array;

  constructor(
    from: RetargetPerson,
    to: RetargetPerson,
    { isMirrored = false, feet = true }: PersonRetargetOptions = {},
  ) {
    this.from = from;
    this.to = to;
    this.isMirrored = isMirrored;
    const theirs = partsOf(from);
    const mine = partsOf(to);
    this.undone = new Float64Array(from.joints.length * 4);
    this.since = new Float64Array(from.joints.length * 4);
    this.mine = new Float64Array(to.joints.length * 4);
    theirs.turns.forEach((v, i) => (this.undone[i] = i % 4 === 3 ? v : -v));
    aboutInto(this.over, 0, 0, 1, 0, mine.yaw - (isMirrored ? -theirs.yaw : theirs.yaw));
    this.hips = [theirs.hips, mine.hips];
    this.hipsAt = [theirs.at(theirs.hips), mine.at(mine.hips)];
    this.long = mine.leg / theirs.leg;
    this.built = feet ? stands(mine) - stands(theirs) * this.long : 0;

    const all: Turned[] = [];
    /** One of mine that goes by one of theirs, or by what is between two, and points where that points. */
    const add = (
      joint: number,
      a: number,
      b: number,
      part: number,
      points: readonly [Float64Array, Float64Array] | null,
    ): void => {
      const own = new Float64Array([0, 0, 0, 1]);
      if (points !== null) {
        const [is, was] = points;
        /* Where theirs pointed as it was bound, as I would have it. */
        turnInto(
          way,
          0,
          this.over,
          0,
          (isMirrored ? -1 : 1) * (was[0] as number),
          was[1] as number,
          was[2] as number,
        );
        ontoOf(own, is, way);
      }
      joinInto(own, 0, own, 0, mine.turns, joint * 4);
      all.push({ joint, a, b, part, own });
    };
    /* The back, by how far up it each is. */
    const [rows, mineRow] = [
      [theirs.hips, ...theirs.trunk],
      [mine.hips, ...mine.trunk],
    ];
    mineRow.forEach((j, i) => {
      const at =
        mineRow.length < 2 ? rows.length - 1 : (i / (mineRow.length - 1)) * (rows.length - 1);
      const low = Math.min(rows.length - 1, Math.floor(at));
      add(
        j,
        rows[low] as number,
        rows[Math.min(rows.length - 1, low + 1)] as number,
        at - low,
        null,
      );
    });
    add(mine.neck, theirs.neck, theirs.neck, 0, null);
    add(mine.head, theirs.head, theirs.head, 0, null);
    const collars: { joint: number; arm: number; side: 1 | -1 }[] = [];
    const legs: { theirs: LegJoints; mine: LegJoints; low: number }[] = [];
    const hinges: Hinge[] = [];
    for (const side of ['left', 'right'] as const) {
      const its = isMirrored ? (side === 'left' ? 'right' : 'left') : side;
      const [a, b] = [theirs[its], mine[side]];
      const chestOf = theirs.trunk.at(-1) ?? theirs.hips;
      if (b.collar >= 0) {
        if (a.collar >= 0) add(b.collar, a.collar, a.collar, 0, null);
        else {
          add(b.collar, chestOf, chestOf, 0, null);
          collars.push({ joint: b.collar, arm: a.upperArm, side: side === 'left' ? 1 : -1 });
        }
      }
      const limb = (part: 'upperArm' | 'forearm' | 'hand' | 'thigh' | 'shin'): void => {
        add(b[part], a[part], a[part], 0, [
          mine.points(b[part], b.next[part]),
          theirs.points(a[part], a.next[part]),
        ]);
      };
      (['upperArm', 'forearm', 'hand', 'thigh', 'shin'] as const).forEach(limb);
      /* A sole is flat however high the ankle over it is. */
      const level = (one: Parts, foot: number, toe: number): Float64Array => {
        const v = one.points(foot, toe);
        v[1] = 0;
        unit(v);
        return v;
      };
      add(b.foot, a.foot, a.foot, 0, [level(mine, b.foot, b.toe), level(theirs, a.foot, a.toe)]);
      add(b.toe, a.toe, a.toe, 0, [level(mine, b.foot, b.toe), level(theirs, a.foot, a.toe)]);
      hinges.push(hingeOf(mine, b));
      if (feet)
        legs.push({
          theirs: legOf(from.joints, from.person[its]),
          mine: legOf(to.joints, to.person[side]),
          low: (mine.at(b.foot)[1] as number) - (theirs.at(a.foot)[1] as number) * this.long,
        });
    }
    /* Whatever hangs from another comes after it. */
    this.all = all.sort((x, y) => x.joint - y.joint);
    this.collars = collars;
    this.hinges = hinges;
    this.legs = legs;
  }

  /** What `source` has theirs do, done by mine, into `out`: every joint that is a part of a person, and the rest of them as they were bound. */
  apply(source: Pose, out: Pose): void {
    const { from, to, all, undone, since, over, mine, isMirrored, long } = this;
    const { rest } = to;
    out.translation.set(rest.translation);
    out.rotation.set(rest.rotation);
    out.scale.set(rest.scale);
    standIn(from.joints, source);
    for (let j = 0; j < from.joints.length; j += 1) {
      joinInto(since, j * 4, turns, j * 4, undone, j * 4);
      if (isMirrored)
        for (let c = 0; c < 4; c += 1)
          since[j * 4 + c] = (since[j * 4 + c] as number) * (MIRROR[c] as number);
    }
    /* How far their hips went, and where their feet are, before anything of mine is read. */
    const h = this.hips[0] * 3;
    const [was, is] = this.hipsAt;
    const x = ((places[h] as number) - (was[0] as number)) * (isMirrored ? -1 : 1);
    turnInto(
      way,
      0,
      over,
      0,
      x * long,
      ((places[h + 1] as number) - (was[1] as number)) * long,
      ((places[h + 2] as number) - (was[2] as number)) * long,
    );
    const hipX = (is[0] as number) + (way[0] as number);
    const hipY = (is[1] as number) + (way[1] as number) - this.built;
    const hipZ = (is[2] as number) + (way[2] as number);
    this.legs.forEach(({ theirs }, i) => {
      const f = theirs.foot * 3;
      for (let c = 0; c < 3; c += 1)
        FEET[i * 3 + c] = ((places[f + c] as number) - (places[h + c] as number)) * long;
      if (isMirrored) FEET[i * 3] = -(FEET[i * 3] as number);
    });
    /* Arms, for the collar bones they take along. */
    this.collars.forEach(({ arm }, i) => {
      const a = arm * 3;
      const e = childOf(from.joints, arm) * 3;
      for (let c = 0; c < 3; c += 1)
        ARMS[i * 3 + c] = (places[e + c] as number) - (places[a + c] as number);
      if (isMirrored) ARMS[i * 3] = -(ARMS[i * 3] as number);
    });

    standIn(to.joints, rest);
    for (let j = 0; j < to.joints.length * 4; j += 1) mine[j] = turns[j] as number;
    for (let i = 0; i < all.length; i += 1) {
      const { joint, a, b, part, own } = all[i] as Turned;
      for (let c = 0; c < 4; c += 1) done[c] = since[a * 4 + c] as number;
      if (part > 0) mixInto(done, since, b * 4, part);
      /* As I look, and not as they do. */
      joinInto(q, 0, over, 0, done, 0);
      for (let c = 0; c < 3; c += 1) other[c] = -(over[c] as number);
      other[3] = over[3] as number;
      joinInto(q, 0, q, 0, other, 0);
      for (let k = 0; k < this.collars.length; k += 1) {
        const collar = this.collars[k] as (typeof this.collars)[number];
        if (collar.joint === joint) this.lifts(k, collar.side);
      }
      joinInto(q, 0, q, 0, own, 0);
      const { parent } = to.joints[joint] as Joint;
      /* What is between two of them that is no part of a person hangs as it was bound. */
      if (parent < 0) for (let c = 0; c < 4; c += 1) out.rotation[joint * 4 + c] = q[c] as number;
      else {
        this.hangs(parent, all, i);
        withinInto(out.rotation, joint * 4, above, 0, q, 0);
      }
      for (let c = 0; c < 4; c += 1) mine[joint * 4 + c] = q[c] as number;
    }
    for (const hinge of this.hinges) this.folds(hinge, out);
    /* The hips where they are, in whatever they hang from. */
    const hips = this.hips[1];
    standIn(to.joints, out);
    const up = (to.joints[hips] as Joint).parent;
    const dx = hipX - (places[hips * 3] as number);
    const dy = hipY - (places[hips * 3 + 1] as number);
    const dz = hipZ - (places[hips * 3 + 2] as number);
    if (up < 0) way.set([dx, dy, dz]);
    else {
      for (let c = 0; c < 3; c += 1) other[c] = -(turns[up * 4 + c] as number);
      other[3] = turns[up * 4 + 3] as number;
      turnInto(way, 0, other, 0, dx, dy, dz);
    }
    for (let c = 0; c < 3; c += 1)
      out.translation[hips * 3 + c] =
        (out.translation[hips * 3 + c] as number) + (way[c] as number);
    if (this.legs.length === 0) return;
    standIn(to.joints, out);
    this.legs.forEach(({ mine: leg, low }, i) => {
      turnInto(
        way,
        0,
        over,
        0,
        FEET[i * 3] as number,
        FEET[i * 3 + 1] as number,
        FEET[i * 3 + 2] as number,
      );
      ankle[0] = hipX + (way[0] as number);
      ankle[1] =
        hipY +
        this.built +
        (way[1] as number) +
        low +
        (was[1] as number) * long -
        (is[1] as number);
      ankle[2] = hipZ + (way[2] as number);
      for (let c = 0; c < 3; c += 1)
        ball[c] =
          (ankle[c] as number) +
          (places[leg.toe * 3 + c] as number) -
          (places[leg.foot * 3 + c] as number);
      bendLeg(leg, out, 0);
    });
  }

  /**
   * An upper arm turned about itself to where its elbow folds.
   *
   * An elbow is a hinge, so which way a forearm goes says how the arm above it is turned; and how it is turned is what a recording knows least of, since the markers
   * on an upper arm slide with the skin. Taken as it was told, a runner's elbows were bent forty-five degrees to their side, which shows as a sleeve that is wrung. Nothing
   * goes anywhere else for it. A straight arm says nothing of it, and is left as it was told.
   */
  private folds({ upper, forearm, bone, fold, low }: Hinge, out: Pose): void {
    const { mine, all, to } = this;
    turnInto(way, 0, mine, upper * 4, bone[0] as number, bone[1] as number, bone[2] as number);
    turnInto(LOW, 0, mine, forearm * 4, low[0] as number, low[1] as number, low[2] as number);
    const along =
      (LOW[0] as number) * (way[0] as number) +
      (LOW[1] as number) * (way[1] as number) +
      (LOW[2] as number) * (way[2] as number);
    const bent = Math.acos(Math.max(-1, Math.min(1, along)));
    const much = smooth((bent - FOLDS_FROM) / (FOLDS_AT - FOLDS_FROM));
    if (much <= 0) return;
    turnInto(IS, 0, mine, upper * 4, fold[0] as number, fold[1] as number, fold[2] as number);
    for (let c = 0; c < 3; c += 1) LOW[c] = (LOW[c] as number) - (way[c] as number) * along;
    const [x, y, z] = [
      (IS[1] as number) * (LOW[2] as number) - (IS[2] as number) * (LOW[1] as number),
      (IS[2] as number) * (LOW[0] as number) - (IS[0] as number) * (LOW[2] as number),
      (IS[0] as number) * (LOW[1] as number) - (IS[1] as number) * (LOW[0] as number),
    ];
    const off = Math.atan2(
      x * (way[0] as number) + y * (way[1] as number) + z * (way[2] as number),
      (IS[0] as number) * (LOW[0] as number) +
        (IS[1] as number) * (LOW[1] as number) +
        (IS[2] as number) * (LOW[2] as number),
    );
    /* Past a quarter of the way round it is an elbow that folds backwards, which is no slipped marker. */
    if (Math.abs(off) > Math.PI / 2) return;
    aboutInto(q, 0, way[0] as number, way[1] as number, way[2] as number, off * much);
    joinInto(mine, upper * 4, q, 0, mine, upper * 4);
    for (const joint of [upper, forearm]) {
      this.hangs((to.joints[joint] as Joint).parent, all, all.length);
      withinInto(out.rotation, joint * 4, above, 0, mine, joint * 4);
    }
  }

  /** How what a joint hangs from is turned, into `above`: as it was turned just now, or as it hangs where nobody said. */
  private hangs(parent: number, all: readonly Turned[], before: number): void {
    const { joints, rest } = this.to;
    let j = parent;
    let isTold = false;
    above.set([0, 0, 0, 1]);
    while (j >= 0 && !isTold) {
      for (let i = 0; i < before && !isTold; i += 1) isTold = (all[i] as Turned).joint === j;
      if (isTold) joinInto(above, 0, this.mine, j * 4, above, 0);
      else {
        joinInto(above, 0, rest.rotation, j * 4, above, 0);
        j = (joints[j] as Joint).parent;
      }
    }
  }

  /** A collar bone up and ahead with its arm, on top of the chest that is in `q`. */
  private lifts(k: number, side: 1 | -1): void {
    /* The arm as the chest has it. */
    for (let c = 0; c < 3; c += 1) other[c] = -(q[c] as number);
    other[3] = q[3] as number;
    turnInto(
      way,
      0,
      this.over,
      0,
      ARMS[k * 3] as number,
      ARMS[k * 3 + 1] as number,
      ARMS[k * 3 + 2] as number,
    );
    turnInto(way, 0, other, 0, way[0] as number, way[1] as number, way[2] as number);
    unit(way);
    /* From hanging down, a half turn is straight up. */
    const lift = Math.acos(Math.max(-1, Math.min(1, -(way[1] as number))));
    const up = UP * smooth((lift - LIFTS) / (Math.PI - LIFTS));
    const ahead = AHEAD * Math.max(0, way[2] as number) * smooth((lift - LIFTS) / 1);
    aboutInto(done, 0, 0, 0, 1, up * side);
    aboutInto(other, 0, 0, 1, 0, -ahead * side);
    joinInto(done, 0, done, 0, other, 0);
    joinInto(q, 0, q, 0, done, 0);
  }
}
/** Which way an arm goes and its elbow folds, in the upper arm's own measure, and which way the forearm goes in its own. */
interface Hinge {
  readonly upper: number;
  readonly forearm: number;
  readonly bone: Float64Array;
  readonly fold: Float64Array;
  readonly low: Float64Array;
}
/** From so many radians of bend on an elbow says how its arm is turned, and from so many on all of it. */
const FOLDS_FROM = 0.2;
const FOLDS_AT = 0.7;
const LOW = new Float64Array(3);
const IS = new Float64Array(3);

function hingeOf(one: Parts, { upperArm: upper, forearm, hand }: Parts['left']): Hinge {
  const [bone, low] = [one.points(upper, forearm), one.points(forearm, hand)];
  const own = (j: number, v: Float64Array): Float64Array => {
    const undone = new Float64Array(4);
    for (let c = 0; c < 4; c += 1)
      undone[c] = (one.turns[j * 4 + c] as number) * (c === 3 ? 1 : -1);
    const out = new Float64Array(3);
    turnInto(out, 0, undone, 0, v[0] as number, v[1] as number, v[2] as number);
    return out;
  };
  const across = (v: Float64Array): Float64Array => {
    const by = v.reduce((sum, x, c) => sum + x * (bone[c] as number), 0);
    return v.map((x, c) => x - (bone[c] as number) * by);
  };
  /* As it was built bent; and one that was built straight folds to where they look. */
  let fold = across(low);
  if (Math.hypot(...fold) < 0.06)
    fold = across(new Float64Array([Math.sin(one.yaw), 0, Math.cos(one.yaw)]));
  unit(fold);
  return { upper, forearm, bone: own(upper, bone), fold: own(upper, fold), low: own(forearm, low) };
}
const FEET = new Float64Array(6);
const ARMS = new Float64Array(6);
/** A clip of theirs as a clip of mine, looked at so many times a second. What rests on what in it is left out: joints and bodies are others. */
export function retargetPersonClip(
  clip: AnimationClip,
  one: PersonRetarget,
  rate = 30,
): AnimationClip {
  const { from, to } = one;
  const frames = Math.max(1, Math.ceil(clip.durationSec * rate - 1e-6)) + 1;
  const times = Float32Array.from({ length: frames }, (_, f) =>
    Math.min(clip.durationSec, f / rate),
  );
  const n = to.joints.length;
  const turnsOf = Array.from({ length: n }, () => new Float32Array(frames * 4));
  const hips = trunkOf(to.joints, to.person).hips;
  const at = new Float32Array(frames * 3);
  const source = createPose(from.joints.length);
  const out = createPose(n);
  for (let f = 0; f < frames; f += 1) {
    source.translation.set(from.rest.translation);
    source.rotation.set(from.rest.rotation);
    source.scale.set(from.rest.scale);
    sampleHeld(clip, times[f] as number, source);
    one.apply(source, out);
    for (let j = 0; j < n; j += 1) {
      const row = turnsOf[j] as Float32Array;
      /* The shorter way from the one before, which is how they are mixed. */
      let dot = 0;
      for (let c = 0; c < 4; c += 1)
        dot += f === 0 ? 1 : (row[f * 4 - 4 + c] as number) * (out.rotation[j * 4 + c] as number);
      for (let c = 0; c < 4; c += 1)
        row[f * 4 + c] = (out.rotation[j * 4 + c] as number) * (dot < 0 ? -1 : 1);
    }
    for (let c = 0; c < 3; c += 1) at[f * 3 + c] = out.translation[hips * 3 + c] as number;
  }
  const tracks: JointTrack[] = [{ joint: hips, path: 'translation', times, values: at }];
  turnsOf.forEach((values, joint) => {
    /* One that stays as it was bound is left to whatever else there is. */
    const still = values.every((v, i) => Math.abs(v - (values[i % 4] as number)) < 1e-6);
    const own =
      still &&
      [0, 1, 2, 3].every(
        (c) => Math.abs((values[c] as number) - (to.rest.rotation[joint * 4 + c] as number)) < 1e-6,
      );
    if (!own) tracks.push({ joint, path: 'rotation', times, values });
  });
  return { name: clip.name, durationSec: clip.durationSec, tracks };
}

/** What is read of a skeleton as it was bound. */
type Parts = ReturnType<typeof partsOf>;
function partsOf({ joints, rest, person }: RetargetPerson) {
  standIn(joints, rest);
  const at = places.slice(0, joints.length * 3);
  const { hips, trunk } = trunkOf(joints, person);
  const of = (ref: string | number): number => jointOf(joints, ref);
  const placed = (j: number): Float64Array => at.slice(j * 3, j * 3 + 3);
  /** Which way the bone from one joint to another points, or on from the joint before where there is none. */
  const points = (a: number, b: number): Float64Array => {
    const [from, to] = b >= 0 ? [a, b] : [(joints[a] as Joint).parent, a];
    const v = placed(to).map((x, c) => x - (at[from * 3 + c] as number));
    unit(v);
    return v;
  };
  const chest = trunk.at(-1) ?? hips;
  const side = (one: SideJoints) => {
    const [upperArm, forearm, hand, thigh, shin, foot, toe] = [
      one.upperArm,
      one.forearm,
      one.hand,
      one.thigh,
      one.shin,
      one.foot,
      one.toe,
    ].map(of) as [number, number, number, number, number, number, number];
    const above = (joints[upperArm] as Joint).parent;
    return {
      upperArm,
      forearm,
      hand,
      thigh,
      shin,
      foot,
      toe,
      collar: above === chest || trunk.includes(above) || above === hips ? -1 : above,
      next: { upperArm: forearm, forearm: hand, hand: -1, thigh: shin, shin: foot },
    };
  };
  const [left, right] = [side(person.left), side(person.right)];
  const [l, r] = [placed(left.upperArm), placed(right.upperArm)];
  const far = (a: number, b: number): number => {
    const [p, q2] = [placed(a), placed(b)];
    return sizeOf(
      (p[0] as number) - (q2[0] as number),
      (p[1] as number) - (q2[1] as number),
      (p[2] as number) - (q2[2] as number),
    );
  };
  return {
    hips,
    trunk,
    neck: of(person.neck),
    head: of(person.head),
    left,
    right,
    at: placed,
    points,
    turns: turns.slice(0, joints.length * 4),
    /* Ahead is square to the line from their right shoulder to their left. */
    yaw: Math.atan2(-((l[2] as number) - (r[2] as number)), (l[0] as number) - (r[0] as number)),
    leg: far(left.thigh, left.shin) + far(left.shin, left.foot),
  };
}

/** How high a thigh begins over the foot it ends at, as they were bound. */
const stands = ({ at, left, right }: Parts): number =>
  [left, right].reduce(
    (sum, { thigh, foot }) => sum + ((at(thigh)[1] as number) - (at(foot)[1] as number)) / 2,
    0,
  );

function childOf(joints: readonly Joint[], j: number): number {
  for (let i = j + 1; i < joints.length; i += 1) if (joints[i]?.parent === j) return i;
  return j;
}

/** The shortest turn from one direction to another, both of length one. */
function ontoOf(out: Float64Array, from: Float64Array, to: Float64Array): void {
  const w = 1 + [0, 1, 2].reduce((sum, c) => sum + (from[c] as number) * (to[c] as number), 0);
  if (w < 1e-6) {
    out.set([0, 0, 1, 0]);
    return;
  }
  const v = [
    (from[1] as number) * (to[2] as number) - (from[2] as number) * (to[1] as number),
    (from[2] as number) * (to[0] as number) - (from[0] as number) * (to[2] as number),
    (from[0] as number) * (to[1] as number) - (from[1] as number) * (to[0] as number),
  ] as [number, number, number];
  const long = Math.hypot(...v, w);
  out.set([v[0] / long, v[1] / long, v[2] / long, w / long]);
}
function mixInto(out: Float64Array, to: Float64Array, o: number, share: number): void {
  let dot = 0;
  for (let c = 0; c < 4; c += 1) dot += (out[c] as number) * (to[o + c] as number);
  let long = 0;
  for (let c = 0; c < 4; c += 1) {
    out[c] = (out[c] as number) * (1 - share) + (to[o + c] as number) * (dot < 0 ? -share : share);
    long += (out[c] as number) ** 2;
  }
  long = Math.sqrt(long) || 1;
  for (let c = 0; c < 4; c += 1) out[c] = (out[c] as number) / long;
}
