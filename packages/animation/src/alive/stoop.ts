/**
 * Somebody who goes down for what is low: their hips down and back over their feet, their knees bent, and the small of their back.
 *
 * A trunk that leans from the hips for something on the ground tips the pelvis over with it, and what is seen is a figure folded in the middle. People keep it nearly upright: they go down with their knees until an arm is long enough, and what is
 * bent is the back above it, the small of it most. How far is found from where the hand is to go, for the least that will do, so a hand sent to a table bends nobody and one sent to the floor takes all of them down.
 *
 * What it gives up is one knee on the ground, which is another way of doing it and wants a movement of its own. What would make it wrong is something low and far off, which nobody reaches by going down: past an arm and a half ahead it does less and less.
 */
import type { Joint } from '@driftengine/drft';

import type { JointLimits } from '../limits.ts';
import type { Pose } from '../pose.ts';
import { smooth } from './footing.ts';
import type { LegJoints } from './legBend.ts';
import { ankle, ball, bendLeg, legOf } from './legBend.ts';
import type { PersonJoints } from './standing.ts';
import {
  aboutInto,
  joinInto,
  jointOf,
  moveInto,
  places,
  standIn,
  trunkOf,
  turns,
  within,
  withinInto,
} from './standing.ts';
import { between } from './threes.ts';

/** For legs of 0.8 metres: how far hips go down at the most and how far back for that, over their feet. */
const [DOWN, BACK] = [0.62, 0.15];
/** How far a pelvis tips, and a back is bent above it altogether, in radians, at the most. */
const [TIPS, BENDS] = [0.2, 1.12];
/** What of an arm is used before anybody goes down for the rest, how much farther a trunk that leans takes it (`TrunkLean`), for legs of 0.8 metres, and how far ahead it does any good, in arms. */
const USED = 0.9;
const LEANS = 0.15;
const [NEAR, FAR] = [1.2, 1.9];
/** How often it is halved, before what is left is told by a line: to half a centimetre alone whoever breathes while they are down trembled in their knees. */
const HALVINGS = 8;
/** From how far under their hips on a place is worth going down for, in metres for legs of 0.8. */
const UNDER = 0.08;

const about = new Float64Array(4);
const own = new Float64Array(4);
const level = new Float64Array(4);
const tipped = new Float64Array(4);

/** Takes somebody down for what a hand cannot reach standing: hips, knees and back share it, and the feet stay where they are. */
export class Stoop {
  /** How far down they are for it, of all there is. */
  down = 0;
  private readonly legs: readonly [LegJoints, LegJoints];
  private readonly hips: number;
  private readonly trunk: readonly number[];
  private readonly arms: Readonly<Record<'left' | 'right', { root: number; long: number }>>;
  private readonly k: number;
  private readonly feet = new Float64Array(12);
  private readonly rotation: Float32Array;
  private readonly translation: Float32Array;

  /** `rest` is the skeleton standing as it was built, looking along +z. */
  constructor(
    private readonly joints: readonly Joint[],
    person: PersonJoints,
    rest: Pose,
  ) {
    const { hips, trunk } = trunkOf(joints, person);
    this.hips = hips;
    this.trunk = trunk;
    this.legs = [legOf(joints, person.left), legOf(joints, person.right)];
    standIn(joints, rest);
    const [{ thigh, shin, foot }] = this.legs;
    this.k = (between(thigh, shin) + between(shin, foot)) / 0.8;
    const arm = (side: 'left' | 'right'): { root: number; long: number } => {
      const [root, mid, tip] = [person[side].upperArm, person[side].forearm, person[side].hand].map(
        (one) => jointOf(joints, one),
      ) as [number, number, number];
      return { root, long: between(root, mid) + between(mid, tip) };
    };
    this.arms = { left: arm('left'), right: arm('right') };
    this.rotation = new Float32Array(rest.rotation.length);
    this.translation = new Float32Array(rest.translation.length);
  }

  /**
   * Down as far as one hand needs for a place of the body, `much` of it, on feet that stay. It is asked of a pose that stands, in its own space, before the arm is sent there, and leaves one that stands high enough as it was to the last bit. Answers how far
   * down that is, of all there is.
   */
  step(
    pose: Pose,
    side: 'left' | 'right',
    place: ArrayLike<number>,
    much: number,
    limits?: JointLimits,
  ): number {
    const { joints, arms, k } = this;
    this.down = 0;
    if (much <= 0) return 0;
    standIn(joints, pose);
    const { root, long } = arms[side];
    const ahead = Math.hypot(
      (place[0] as number) - (places[root * 3] as number),
      (place[2] as number) - (places[root * 3 + 2] as number),
    );
    /* And less and less for what is as high as their hips, over which nobody goes down for anything. */
    const under = (places[this.hips * 3 + 1] as number) - (place[1] as number);
    const useful = (1 - smooth((ahead / long - NEAR) / (FAR - NEAR))) * smooth(under / (UNDER * k));
    if (useful <= 0) return 0;
    /** How much farther than its arm the hand would have to go, from where the shoulder is now. */
    const lacks = (): number =>
      Math.hypot(
        (place[0] as number) - (places[root * 3] as number),
        (place[1] as number) - (places[root * 3 + 1] as number),
        (place[2] as number) - (places[root * 3 + 2] as number),
      ) -
      long * USED -
      LEANS * k;
    let over = lacks();
    if (over <= 0) return 0;
    this.keeps(pose);
    let short = 0;
    let does = 1;
    this.goes(pose, 1);
    let enough = lacks();
    for (let n = 0; n < HALVINGS && enough < 0; n += 1) {
      const half = (short + does) / 2;
      this.goes(pose, half);
      const is = lacks();
      if (is > 0) {
        short = half;
        over = is;
      } else {
        does = half;
        enough = is;
      }
    }
    /* And between the two by how much each lacks. By halves alone they went down in steps of a tenth of a millimetre, and a trunk that leans after a hand made a twitch of that at the other one. */
    const down = enough < 0 ? short + ((does - short) * over) / (over - enough) : 1;
    this.down = down * much * useful;
    this.goes(pose, this.down);
    this.stands(pose, limits);
    return this.down;
  }

  /** How they stood before any of it, and where their feet are. */
  private keeps(pose: Pose): void {
    this.rotation.set(pose.rotation);
    this.translation.set(pose.translation);
    this.legs.forEach(({ foot, toe }, i) => {
      for (let c = 0; c < 3; c += 1) {
        this.feet[i * 6 + c] = places[toe * 3 + c] as number;
        this.feet[i * 6 + 3 + c] = places[foot * 3 + c] as number;
      }
    });
  }

  /** The trunk so far down and bent, from how it was: the legs come after. */
  private goes(pose: Pose, part: number): void {
    const { joints, hips, trunk, k } = this;
    pose.rotation.set(this.rotation);
    pose.translation.set(this.translation);
    standIn(joints, pose);
    moveInto(pose, joints, hips, 0, -DOWN * k * part, -BACK * k * part);
    standIn(joints, pose);
    this.leans(pose, hips, TIPS * part);
    /* The small of a back bends most, and less from joint to joint above it. */
    let all = 0;
    for (let i = 0; i < trunk.length; i += 1) all += 1 / (i + 1);
    for (let i = 0; i < trunk.length; i += 1)
      this.leans(pose, trunk[i] as number, (BENDS * part) / ((i + 1) * all));
  }

  /** One joint leant ahead, in the body. */
  private leans(pose: Pose, j: number, by: number): void {
    aboutInto(about, 0, 1, 0, 0, by);
    joinInto(own, 0, about, 0, turns, j * 4);
    const { parent } = this.joints[j] as Joint;
    if (parent < 0) for (let c = 0; c < 4; c += 1) pose.rotation[j * 4 + c] = own[c] as number;
    else withinInto(pose.rotation, j * 4, turns, parent * 4, own, 0);
    standIn(this.joints, pose);
  }

  /** Both feet where they were, and the legs bent for it: a heel comes up where an ankle goes no farther. */
  private stands(pose: Pose, limits: JointLimits | undefined): void {
    /* Legs went over with the pelvis, and their soles are as level as they were. */
    aboutInto(level, 0, 1, 0, 0, -TIPS * this.down);
    this.legs.forEach((leg, i) => {
      const at = i * 6;
      let heel = 0;
      for (let n = 0; n < 8; n += 1) {
        this.heeled(at, heel);
        bendLeg(leg, pose, 0, tipped);
        const past = limits?.has(leg.foot)
          ? limits.pastOf(leg.foot, pose.rotation, leg.foot * 4)
          : 0;
        if (past < 0.01) break;
        heel = within(heel + (past * Math.PI) / 180, 0, 1.1);
      }
    });
    standIn(this.joints, pose);
  }

  /** Where a ball is and an ankle over it, with the heel up by so much round the ball. */
  private heeled(at: number, by: number): void {
    const c = Math.cos(by);
    const s = Math.sin(by);
    for (let n = 0; n < 3; n += 1) ball[n] = this.feet[at + n] as number;
    const y = (this.feet[at + 4] as number) - (ball[1] as number);
    const x = (this.feet[at + 3] as number) - (ball[0] as number);
    const z = (this.feet[at + 5] as number) - (ball[2] as number);
    const back = Math.hypot(x, z) || 1;
    /* Behind the ball and over it, as they stood: up and towards the ball. */
    /* And the boot goes over with it, about the line across it. */
    aboutInto(tipped, 0, -z / back, 0, x / back, by);
    joinInto(tipped, 0, tipped, 0, level, 0);
    const nears = back * c - y * s;
    ankle[0] = (ball[0] as number) + (x / back) * nears;
    ankle[1] = (ball[1] as number) + y * c + back * s;
    ankle[2] = (ball[2] as number) + (z / back) * nears;
  }
}
