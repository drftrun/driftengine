/**
 * An arm on its way from one pose into another, its hand and its elbow going the straight way there. One responsibility: that limb, after everything else of the two poses was blended.
 *
 * Blended joint by joint (`blendPoses`) a hand goes from the belly to the hip in a bow and the elbow in another, and halfway an arm that is outside of the body in both poses is eight centimetres in the belly. **What is
 * blended here is where elbow and hand are**, beside the joint the limb hangs from, and how the hand is turned there; then the limb is put there once, by its two bones.
 *
 * ```ts
 * blendPoses(folded, hanging, t, pose);
 * leftArm.blend(pose, folded, hanging, t);
 * ```
 *
 * **Except where the two elbows are on opposite sides of the arm.** Straight across it goes through the line from the shoulder to the hand, where the arm has no side, and came out on the other one between two pictures: there it
 * goes round, the way it went before, and first the way that hangs.
 *
 * What it gives up is the swing: an arm that is thrown from one pose into the other goes in a bow, and that is what joints blended by themselves do. What would make it wrong is a hand on one side of the body in the one
 * pose and on the other in the other, for which the straight way goes through it.
 */
import { mat4, quat, vec3 } from 'gl-matrix';

import { solveTwoBone } from './ik.ts';
import { placedTurn } from './ikMath.ts';
import type { JointLimits } from './limits.ts';
import type { Pose } from './pose.ts';
import type { Skeleton } from './skeleton.ts';

/** Where the limb begins, bends and ends, as places in the skeleton, and how far its joints go. */
export interface BlendedLimb {
  readonly root: number;
  readonly mid: number;
  readonly tip: number;
  readonly limits?: JointLimits;
}

/** Of one pose, beside the joint the limb hangs from: its middle, its end, and how that is turned. */
interface Places {
  readonly root: vec3;
  readonly mid: vec3;
  readonly tip: vec3;
  readonly turn: quat;
}
const places = (): Places => ({
  root: vec3.create(),
  mid: vec3.create(),
  tip: vec3.create(),
  turn: quat.create(),
});

const [ROOT, NEXT, HAND, ABOVE] = [quat.create(), quat.create(), quat.create(), quat.create()];
const [MID, TIP, HANGS, POLE] = [vec3.create(), vec3.create(), vec3.create(), vec3.create()];
const M = mat4.create();
const [SIDE_A, SIDE_B, LINE, ACROSS, WAS] = [
  vec3.create(),
  vec3.create(),
  vec3.create(),
  vec3.create(),
  vec3.create(),
];
const TURNS = mat4.create();
/** Two elbows are too far apart about their arm to go straight from this on, in radians, and from this on either way round is as short. */
const ROUND = 1.9;
const OPPOSITE = 2.5;

/** Which way an elbow is off the line from its shoulder to its hand, one long, into `out`; and how far, in the skeleton's own units. */
function sideOf({ root, mid, tip }: Places, out: vec3): number {
  vec3.normalize(WAS, vec3.subtract(WAS, tip, root));
  vec3.subtract(out, mid, root);
  vec3.scaleAndAdd(out, out, WAS, -vec3.dot(out, WAS));
  const far = vec3.length(out);
  vec3.normalize(out, out);
  return far;
}
/** A way across one arm's line, taken along to another line by the short turn between the two. */
function carries(side: vec3, { root, tip }: Places, line: vec3): void {
  vec3.normalize(WAS, vec3.subtract(WAS, tip, root));
  vec3.cross(ACROSS, WAS, line);
  const c = vec3.dot(WAS, line);
  if (c < -0.9999) return;
  const along = vec3.dot(ACROSS, side) / (1 + c);
  const [x, y, z] = side;
  const [ax, ay, az] = ACROSS;
  side[0] = x * c + (ay * z - az * y) + ax * along;
  side[1] = y * c + (az * x - ax * z) + ay * along;
  side[2] = z * c + (ax * y - ay * x) + az * along;
}
/** `side` turned about `line`, which it stands across. */
function about(side: vec3, line: vec3, by: number, out: vec3): void {
  vec3.cross(ACROSS, line, side);
  const [s, c] = [Math.sin(by), Math.cos(by)];
  for (let k = 0; k < 3; k += 1) out[k] = (side[k] as number) * c + (ACROSS[k] as number) * s;
}
/** A matrix without its place. */
function turnOf(m: mat4): mat4 {
  mat4.copy(TURNS, m);
  TURNS[12] = TURNS[13] = TURNS[14] = 0;
  return TURNS;
}

/** One limb between two poses, by where its hand and its elbow are and not joint by joint. */
export class LimbBlend {
  private readonly from = places();
  private readonly to = places();
  /** How far round the elbow goes from the one to the other, as it was last, in radians; 0 where it went straight. */
  private turned = 0;
  private readonly how: { limits?: JointLimits; tipTurn: quat; isPosed: boolean };

  constructor(
    private readonly skeleton: Skeleton,
    private readonly limb: BlendedLimb,
  ) {
    const { limits } = limb;
    this.how = { tipTurn: HAND, isPosed: true, ...(limits === undefined ? {} : { limits }) };
  }

  /** The limb of `pose`, which has the rest of both blended already, `t` of the way from `a` to `b`. The skeleton is as `pose` when this returns. */
  blend(pose: Pose, a: Pose, b: Pose, t: number): void {
    const { skeleton, from, to } = this;
    const { root, mid, tip } = this.limb;
    skeleton.applyPose(pose);
    /* At either end it is that pose, to the last bit. */
    if (t <= 0 || t >= 1) {
      this.forget();
      return;
    }
    this.read(a, from);
    this.read(b, to);
    vec3.lerp(MID, from.mid, to.mid, t);
    vec3.lerp(TIP, from.tip, to.tip, t);
    quat.slerp(HAND, from.turn, to.turn, t);
    const above = skeleton.joints[root]?.parent ?? -1;
    if (above >= 0) {
      for (let c = 0; c < 16; c += 1) M[c] = skeleton.world[above * 16 + c] as number;
      vec3.transformMat4(MID, MID, M);
      vec3.transformMat4(TIP, TIP, M);
      quat.multiply(HAND, placedTurn(ABOVE, M), HAND);
    }
    for (let c = 0; c < 3; c += 1) HANGS[c] = skeleton.world[root * 16 + 12 + c] as number;
    if (this.goesRound(t, above >= 0)) {
      solveTwoBone(skeleton, pose, root, mid, tip, TIP, POLE, this.how);
      return;
    }
    /* Out past the elbow, away from the line between its ends: a pole is a way and no place. */
    let [along, long] = [0, 0];
    for (let c = 0; c < 3; c += 1) {
      const way = (TIP[c] as number) - (HANGS[c] as number);
      along += way * ((MID[c] as number) - (HANGS[c] as number));
      long += way * way;
    }
    vec3.lerp(POLE, HANGS, TIP, long > 1e-9 ? along / long : 0);
    vec3.lerp(POLE, POLE, MID, 5);
    solveTwoBone(skeleton, pose, root, mid, tip, TIP, POLE, this.how);
  }

  /** Which way round its elbow went is nothing to the next blend: before another two poses, where neither end of this one was asked for. */
  forget(): void {
    this.turned = 0;
  }

  /** The elbow's way round the arm into `POLE`, where the two of them are too far apart about it to go straight. Whether they are. `M` is what the limb hangs from, in the skeleton. */
  private goesRound(t: number, isHung: boolean): boolean {
    const { from, to } = this;
    /* An arm that is all but straight has no side. */
    if (sideOf(from, SIDE_A) < 1e-4 || sideOf(to, SIDE_B) < 1e-4) return false;
    /* Both told about the line from the shoulder to where the hand is now, each taken along to it by the short way. */
    vec3.lerp(LINE, from.tip, to.tip, t);
    for (let c = 0; c < 3; c += 1)
      LINE[c] = (LINE[c] as number) - ((1 - t) * from.root[c]! + t * to.root[c]!);
    vec3.normalize(LINE, LINE);
    carries(SIDE_A, from, LINE);
    carries(SIDE_B, to, LINE);
    vec3.cross(ACROSS, SIDE_A, SIDE_B);
    let by = Math.atan2(vec3.dot(ACROSS, LINE), vec3.dot(SIDE_A, SIDE_B));
    if (Math.abs(by) < ROUND && this.turned === 0) return false;
    if (this.turned === 0) {
      /* First the way whose middle is the lower: an elbow hangs. */
      const [one, other] = [by, by - Math.sign(by) * Math.PI * 2].map((turn) => {
        about(SIDE_A, LINE, turn / 2, POLE);
        if (isHung) vec3.transformMat4(POLE, POLE, turnOf(M));
        return POLE[1];
      }) as [number, number];
      if (other < one && Math.abs(by) > OPPOSITE) by -= Math.sign(by) * Math.PI * 2;
    } else by += Math.PI * 2 * Math.round((this.turned - by) / (Math.PI * 2));
    this.turned = by;
    /* By how far the blend is and not by how bent either of them is: weighed by that, one that began all but straight went half of the way round in a picture. */
    about(SIDE_A, LINE, by * t, POLE);
    if (isHung) vec3.transformMat4(POLE, POLE, turnOf(M));
    for (let c = 0; c < 3; c += 1)
      POLE[c] = ((HANGS[c] as number) + (TIP[c] as number)) / 2 + (POLE[c] as number);
    return true;
  }

  private read({ translation: t, rotation: q, scale: s }: Pose, out: Places): void {
    const { root, mid, tip } = this.limb;
    turnAt(q, root, ROOT);
    quat.multiply(NEXT, ROOT, turnAt(q, mid, NEXT));
    for (let c = 0; c < 3; c += 1) {
      out.mid[c] = (t[mid * 3 + c] as number) * (s[root * 3 + c] as number);
      out.tip[c] = (t[tip * 3 + c] as number) * (s[mid * 3 + c] as number);
      HANGS[c] = t[root * 3 + c] as number;
    }
    vec3.copy(out.root, HANGS);
    vec3.add(out.mid, HANGS, vec3.transformQuat(out.mid, out.mid, ROOT));
    vec3.add(out.tip, out.mid, vec3.transformQuat(out.tip, out.tip, NEXT));
    quat.multiply(out.turn, NEXT, turnAt(q, tip, out.turn));
  }
}

const turnAt = (q: ArrayLike<number>, joint: number, out: quat): quat =>
  quat.set(
    out,
    q[joint * 4] as number,
    q[joint * 4 + 1] as number,
    q[joint * 4 + 2] as number,
    q[joint * 4 + 3] as number,
  );
