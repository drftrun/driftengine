/**
 * An arm that is never quite still: a collar bone the breath lifts, a hand that turns over now and then with its forearm and its elbow, and
 * fingers that let go a little and take hold again.
 */
import type { Joint } from '@driftengine/drft';

import type { Pose } from '../pose.ts';
import { LIMBS } from './limbWeight.ts';
import type { QuietAmounts } from './quietWaves.ts';
import { OF_ARM, OF_FINGERS, RAD, turnMore, wander } from './quietWaves.ts';
import type { JointRef, SideJoints } from './standing.ts';
import { joinInto, jointOf, places, turnOfAxis, within } from './standing.ts';

/** A joint of a finger, and what it goes round as it shuts, in its own frame at rest. */
export interface GripJoint {
  readonly joint: JointRef;
  readonly about: ArrayLike<number>;
}

/** So much of a hand's turning over is done by the forearm, and so much by its elbow, the other way. */
const FOREARM = 0.5;
const ELBOW = 0.45;
/** How far a finger lets go, in degrees, and never more of what it holds than this. */
const LETS = 14;
const MOST = 0.5;
const bit = new Float64Array(4);
/** Up and down again, once, in the time from 0 to 1. */
const once = (t: number): number => (t <= 0 || t >= 1 ? 0 : Math.sin(Math.PI * t) ** 2);

/** What the body it is on is like on a frame. One object, written to again. */
export interface ArmNow {
  /** What time it is for the waves, and how long this frame is, in seconds. */
  time: number;
  dtSec: number;
  /** How much of it there is, and how much of that somebody gives who does not stand. */
  much: number;
  lies: number;
  /** Where the breath is, from out to in. */
  breathes: number;
}

export class QuietArm {
  /** The two joints that say how much it has to do already, and which limb it is. */
  readonly upper: number;
  readonly fore: number;
  readonly limb: number;
  busy = 0;
  firm = 0;
  private readonly hand: number;
  private readonly collar: number;
  /** Down its upper arm and along its forearm, as the body was built. */
  private readonly down: Float64Array;
  private readonly along: Float64Array;
  private readonly fingers: { readonly joint: number; readonly about: Float64Array }[];
  /** When its hand turns over next, how far into that it is, how long it takes, how far it goes, and how far its fingers let go. */
  private next: number;
  private at = 1;
  private long = 1;
  private over = 0;
  private lets = 0;

  /** `which` is 0 for the left and 1 for the right. The skeleton stands as it was built in what was read last, its turns in `built`. */
  constructor(
    private readonly joints: readonly Joint[],
    side: SideJoints,
    private readonly which: 0 | 1,
    middle: readonly number[],
    private readonly built: Float64Array,
    grip: readonly GripJoint[],
    private readonly amounts: QuietAmounts,
    private readonly chance: () => number,
  ) {
    this.limb = which === 0 ? LIMBS.leftArm : LIMBS.rightArm;
    this.upper = jointOf(joints, side.upperArm);
    this.fore = jointOf(joints, side.forearm);
    this.hand = jointOf(joints, side.hand);
    const { parent } = joints[this.upper] as Joint;
    this.collar = middle.includes(parent) ? -1 : parent;
    this.down = wayOf(this.upper, this.fore);
    this.along = wayOf(this.fore, this.hand);
    this.fingers = grip
      .map(({ joint, about }) => ({
        joint: jointOf(joints, joint),
        about: Float64Array.from(about),
      }))
      .filter(({ joint }) => {
        let up = (joints[joint] as Joint).parent;
        while (up >= 0 && up !== this.hand) up = (joints[up] as Joint).parent;
        return up >= 0;
      });
    this.next = 0.5 + chance() * 3;
  }

  /** Whether a joint is one of its fingers. */
  holds(joint: number): boolean {
    return this.fingers.some((one) => one.joint === joint);
  }

  step(pose: Pose, { time, dtSec, much, lies, breathes }: ArmNow): void {
    const { along, amounts, built, down } = this;
    this.at += dtSec / this.long;
    this.next -= dtSec;
    if (this.next < 0) {
      this.long = 0.9 + this.chance() * 0.6;
      this.at = -this.next / this.long;
      this.next += 2 + this.chance() * 4;
      this.over = (this.chance() < 0.5 ? -1 : 1) * (0.45 + this.chance() * 0.55);
      this.lets = 0.5 + this.chance() * 0.5;
    }
    const n = OF_ARM[this.which];
    const loose = (1 - this.firm) * much;
    const free = (1 - this.busy) * loose * lies;
    if (this.collar >= 0) {
      const lifts = amounts.collar * 0.58 * free;
      turnMore(
        pose,
        built,
        this.collar,
        wander(n, time, lifts),
        wander(n + 1, time, lifts),
        wander(n + 2, time, lifts) +
          (this.which === 0 ? 0.8 : -0.8) * breathes * (1 - 0.7 * this.firm),
      );
    }
    const over = this.over * amounts.turns * once(this.at) * free;
    const swings = amounts.upperArm * 0.58 * free;
    const swing = -over * ELBOW;
    turnMore(
      pose,
      built,
      this.upper,
      (down[0] as number) * swing + wander(n + 3, time, swings),
      (down[1] as number) * swing + wander(n + 4, time, swings),
      (down[2] as number) * swing + wander(n + 5, time, swings),
    );
    const fore = over * FOREARM;
    turnMore(
      pose,
      built,
      this.fore,
      (along[0] as number) * fore,
      (along[1] as number) * fore,
      (along[2] as number) * fore,
    );
    const hand = over * (1 - FOREARM);
    const gives = amounts.hand * 0.58 * free;
    turnMore(
      pose,
      built,
      this.hand,
      (along[0] as number) * hand + wander(n + 6, time, gives),
      (along[1] as number) * hand + wander(n + 7, time, gives),
      (along[2] as number) * hand + wander(n + 8, time, gives),
    );
    for (let k = 0; k < this.fingers.length; k += 1)
      this.grips(pose, k, wander(OF_FINGERS[this.which] + (k % 30), time, 0.8 * RAD), free);
  }

  /** One finger: it lets go by a part of what it holds, and takes hold again a little harder. */
  private grips(pose: Pose, k: number, stirs: number, free: number): void {
    const { joint, about } = this.fingers[k] as (typeof this.fingers)[number];
    const o = joint * 4;
    /* How far it is shut: what of its turn from how it was built goes round its own axis. */
    const { parent } = this.joints[joint] as Joint;
    const { built } = this;
    bit[0] = -(built[parent * 4] as number);
    bit[1] = -(built[parent * 4 + 1] as number);
    bit[2] = -(built[parent * 4 + 2] as number);
    bit[3] = built[parent * 4 + 3] as number;
    joinInto(bit, 0, bit, 0, built, o);
    for (let c = 0; c < 3; c += 1) bit[c] = -(bit[c] as number);
    joinInto(bit, 0, bit, 0, pose.rotation, o);
    let round = 0;
    for (let c = 0; c < 3; c += 1) round += (bit[c] as number) * (about[c] as number);
    const shut = Math.max(0, 2 * Math.atan2(round * Math.sign(bit[3] || 1), Math.abs(bit[3])));
    const least = -Math.min(LETS * RAD * this.lets, shut * MOST);
    const by =
      (once(this.at * 1.2) * least - once(this.at * 1.6 - 0.6) * least * 0.3) * free +
      stirs * free * within(shut * 2, 0, 1);
    turnOfAxis(
      bit,
      0,
      (about[0] as number) * by,
      (about[1] as number) * by,
      (about[2] as number) * by,
    );
    joinInto(pose.rotation, o, pose.rotation, o, bit, 0);
  }
}

/** Which way one joint is from another, of the pose that was read last. */
function wayOf(from: number, to: number): Float64Array {
  const way = new Float64Array(3);
  for (let c = 0; c < 3; c += 1)
    way[c] = (places[to * 3 + c] as number) - (places[from * 3 + c] as number);
  const long = Math.hypot(...way) || 1;
  return way.map((x) => x / long);
}
