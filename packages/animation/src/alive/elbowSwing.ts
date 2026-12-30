/**
 * Where an elbow points while its hand is held somewhere, which the place of the hand leaves open: every way round the line from shoulder to
 * hand puts it there.
 *
 * It is looked for near where elbows hang, down, out and a little back, and leaves that for a wrist that would be bent or turned over, never into the
 * belly, rather out than in, and not far from where it was a frame ago. Then it goes there as a movement and not at once: two ways that
 * cost as much lie on either side of the body, and what is a hair cheaper changes from one frame to the next.
 */
import type { Joint } from '@driftengine/drft';

import { sizeOf } from '../ikMath.ts';
import type { Pose } from '../pose.ts';
import { Settling } from '../settling.ts';
import { smooth } from './footing.ts';
import type { PersonJoints } from './standing.ts';
import { jointOf, places, standIn, trunkOf, turnInto, within } from './standing.ts';
import { between, cross, dot, inFrame, inModel, placed, unit } from './threes.ts';

/** From here on it is slow to give the last of it, and longer than this it is never pulled. */
const [SLOW, LONGEST] = [0.95, 0.983];
/** The ways an elbow is tried in: so many to each side, so far apart, in radians. */
const TRIES = 7;
const APART = 0.14;
/** How soon it goes to a better one, a second, and how fast at most, in radians a second: from one side to the other is a movement of its own. */
const SWINGS = 14;
const HURRIES = 3.5;
/** How many times more it costs an elbow to come in across the body than to go out from it. */
const INWARD = 3;
/** What each of them costs: a wrist bent past what it does not feel, one turned over, being off where elbows hang, being in the body, and leaving where it was. */
const COST = { bent: 14, over: 3, off: 0.6, inside: 40, moves: 0.5 };
const [FEELS, TURNS] = [0.16, 1];
/** How wide and how deep a trunk is, in half the way between its shoulders. */
const [WIDE, DEEP] = [0.9, 0.68];
/** Bent less than this as it was built, which is twenty degrees, an elbow does not say which way it folds. */
const BUILT_BENT = 0.34;

/** The parts of one side's body, in the frame of its chest as it was built. */
interface Built {
  readonly out: Float64Array;
  readonly up: Float64Array;
  readonly ahead: Float64Array;
}

/** Of the arm that is worked on: where its shoulder and elbow are, which way its forearm goes, and where the elbow is to point. */
export const shoulder = new Float64Array(3);
export const elbow = new Float64Array(3);
export const fore = new Float64Array(3);
export const pole = new Float64Array(3);
/** Which way the forearm would go on into the hand as that is told to be turned, and the line it would fold about. */
export const hand = new Float64Array(3);
export const palm = new Float64Array(3);
const line = new Float64Array(3);
const lean = new Float64Array(3);
const one = new Float64Array(3);
const two = new Float64Array(3);
const fold = new Float64Array(3);
const out = new Float64Array(3);
const up = new Float64Array(3);
const ahead = new Float64Array(3);

export class ElbowSwing {
  readonly upper: number;
  readonly lower: number;
  private readonly root: number;
  private readonly hips: number;
  private readonly chest: number;
  private readonly neck: number;
  private readonly body: Built;
  private readonly wide: number;
  /** Told in the hand: which way its forearm goes on into it, and the line that folds about as it was built. */
  private readonly along = new Float64Array(3);
  private readonly folds = new Float64Array(3);
  private readonly swings = new Settling();
  private isFound = false;

  /** `wrist` is how far a hand is bent at most, in radians, and `spares` how much an elbow does for that, 0 to 1. */
  constructor(
    joints: readonly Joint[],
    person: PersonJoints,
    side: 'left' | 'right',
    rest: Pose,
    private readonly wrist: number,
    private readonly spares: number,
  ) {
    this.root = jointOf(joints, person[side].upperArm);
    const mid = jointOf(joints, person[side].forearm);
    const tip = jointOf(joints, person[side].hand);
    this.neck = jointOf(joints, person.neck);
    const { hips, trunk } = trunkOf(joints, person);
    this.hips = hips;
    this.chest = trunk.at(-1) ?? hips;
    standIn(joints, rest);
    this.upper = between(this.root, mid);
    this.lower = between(mid, tip);
    const other = jointOf(joints, person[side === 'left' ? 'right' : 'left'].upperArm);
    this.wide = between(this.root, other) / 2;
    placed(this.root, out);
    placed(other, two);
    for (let c = 0; c < 3; c += 1) out[c] = (out[c] as number) - (two[c] as number);
    out[1] = 0;
    unit(out);
    /* Ahead is to the left of nobody: from the left shoulder's side it is over and across, and from the right's the other way about. */
    const s = side === 'left' ? 1 : -1;
    this.body = {
      out: inFrame(this.chest, out[0] as number, 0, out[2] as number),
      up: inFrame(this.chest, 0, 1, 0),
      ahead: inFrame(this.chest, -(out[2] as number) * s, 0, (out[0] as number) * s),
    };
    ahead[0] = -(out[2] as number) * s;
    ahead[1] = 0;
    ahead[2] = (out[0] as number) * s;
    /* An elbow folds ahead and a little in, unless it was built bent and says itself which way. */
    placed(this.root, shoulder);
    placed(mid, elbow);
    placed(tip, hand);
    for (let c = 0; c < 3; c += 1) {
      line[c] = (elbow[c] as number) - (shoulder[c] as number);
      fore[c] = (hand[c] as number) - (elbow[c] as number);
    }
    unit(line);
    unit(fore);
    cross(line, fore, fold);
    if (sizeOf(fold[0] as number, fold[1] as number, fold[2] as number) < BUILT_BENT) {
      for (let c = 0; c < 3; c += 1) two[c] = (ahead[c] as number) - 0.16 * (out[c] as number);
      cross(line, two, fold);
    }
    unit(fold);
    this.along.set(inFrame(tip, fore[0] as number, fore[1] as number, fore[2] as number));
    this.folds.set(inFrame(tip, fold[0] as number, fold[1] as number, fold[2] as number));
  }

  forget(): void {
    this.isFound = false;
  }

  /**
   * Which way the elbow points, into `pole`, for a hand at `goal`, which is brought to where an arm reaches. `turn` is how the hand is to be
   * turned in the model and `asked` a place to point at instead of where elbows hang. The pose is the one that was read last.
   */
  find(
    goal: Float64Array,
    turn: ArrayLike<number> | undefined,
    asked: ArrayLike<number> | undefined,
    dtSec: number,
  ): void {
    const { upper, lower, chest, body } = this;
    placed(this.root, shoulder);
    for (let c = 0; c < 3; c += 1) line[c] = (goal[c] as number) - (shoulder[c] as number);
    const far = slowed(unit(line) / (upper + lower)) * (upper + lower);
    for (let c = 0; c < 3; c += 1) goal[c] = (shoulder[c] as number) + (line[c] as number) * far;
    inModel(chest, body.out, out);
    inModel(chest, body.up, up);
    inModel(chest, body.ahead, ahead);
    if (asked !== undefined)
      for (let c = 0; c < 3; c += 1) one[c] = (asked[c] as number) - (shoulder[c] as number);
    else {
      /* Down and out, and a little back; back and out for an arm that hangs, of which down says nothing. */
      const hangs = smooth((-dot(line, up) - 0.4) / 0.5);
      for (let c = 0; c < 3; c += 1)
        one[c] =
          0.5 * (out[c] as number) -
          0.8 * (1 - hangs) * (up[c] as number) -
          (0.35 + 0.8 * hangs) * (ahead[c] as number);
    }
    const along = dot(one, line);
    for (let c = 0; c < 3; c += 1) one[c] = (one[c] as number) - along * (line[c] as number);
    if (unit(one) < 1e-6) {
      cross(line, up, one);
      unit(one);
    }
    cross(line, one, two);

    if (turn !== undefined) {
      turnInto(
        hand,
        0,
        turn,
        0,
        this.along[0] as number,
        this.along[1] as number,
        this.along[2] as number,
      );
      turnInto(
        palm,
        0,
        turn,
        0,
        this.folds[0] as number,
        this.folds[1] as number,
        this.folds[2] as number,
      );
    }
    const reach = within(
      (upper * upper - lower * lower + far * far) / (2 * Math.max(far, 1e-6)),
      -upper,
      upper,
    );
    const off = Math.sqrt(Math.max(0, upper * upper - reach * reach));
    let best = 0;
    let least = Infinity;
    let before = 0;
    let after = 0;
    let last = 0;
    for (let i = -TRIES; i <= TRIES; i += 1) {
      const cost = this.costs(i * APART, reach, off, far, turn !== undefined);
      if (cost < least) {
        least = cost;
        best = i;
        before = last;
        after = Number.NaN;
      } else if (i === best + 1) after = cost;
      last = cost;
    }
    /* Between two of them, where the one between its neighbours is lowest. */
    let to = best * APART;
    if (best > -TRIES && best < TRIES && !Number.isNaN(after)) {
      const bow = before - 2 * least + after;
      if (bow > 1e-9) to += within((before - after) / (2 * bow), -0.5, 0.5) * APART;
    }
    if (!this.isFound) this.swings.put(to);
    else {
      /* No farther ahead of it than is gone at the most in the time it takes: where another place is the better one all at once, it is nowhere near. */
      const most = HURRIES / SWINGS;
      const { one: is } = this.swings;
      this.swings.comes(is + within(to - is, -most, most), 2 * SWINGS, dtSec);
    }
    this.isFound = true;
    const c1 = Math.cos(this.swings.one);
    const s1 = Math.sin(this.swings.one);
    for (let c = 0; c < 3; c += 1)
      pole[c] =
        (shoulder[c] as number) +
        (line[c] as number) * reach +
        ((one[c] as number) * c1 + (two[c] as number) * s1) * (upper + lower);
  }

  /** What it costs to have the elbow turned so far round the line from shoulder to hand. */
  private costs(by: number, reach: number, off: number, far: number, isTurned: boolean): number {
    const c1 = Math.cos(by) * off;
    const s1 = Math.sin(by) * off;
    for (let c = 0; c < 3; c += 1) {
      const x = (line[c] as number) * reach + (one[c] as number) * c1 + (two[c] as number) * s1;
      elbow[c] = (shoulder[c] as number) + x;
      fore[c] = ((line[c] as number) * far - x) / this.lower;
    }
    const inward = Math.max(0, -Math.sign(by) * dot(two, out));
    let cost = COST.off * by * by * (1 + (INWARD - 1) * inward);
    if (this.isFound) cost += COST.moves * (by - this.swings.one) ** 2;
    cost += COST.inside * (this.inside(0) + this.inside(this.lower / 2));
    if (isTurned && this.spares > 0) {
      /* Past what a wrist does it is not bent at all, so that costs no more. */
      const bend = Math.min(this.wrist, Math.acos(within(dot(hand, fore), -1, 1)));
      const over = Math.abs(this.over());
      cost +=
        this.spares *
        (COST.bent * Math.max(0, bend - FEELS) ** 2 + COST.over * Math.max(0, over - TURNS) ** 2);
    }
    return cost;
  }

  /** How far the hand in `palm` is turned over about the forearm in `fore` from how it was built, with the elbow at `elbow`. */
  over(): number {
    for (let c = 0; c < 3; c += 1) lean[c] = (elbow[c] as number) - (shoulder[c] as number);
    cross(lean, fore, fold);
    if (unit(fold) < 1e-9) return 0;
    cross(fold, palm, lean);
    return Math.atan2(dot(lean, fore), dot(fold, palm));
  }

  /** How much of the body a place on the forearm is in, so far along it from the elbow: 1 on its middle line, and nothing outside of it. */
  private inside(along: number): number {
    const h = this.hips * 3;
    const n = this.neck * 3;
    let high = 0;
    let long = 0;
    for (let c = 0; c < 3; c += 1) {
      const spine = (places[n + c] as number) - (places[h + c] as number);
      lean[c] = (elbow[c] as number) + (fore[c] as number) * along - (places[h + c] as number);
      high += spine * (lean[c] as number);
      long += spine * spine;
    }
    const k = high / Math.max(long, 1e-9);
    /* An arm that hangs is beside the hips, and above the shoulders is the head's affair. */
    if (k < -0.2 || k > 1) return 0;
    const at = Math.max(0, k);
    for (let c = 0; c < 3; c += 1)
      lean[c] = (lean[c] as number) - at * ((places[n + c] as number) - (places[h + c] as number));
    return Math.max(
      0,
      1 - sizeOf(dot(lean, out) / (WIDE * this.wide), 0, dot(lean, ahead) / (DEEP * this.wide)),
    );
  }
}

/** How far out an arm is that has so far to go, both in arms. */
const slowed = (far: number): number =>
  far <= SLOW ? far : SLOW + (LONGEST - SLOW) * (1 - Math.exp((SLOW - far) / (LONGEST - SLOW)));
