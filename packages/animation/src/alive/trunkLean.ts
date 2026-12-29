/**
 * A trunk that leans and turns for a hand that is to go farther than its arm is long, with the shoulder coming along, by as much as is missing and
 * no more. The head goes on looking where it looked.
 *
 * Every joint from the hips to the shoulder does its part, about the line that brings the shoulder nearest for the least, so somebody leans for what
 * is ahead, turns for what is across and lifts a shoulder for what is up. What it gives up is the hips, which stay where the feet have them.
 */
import type { Joint } from '@driftengine/drft';

import { sizeOf } from '../ikMath.ts';
import type { JointLimits } from '../limits.ts';
import type { Pose } from '../pose.ts';
import type { PersonJoints } from './standing.ts';
import {
  aboutInto,
  joinInto,
  jointOf,
  places,
  standIn,
  trunkOf,
  turns,
  withinInto,
} from './standing.ts';
import { cross, placed, unit } from './threes.ts';

/** From this much of its length on an arm is helped, which sets in as softly as this, in arms. */
const [EASY, SOFT] = [0.88, 0.05];
/** How far a whole trunk leans for a hand, and how far a shoulder comes along, in radians; and how often it is looked at again. */
const LEANS = 0.75;
const SHOULDERS = 0.4;
const LOOKS = 4;

const shoulder = new Float64Array(3);
const line = new Float64Array(3);
const lean = new Float64Array(3);
const one = new Float64Array(3);
const about = new Float64Array(4);
const kept = new Float64Array(4);

export class TrunkLean {
  private readonly root: number;
  private readonly neck: number;
  /** What leans and by how much of all of it, from the hips up, the shoulder last. */
  private readonly leans: readonly number[];
  private readonly shares: readonly number[];

  constructor(
    private readonly joints: readonly Joint[],
    person: PersonJoints,
    side: 'left' | 'right',
    private readonly limits: JointLimits | undefined,
  ) {
    this.root = jointOf(joints, person[side].upperArm);
    this.neck = jointOf(joints, person.neck);
    const { hips, trunk } = trunkOf(joints, person);
    const chest = trunk.at(-1) ?? hips;
    const collars: number[] = [];
    for (
      let j = joints[this.root]?.parent ?? -1;
      j >= 0 && j !== chest;
      j = joints[j]?.parent ?? -1
    )
      collars.unshift(j);
    this.leans = [...trunk, ...collars];
    this.shares = [
      ...trunk.map(() => LEANS / trunk.length),
      ...collars.map(() => SHOULDERS / collars.length),
    ];
  }

  /**
   * Leans a pose toward `goal`, in the model, as far as that is too far for an arm as long as `long`, by `much` of it. The pose was read by
   * `standIn` before this and is again after it. One whose arm comes there is left as it was to the last bit.
   */
  toward(pose: Pose, goal: Float64Array, long: number, much: number): void {
    const { joints, leans, shares, neck, root, limits } = this;
    for (let c = 0; c < 4; c += 1) kept[c] = turns[neck * 4 + c] as number;
    let left = 1;
    for (let look = 0; look < LOOKS && left > 1e-3; look += 1) {
      placed(root, shoulder);
      for (let c = 0; c < 3; c += 1) line[c] = (goal[c] as number) - (shoulder[c] as number);
      const missing = unit(line) - long * EASY;
      if (missing <= 0) break;
      const need = (missing * missing) / (missing + long * SOFT);
      /* How much nearer all of them together would bring it, each about the line that does most. */
      let gives = 0;
      for (let i = 0; i < leans.length; i += 1) {
        const far = this.lever(leans[i] as number);
        gives += (shares[i] as number) * far;
      }
      if (gives < 1e-6) break;
      /* The last of what a trunk gives is slow to come as well. */
      const by = left * (1 - Math.exp(-need / (gives * left)));
      left -= by;
      for (let i = 0; i < leans.length; i += 1) {
        const j = leans[i] as number;
        this.lever(j);
        const size = sizeOf(lean[0] as number, lean[1] as number, lean[2] as number);
        if (size < 1e-9) continue;
        aboutInto(
          about,
          0,
          (lean[0] as number) / size,
          (lean[1] as number) / size,
          (lean[2] as number) / size,
          size * by * much * (shares[i] as number),
        );
        joinInto(about, 0, about, 0, turns, j * 4);
        const { parent } = joints[j] as { parent: number };
        if (parent < 0)
          for (let c = 0; c < 4; c += 1) pose.rotation[j * 4 + c] = about[c] as number;
        else withinInto(pose.rotation, j * 4, turns, parent * 4, about, 0);
        if (limits?.keeps(j) === true) limits.hold(j, pose.rotation, j * 4, 'hard');
      }
      standIn(joints, pose);
    }
    if (left === 1) return;
    withinInto(pose.rotation, neck * 4, turns, (joints[neck]?.parent ?? 0) * 4, kept, 0);
    standIn(joints, pose);
  }

  /** What a joint is turned about to bring the shoulder nearer along `line`, as long as it does much for that, into `lean`. Answers how much. */
  private lever(j: number): number {
    for (let c = 0; c < 3; c += 1) one[c] = (shoulder[c] as number) - (places[j * 3 + c] as number);
    cross(one, line, lean);
    const far = sizeOf(one[0] as number, one[1] as number, one[2] as number);
    if (far < 1e-6) return 0;
    let much = 0;
    for (let c = 0; c < 3; c += 1) {
      much += (lean[c] as number) ** 2;
      lean[c] = (lean[c] as number) / far;
    }
    return much / far;
  }
}
