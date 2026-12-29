/**
 * How the joints of a person are turned, told so that two poses can be laid beside each other: for `PoseRarity`.
 *
 * Each joint is told from how it was built and by the ways of the model, not by its own axes, which every rig has otherwise. So told, the mirror image of a turn on the left is a turn on the right, whatever way the bones of either were laid. Hips are told in the
 * model and without the way they face.
 *
 * What it gives up is somebody upside down, of whom which way they face is no longer to be said: they are told with it. What would make it wrong is a rest pose that is not the same on both sides.
 */
import type { Joint } from '@driftengine/drft';

import type { PersonJoints, SideJoints } from './alive/standing.ts';
import { joinInto, jointOf, standIn, trunkOf, turns } from './alive/standing.ts';
import type { Pose } from './pose.ts';

/** What each joint counts beside a shoulder: how much of a body goes along with it. One between those that are named, as a collarbone is, is `between`. */
const COUNTS = {
  hips: 1,
  spine: 1,
  neck: 0.5,
  head: 0.5,
  between: 0.6,
  upper: 1,
  lower: 0.8,
  end: 0.35,
  toe: 0.15,
} as const;

/** What is compared with its like: all of somebody, their trunk with the head, an arm of either side, a leg of either side. */
export type RarityKind = 'whole' | 'trunk' | 'arm' | 'leg';
export interface CountedJoint {
  readonly joint: number;
  readonly counts: number;
}

/** The turns of one pose at a time. `read` it, and `write` what is wanted of it. */
export class ToldTurns {
  /** The joints of each kind, an arm and a leg by those of the left. */
  readonly kinds: Readonly<Record<RarityKind, readonly CountedJoint[]>>;
  private readonly hips: number;
  /** The joint across, or the same one where it is in the middle. */
  private readonly across: Int32Array;
  /** What goes before a turn and what after it, for it to be told as it is here. */
  private readonly before: Float64Array;
  private readonly after: Float64Array;
  private readonly told: Float64Array;

  constructor(
    private readonly joints: readonly Joint[],
    person: PersonJoints,
    rest: Pose,
  ) {
    const { hips, trunk } = trunkOf(joints, person);
    this.hips = hips;
    const middle: readonly CountedJoint[] = [
      { joint: hips, counts: COUNTS.hips },
      ...trunk.map((joint) => ({ joint, counts: COUNTS.spine })),
      { joint: jointOf(joints, person.neck), counts: COUNTS.neck },
      { joint: jointOf(joints, person.head), counts: COUNTS.head },
    ];
    const [arm, otherArm] = [person.left, person.right].map((side) =>
      this.limb(side, ['upperArm', 'forearm', 'hand'], trunk.at(-1) ?? hips),
    ) as [CountedJoint[], CountedJoint[]];
    const [leg, otherLeg] = [person.left, person.right].map((side) => [
      ...this.limb(side, ['thigh', 'shin', 'foot'], hips),
      { joint: jointOf(joints, side.toe), counts: COUNTS.toe },
    ]) as [CountedJoint[], CountedJoint[]];
    this.across = Int32Array.from(joints, (_, j) => j);
    for (const [left, right] of [
      [arm, otherArm],
      [leg, otherLeg],
    ] as const) {
      if (left.length !== right.length)
        throw new Error('PoseRarity: the left and the right of this skeleton are not built alike');
      left.forEach(({ joint }, i) => {
        const { joint: other } = right[i] as CountedJoint;
        this.across[joint] = other;
        this.across[other] = joint;
      });
    }
    this.kinds = {
      whole: [...arm, ...otherArm, ...leg, ...otherLeg, ...middle],
      trunk: middle,
      arm,
      leg,
    };
    this.before = new Float64Array(joints.length * 4);
    this.after = new Float64Array(joints.length * 4);
    this.told = new Float64Array(joints.length * 4);
    standIn(joints, rest);
    joints.forEach(({ parent }, j) => {
      if (parent < 0 || j === hips) this.before[j * 4 + 3] = 1;
      else this.before.set(turns.subarray(parent * 4, parent * 4 + 4), j * 4);
      for (let c = 0; c < 4; c += 1)
        this.after[j * 4 + c] = (turns[j * 4 + c] as number) * (c < 3 ? -1 : 1);
    });
  }

  /** How each joint of a pose is turned, until the next one is read. */
  read(pose: Pose): void {
    const { joints, told, before, after, hips } = this;
    for (const { joint: j } of this.kinds.whole) {
      const o = j * 4;
      if (j === hips) {
        for (let c = 0; c < 4; c += 1) own[c] = pose.rotation[o + c] as number;
        for (let up = (joints[j] as Joint).parent; up >= 0; up = (joints[up] as Joint).parent)
          joinInto(own, 0, pose.rotation, up * 4, own, 0);
        joinInto(told, o, own, 0, after, o);
        unfaced(told, o);
      } else {
        joinInto(told, o, before, o, pose.rotation, o);
        joinInto(told, o, told, o, after, o);
      }
      const long = Math.sqrt(
        (told[o] as number) ** 2 +
          (told[o + 1] as number) ** 2 +
          (told[o + 2] as number) ** 2 +
          (told[o + 3] as number) ** 2,
      );
      for (let c = 0; c < 4; c += 1) told[o + c] = (told[o + c] as number) / long;
    }
  }

  /** One kind of what was read, four numbers a joint, into `out` from `at` on. Mirrored it is what the other side does: of an arm the right one. */
  write(kind: RarityKind, isMirrored: boolean, out: Float32Array, at = 0): void {
    const list = this.kinds[kind];
    const { told, across } = this;
    const flips = isMirrored ? -1 : 1;
    for (let i = 0; i < list.length; i += 1) {
      const { joint } = list[i] as CountedJoint;
      const from = (isMirrored ? (across[joint] as number) : joint) * 4;
      const o = at + i * 4;
      /* About a line that lies across them a mirror image turns the same way, and about any other the other way. */
      out[o] = told[from] as number;
      out[o + 1] = (told[from + 1] as number) * flips;
      out[o + 2] = (told[from + 2] as number) * flips;
      out[o + 3] = told[from + 3] as number;
    }
  }

  /** The joints of an arm or a leg from the trunk out, with whatever is between those that are named. */
  private limb(
    side: SideJoints,
    [upper, lower, end]: readonly [keyof SideJoints, keyof SideJoints, keyof SideJoints],
    from: number,
  ): CountedJoint[] {
    const { joints } = this;
    const named = new Map([
      [jointOf(joints, side[upper]), COUNTS.upper],
      [jointOf(joints, side[lower]), COUNTS.lower],
      [jointOf(joints, side[end]), COUNTS.end],
    ] as [number, number][]);
    const out: CountedJoint[] = [];
    for (let j = jointOf(joints, side[end]); j >= 0 && j !== from; j = joints[j]?.parent ?? -1)
      out.push({ joint: j, counts: named.get(j) ?? COUNTS.between });
    return out.reverse();
  }
}

const own = new Float64Array(4);
const face = new Float64Array(4);

/** A turn without what of it is about the way up: how somebody leans, and not which way they face. */
function unfaced(turn: Float64Array, o: number): void {
  const y = turn[o + 1] as number;
  const w = turn[o + 3] as number;
  const long = Math.sqrt(y * y + w * w);
  if (long < 1e-6) return;
  face[1] = -y / long;
  face[3] = w / long;
  joinInto(turn, o, face, 0, turn, o);
}
