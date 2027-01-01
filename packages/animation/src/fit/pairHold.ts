/**
 * One hand of somebody on somebody else, for as long as it is there: where on their skin, and which way its elbow goes.
 *
 * **Both are chosen once, for the whole hold.** A hand that has hold does not slide, and an elbow that is looked for picture by picture goes one way round a trunk in this one and the other way in the next. And they are chosen together, by how deep the arm is in the other one: the straight way from a shoulder to a back is
 * through the ribs, a hand arrives there all the same, and nobody was told that eleven centimetres of forearm were in a chest.
 *
 * The place is looked for on them **as they are posed in the middle of the hold**. Between how somebody was built and how they stand with their arms round somebody a shoulder goes six centimetres, and a hand that was laid on the one was in the other by as much.
 *
 * What it costs is told in metres of being wrong, as each of these is seen: a hand that is in them or off them, a forearm that is in them and for how much of its length, a place that is another than the one asked for. What it gives up is an arm that has to go round somebody whose own arm is in the way. What would make it wrong is a hold that
 * begins on one part of them and ends on another, which is two holds.
 */
import type { MeshData } from '@driftengine/drft';
import { mat4, vec3 } from 'gl-matrix';

import { ArmReach } from '../alive/armReach.ts';
import { HandTurn } from '../alive/handTurn.ts';
import { jointOf } from '../alive/standing.ts';
import type { PersonJoints } from '../alive/standing.ts';
import type { JointLimits } from '../limits.ts';
import { LimbBlend } from '../limbBlend.ts';
import { createPose } from '../pose.ts';
import { flipOf } from './elbowFlips.ts';
import type { Pose } from '../pose.ts';
import type { Skeleton } from '../skeleton.ts';
import type { BodyTouch } from '../touch/bodyTouch.ts';
import { ask, boundAt, fromSkin, groundOf, pointsOf } from '../touch/ground.ts';
import type { Ground, Points } from '../touch/ground.ts';
import { FAR } from '../touch/solid.ts';
import { DrawnSkin } from './drawnSkin.ts';
import type { PairHold } from './fitPair.ts';
import { MANY, farsOf, follows, NOWHERE } from './inOther.ts';

/** One of the two as they are in a picture: their pose, and where they stand as a matrix. */
export interface Posed {
  readonly skeleton: Skeleton;
  readonly touch: BodyTouch;
  readonly person: PersonJoints;
  readonly rest: Pose;
  readonly limits?: JointLimits | undefined;
  readonly pose: Pose;
  readonly at: Float32Array;
  readonly drawn?: readonly MeshData[];
}
/** How deep an arm and its hand are in the other one, in metres, less than nought where they are off them, and how far a palm is from them. */
export interface Inside {
  hand: number;
  arm: number;
  gap: number;
}

type V = [number, number, number];
const HIT = new Float64Array(5);
const AT = vec3.create();
const LOOKS = vec3.create();
const M = mat4.create();
const FARS = new Float64Array(MANY);

/** What each is worth, in metres of being wrong: a hand deeper than flesh gives, one that is off them, an arm that is in them, an upper arm, how short a hand is, a place that is another one, and an elbow that does not hang. */
const COSTS = {
  deep: 1.6,
  fingers: 1,
  gap: 1.3,
  arm: 4,
  upper: 0.7,
  short: 6,
  place: 0.2,
  lifted: 0.02,
  flips: 0.4,
};
/** Farther than this in one picture an elbow is thrown and does not go there, in metres: whoever is thrown over somebody goes fast. */
const GOES = 0.25;
/** How far up fingers go for each metre along, that go on from their forearm. */
const UPWARD = 0.35;
const [PRESSED, OFF, TOUCHES, LEANS] = [0.01, 0.006, 0.008, 0.03];
/** So far in them a finger may be as a place is looked for, in metres: it is laid on them after, and bent back for that. */
const GIVES = 0.03;
/** As deep as this the beginning of a finger may be, how far that is from the middle of a palm, in metres, and how far a hand is tilted for it at the most. */
const [ROOTS, LONG, TILTS] = [0.006, 0.075, 0.7];
/** How far the skin of a hand that holds is pressed into theirs, in metres: less hovers, and more is in them. */
const PRESS = 0.003;
/** The middle of a palm that lies on somebody is off them by no more than this, in metres: it is hollow, and they are round. */
const HOLLOW = 0.015;
/** One that is farther off them than this has gone off their skin, in metres, and is brought back. */
const STRAYED = 0.025;
/** Which way an elbow hangs, out to its own side, up and ahead. */
const HANGS: V = [0.6, -0.8, 0];
/** Which ways an elbow may go, out to its own side, up and ahead, as whoever holds stands: down and out first, which is where one hangs. */
const ELBOWS: readonly V[] = [
  [0.6, -0.8, 0],
  [1, 0, 0],
  [1, -0.5, -0.5],
  [1, -0.5, 0.6],
  [1, 0.4, 0.4],
  [1, 0.8, 0],
  [0.2, -1, 0.5],
  [0, -1, -0.4],
  [1, 0.3, -0.6],
  [0.6, 0.4, 1],
];
/** What a choice goes by beside the few pictures it is asked in. */
export interface ChooseOptions {
  readonly known?: Chosen | undefined;
  readonly isRough?: boolean;
  readonly all?: readonly number[];
  /** Poses both for one of `all`, with nobody else's hands laid. */
  readonly standAt?: (picture: number) => void;
}
/** Where a hand holds and how its elbow goes there, and what it costs that this is not the place that was asked for. */
export interface Chosen {
  readonly place: NonNullable<HoldOn['place']>;
  readonly elbow: V;
  readonly costs: number;
}

/** How far round them and along the bone another place may be, in radians and in shares of the bone, where the one asked for has the arm in them. */
const ROUNDS = [0, 0.2, 0.4, 0.6, 0.8, 1, 1.2, -0.2, -0.4, -0.6, -0.8, -1, -1.2];
const ALONGS = [0, 0.18, -0.18];

export class HoldOn {
  off = 0;
  readonly inside: Inside = { hand: -1, arm: -1, gap: 0 };
  /** Both as they are drawn, where that is told. */
  private readonly drawn: DrawnSkin | null;
  private readonly drawnPalm: DrawnSkin | null;
  private readonly drawnArm: DrawnSkin | null;
  private readonly arm: ArmReach;
  private readonly turned: HandTurn;
  /** What takes the arm from where it was to where it holds, and the two poses it goes between. */
  private readonly comes: LimbBlend;
  private readonly was: Pose;
  private readonly there: Pose;
  private readonly ground: Ground;
  /** Which arm of theirs it is on, or null where it is on none. */
  readonly onArm: 'left' | 'right' | null;
  /** The parts of them it is on, and all of them: an arm of theirs that hangs is in the way of one that comes round it. */
  readonly theirs: Uint8Array;
  /**
   * And of those the part that is named and what joins it, which is where its place is looked for. Come in from outside to the first of them there is, a place on a thigh that is drawn up was on
   * their chest, thirty centimetres from it, and went along with that leg.
   */
  private readonly named: Uint8Array;
  private readonly all: Uint8Array;
  private readonly hand: Points;
  /** The hand without its fingers, which is what lies on them: those are laid on one by one after (`FingersOn`). */
  private readonly flat: Points;
  /** Where each finger begins: as deep as those are in them, the hand is tilted. */
  private readonly roots: readonly Points[];
  private readonly lower: Points;
  private readonly upper: Points;
  private readonly palm: Points;
  private readonly chest: number;
  /** What was chosen: the place on them, which way it looks and which way the fingers go, told in the joint it is on; and the elbow's way in the chest of whoever holds. */
  private place: { at: V; out: V; fingers: V } | null = null;
  private elbow: V = ELBOWS[0] as V;
  /** How far out of their skin the middle of its palm is for all of that hand to be on it: as it was chosen, and for each picture once that is known. */
  private lifted = 0;
  private tilted = 0;
  private lifts: Float64Array | null = null;
  /** How far the place itself has gone off their skin in each picture that was asked, and by how much it is brought back in every one: three numbers each, in the joint it is told in. */
  private readonly strays = new Map<number, V>();
  private brings: Float64Array | null = null;

  constructor(
    readonly hold: PairHold,
    readonly mine: Posed,
    readonly other: Posed,
  ) {
    const { joints } = mine.skeleton;
    const side = mine.person[hold.hand];
    const kept = mine.limits === undefined ? {} : { limits: mine.limits };
    this.arm = new ArmReach(mine.skeleton, mine.person, hold.hand, mine.rest, {
      ...kept,
      spares: 0,
    });
    this.turned = new HandTurn(joints, mine.rest, mine.person, hold.hand);
    this.comes = new LimbBlend(mine.skeleton, {
      root: this.arm.root,
      mid: this.arm.mid,
      tip: this.arm.tip,
      ...kept,
    });
    [this.was, this.there] = [createPose(joints.length), createPose(joints.length)];
    for (const one of [this.was, this.there]) {
      one.translation.set(mine.rest.translation);
      one.scale.set(mine.rest.scale);
    }
    this.ground = groundOf(other.touch.solid, other.skeleton);
    const under = (of: Posed, joint: number, top: number): boolean => {
      for (let j = joint; j >= 0; j = of.skeleton.joints[j]?.parent ?? -1)
        if (j === top) return true;
      return false;
    };
    const [root, mid, tip] = [side.upperArm, side.forearm, side.hand].map((ref) =>
      jointOf(joints, ref),
    ) as [number, number, number];
    const { solid } = mine.touch;
    const all = (is: (joint: number) => boolean): Set<number> => new Set(solid.joints.filter(is));
    this.hand = pointsOf(
      solid,
      all((j) => under(mine, j, tip)),
      60,
    );
    this.flat = pointsOf(solid, new Set([tip]), 60);
    this.roots = joints.flatMap(({ parent }, j) =>
      parent === tip && solid.joints.includes(j) ? [pointsOf(solid, new Set([j]), 24)] : [],
    );
    this.lower = pointsOf(
      solid,
      all((j) => under(mine, j, mid) && !under(mine, j, tip)),
      90,
    );
    this.upper = lowerHalf(pointsOf(solid, new Set([root]), 80), mine.skeleton, root, mid);
    const name = mine.touch.names.find((one) => mine.touch.jointsOf(one)[2] === tip);
    this.palm = (name === undefined ? null : mine.touch.palmOf(name)) ?? this.hand;
    this.chest = joints[joints[root]?.parent ?? 0]?.parent ?? 0;
    const seen = (is: (joint: number) => boolean, near: number): DrawnSkin | null =>
      mine.drawn === undefined || other.drawn === undefined
        ? null
        : new DrawnSkin(mine, mine.drawn, other, other.drawn, is, near);
    this.drawn = seen((joint) => under(mine, joint, tip), 0.14);
    this.drawnPalm = seen((joint) => joint === tip, 0.14);
    this.drawnArm = seen((joint) => under(mine, joint, mid) && !under(mine, joint, tip), 0.2);
    /* On an arm of theirs it is on that arm and on nothing behind it; on anything else their arms are not it. */
    const on = jointOf(other.skeleton.joints, hold.on);
    const arms = [other.person.left, other.person.right].map(({ upperArm }) =>
      jointOf(other.skeleton.joints, upperArm),
    );
    const own = arms.find((top) => under(other, on, top));
    this.onArm = own === undefined ? null : own === arms[0] ? 'left' : 'right';
    this.all = new Uint8Array(other.touch.solid.joints.length).fill(1);
    this.theirs = Uint8Array.from(other.touch.solid.joints, (joint) =>
      (own === undefined ? !arms.some((top) => under(other, joint, top)) : under(other, joint, own))
        ? 1
        : 0,
    );
    const parentOf = (joint: number): number => other.skeleton.joints[joint]?.parent ?? -1;
    this.named = this.theirs.map((is, k) => {
      const joint = other.touch.solid.joints[k] as number;
      return is === 1 && (joint === on || parentOf(joint) === on || parentOf(on) === joint) ? 1 : 0;
    });
    if (this.named.every((is) => is === 0)) this.named.set(this.theirs);
  }

  /**
   * The place and the elbow for all of it, from some pictures of it: `poseAt` poses both, whoever holds as they are without it. Answers what was best.
   *
   * `known` is what was best in an attempt before, with the two a little nearer or farther: it is asked first, and most of the others are worse after a picture or two of it. Where `isRough` it and what is round it
   * are all that is asked, which is enough to tell one attempt from another.
   *
   * `all` is every picture it is on them in, or comes there or goes, for whether an elbow flips in one of those that nobody asks.
   */
  choose(
    pictures: readonly number[],
    poseAt: (picture: number) => void,
    { known, isRough = false, all = [], standAt = poseAt }: ChooseOptions = {},
  ): Chosen {
    const own = this.other.skeleton.joints;
    const isArm = this.theirs.some(
      (is, k) =>
        is === 1 && /arm|hand/i.test(own[this.other.touch.solid.joints[k] as number]?.name ?? ''),
    );
    const middle = pictures[pictures.length >> 1] as number;
    /* In or out until its palm is on them: how thick the hand is and what they wear is not known before. */
    const settle = (mayTilt = false): void => {
      this.tilted = 0;
      for (let k = 0; k < 6; k += 1) {
        poseAt(middle);
        this.follow();
        this.reach(1, 1 / 60, true);
        const { flat, gap } = this.measure();
        const isTilted = mayTilt && this.tilts();
        const by = flat > PRESSED ? flat - PRESSED / 2 : gap > OFF ? -(gap - OFF / 2) : 0;
        if (this.hold.fingers === undefined) this.points();
        else if (by === 0 && !isTilted) return;
        this.lifted = Math.max(-0.05, Math.min(0.05, this.lifted + by));
      }
    };
    const places: { place: NonNullable<HoldOn['place']>; costs: number }[] = [];
    poseAt(middle);
    this.follow();
    const first = this.onSkin(0, 0);
    this.place = first;
    this.lifted = 0;
    settle();
    const { fingers } = this.place;
    for (const along of isArm ? [0] : ALONGS)
      for (const round of isArm ? [0] : ROUNDS) {
        const place = {
          ...(along === 0 && round === 0 ? first : this.onSkin(round, along)),
          fingers,
        };
        const far = Math.hypot(...place.at.map((x, c) => x - (first.at[c] as number)));
        places.push({ place, costs: COSTS.place * far });
      }
    const lines = this.linesIn(all, standAt);
    const long = this.arm.long;
    let least = Infinity;
    let best: Chosen = { place: first, elbow: ELBOWS[0] as V, costs: 0 };
    /* What a place and an elbow cost through all of it, or as soon as that is more than the least there is. */
    const asks = (place: NonNullable<HoldOn['place']>, elbow: V, costs: number): void => {
      /* Lifted over its shoulder an elbow saves a few millimetres, and everybody sees it. */
      const hangs = dot(unit(elbow), HANGS);
      const thrown = Math.max(0, flipOf(lines(place), elbow, long) - GOES);
      let sum = (costs + COSTS.lifted * (1 - hangs) + COSTS.flips * thrown) * pictures.length;
      this.place = place;
      this.elbow = elbow;
      for (const picture of pictures) {
        if (sum >= least * pictures.length) return;
        poseAt(picture);
        this.follow();
        sum += this.wrong(this.reach(1, 1 / 60, true));
      }
      if (sum < least * pictures.length)
        [least, best] = [sum / pictures.length, { place, elbow, costs }];
    };
    if (known !== undefined) asks(known.place, known.elbow, known.costs);
    for (const { place, costs } of isRough && known !== undefined ? [] : places) {
      /* The one asked for is asked with every elbow, and another only where that was not good. */
      if (costs > 0 && least < 0.016) break;
      ELBOWS.forEach((elbow) => asks(place, elbow, costs));
    }
    /* And a little to every side of the best. */
    for (const by of [0.35, 0.18])
      for (const c of [0, 1, 2])
        for (const way of [by, -by]) {
          const { place, elbow, costs } = best;
          asks(place, elbow.map((x, k) => (k === c ? x + way : x)) as V, costs);
        }
    this.place = best.place;
    this.elbow = best.elbow;
    settle();
    /* Tilted out of them where its fingers begin in them, if it lies better for that through all of the hold and not in the middle of it alone. */
    const lies = (): number =>
      pictures.reduce((sum, picture) => {
        poseAt(picture);
        this.follow();
        return sum + COSTS.short * this.reach(1, 1 / 60, true) + this.uneven();
      }, 0);
    const flat = { place: this.place, lifted: this.lifted, costs: lies() };
    settle(true);
    if (this.tilted > 0 && lies() >= flat.costs)
      [this.place, this.lifted] = [flat.place, flat.lifted];
    this.arm.forget();
    this.off = 0;
    this.inside.hand = this.inside.arm = -1;
    this.inside.gap = 0;
    return best;
  }

  /** The way from the shoulder to where the wrist is to be in every one of some pictures, for any place that is asked: in the chest's axes, its x to the side the arm is on. */
  private linesIn(
    all: readonly number[],
    standAt: (picture: number) => void,
  ): (place: NonNullable<HoldOn['place']>) => Float64Array {
    const { mine, other, turned, arm } = this;
    const joint = jointOf(other.skeleton.joints, this.hold.on) * 16;
    const s = this.hold.hand === 'left' ? 1 : -1;
    const [c, root] = [this.chest * 16, arm.root * 16 + 12];
    /* Where the joint that is held is, and the chest and the shoulder of whoever holds: all that a line goes by. */
    const stands = all.map((picture) => {
      standAt(picture);
      const { world } = mine.skeleton;
      return {
        on: other.skeleton.world.slice(joint, joint + 16),
        theirs: other.at.slice(),
        own: mine.at.slice(),
        chest: world.slice(c, c + 12),
        shoulder: world.slice(root, root + 3),
      };
    });
    const known = new Map<NonNullable<HoldOn['place']>, Float64Array>();
    return (place) => {
      const was = known.get(place);
      if (was !== undefined) return was;
      const lines = new Float64Array(stands.length * 3);
      stands.forEach(({ on, theirs, own, chest, shoulder }, f) => {
        const [at, out, fingers] = [place.at, place.out, place.fingers].map((v, k) =>
          here(told(on, v, k === 0 ? 1 : 0), theirs, own, k === 0 ? 1 : 0),
        ) as [V, V, V];
        const palm: V = [-out[0], -out[1], -out[2]];
        const turn = turned.turn(palm, fingers, new Float64Array(4));
        const wrist = turned.wrist(at, palm, this.lifted, turn, new Float64Array(3));
        for (let k = 0; k < 3; k += 1)
          for (let r = 0; r < 3; r += 1)
            lines[f * 3 + k]! +=
              ((wrist[r] as number) - (shoulder[r] as number)) *
              (chest[k * 4 + r] as number) *
              (k === 0 ? s : 1);
      });
      known.set(place, lines);
      return lines;
    };
  }

  /**
   * The hand tilted out of them where its fingers begin deep in them with its palm on their skin: on a thigh beside the other, on a shoulder that rises to a neck. Whether it was. **By the
   * second deepest of them**, since a thumb goes another way.
   */
  private tilts(): boolean {
    const { place, roots } = this;
    if (place === null || roots.length === 0) return false;
    const by = Math.min(Math.atan((this.rootsDeep() - ROOTS) / LONG), TILTS - this.tilted);
    if (by < 0.02) return false;
    this.tilted += by;
    const [s, c] = [Math.sin(by), Math.cos(by)];
    const { out, fingers } = place;
    this.place = {
      ...place,
      fingers: unit(fingers.map((x, k) => x * c + (out[k] as number) * s) as V),
      out: unit(out.map((x, k) => x * c - (fingers[k] as number) * s) as V),
    };
    return true;
  }

  /** How deep its fingers begin in them, by the second deepest of them, in metres and less than nought where they are off them. */
  private rootsDeep(): number {
    const deeps = this.roots.map((points) => {
      this.farOf(points, this.theirs);
      let most = -1;
      for (let i = 0; i < points.count; i += 1) most = Math.max(most, -(FARS[i] as number));
      return most;
    });
    deeps.sort((a, b) => b - a);
    return deeps[1] ?? deeps[0] ?? 0;
  }

  /** How far a hand is from lying flat on them, in metres: its palm in them or off them, and where its fingers begin. */
  private uneven(): number {
    const { flat, gap } = this.measure();
    const roots = this.roots.length === 0 ? 0 : this.rootsDeep() - ROOTS;
    return Math.max(0, flat - PRESSED) + Math.max(0, gap - OFF) + Math.abs(roots);
  }

  /** Its fingers on from its forearm along their skin and a little up, where nobody said which way: held straight up a hand that comes round from the side is bent at the wrist by half of what it goes. */
  private points(): void {
    const { mine, other, arm, place } = this;
    if (place === null) return;
    const { world } = mine.skeleton;
    const at = (j: number): V => [0, 1, 2].map((c) => world[j * 16 + 12 + c] as number) as V;
    const [elbow, wrist] = [at(arm.mid), at(arm.tip)];
    const along = unit([
      wrist[0] - elbow[0],
      wrist[1] - elbow[1] + UPWARD * Math.hypot(...wrist.map((x, c) => x - (elbow[c] as number))),
      wrist[2] - elbow[2],
    ]);
    const joint = jointOf(other.skeleton.joints, this.hold.on) * 16;
    mat4.invert(M, other.skeleton.world.subarray(joint, joint + 16) as unknown as mat4);
    const theirs = told(M, here(along, mine.at, other.at, 0), 0);
    const off = dot(theirs, place.out);
    const flat = theirs.map((x, c) => x - off * (place.out[c] as number)) as V;
    if (Math.hypot(...flat) > 0.2) this.place = { ...place, fingers: unit(flat) };
  }

  /**
   * How far out its palm is in each picture, `needs` being how much more it wanted in those where it was asked and `NaN` in the others. Evened over a tenth of a second to either side, or a hand on somebody who breathes trembles.
   *
   * **A place on a back goes with one joint and the skin round it with three**, so a hand that was laid once is a centimetre over it two steps on, and held like that is what everybody sees.
   */
  presses(needs: Float64Array, wide: number): void {
    this.goesAlong(needs.length, wide);
    const was = this.lifts ?? new Float64Array(needs.length).fill(this.lifted);
    const known = Array.from(needs, (_, f) => f).filter((f) => !Number.isNaN(needs[f]));
    if (known.length === 0) return;
    /* What was not asked is as the nearest that was. */
    const filled = Array.from(needs, (more, f) => {
      if (!Number.isNaN(more)) return (was[f] as number) + more;
      const near = known.reduce((a, b) => (Math.abs(b - f) < Math.abs(a - f) ? b : a));
      return (was[near] as number) + (needs[near] as number);
    });
    this.lifts = Float64Array.from(filled, (_, f) => {
      const [a, b] = [Math.max(0, f - wide), Math.min(filled.length - 1, f + wide)];
      let sum = 0;
      for (let k = a; k <= b; k += 1) sum += filled[k] as number;
      return Math.max(-0.05, Math.min(0.05, sum / (b - a + 1)));
    });
  }

  /** The place brought back onto their skin in every picture: between those that were asked evenly, and then evened as the palm is. */
  private goesAlong(count: number, wide: number): void {
    const asked = [...this.strays].sort(([a], [b]) => a - b);
    this.strays.clear();
    if (this.brings === null && asked.every(([, by]) => by.every((x) => x === 0))) return;
    const was = this.brings ?? new Float64Array(count * 3);
    const filled = Float64Array.from({ length: count * 3 }, (_, i) => {
      const [f, c] = [Math.floor(i / 3), i % 3];
      const next = asked.findIndex(([at]) => at >= f);
      const [a, b] = [asked[next < 0 ? asked.length - 1 : Math.max(0, next - 1)], asked.at(next)];
      if (a === undefined || b === undefined) return was[i] as number;
      const t = b[0] > a[0] ? Math.max(0, Math.min(1, (f - a[0]) / (b[0] - a[0]))) : 1;
      return (was[i] as number) + (a[1][c] as number) * (1 - t) + (b[1][c] as number) * t;
    });
    this.brings = filled.map((_, i) => {
      const f = Math.floor(i / 3);
      const [a, b] = [Math.max(0, f - wide), Math.min(count - 1, f + wide)];
      let sum = 0;
      for (let k = a; k <= b; k += 1) sum += filled[k * 3 + (i % 3)] as number;
      return sum / (b - a + 1);
    });
  }

  /** How much farther out its palm is to be, from how deep the skin of that palm is in what it holds now: less than nought where it hovers. **Of the palm and not of the fingers**, or a hand is held off a chest by the tip of one, with all the rest of it in the air. **Of that and of no arm of theirs**, whose shoulder is told as it was with the arm held out, and a hand was lifted off a back for it. */
  wants(): number {
    const seen = this.drawnPalm?.deep();
    if (seen !== null && seen !== undefined) return seen - PRESS;
    this.farOf(this.flat, this.theirs);
    let most = -Infinity;
    for (let i = 0; i < this.flat.count; i += 1) most = Math.max(most, -(FARS[i] as number));
    /* Near nothing of them, which is not how far: pressed in by all there is it went through a thigh. How far that is, `hovers` tells. */
    return most <= -NOWHERE ? 0 : most - PRESS;
  }

  /** How far the middle of its palm is from their skin, from however far off, and 0 in them. */
  private awayFrom(looks?: vec3): number {
    const { mine, other, palm } = this;
    const middle: V = [0, 0, 0];
    for (let i = 0; i < palm.count; i += 1) {
      const o = (palm.joints[i] as number) * 16;
      const m = mine.skeleton.palette.subarray(o, o + 16);
      const at = here(
        told(m, palm.at.subarray(i * 3, i * 3 + 3) as never, 1),
        mine.at,
        other.at,
        1,
      );
      for (let c = 0; c < 3; c += 1) middle[c] = (middle[c] as number) + at[c]! / palm.count;
    }
    vec3.set(AT, ...middle);
    if (ask(this.ground, this.theirs, AT, HIT)) return Math.max(0, HIT[FAR] as number);
    return fromSkin(this.ground, this.theirs, AT, HIT, looks) ? (HIT[FAR] as number) : NOWHERE;
  }

  /**
   * Remember where the place is to go for its palm to be on them in this picture, where it is a hand's thickness off them or more. **A place goes along with one joint and the skin round it with three**: on
   * a thigh that lifts from its hip, or an upper arm that is swung up, it was ten centimetres over them, with the arm long enough all the while. To the nearest of their skin that looks at that palm, and not
   * straight on, which goes past a thigh.
   */
  asksPlace(picture: number): void {
    const { place, other, hold } = this;
    if (place === null) return;
    const joint = jointOf(other.skeleton.joints, hold.on) * 16;
    const m = other.skeleton.world.subarray(joint, joint + 16);
    const out = told(m, place.out, 0);
    vec3.set(LOOKS, -out[0], -out[1], -out[2]);
    const far = this.awayFrom(LOOKS);
    if (far < STRAYED || far >= NOWHERE * 2) {
      this.strays.set(picture, [0, 0, 0]);
      return;
    }
    const by = far - HOLLOW / 2;
    mat4.invert(M, m as unknown as mat4);
    this.strays.set(picture, told(M, [0, 1, 2].map((c) => -(HIT[c] as number) * by) as V, 0));
  }

  /** Take what of them is drawn near this hand and this arm, as both are posed now. */
  sees(): void {
    this.drawn?.choose();
    this.drawnPalm?.choose();
    this.drawnArm?.choose();
  }

  /**
   * How far its palm is from their skin now, in metres, and 0 where it is on it or in it. **By the middle of the palm as well as by what of that hand is the nearest**: one that stood on its edge beside
   * a forearm touched it, and was told as lying there.
   */
  hovers(): number {
    return Math.max(0, -(this.wants() + PRESS), this.awayFrom() - HOLLOW);
  }

  /** Remember how deep the hand and the forearm are now where that is more than ever before: by what is drawn, where that is told. */
  remembers(): void {
    const { inside } = this;
    const { hand, arm } = this.measure();
    inside.hand = Math.max(inside.hand, this.drawn?.deep() ?? hand);
    inside.arm = Math.max(inside.arm, this.drawnArm?.deep() ?? arm);
  }

  /** The arm as nobody has reached with it yet: before it is gone over all of the clip again. */
  begin(): void {
    this.arm.forget();
  }

  /** Have the other one be where they are posed. */
  follow(): void {
    follows(this.ground, this.other.skeleton);
  }

  /** The hand to its place in the pose whoever holds is in, `weight` of it. Answers how many metres are missing. */
  reach(weight: number, dt: number, isNew = false, trunk = 0.6, picture = -1): number {
    const { mine, other, place, turned, arm } = this;
    if (place === null || weight <= 0) return 0;
    const joint = jointOf(other.skeleton.joints, this.hold.on);
    const m = other.skeleton.world.subarray(joint * 16, joint * 16 + 16);
    const { brings } = this;
    const gone = place.at.map((x, c) => x + (brings?.[picture * 3 + c] ?? 0)) as V;
    const [at, out, fingers] = [gone, place.out, place.fingers].map((v, k) =>
      here(told(m, v, k === 0 ? 1 : 0), other.at, mine.at, k === 0 ? 1 : 0),
    ) as [V, V, V];
    const palm: V = [-out[0], -out[1], -out[2]];
    const turn = turned.turn(palm, fingers, new Float64Array(4));
    const lifted = this.lifts?.[picture] ?? this.lifted;
    const wrist = turned.wrist(at, palm, lifted, turn, new Float64Array(3));
    if (isNew) arm.forget();
    /* Its elbow on that side of the line from shoulder to hand, as the chest is turned. */
    const { world } = mine.skeleton;
    const c = this.chest * 16;
    const s = this.hold.hand === 'left' ? 1 : -1;
    const way = [0, 1, 2].map(
      (r) =>
        (world[c + r] as number) * this.elbow[0] * s +
        (world[c + 4 + r] as number) * this.elbow[1] +
        (world[c + 8 + r] as number) * this.elbow[2],
    );
    const root = arm.root * 16 + 12;
    const pole = way.map(
      (x, r) => ((world[root + r] as number) + (wrist[r] as number)) / 2 + x * 0.6,
    );
    /*
     * As it comes and goes the hand and the elbow go the way between where they were and where they hold, and not each joint by itself: from a hand on somebody to one that has swung round
     * behind them is half a turn of an upper arm, which way about is anybody's guess from one picture to the next, and a hand was seventy centimetres off in one of them.
     */
    /* As it was before anybody reached in this picture. The second time over the arm holds already, and gone on from there an elbow went one way round by the first and another by the second. */
    if (trunk > 0) this.was.rotation.set(mine.pose.rotation);
    const short = arm.reach(mine.pose, wrist, dt, { turn, trunk: trunk * weight, pole });
    if (weight < 1) {
      this.there.rotation.set(mine.pose.rotation);
      this.comes.blend(mine.pose, this.was, this.there, trunk > 0 ? weight : 1 - (1 - weight) ** 2);
    }
    mine.skeleton.applyPose(mine.pose);
    return short;
  }

  /** How deep the hand and the forearm are in them now, and how far its palm is from them. */
  measure(): Inside & { upper: number; share: number; flat: number } {
    let share = 0;
    const deep = (points: Points, much?: number): number => {
      let most = -1;
      let many = 0;
      this.farOf(points, this.all);
      for (let i = 0; i < points.count; i += 1) {
        const far = FARS[i] as number;
        if (-far > most) most = -far;
        if (much !== undefined && -far > much) many += 1;
      }
      if (much !== undefined) share = many / Math.max(1, points.count);
      return most;
    };
    let gap = Infinity;
    this.farOf(this.palm, this.theirs);
    for (let i = 0; i < this.palm.count; i += 1) gap = Math.min(gap, FARS[i] as number);
    const [hand, arm] = [deep(this.hand), deep(this.lower, TOUCHES)];
    const inArm = share;
    return {
      hand,
      flat: deep(this.flat),
      arm,
      gap: Math.max(0, gap === Infinity ? 0.05 : gap),
      upper: deep(this.upper),
      share: inArm,
    };
  }

  private wrong(short: number): number {
    const { hand, flat, arm, gap, upper, share } = this.measure();
    return (
      COSTS.short * short +
      COSTS.deep * Math.max(0, flat - PRESSED) +
      COSTS.fingers * Math.max(0, hand - GIVES) +
      COSTS.gap * Math.max(0, gap - OFF) +
      COSTS.arm * Math.max(0, arm - TOUCHES) +
      0.05 * share +
      COSTS.upper * Math.max(0, upper - LEANS)
    );
  }

  /** How far each of some places of mine is from them, in metres, into `FARS`. */
  private farOf(points: Points, parts: Uint8Array): void {
    farsOf(points, this.mine, this.other, this.ground, parts, FARS);
  }

  /** The place that is asked for on their skin as they are posed, so far round them and along the bone: told in the joint it goes along with. */
  private onSkin(round: number, more: number): { at: V; out: V; fingers: V } {
    const { on, along = 0.5, from, fingers = [0, 1, 0] } = this.hold;
    const { skeleton } = this.other;
    const joint = jointOf(skeleton.joints, on);
    const next = skeleton.joints.findIndex(({ parent }) => parent === joint);
    const m = skeleton.world.subarray(joint * 16, joint * 16 + 16);
    const [a, b] = [joint, next < 0 ? joint : next].map((j) =>
      [0, 1, 2].map((c) => skeleton.world[j * 16 + 12 + c] as number),
    ) as [V, V];
    const share = Math.max(0, Math.min(1, along + more));
    const middle = a.map((x, c) => x + ((b[c] as number) - x) * share) as V;
    /* As they were built, and then as the joint is turned now. */
    const [s, c] = [Math.sin(round), Math.cos(round)];
    const asked: V = [from[0] * c + from[2] * s, from[1], from[2] * c - from[0] * s];
    const bound = mat4.create();
    for (let i = 0; i < 16; i += 1) bound[i] = skeleton.inverseBind[joint * 16 + i] as number;
    const posed = (v: readonly number[]): V => unit(told(m, told(bound, v, 0), 0));
    const out = posed(asked);
    let by = 0.35;
    while (by > 0) {
      vec3.set(AT, middle[0] + out[0] * by, middle[1] + out[1] * by, middle[2] + out[2] * by);
      const isNear = ask(this.ground, this.named, AT, HIT);
      const far = isNear ? (HIT[FAR] as number) : 0.012;
      if (isNear && far < 0.002) break;
      by -= Math.max(0.002, far * 0.8);
    }
    const at = middle.map((x, r) => x + (out[r] as number) * Math.max(0, by)) as V;
    /* The way their skin looks there and not only the way it is come from, or a palm stands on its edge. */
    const looks: V = [0, 0, 0];
    for (const [dx, dy] of [
      [0, 0],
      [0.035, 0],
      [-0.035, 0],
      [0, 0.035],
      [0, -0.035],
    ] as const) {
      const [u, v] = across(out);
      vec3.set(
        AT,
        at[0] + u[0] * dx + v[0] * dy,
        at[1] + u[1] * dx + v[1] * dy,
        at[2] + u[2] * dx + v[2] * dy,
      );
      if (ask(this.ground, this.named, AT, HIT))
        for (let r = 0; r < 3; r += 1) looks[r] = (looks[r] as number) + (HIT[r] as number);
    }
    const skin = unit(looks);
    const faces =
      dot(skin, out) > 0.3
        ? unit([0, 1, 2].map((r) => (skin[r] as number) + (out[r] as number) * 0.5) as V)
        : out;
    mat4.invert(M, m as unknown as mat4);
    return { at: told(M, at, 1), out: told(M, faces, 0), fingers: told(M, posed(fingers), 0) };
  }
}

/** Of the places of an upper arm those below its middle: above that it is a shoulder, which leans on whom it holds. */
export function lowerHalf(
  { at, joints, count }: Points,
  skeleton: Skeleton,
  from: number,
  to: number,
): Points {
  const [a, b] = [boundAt(skeleton, from), boundAt(skeleton, to)];
  const line = vec3.subtract(vec3.create(), b, a);
  const long = vec3.squaredLength(line) || 1;
  const kept = Array.from({ length: count }, (_, i) => i).filter(
    (i) =>
      [0, 1, 2].reduce(
        (sum, c) => sum + ((at[i * 3 + c] as number) - (a[c] as number)) * (line[c] as number),
        0,
      ) /
        long >
      0.5,
  );
  return {
    at: Float32Array.from(kept.flatMap((i) => [...at.subarray(i * 3, i * 3 + 3)])),
    joints: Uint16Array.from(kept, (i) => joints[i] as number),
    count: kept.length,
  };
}

const told = (m: ArrayLike<number>, v: readonly number[], w: 0 | 1): V =>
  [0, 1, 2].map(
    (r) =>
      (m[r] as number) * (v[0] as number) +
      (m[4 + r] as number) * (v[1] as number) +
      (m[8 + r] as number) * (v[2] as number) +
      (m[12 + r] as number) * w,
  ) as V;
/** From where one of them stands to where the other does: a place, or a way. */
function here(v: V, from: ArrayLike<number>, to: ArrayLike<number>, w: 0 | 1): V {
  const world = told(from, v, w);
  const by = world.map((x, r) => x - (to[12 + r] as number) * w) as V;
  return [0, 1, 2].map(
    (c) =>
      (to[c * 4] as number) * by[0] +
      (to[c * 4 + 1] as number) * by[1] +
      (to[c * 4 + 2] as number) * by[2],
  ) as V;
}
const dot = (a: V, b: V): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (v: V): V => {
  const long = Math.hypot(...v) || 1;
  return [v[0] / long, v[1] / long, v[2] / long];
};
/** Two ways across one. */
function across(v: V): readonly [V, V] {
  const up: V = Math.abs(v[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
  const u = unit([
    v[1] * up[2] - v[2] * up[1],
    v[2] * up[0] - v[0] * up[2],
    v[0] * up[1] - v[1] * up[0],
  ]);
  return [u, [v[1] * u[2] - v[2] * u[1], v[2] * u[0] - v[0] * u[2], v[0] * u[1] - v[1] * u[0]]];
}
