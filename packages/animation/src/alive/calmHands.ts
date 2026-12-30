/**
 * The last word on a hand: it is never at another speed from one picture to the next by more than an arm can do.
 *
 * Every part of what is done to somebody is smooth, and all of them together are not. A hand comes out of a thigh as a movement goes over into the next and a blow lands in the same picture, and it is a hand's breadth
 * somewhere else. Each of those has a cause of its own and there is always one more, so this asks about none of them: **it looks at where the hand was, how fast that went, and where it is to be.** What an arm could do is
 * left as it is, to the last bit. What it could not is gone after as fast as it can, and is there a few pictures later.
 *
 * It is seen from the hips, so somebody who is on a train or thrown over a wall has it no different. What it gives up is the picture in which a fist lands: a hand that strikes, holds something or is sent
 * somewhere is `firm`, and not asked. What would make it wrong is a cut that nobody said was one, which it takes for a hand that flew: `settle`.
 */
import { readTwoBone, solveTwoBone } from '../ik.ts';
import { placedTurn } from '../ikMath.ts';
import type { JointLimits } from '../limits.ts';
import type { Pose } from '../pose.ts';
import type { Skeleton } from '../skeleton.ts';
import { quat } from 'gl-matrix';
import type { PersonJoints } from './standing.ts';
import { jointOf, trunkOf } from './standing.ts';
import { LIMBS } from './limbWeight.ts';

/** How much a hand's speed changes in a second at most, in metres a second, for arms of half a metre: what people who throw and strike do is under it. */
const MOST = 125;
/** Nearer than this to where it is to be, in metres, it is there. */
const THERE = 1e-6;

interface Hand {
  readonly root: number;
  readonly mid: number;
  readonly tip: number;
  readonly firm: number;
  readonly at: Float64Array;
  readonly speed: Float64Array;
  readonly wants: Float64Array;
  /** How it is placed, in the skeleton's own numbers. */
  readonly placed: Float32Array;
  /** For how many pictures it was seen, up to two: before that nobody knows how fast it goes. */
  seen: number;
}

const goal = new Float64Array(3);
const pole = new Float64Array(3);
const turn = quat.create();
const HOW: { limits?: JointLimits; tipTurn: quat; isPosed: boolean } = {
  tipTurn: turn,
  isPosed: true,
};

/** Both hands of somebody, whose speed changes no faster than an arm's does. `step` each picture, after everything else that is done to them. */
export class CalmHands {
  private readonly hips: number;
  private readonly hands: readonly Hand[];
  private readonly limits: JointLimits | undefined;

  constructor(
    private readonly skeleton: Skeleton,
    person: PersonJoints,
    limits?: JointLimits,
  ) {
    const { joints } = skeleton;
    this.hips = trunkOf(joints, person).hips;
    this.limits = limits;
    this.hands = (['left', 'right'] as const).map((side) => ({
      root: jointOf(joints, person[side].upperArm),
      mid: jointOf(joints, person[side].forearm),
      tip: jointOf(joints, person[side].hand),
      firm: side === 'left' ? LIMBS.leftArm : LIMBS.rightArm,
      at: new Float64Array(3),
      speed: new Float64Array(3),
      wants: new Float64Array(3),
      placed: skeleton.world.subarray(
        jointOf(joints, person[side].hand) * 16,
        jointOf(joints, person[side].hand) * 16 + 16,
      ),
      seen: 0,
    }));
  }

  /** They were put somewhere else, or are seen for the first time in a while. */
  settle(): void {
    for (const hand of this.hands) hand.seen = 0;
  }

  /** On by `dtSec`. The skeleton is posed as `pose` is, before and after. `firm` are the arms that are left alone: see `LIMBS`. Answers whether it changed the pose. */
  step(pose: Pose, dtSec: number, firm = 0): boolean {
    const { skeleton, hips } = this;
    const { world } = skeleton;
    let isAny = false;
    for (const hand of this.hands) {
      const { at, speed, wants, tip } = hand;
      /* What it moves with, seen from the hips, and how fast that is to go. */
      let far = 0;
      let much = 0;
      for (let c = 0; c < 3; c += 1) {
        const is = (world[tip * 16 + 12 + c] as number) - (world[hips * 16 + 12 + c] as number);
        far += (is - (at[c] as number)) ** 2;
        much += ((is - (at[c] as number)) / dtSec - (speed[c] as number)) ** 2;
        goal[c] = is;
      }
      if (!(dtSec > 1e-5)) continue;
      const most = MOST * dtSec;
      if (hand.seen < 2 || (firm & hand.firm) !== 0 || much <= most * most) {
        for (let c = 0; c < 3; c += 1) {
          speed[c] = hand.seen > 0 ? ((goal[c] as number) - (at[c] as number)) / dtSec : 0;
          at[c] = wants[c] = goal[c] as number;
        }
        hand.seen = Math.min(2, hand.seen + 1);
        continue;
      }
      /* After it as fast as an arm can and still stop there: along with it, and nearer by what is left. */
      far = Math.sqrt(far) || 1;
      const nears = Math.min(far / dtSec, Math.sqrt(MOST * far));
      let changes = 0;
      for (let c = 0; c < 3; c += 1) {
        const goes = ((goal[c] as number) - (wants[c] as number)) / dtSec;
        wants[c] = goal[c] as number;
        const along = within(goes, 4) + (((goal[c] as number) - (at[c] as number)) / far) * nears;
        pole[c] = along - (speed[c] as number);
        changes += (pole[c] as number) ** 2;
      }
      const share = Math.min(1, most / (Math.sqrt(changes) || 1));
      let off = 0;
      for (let c = 0; c < 3; c += 1) {
        speed[c] = (speed[c] as number) + (pole[c] as number) * share;
        at[c] = (at[c] as number) + (speed[c] as number) * dtSec;
        off += ((at[c] as number) - (goal[c] as number)) ** 2;
      }
      if (off < THERE * THERE) continue;
      /* The arm as it is, with its hand there and turned as it was. */
      readTwoBone(skeleton, hand.root, hand.mid, tip, goal, pole);
      placedTurn(turn, hand.placed);
      for (let c = 0; c < 3; c += 1)
        goal[c] = (at[c] as number) + (world[hips * 16 + 12 + c] as number);
      if (this.limits !== undefined) HOW.limits = this.limits;
      solveTwoBone(skeleton, pose, hand.root, hand.mid, tip, goal, pole, HOW);
      isAny = true;
    }
    return isAny;
  }
}

const within = (x: number, most: number): number => Math.max(-most, Math.min(most, x));
