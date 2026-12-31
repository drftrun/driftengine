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
  readonly mid: vec3;
  readonly tip: vec3;
  readonly turn: quat;
}
const places = (): Places => ({ mid: vec3.create(), tip: vec3.create(), turn: quat.create() });

const [ROOT, NEXT, HAND, ABOVE] = [quat.create(), quat.create(), quat.create(), quat.create()];
const [MID, TIP, HANGS, POLE] = [vec3.create(), vec3.create(), vec3.create(), vec3.create()];
const M = mat4.create();

/** One limb between two poses, by where its hand and its elbow are and not joint by joint. */
export class LimbBlend {
  private readonly from = places();
  private readonly to = places();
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
    if (t <= 0 || t >= 1) return;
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

  private read({ translation: t, rotation: q, scale: s }: Pose, out: Places): void {
    const { root, mid, tip } = this.limb;
    turnAt(q, root, ROOT);
    quat.multiply(NEXT, ROOT, turnAt(q, mid, NEXT));
    for (let c = 0; c < 3; c += 1) {
      out.mid[c] = (t[mid * 3 + c] as number) * (s[root * 3 + c] as number);
      out.tip[c] = (t[tip * 3 + c] as number) * (s[mid * 3 + c] as number);
      HANGS[c] = t[root * 3 + c] as number;
    }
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
