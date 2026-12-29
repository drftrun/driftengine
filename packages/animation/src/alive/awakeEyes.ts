/**
 * Eyes that are awake: both on what somebody looks at, each from where it is, with the little jumps eyes make, lids that go with them, and a blink now and then.
 *
 * Eyes are what a face is looked at for. Left as they were built they look through whoever is before them, and turned with the head they swim: **eyes stay on
 * a thing while the head goes round**, so they are worked out in the world, after `AwakeHead` has turned that. An upper lid lies on its eye and goes down with it;
 * where it stays, somebody who looks at the ground stares.
 *
 * Whose lids are joints has them turned. Whose lids are a shape of the face is told `blink` and `lower`, for its morph weights.
 *
 * What it gives up is a face: brows, a mouth, what somebody feels. What would make it wrong is an eye whose joint is not in its middle, which goes out of its socket
 * as it turns.
 */
import type { Joint } from '@driftengine/drft';

import type { Pose } from '../pose.ts';
import { asBody, inWorld, spot, standAt } from './bodyPlace.ts';
import { EyeLife, eyeToward } from './eyeLife.ts';
import type { JointRef } from './standing.ts';
import {
  aboutInto,
  joinInto,
  jointOf,
  places,
  standIn,
  turnInto,
  turns,
  within,
  withinInto,
} from './standing.ts';

/** One eye: its joint and the joints of its lids, where it has those. */
export interface EyeJoints {
  readonly eye: JointRef;
  /** The joint its upper lid turns with, where it has one. */
  readonly lid?: JointRef;
}
/** Which joints are their eyes and lids, which way those look, and whose they are. */
export interface EyesOptions {
  readonly eyes: readonly EyeJoints[];
  /** Whose they are, so that no two people blink together. */
  readonly seed?: number;
  /** Which way they look in the model as it was built, up or down as well where its head was built tilted. Along +z unless said. */
  readonly front?: ArrayLike<number>;
  /** How far a lid turns to be shut, in degrees. 42 unless said. */
  readonly shuts?: number;
}
/** What is known of them on a frame. One object may be kept and written to again. */
export interface EyesNow {
  /** What they look at, a place in the world. Null is nothing: they look about ahead of them. */
  readonly to: ArrayLike<number> | null;
  /** They aim, and do not blink. */
  readonly isSteady?: boolean;
  /** How far shut they are held, 0 to 1: asleep, dazzled, hurt. */
  readonly shut?: number;
}

const RAD = Math.PI / 180;
/** How soon an eye is where it goes, a second: a jump of ten degrees takes a twentieth of one. */
const JUMPS = 38;
/** Farther than this from what they looked at is something else altogether. */
const ELSE = 14 * RAD;
/** How much of an eye's way down its lid goes with it, and how much of being shut that is at the farthest. */
const FOLLOWS = 0.55;
/** How far their glances go while they look at something, beside while they do not. */
const HELD = 0.22;

const way = new Float64Array(3);
const turn = new Float64Array(4);
const back = new Float64Array(4);
const headed = new Float64Array(4);
const AIM = { aside: 0, up: 0 };

interface Eye {
  readonly eye: number;
  readonly lid: number;
  /** How it is turned at rest as the head has it, and its lid. */
  readonly rest: Float64Array;
  readonly lidRest: Float64Array;
  aside: number;
  up: number;
}

/** Both eyes on what somebody looks at, each from where it is, with the small jumps eyes make, lids that go with them and a blink now and then. After the head has been turned. */
export class AwakeEyes {
  /** How far shut they are, 0 to 1, a blink and what they are told together; and how far their lids are down for where they look, of that. */
  blink = 0;
  lower = 0;
  /** How far up they are for that: of a shape that has eyes wide open. */
  raise = 0;
  private readonly head: number;
  private readonly eyes: readonly Eye[];
  private readonly life: EyeLife;
  /** What turns the head as it was built so that they look along +z with +y up. */
  private readonly facing = new Float64Array(4);
  private readonly shuts: number;
  private lastAside = 0;
  private lastUp = 0;

  /** `rest` is the skeleton standing as it was built. The eyes hang from the head, all of them from one joint. */
  constructor(
    private readonly joints: readonly Joint[],
    { eyes, seed = 1, front = [0, 0, 1], shuts = 42 }: EyesOptions,
    rest: Pose,
  ) {
    this.life = new EyeLife(seed);
    this.shuts = shuts * RAD;
    const of = eyes.map(({ eye }) => jointOf(joints, eye));
    this.head = joints[of[0] ?? -1]?.parent ?? -1;
    if (this.head < 0) throw new Error('AwakeEyes: an eye has to hang from a head');
    standIn(joints, rest);
    /* The way they look, round the vertical and up or down, and then as the head has it: of a head that was built bowed they were as much too high as it is bowed. */
    const x = front[0] as number;
    const z = front[2] as number;
    aboutInto(way4, 0, 0, 1, 0, Math.atan2(x, z));
    aboutInto(turn, 0, 1, 0, 0, -Math.atan2(front[1] as number, Math.sqrt(x * x + z * z)));
    joinInto(turn, 0, way4, 0, turn, 0);
    withinInto(this.facing, 0, turns, this.head * 4, turn, 0);
    this.eyes = eyes.map(({ lid }, i) => {
      const eye = of[i] as number;
      const up = lid === undefined ? -1 : jointOf(joints, lid);
      const told = (j: number): Float64Array => {
        const out = new Float64Array([0, 0, 0, 1]);
        if (j >= 0) withinInto(out, 0, turn, 0, turns, j * 4);
        return out;
      };
      return { eye, lid: up, rest: told(eye), lidRest: told(up), aside: 0, up: 0 };
    });
  }

  /**
   * On by `dtSec`, and the eyes turned in `pose`, which is done but for them: after the head. `at` is where the body is, as a matrix of one size every
   * way.
   */
  step(
    pose: Pose,
    at: ArrayLike<number>,
    dtSec: number,
    { to, isSteady = false, shut = 0 }: EyesNow,
  ): void {
    const { joints, head, life, eyes } = this;
    standIn(joints, pose);
    standAt(at);
    life.step(dtSec, isSteady, to === null ? 1 : isSteady ? 0 : HELD);
    /* How the head looks, with +z ahead. */
    joinInto(headed, 0, turns, head * 4, this.facing, 0);
    for (let c = 0; c < 3; c += 1) back[c] = -(headed[c] as number);
    back[3] = headed[3] as number;
    const quick = 1 - Math.exp(-JUMPS * dtSec);
    let down = 0;
    let high = 0;
    for (let i = 0; i < eyes.length; i += 1) {
      const eye = eyes[i] as Eye;
      let aside = 0;
      let up = 0;
      if (to !== null) {
        const j = eye.eye * 3;
        inWorld(places[j] as number, places[j + 1] as number, places[j + 2] as number);
        asBody(
          (to[0] as number) - (spot[0] as number),
          (to[1] as number) - (spot[1] as number),
          (to[2] as number) - (spot[2] as number),
        );
        turnInto(way, 0, back, 0, spot[0] as number, spot[1] as number, spot[2] as number);
        eyeToward(way[0] as number, way[1] as number, way[2] as number, AIM);
        aside = AIM.aside;
        up = AIM.up;
      }
      if (i === 0) {
        if (Math.abs(aside - this.lastAside) + Math.abs(up - this.lastUp) > ELSE && !isSteady)
          life.looksAway();
        this.lastAside += (aside - this.lastAside) * Math.min(1, dtSec * 4);
        this.lastUp += (up - this.lastUp) * Math.min(1, dtSec * 4);
      }
      eye.aside += (aside + life.aside - eye.aside) * quick;
      eye.up += (up + life.up - eye.up) * quick;
      this.looks(pose, eye.eye, eye.rest, eye.aside, -eye.up);
      down += Math.max(0, -eye.up) / eyes.length;
      high += Math.max(0, eye.up) / eyes.length;
    }
    this.lower = within((down * FOLLOWS) / this.shuts, 0, 1);
    this.raise = within((high * FOLLOWS) / this.shuts, 0, 1);
    this.blink = Math.max(life.blink, within(shut, 0, 1));
    for (let i = 0; i < eyes.length; i += 1) {
      const eye = eyes[i] as Eye;
      if (eye.lid < 0) continue;
      /* Down with an eye that looks down and up with one that looks up, over which a lid that stays leaves nothing but its white. A blink is from there. */
      const own = -eye.up * FOLLOWS;
      this.looks(
        pose,
        eye.lid,
        eye.lidRest,
        eye.aside * 0.2,
        own + (this.shuts - own) * this.blink,
      );
    }
  }

  /** One joint of the head turned to a side and down, from how it was built. */
  private looks(pose: Pose, j: number, rest: Float64Array, aside: number, down: number): void {
    aboutInto(way4, 0, 0, 1, 0, aside);
    aboutInto(turn, 0, 1, 0, 0, down);
    joinInto(turn, 0, way4, 0, turn, 0);
    joinInto(turn, 0, turn, 0, rest, 0);
    joinInto(turn, 0, headed, 0, turn, 0);
    const { parent } = this.joints[j] as Joint;
    withinInto(pose.rotation, j * 4, turns, parent * 4, turn, 0);
  }
}
const way4 = new Float64Array(4);
