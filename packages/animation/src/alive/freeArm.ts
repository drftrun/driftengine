/**
 * An arm that is left over: the other hand was given something to do, and what this one did meant something only with it.
 *
 * Half of a movement for two hands is a hand in the air that holds nothing, and it is seen at once. Such an arm hangs with its own weight, or lies on a thigh where there is one to lie on.
 *
 * **Hanging is not straight down.** Of people who only stand an upper arm is a little behind that and out from them, the forearm ahead of it, the hand less so, its palm to the thigh and its thumb in front. Straight down is a doll. **And on a thigh it is the
 * palm that lies**, with the fingers along it and the elbow out: a hand that is only told to touch lies there on its back.
 *
 * What it gives up is a swing of its own: an arm that comes to hang does so as fast as it is let, and `LimbWeight` and `Momentum` have it swing. What would make it wrong is a hand that holds something, which has to be asked before.
 */
import type { Joint } from '@driftengine/drft';

import type { Pose } from '../pose.ts';
import { smooth } from './footing.ts';
import type { HandTurn } from './handTurn.ts';
import type { PersonJoints } from './standing.ts';
import { joinInto, jointOf, ontoInto, places, standIn, turns, withinInto } from './standing.ts';
import { between, cross, unit } from './threes.ts';

/** How far each part of an arm that hangs is ahead of straight down and out from the body, as the tangents of degrees: 6 behind and 7 out, 22 ahead and 9 out, 16 ahead and 14 out. */
const HANGS = [
  [-0.105, 0.123],
  [0.404, 0.158],
  [0.287, 0.249],
] as const;
/** Where on a thigh a palm lies, of the way from the hip to the knee, and how thick that is over its bone, for legs of 0.8 metres. */
const LIES = 0.76;
const THICK = 0.068;
/** How far its fingers point in from along the thigh. */
const INWARD = 0.35;

const about = new Float64Array(4);
const own = new Float64Array(4);
const aim = new Float64Array(3);
const across = new Float64Array(3);
const along = new Float64Array(3);
const palm = new Float64Array(3);
const fingers = new Float64Array(3);
const spotOn = new Float64Array(3);

/** An arm with nothing to do while the rest of somebody is busy: it hangs, or its hand is on their thigh. */
export class FreeArm {
  private readonly arm: readonly [number, number, number];
  private readonly thigh: number;
  private readonly shin: number;
  private readonly side: 1 | -1;
  private readonly k: number;
  /** How the upper arm and the forearm are turned as they were built, and which way they go. */
  private readonly built = new Float64Array(8);
  private readonly goes = new Float64Array(6);

  /** `rest` is the skeleton standing as it was built, looking along +z. */
  constructor(
    private readonly joints: readonly Joint[],
    person: PersonJoints,
    side: 'left' | 'right',
    rest: Pose,
    private readonly hand: HandTurn,
  ) {
    const { upperArm, forearm, hand: tip, thigh, shin, foot } = person[side];
    this.arm = [upperArm, forearm, tip].map((one) => jointOf(joints, one)) as [
      number,
      number,
      number,
    ];
    this.thigh = jointOf(joints, thigh);
    this.shin = jointOf(joints, shin);
    this.side = side === 'left' ? 1 : -1;
    standIn(joints, rest);
    this.k = (between(this.thigh, this.shin) + between(this.shin, jointOf(joints, foot))) / 0.8;
    for (const i of [0, 1] as const)
      for (let c = 0; c < 4; c += 1) {
        const j = this.arm[i];
        this.built[i * 4 + c] = turns[j * 4 + c] as number;
        if (c < 3)
          this.goes[i * 3 + c] =
            (places[this.arm[(i + 1) as 1 | 2] * 3 + c] as number) - (places[j * 3 + c] as number);
      }
  }

  /** The arm hangs, by so much of it. */
  hangs(pose: Pose, weight: number): void {
    if (weight <= 0) return;
    const { joints, arm, built, goes, side } = this;
    arm.forEach((j, i) => {
      const [ahead, out] = HANGS[i as 0 | 1 | 2];
      aim[0] = side * out;
      aim[1] = -1;
      aim[2] = ahead;
      if (i < 2) {
        const o = i * 3;
        ontoInto(about, 0, goes[o]!, goes[o + 1]!, goes[o + 2]!, aim[0]!, aim[1]!, aim[2]!);
        joinInto(own, 0, about, 0, built, i * 4);
      } else {
        palm[0] = -side;
        palm[1] = palm[2] = 0;
        this.hand.turn(palm, aim, own, true);
      }
      standIn(joints, pose);
      this.turns(pose, j, weight);
    });
    standIn(joints, pose);
  }

  /**
   * Where the wrist is of a hand that lies on its own thigh and how it is turned, from the body, into `place` and `turn`. Answers how well it lies there: 0 of a thigh that hangs, as of somebody who stands, and 1 of one that is near level.
   */
  lies(pose: Pose, place: Float64Array, turn: Float64Array): number {
    const { joints, thigh, shin, side, k } = this;
    standIn(joints, pose);
    for (let c = 0; c < 3; c += 1)
      along[c] = (places[shin * 3 + c] as number) - (places[thigh * 3 + c] as number);
    for (let c = 0; c < 3; c += 1)
      spotOn[c] = (places[thigh * 3 + c] as number) + (along[c] as number) * LIES;
    unit(along);
    const level = smooth(((along[1] as number) + 0.8) / 0.45);
    /* Up from it, square to its length. */
    const up = along[1] as number;
    for (let c = 0; c < 3; c += 1) palm[c] = (along[c] as number) * up - (c === 1 ? 1 : 0);
    unit(palm);
    cross(palm, along, across);
    /* In is to the other leg. */
    const inward = (across[0] as number) * side > 0 ? -INWARD : INWARD;
    for (let c = 0; c < 3; c += 1) {
      fingers[c] = (along[c] as number) + (across[c] as number) * inward;
      spotOn[c] = (spotOn[c] as number) - (palm[c] as number) * THICK * k;
    }
    this.hand.turn(palm, fingers, turn);
    this.hand.wrist(spotOn, palm, 0, turn, place);
    return level;
  }

  /** One joint so much of the way to how `own` has it in the body. */
  private turns(pose: Pose, j: number, weight: number): void {
    const { parent } = this.joints[j] as Joint;
    const { rotation } = pose;
    if (parent >= 0) withinInto(about, 0, turns, parent * 4, own, 0);
    else about.set(own);
    let dot = 0;
    for (let c = 0; c < 4; c += 1) dot += (about[c] as number) * (rotation[j * 4 + c] as number);
    let long = 0;
    for (let c = 0; c < 4; c += 1) {
      const to = (dot < 0 ? -1 : 1) * (about[c] as number);
      const is = (rotation[j * 4 + c] as number) * (1 - weight) + to * weight;
      rotation[j * 4 + c] = is;
      long += is * is;
    }
    long = Math.sqrt(long) || 1;
    for (let c = 0; c < 4; c += 1) rotation[j * 4 + c] = (rotation[j * 4 + c] as number) / long;
  }
}
