/**
 * One part of a body doing something else than the rest: a throw from the waist up over whatever the legs do, a wave with one arm.
 *
 * `blendPoses` mixes two poses everywhere. This takes one over the other from a joint up and leaves everything else as it is, and sees to two things a
 * mask by itself does not. **It is turned as it was made and not as the hips happen to be**: a run turns the hips forty degrees with each stride, and a throw put on top of that
 * throws forty degrees to the side. And **it keeps to the way round it set out on**: between any two turns there are two ways, the shorter changes sides while the legs go on, and an arm
 * is across the room with it.
 *
 * What it gives up is the weight of what is thrown: the legs do not know of it. What would make it wrong is a movement all of the body does, which goes over the legs
 * as well where they are free to: `CarryOver` is for that.
 */
import type { Joint } from '@driftengine/drft';

import type { Pose } from '../pose.ts';
import type { JointRef } from './standing.ts';
import { joinInto, jointOf, withinInto } from './standing.ts';

/** Which of the joints are taken, and how the first of them is turned. */
export interface LayerOptions {
  /** Whether the first of its joints is turned in the body as it was in the movement it is from, whatever it hangs from is turned by now. True unless said. */
  readonly isLevel?: boolean;
  /** Joints under the first that are not taken, with all that hangs from them: the arm that holds a rail. */
  readonly but?: readonly JointRef[];
}

/** This near to either end a joint is on neither way and may choose. */
const FREE = 0.02;

const goal = new Float64Array(4);
const over = new Float64Array(4);
const under = new Float64Array(4);

/** One part of a body doing something else than the rest, from a joint on: a throw from the waist up over whatever the legs do. */
export class PoseLayer {
  private readonly top: number;
  private readonly rest: readonly number[];
  private readonly isLevel: boolean;
  /** Which way round each joint goes, 1 or −1, and 0 where that is not chosen. */
  private readonly ways: Int8Array;

  /** Everything from `from` up: a joint of the spine for an upper body, a collar bone for an arm. */
  constructor(
    private readonly joints: readonly Joint[],
    from: JointRef,
    { isLevel = true, but = [] }: LayerOptions = {},
  ) {
    this.top = jointOf(joints, from);
    this.isLevel = isLevel;
    const not = new Set(but.map((ref) => jointOf(joints, ref)));
    const mine = new Set([this.top]);
    joints.forEach(({ parent }, j) => {
      if (mine.has(parent) && !not.has(j)) mine.add(j);
    });
    mine.delete(this.top);
    this.rest = [...mine];
    this.ways = new Int8Array(joints.length);
  }

  /** `other` over `pose` by `weight`, in place: 0 leaves it as it was to the last bit. Let it come and go over a fifth of a second. */
  over(pose: Pose, other: Pose, weight: number): void {
    const { top, joints, ways } = this;
    if (weight <= 0) {
      ways.fill(0);
      return;
    }
    const { parent } = joints[top] as Joint;
    if (this.isLevel && parent >= 0) {
      this.turned(pose, parent, under);
      this.turned(other, parent, over);
      joinInto(goal, 0, over, 0, other.rotation, top * 4);
      withinInto(goal, 0, under, 0, goal, 0);
    } else for (let c = 0; c < 4; c += 1) goal[c] = other.rotation[top * 4 + c] as number;
    this.goes(pose, top, goal, 0, weight);
    for (let i = 0; i < this.rest.length; i += 1) {
      const j = this.rest[i] as number;
      this.goes(pose, j, other.rotation, j * 4, weight);
    }
  }

  /** How a joint is turned in the body. */
  private turned(pose: Pose, joint: number, out: Float64Array): void {
    out.fill(0);
    out[3] = 1;
    for (let j = joint; j >= 0; j = (this.joints[j] as Joint).parent)
      joinInto(out, 0, pose.rotation, j * 4, out, 0);
  }

  private goes(
    { rotation }: Pose,
    j: number,
    to: ArrayLike<number>,
    o: number,
    share: number,
  ): void {
    const at = j * 4;
    if (share < FREE || share > 1 - FREE || this.ways[j] === 0) {
      let dot = 0;
      for (let c = 0; c < 4; c += 1) dot += (rotation[at + c] as number) * (to[o + c] as number);
      this.ways[j] = dot < 0 ? -1 : 1;
    }
    const way = this.ways[j] as number;
    let long = 0;
    for (let c = 0; c < 4; c += 1) {
      const v = (rotation[at + c] as number) * (1 - share) + (to[o + c] as number) * way * share;
      over[c] = v;
      long += v * v;
    }
    long = Math.sqrt(long) || 1;
    for (let c = 0; c < 4; c += 1) rotation[at + c] = (over[c] as number) / long;
  }
}
