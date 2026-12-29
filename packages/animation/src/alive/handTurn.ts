/**
 * How a hand is turned for its palm to look one way and its fingers to point another, and where its wrist is then for a thing to be in the palm.
 *
 * A game knows where a rail runs and that a hand lies on it from above. A solver wants where a wrist goes and four numbers for how it is turned, in the frame of a joint that somebody bound as they liked. Between the
 * two is a page of sums for every skeleton anew, and with the wrist sent to the rail the hand is beside it. This is that page.
 *
 * **The palm has its way, and the fingers go as near to theirs as that leaves them.** For a hand that hooks over an edge it is the other way about, which is `fingersFirst`.
 *
 * What it gives up is an arm: whether a wrist bends that far is for `ArmReach`, which turns a hand as far as one goes. What would make it wrong is a hand that was built shut, whose fingers point back at
 * its own arm.
 */
import type { Joint } from '@driftengine/drft';

import type { Pose } from '../pose.ts';
import { personHands } from '../touch/personHands.ts';
import type { Grip } from './grip.ts';
import { barOf, gripOn } from './grip.ts';
import type { PersonJoints } from './standing.ts';
import { aboutInto, joinInto, jointOf, places, standIn, turnInto, turns } from './standing.ts';
import { cross, unit } from './threes.ts';

type Numbers = { [i: number]: number; readonly length: number };
/** How far along from a wrist to where the fingers begin the middle of a palm is, and how much flesh there is over its bones, in metres. */
const MIDDLE = 0.8;
const FLESH = 0.022;

const from = new Float64Array(4);
const round = new Float64Array(4);
const is = new Float64Array(3);
const y = new Float64Array(3);
const z = new Float64Array(3);

/** One hand of a skeleton: how it is turned for its palm and its fingers to go where they are told, and where its wrist is then. */
export class HandTurn {
  /** The joint of the hand. */
  readonly joint: number;
  /** From the two directions as it was built to its joint: with the palm first, and with the fingers. */
  private readonly palmFirst = new Float64Array(4);
  private readonly fingersFirst = new Float64Array(4);
  /** From the wrist to the middle of the palm, in the joint. */
  private readonly middle = new Float64Array(3);
  /** The same as it was built, which way its palm looks then and its fingers point, and the joints of those. */
  private readonly built = new Float64Array(3);
  private readonly looks: Float64Array;
  private readonly fingers: readonly (readonly number[])[];
  private readonly grips = new Map<number, Grip>();

  /** `rest` is the skeleton as it was built. */
  constructor(
    private readonly joints: readonly Joint[],
    private readonly rest: Pose,
    person: PersonJoints,
    side: 'left' | 'right',
  ) {
    const { palm = [0, -1, 0], fingers = [] } = personHands(joints, rest, person)[side];
    standIn(joints, rest);
    const j = jointOf(joints, person[side].hand);
    const above = jointOf(joints, person[side].forearm);
    this.joint = j;
    this.looks = Float64Array.from([0, 1, 2], (c) => palm[c] as number);
    this.fingers = fingers as readonly (readonly number[])[];
    /* Its fingers from where they begin, or on from the forearm where it has none. */
    const roots = fingers.map(([first]) => first as number);
    const points = [0, 1, 2].map((c) =>
      roots.length > 0
        ? roots.reduce((sum, one) => sum + (places[one * 3 + c] as number), 0) / roots.length -
          (places[j * 3 + c] as number)
        : ((places[j * 3 + c] as number) - (places[above * 3 + c] as number)) * 0.35,
    );
    const own = turns.slice(j * 4, j * 4 + 4);
    for (const [out, first, then] of [
      [this.palmFirst, palm, points],
      [this.fingersFirst, points, palm],
    ] as const) {
      frame(from, first, then);
      for (let c = 0; c < 3; c += 1) from[c] = -(from[c] as number);
      joinInto(out, 0, from, 0, own, 0);
    }
    points.forEach((x, c) => (this.built[c] = x * MIDDLE));
    const back = Float64Array.from([
      -(own[0] as number),
      -(own[1] as number),
      -(own[2] as number),
      own[3] as number,
    ]);
    turnInto(
      this.middle,
      0,
      back,
      0,
      (points[0] as number) * MIDDLE,
      (points[1] as number) * MIDDLE,
      (points[2] as number) * MIDDLE,
    );
  }

  /** How the hand is turned for that, into `out`, four numbers in whatever the two directions are told in: the world, or the body. */
  turn<T extends Numbers>(
    palm: ArrayLike<number>,
    fingers: ArrayLike<number>,
    out: T,
    fingersFirst = false,
  ): T {
    if (fingersFirst) frame(from, fingers, palm);
    else frame(from, palm, fingers);
    joinInto(round, 0, from, 0, fingersFirst ? this.fingersFirst : this.palmFirst, 0);
    for (let c = 0; c < 4; c += 1) out[c] = round[c] as number;
    return out;
  }

  /** Where its wrist is for a thing of half that thickness, whose middle is at `place`, to be in its palm, with the hand turned so. */
  wrist<T extends Numbers>(
    place: ArrayLike<number>,
    palm: ArrayLike<number>,
    thick: number,
    turn: ArrayLike<number>,
    out: T,
    size = 1,
  ): T {
    turnInto(
      is,
      0,
      turn,
      0,
      this.middle[0] as number,
      this.middle[1] as number,
      this.middle[2] as number,
    );
    const long =
      Math.sqrt((palm[0] as number) ** 2 + (palm[1] as number) ** 2 + (palm[2] as number) ** 2) ||
      1;
    const off = (thick + FLESH * size) / long;
    for (let c = 0; c < 3; c += 1)
      out[c] = (place[c] as number) - (is[c] as number) * size - (palm[c] as number) * off;
    return out;
  }

  /** Its fingers round a rail of half that thickness that runs across them in its palm. Found once for each thickness, and laid over a pose from then on. */
  round(thick: number): Grip {
    const known = this.grips.get(thick);
    if (known !== undefined) return known;
    const across = new Float64Array(3);
    cross(this.built, this.looks, across);
    unit(across);
    const end = (by: number): number[] =>
      [0, 1, 2].map(
        (c) =>
          (this.built[c] as number) +
          (this.looks[c] as number) * (thick + FLESH) +
          (across[c] as number) * by,
      );
    const grip = gripOn(
      this.joints,
      this.rest,
      { hand: this.joint, palm: this.looks, fingers: this.fingers },
      barOf(end(-0.12), end(0.12), thick),
    );
    this.grips.set(thick, grip);
    return grip;
  }
}

/** The turn that has +y go along one direction, and +z along what of another is square to it. */
function frame(out: Float64Array, along: ArrayLike<number>, toward: ArrayLike<number>): void {
  let long = 0;
  for (let c = 0; c < 3; c += 1) long += (along[c] as number) ** 2;
  long = Math.sqrt(long) || 1;
  let dot = 0;
  for (let c = 0; c < 3; c += 1) {
    y[c] = (along[c] as number) / long;
    dot += (y[c] as number) * (toward[c] as number);
  }
  for (let c = 0; c < 3; c += 1) z[c] = (toward[c] as number) - dot * (y[c] as number);
  /* First +y on to it, and then round it until +z is where it is to be. */
  const w = 1 + (y[1] as number);
  if (w < 1e-6) {
    out[0] = 1;
    out[1] = out[2] = out[3] = 0;
  } else {
    const l = Math.sqrt((y[2] as number) ** 2 + (y[0] as number) ** 2 + w * w);
    out[0] = (y[2] as number) / l;
    out[1] = 0;
    out[2] = -(y[0] as number) / l;
    out[3] = w / l;
  }
  turnInto(is, 0, out, 0, 0, 0, 1);
  const ix = is[0] as number;
  const iy = is[1] as number;
  const iz = is[2] as number;
  const zx = z[0] as number;
  const zy = z[1] as number;
  const zz = z[2] as number;
  const yx = y[0] as number;
  const yy = y[1] as number;
  const yz = y[2] as number;
  const by = Math.atan2(
    (iy * zz - iz * zy) * yx + (iz * zx - ix * zz) * yy + (ix * zy - iy * zx) * yz,
    ix * zx + iy * zy + iz * zz,
  );
  aboutInto(round, 0, yx, yy, yz, by);
  joinInto(out, 0, round, 0, out, 0);
}
