import { BODY_DYNAMIC } from './bodies.ts';
import { carriedBones } from './dollCarry.ts';
import type { Carried } from './dollCarry.ts';
import { back, four, joined, limited, times, weighed } from './dollJoints.ts';
import type { BoneLimit } from './dollJoints.ts';
import { JOINT_CONE_TWIST } from './joints.ts';
import { boneShape, intoBone, lengthOf, squaredBetween } from './dollShape.ts';
import type { PhysicsWorld } from './world.ts';

/**
 * A ragdoll built from bones, where a bone is a joint and its parent.
 *
 * **It takes plain data and never learns what a skeleton is.** `Skeleton` lives in
 * `@driftengine/animation`, which imports core, the container package and `gl-matrix`; this package
 * imports no other engine package, and that is not a rule to bend for one function. So the builder
 * takes a parent array and a flat array of joint world matrices — both of which a skeleton already
 * exposes — and writes back through a *structural* target with `translation`, `rotation` and
 * `scale`, which `ShapePose` satisfies exactly. Nothing is imported in either direction, and the two
 * shapes cannot drift apart because neither names the other.
 *
 * **One capsule per bone, cone-twist jointed to its parent's.** A joint with no parent has no bone;
 * a humanoid's hips are usually that joint, and the spine and thigh bones hang off it.
 *
 * `drive` steers the bodies toward an animated pose rather than replacing them, which is what makes
 * a hit reaction. A fully limp ragdoll is the degenerate case of that, at weight zero.
 */

/** Anything shaped like an animation pose. Declared structurally so nothing is imported. */
export interface PoseTarget {
  readonly translation: Float32Array;
  readonly rotation: Float32Array;
  readonly scale: Float32Array;
}

/** Where a bone ends that no joint ends: the crown of a head, the tips of somebody's fingers. */
export interface RagdollTip {
  /** The joint it begins at, which has nothing below it to be a bone to. */
  readonly joint: number;
  /** Where it ends, in that joint's own frame. */
  readonly at: readonly [x: number, y: number, z: number];
  /** How thick it is. As thick as a bone of its length where absent. */
  readonly radius?: number;
}

export interface RagdollOptions {
  /**
   * How thick each bone is, in metres, by the joint it ends at as `bodyOf` is. One that is absent, or no more than nothing, takes `radiusRatio`.
   *
   * A bone's length says little of how thick a body is there: a pelvis is three short bones and the widest of anybody, so a doll left to the
   * ratio lies with its hips and its back in the floor. With these, or with `tips`, two bones that are in each other as they are built never
   * collide, since nothing could part them.
   */
  radii?: ArrayLike<number>;
  /**
   * How much wider than thick a bone is, by the joint it ends at: which way and how far to each side of it, in the frame of the joint it begins
   * at. A chest is twice as wide as it is deep, and a round one lies on its side with half its ribs in the floor.
   */
  sides?: readonly (readonly [x: number, y: number, z: number] | undefined)[];
  /**
   * Bones for the joints that end in none, so that what is there is held off the ground as well and turns by itself: without one a head is only
   * as long as its neck, and the skull goes through the floor. Each is a bone more in `bodyOf`, after the skeleton's own (`Ragdoll.joints`).
   */
  tips?: readonly RagdollTip[];
  /** Capsule radius, as a fraction of the bone's length. */
  radiusRatio?: number;
  /** A floor under the radius, so a short bone is not a needle. */
  minRadius?: number;
  density?: number;
  /**
   * Cosine of the swing cone allowed: one number for every joint, or one per joint.
   *
   * **It was one number for a whole body until 2026-08-28, and a body is not one joint.** A knee is
   * a hinge with no twist; a shoulder is nearly a ball. Given one pair, a consumer chooses which of
   * the two is wrong — and the one who reported this chose loose, a 78° cone and 74° of twist at
   * every joint, with a comment saying tight limits look like a wooden puppet. What it produced was
   * reported from play as *a scrambled ball of things, limbs torso head mixed together*: at 78°
   * nothing stops a knee or an elbow folding a limb through the torso, so a body that lands rolls
   * itself into a knot.
   *
   * An array is **indexed by the joint, exactly as `parents` is**, so the entry at the knee limits
   * the knee: the joint a bone gets is the one at its parent end, and the bone at index `j` is the
   * one below joint `j`. Index 0 is a rig's root, which has no bone and therefore no joint, and its
   * entry is ignored. An index the array does not reach, or one holding anything that is not a
   * finite number, takes the default — which matters more than it sounds, because the alternative
   * reading of a missing entry is zero, and zero is a 90° cone at exactly the joint nobody thought
   * about.
   *
   * **What this does not buy is a real hinge.** A narrow cone with no twist is a *near* hinge: it
   * still bends a little in every direction, because a cone is a cone. A knee that cannot bend
   * sideways at all needs a revolute joint and an axis, and the axis is rig data this builder is
   * never given — a parent array and a set of world matrices do not say which way a knee folds.
   * **What would change it** is a consumer measuring that sideways bend as the problem, and the
   * answer then is a joint type per bone with the axis supplied, not a wider cone.
   *
   * **A value here is compared every tick, so compute it the way the block below computes its
   * defaults.** `Math.cos` is not specified precisely by ECMAScript, so a limit built with one is a
   * limit that can differ by a ulp between two engines, and a ragdoll that diverges. Write the
   * numbers down.
   */
  swingCos?: number | ArrayLike<number>;
  /** Sine of the half-angle of twist allowed: one number for every joint, or one per joint. */
  twistSin?: number | ArrayLike<number>;
  /**
   * How far each joint goes, as a skeleton's own limits say it: a knee is then a hinge with a from and a to, a shoulder goes farther up
   * than back, and an animation kept to them and a body on the floor obey one list. `limitsOfRig` of a game's person, `personLimits`
   * of any other, or whatever a file carries with its skeleton.
   *
   * With them, bones that begin at one joint are one piece, as a chest is with its collar bones and its neck. A joint that has none
   * gets the cone above. Without them everything is as it was before there were any.
   */
  limits?: readonly BoneLimit[];
  /**
   * How each joint is turned in the one above it at rest, four numbers a joint, which is what limits are counted from. As the matrices
   * have them where absent, so a doll built from a pose and not from a body at rest has to say it.
   */
  rest?: ArrayLike<number>;
  /** Bones shorter than this get no body, which is how a rig's leaf tips are skipped. */
  minLength?: number;
  layer?: number;
  mask?: number;
  /**
   * Whether the doll's own bones collide with each other. Default `true`.
   *
   * **Bones that share an end are excluded either way, and that is not a setting.** Two capsules
   * jointed end to end overlap near the joint by construction, because that is what having a
   * radius means, so every parent and child in a doll and every pair of siblings starts
   * interpenetrating. Left to resolve, that contact fights the joint holding them together: a
   * consumer measured it holding settled joints 14.2 cm open, turning a body at 3.0 rad/s while it
   * lay still, and propping it 28 cm off the road on its own thighs.
   *
   * **`false` is the cheap answer and it is measurably worse.** With nothing inside the doll
   * colliding, the cones alone do not stop a limb folding through the torso — the same consumer
   * measured a foot reaching 15% of its resting distance from the chest, which is a foot inside
   * the ribcage. Pass it for a crowd far enough away that nobody can see, and not otherwise.
   */
  selfCollision?: boolean;
}

export interface Ragdoll extends Carried {
  /** Body index per joint, or −1 where the joint has no bone; and after the skeleton's joints, one for each of `tips`. */
  readonly bodyOf: Int32Array;
  /** How many of those are the skeleton's: all of them where no `tips` were given. */
  readonly joints: number;
  /** How many bones were built. */
  readonly boneCount: number;
  /**
   * The physics joint at the head of each bone, by the joint the bone ends at as `bodyOf` is, or −1: what holds a forearm to its upper arm.
   * Bones that begin at one joint and are held to each other have −1 but the first, so that what is cut is the limb and not the body.
   */
  readonly jointAt: Int32Array;
  /** The joint each hangs from, as it was given, and each tip's after them. */
  readonly parents: ArrayLike<number>;
  /** Whether a joint has come off, which is where `writePose` puts what hangs from it: where its body is and not where it hung. */
  readonly severed: Uint8Array;
  /**
   * Write the ragdoll's current shape into a pose.
   *
   * Each joint is turned by the bone that **starts** at it, which is the joint a skinned limb
   * follows — the forearm's body turns the elbow — and a joint with no bone below it rides the one
   * it hangs off. Translations are the rig's own, in each parent's frame. A root's rotation is
   * written in the frame the character's node is placed in, at `rootX`, `rootY` and `rootZ`, with
   * no rotation of its own; a joint no bone reaches is left as the pose had it.
   */
  writePose(out: PoseTarget): void;
  /**
   * Steer the bodies toward a pose. Weight 1 tracks it, weight 0 goes limp. One number for all of it, or one a joint, by the joint that
   * turns: an arm that hangs from somebody who still stands, a neck that is held while the rest gives.
   */
  drive(world: PhysicsWorld, pose: PoseTarget, weight: number | ArrayLike<number>): void;
  /**
   * Put every body back on its bone and clear its velocity.
   *
   * **A hit reaction starts from the pose the character is in now, and this is how it says so.**
   * A ragdoll is built once, because building one allocates bodies and joints and a hit is not
   * the moment for that — but between reactions the character keeps moving and the bodies do not.
   * They sit where the last reaction left them, or where they were on the frame the ragdoll was
   * built, and a reaction that begins by blending toward *that* snaps the character to a stale
   * shape somewhere else before it starts.
   *
   * `worldMatrices` is the same sixteen-floats-a-joint array `ragdollFromBones` took. The joints
   * are left alone: they connect bones and the bones have not changed length.
   */
  sync(world: PhysicsWorld, worldMatrices: Float32Array): void;
  /**
   * Where the first bone's parent end is now, so a caller can move the character's node.
   *
   * The **head** of that bone, which is a different point from the body holding it: a capsule is
   * built about its bone's middle, so the two are half a bone apart — 0.46 m for a root bone of
   * 0.92 m, which is a character standing in the air. Read all three or none; there is nothing
   * else here that answers a centre, and a caller wanting one reads `world.bodies` directly.
   *
   * **Two of these answered the centre until 2026-08-28 and the third only looked as if it did
   * not.** Reported from outside, where the symptom was a body drawn half a metre above the
   * physics holding it — which reads exactly like a pose that never arrived, and cost the reporter
   * two weeks of looking for one. `rootX` reached the centre through a helper named `boneHeadX`,
   * so the name answered the question and the arithmetic did not. **What would make this wrong**
   * is a rig whose first bone is not the one a caller wants to place a node by; `bodyOf` is the
   * door to any other bone, and this is the convenience for the common case.
   */
  rootX(): number;
  rootY(): number;
  rootZ(): number;
}

const TMP = new Float64Array(4);
const PLACE = new Float64Array(7);
const NOWHERE = [0, 0, 0] as const;
/** The two ends of a bone, and of another. */
const HEAD = new Float64Array(3);
const END = new Float64Array(3);
const OTHER_HEAD = new Float64Array(3);
const OTHER_END = new Float64Array(3);

/**
 * Build one.
 *
 * `worldMatrices` is sixteen floats a joint, column-major, exactly as a skinning pipeline's world
 * array is. `parents` is one index a joint, negative for a root.
 */
export function ragdollFromBones(
  world: PhysicsWorld,
  bones: ArrayLike<number>,
  worldMatrices: Float32Array,
  options: RagdollOptions = {},
): Ragdoll {
  const { radii, tips = [] } = options;
  /* A tip is a joint of the doll's that the skeleton has not: it hangs from the one it begins at, and turns with it. */
  const joints = bones.length;
  const jointCount = joints + tips.length;
  const parents =
    tips.length === 0 ? bones : [...Array.from(bones), ...tips.map(({ joint }) => joint)];
  for (const { joint } of tips)
    if (!(joint >= 0 && joint < joints))
      throw new Error(`ragdollFromBones: a tip of joint ${joint}, and the skeleton has ${joints}`);
  /** Where a joint is, by the skeleton's matrices: its own, or for a tip that far along in the one it hangs from. */
  const standsAt = (matrices: Float32Array, j: number, out: Float64Array): void => {
    const tip = tips[j - joints];
    const m = (tip?.joint ?? j) * 16;
    const [x, y, z] = tip?.at ?? NOWHERE;
    for (let c = 0; c < 3; c++)
      out[c] =
        (matrices[m + 12 + c] ?? 0) +
        (matrices[m + c] ?? 0) * x +
        (matrices[m + 4 + c] ?? 0) * y +
        (matrices[m + 8 + c] ?? 0) * z;
  };
  const radiusRatio = options.radiusRatio ?? 0.22;
  const minRadius = options.minRadius ?? 0.03;
  const density = options.density ?? 1000;
  /*
   * **Literals, not `Math.cos(Math.PI / 4)`.**
   *
   * These run once, when a ragdoll is built, so they looked like a legitimate build-time use — and
   * they are not, because what they produce is a *joint limit compared every tick*. ECMAScript does
   * not specify `cos` or `sin` precisely, so two engines would get swing cones a ulp apart and the
   * ragdoll would diverge. The determinism gate caught it, which is the whole reason that gate
   * scans the package rather than the tick: a value's *use* decides whether it may be computed,
   * not the moment it is computed at.
   *
   * `Math.SQRT1_2` is a constant rather than a call, and `cos(45°)` is exactly that. `sin(22.5°)`
   * has no named constant, so it is written out.
   */
  const swingCos = options.swingCos ?? Math.SQRT1_2;
  const twistSin = options.twistSin ?? 0.3826834323650898;
  const minLength = options.minLength ?? 0.02;

  /**
   * One limit, for one joint.
   *
   * Resolved per joint at build time rather than once for the rig, which is the whole of the
   * per-joint change: a scalar answers the same number everywhere and an array answers its entry,
   * with the default standing in wherever the array does not reach or holds something that is not a
   * number. `Number.isFinite` and not a truthiness test, because zero is a legitimate limit — a
   * 90° cone — and `NaN` is the one value that would reach the solver and stay there.
   */
  const limitAt = (given: number | ArrayLike<number>, fallback: number, joint: number): number => {
    if (typeof given === 'number') return given;
    const value = given[joint];
    return value === undefined || !Number.isFinite(value) ? fallback : value;
  };

  const bodyOf = new Int32Array(jointCount).fill(-1);
  /**
   * `conj(bodyRotation) · jointWorldRotation` for the joint a bone **ends** at, so a joint with no
   * bone of its own below it — a fingertip, a head's tip — can ride the bone it hangs off.
   */
  const bodyToJoint = new Float32Array(jointCount * 4);
  /**
   * `conj(bodyRotation) · jointWorldRotation` for the joint a bone **starts** at, indexed like
   * `bodyOf` — by the bone's own joint — and naming its parent's rotation.
   *
   * **This is the joint a skinned limb follows.** A forearm's vertices are weighted to the elbow,
   * so the elbow's rotation is what points the forearm, and the body standing along the forearm is
   * what carries it. Reading each joint off the bone that *ends* at it — the upper arm for the
   * elbow — drew every limb one bone late: a hand 0.47 m from its body in a doll synced and never
   * stepped, reported from a game. A bone is rigid in its start joint's frame, so the relation
   * captured at rest holds for as long as the doll does.
   */
  const bodyToStart = new Float32Array(jointCount * 4);
  /** The first bone starting at each joint, by that bone's own index, or −1 where none does. */
  const startBone = new Int32Array(jointCount).fill(-1);
  /**
   * Each joint's translation in its parent's frame at rest, which is what a pose holds.
   *
   * **In the parent's frame, not the world's.** It was the world offset between the two, which is
   * the same number only where the parent is unrotated at rest — true of every chain this module's
   * tests were built from, and of no rig a game loads.
   */
  const localRest = new Float32Array(jointCount * 3);
  const restRotation = new Float32Array(jointCount * 4);
  /**
   * Half of each bone's length, which is where its two ends are in its own body frame.
   *
   * A capsule stands along its own +y, so a bone's head is at `-halfOf[j]` and its tail at
   * `+halfOf[j]`. The bone's length and not the capsule's half height: `minLength` can float a
   * short bone's capsule out past the end of the bone it stands for, and the joint belongs where
   * the bones meet.
   */
  const halfOf = new Float32Array(jointCount);
  /**
   * Each bone's rig offset over its length: 1 for a rig at unit scale, and what turns a length in
   * metres back into the parent's own units where the rig is scaled.
   */
  const restScale = new Float32Array(jointCount).fill(1);
  /** How thick each was built, for which of them are in each other. */
  const thick = new Float32Array(jointCount);
  let boneCount = 0;
  let firstBone = -1;
  /** Half the first bone's length, which is how far its head sits from the body's centre. */
  let firstBoneHalf = 0;

  for (let j = 0; j < jointCount; j++) {
    const p = parents[j] ?? -1;
    matrixRotation(worldMatrices, j < joints ? j : p, restRotation, j * 4);
    if (p < 0) continue;

    const hx = worldMatrices[p * 16 + 12] ?? 0;
    const hy = worldMatrices[p * 16 + 13] ?? 0;
    const hz = worldMatrices[p * 16 + 14] ?? 0;
    standsAt(worldMatrices, j, END);
    const tx = END[0] ?? 0;
    const ty = END[1] ?? 0;
    const tz = END[2] ?? 0;
    intoParentFrame(worldMatrices, p, tx - hx, ty - hy, tz - hz, localRest, j * 3);

    const dx = tx - hx;
    const dy = ty - hy;
    const dz = tz - hz;
    const length = Math.sqrt(dx * dx + dy * dy + dz * dz);
    if (length < minLength) continue;

    const said = (j < joints ? radii?.[j] : tips[j - joints]?.radius) ?? 0;
    const radius = said > 0 ? said : Math.max(minRadius, length * radiusRatio);
    const side = options.sides?.[j];
    thick[j] = radius + (side === undefined ? 0 : Math.sqrt(lengthOf(side)));
    // A capsule stands along y, so the body is turned to put its y along the bone.
    alignYTo(dx / length, dy / length, dz / length, TMP);
    const body = world.addBody({
      type: BODY_DYNAMIC,
      shape: boneShape(
        radius,
        Math.max(minLength, length / 2),
        side === undefined ? undefined : intoBone(side, restRotation, p * 4, TMP),
      ),
      x: (hx + tx) / 2,
      y: (hy + ty) / 2,
      z: (hz + tz) / 2,
      qx: TMP[0],
      qy: TMP[1],
      qz: TMP[2],
      qw: TMP[3],
      density,
      layer: options.layer,
      mask: options.mask,
    });
    bodyOf[j] = body;
    halfOf[j] = length / 2;
    const rx = localRest[j * 3] ?? 0;
    const ry = localRest[j * 3 + 1] ?? 0;
    const rz = localRest[j * 3 + 2] ?? 0;
    restScale[j] = Math.sqrt(rx * rx + ry * ry + rz * rz) / length;
    // What takes the body's rotation back to each of its two joints', captured at rest. Parents
    // come before children in a rig, so the start joint's rotation is already read.
    multiplyConjugate(TMP, restRotation, j * 4, bodyToJoint, j * 4);
    if (p >= j) matrixRotation(worldMatrices, p, restRotation, p * 4);
    multiplyConjugate(TMP, restRotation, p * 4, bodyToStart, j * 4);
    if ((startBone[p] ?? -1) < 0) startBone[p] = j;
    boneCount++;
    if (firstBone < 0) {
      firstBone = j;
      /* Taken here rather than derived later: this is the length the body was placed from, so
         the two cannot disagree, and a bone is rigid so it stays true for as long as the doll. */
      firstBoneHalf = length / 2;
    }
  }

  /*
   * **A bone too short for a body is transparent.** Each joint resolves to the nearest one at or
   * above it that a body ends at, or to its root: what hangs from a collar sitting on the chest
   * joint hangs from the bone that ends at the chest. A rig puts one joint exactly on another as
   * often as not, and a bone under `minLength` gets no body, so until 4.8.3 the spine above such a
   * collar was jointed to nothing and collided with every bone it met there — compared by index,
   * they shared no end. **What it gives up** is the skipped bone's own length, under `minLength`,
   * which the joints below absorb exactly at rest: see `restAnchor`.
   */
  const attach = new Int32Array(jointCount);
  for (let j = 0; j < jointCount; j++) {
    let a = j;
    while ((bodyOf[a] ?? -1) < 0 && (parents[a] ?? -1) >= 0) a = parents[a] ?? -1;
    attach[j] = a;
  }
  /** Where a bone's parent end really hangs: its parent joint, seen through any bone too short. */
  const hangsFrom = (j: number): number => {
    const p = parents[j] ?? -1;
    return p < 0 ? -1 : (attach[p] ?? p);
  };
  /**
   * Bone `j`'s body-frame point at joint `at`'s rest position, into `REST_ANCHOR`. Where `at` is
   * the bone's own parent joint this is its head, `(0, -half, 0)`, exactly as before; through a
   * short bone it is where the two bones meet at rest, so a joint anchored there moves nothing on
   * the first tick.
   */
  const restAnchor = (j: number, at: number): void => {
    const p = parents[j] ?? -1;
    if (at === p) {
      REST_ANCHOR[0] = 0;
      REST_ANCHOR[1] = -(halfOf[j] ?? 0);
      REST_ANCHOR[2] = 0;
      return;
    }
    const body = bodyOf[j] ?? 0;
    const dx = (worldMatrices[at * 16 + 12] ?? 0) - (world.bodies.posX[body] ?? 0);
    const dy = (worldMatrices[at * 16 + 13] ?? 0) - (world.bodies.posY[body] ?? 0);
    const dz = (worldMatrices[at * 16 + 14] ?? 0) - (world.bodies.posZ[body] ?? 0);
    /* Into the body's frame: turned by the conjugate of its rotation. */
    const ux = -(world.bodies.rotX[body] ?? 0);
    const uy = -(world.bodies.rotY[body] ?? 0);
    const uz = -(world.bodies.rotZ[body] ?? 0);
    const w = world.bodies.rotW[body] ?? 1;
    const cx = uy * dz - uz * dy;
    const cy = uz * dx - ux * dz;
    const cz = ux * dy - uy * dx;
    REST_ANCHOR[0] = dx + 2 * (w * cx + (uy * cz - uz * cy));
    REST_ANCHOR[1] = dy + 2 * (w * cy + (uz * cx - ux * cz));
    REST_ANCHOR[2] = dz + 2 * (w * cz + (ux * cy - uy * cx));
  };

  /** Joint `at`'s rest position in the bodies of two bones. */
  const meeting = (a: number, b: number, at: number) => {
    restAnchor(a, at);
    const [anchorAX, anchorAY, anchorAZ] = [REST_ANCHOR[0], REST_ANCHOR[1], REST_ANCHOR[2]];
    restAnchor(b, at);
    const [anchorBX, anchorBY, anchorBZ] = [REST_ANCHOR[0], REST_ANCHOR[1], REST_ANCHOR[2]];
    return { anchorAX, anchorAY, anchorAZ, anchorBX, anchorBY, anchorBZ };
  };
  /**
   * The joint of a bone as the skeleton's limits have it, or false where they say nothing of it. A bone turns with the joint it begins at,
   * so that is whose limit it is, told against whatever turns with the joint above: the bone that ends here, or where that is too
   * short for a body another that begins where it does.
   */
  const limitOf = new Map((options.limits ?? []).map((limit) => [limit.joint, limit] as const));
  const byLimit = (j: number): boolean => {
    const p = parents[j] ?? -1;
    if (options.limits === undefined || p < 0) return false;
    const body = bodyOf[j] ?? -1;
    const first = startBone[p] ?? -1;
    if (first !== j) {
      const other = bodyOf[first] ?? -1;
      world.addJoint(joined(other, body, meeting(first, j, p)));
      world.ignorePair(other, body);
      return true;
    }
    const up = parents[p] ?? -1;
    const limit = limitOf.get(p);
    if (up < 0 || limit === undefined) return false;
    const from = (bodyOf[p] ?? -1) >= 0 ? p : (startBone[up] ?? -1);
    if (from < 0) return false;
    const rest =
      options.rest === undefined
        ? times(back(four(restRotation, up * 4)), four(restRotation, p * 4))
        : four(options.rest, p * 4);
    const bodyA = bodyOf[from] ?? -1;
    jointAt[j] = world.addJoint(
      limited(limit, {
        bodyA,
        bodyB: body,
        anchors: meeting(from, j, p),
        above: four(bodyToStart, from * 4),
        turns: four(bodyToStart, j * 4),
        rest,
      }),
    );
    world.ignorePair(bodyA, body);
    return true;
  };
  if (options.limits !== undefined) weighed(world.bodies, parents, bodyOf);
  const jointAt = new Int32Array(jointCount).fill(-1);
  const severed = new Uint8Array(jointCount);
  const told = new Uint8Array(jointCount);
  for (let j = 0; j < jointCount; j++) if ((bodyOf[j] ?? -1) >= 0 && byLimit(j)) told[j] = 1;

  // Joint each bone to its parent's bone, at the shared end.
  for (let j = 0; j < jointCount; j++) {
    const body = bodyOf[j] ?? -1;
    if (body < 0 || told[j] === 1) continue;
    const p = hangsFrom(j);
    const parentBody = p >= 0 ? (bodyOf[p] ?? -1) : -1;
    if (parentBody < 0) continue;
    restAnchor(j, p);
    jointAt[j] = world.addJoint({
      type: JOINT_CONE_TWIST,
      bodyA: parentBody,
      bodyB: body,
      /* `j` and not `p`: the joint a bone hangs from is the one at its own parent end, so the
         entry at the knee is the knee's. */
      swingCos: limitAt(swingCos, Math.SQRT1_2, j),
      twistSin: limitAt(twistSin, 0.3826834323650898, j),
      axisY: 1,
      /*
       * **The shared end, which is what makes the line above this loop true.**
       *
       * Given no anchors a joint takes the default `joints.ts` documents: B's centre, expressed in
       * A's frame. That default is right for what it was written for — it stops a fixed joint
       * yanking its body onto the origin on the first tick — and wrong for a limb. A knee is not
       * the middle of a shin. Anchored at the child's centre, the shin is pinned by its middle and
       * free to turn about it inside its cone, so the knee end of the shin swings up to half a
       * shin away from the knee end of the thigh, and the cone meant to limit the knee is measured
       * about the wrong pivot. Reported from outside as joints a body wide and everything
       * vibrating, and measured there: a knee opening to 100 cm in flight and still 72 cm open
       * after the body had landed, against 8.2 and 4.1 with the anchors here.
       *
       * Both resolve to the same world point at rest, because a bone's head is its parent's tail,
       * so the first tick still moves nothing.
       */
      anchorAY: halfOf[p] ?? 0,
      anchorBX: REST_ANCHOR[0],
      anchorBY: REST_ANCHOR[1],
      anchorBZ: REST_ANCHOR[2],
    });
  }

  /*
   * **Bones hanging from a joint with no bone of its own are jointed to one another, at the head
   * they share.** The header names the case: a humanoid's hips are usually a root, and the spine
   * and both thighs hang off them. The loop above joints a bone to its parent's bone, and a root
   * has none, so until 2026-10-02 those three bones were never joined to anything: a doll built
   * from that rig fell as a torso and two loose legs. Each sibling is now jointed to the first
   * bone under the same joint, head to head, with its own joint's limits; at rest the two heads
   * are one point, so the first tick still moves nothing.
   */
  const firstUnder = new Int32Array(jointCount).fill(-1);
  for (let j = 0; j < jointCount; j++) {
    const body = bodyOf[j] ?? -1;
    if (body < 0) continue;
    const p = hangsFrom(j);
    if (p < 0 || (bodyOf[p] ?? -1) >= 0) continue;
    const first = firstUnder[p] ?? -1;
    if (first < 0) {
      firstUnder[p] = j;
      continue;
    }
    if (told[j] === 1) continue;
    restAnchor(first, p);
    const ax = REST_ANCHOR[0];
    const ay = REST_ANCHOR[1];
    const az = REST_ANCHOR[2];
    restAnchor(j, p);
    world.addJoint({
      type: JOINT_CONE_TWIST,
      bodyA: bodyOf[first] ?? 0,
      bodyB: body,
      swingCos: limitAt(swingCos, Math.SQRT1_2, j),
      twistSin: limitAt(twistSin, 0.3826834323650898, j),
      axisY: 1,
      anchorAX: ax,
      anchorAY: ay,
      anchorAZ: az,
      anchorBX: REST_ANCHOR[0],
      anchorBY: REST_ANCHOR[1],
      anchorBZ: REST_ANCHOR[2],
    });
  }

  /** Whether two bones are in each other as they were built, thick as they are. */
  const isInside = (j: number, k: number): boolean => {
    standsAt(worldMatrices, parents[j] ?? 0, HEAD);
    standsAt(worldMatrices, j, END);
    standsAt(worldMatrices, parents[k] ?? 0, OTHER_HEAD);
    standsAt(worldMatrices, k, OTHER_END);
    const reach = (thick[j] ?? 0) + (thick[k] ?? 0);
    return squaredBetween(HEAD, END, OTHER_HEAD, OTHER_END) < reach * reach;
  };

  /*
   * **Bones that share an end must not collide, and it cannot be said with layers.**
   *
   * A mask is a property of one body, so it can say what a bone is and not who two bones are to
   * each other, and a doll needs the second: a thigh must not collide with the shin it is jointed
   * to while still colliding with the *other* shin. `pairKey` carries why, and a consumer that
   * tried it with layers spent a bit per bone and most of the 32 on one doll.
   */
  for (let j = 0; j < jointCount; j++) {
    const body = bodyOf[j] ?? -1;
    if (body < 0) continue;
    for (let k = j + 1; k < jointCount; k++) {
      const other = bodyOf[k] ?? -1;
      if (other < 0) continue;
      if (options.selfCollision === false) {
        world.ignorePair(body, other);
        continue;
      }
      /* Seen through any bone too short for a body, which is where they really meet. */
      const pj = hangsFrom(j);
      const pk = hangsFrom(k);
      /* Jointed, either way round, or two bones hanging off the same parent joint: siblings share
         a head the way a parent and child share a point, so they overlap there too. */
      if (pk === j || pj === k || (pj === pk && pj >= 0)) world.ignorePair(body, other);
      else if ((radii !== undefined || tips.length > 0) && isInside(j, k))
        world.ignorePair(body, other);
    }
  }

  /**
   * One joint's world rotation, from the body that speaks for it: the first bone starting at the
   * joint, or — for a joint with none below it, a fingertip — the bone it hangs off, which it then
   * rides rigidly. False where neither exists and nothing can be said.
   */
  const recoverJoint = (w: PhysicsWorld, j: number, out: Float32Array, at: number): boolean => {
    const start = startBone[j] ?? -1;
    if (start >= 0) {
      readBodyRotation(w, bodyOf[start] ?? 0, TMP);
      multiplyInto(TMP, bodyToStart, start * 4, out, at);
      return true;
    }
    const own = bodyOf[j] ?? -1;
    if (own < 0) return false;
    readBodyRotation(w, own, TMP);
    multiplyInto(TMP, bodyToJoint, j * 4, out, at);
    return true;
  };

  /**
   * Whatever has come off put where its body is. A joint says where its own bone begins, so the elbow of an arm that is off is at the head
   * of the forearm and no more at the end of the upper arm, whose skin is held by its shoulder and stays.
   */
  const apart = (out: PoseTarget): void => {
    for (let j = 0; j < joints; j++) {
      const p = parents[j] ?? -1;
      const at = j * 3;
      if (p < 0) {
        PLACES[at] = 0;
        PLACES[at + 1] = 0;
        PLACES[at + 2] = 0;
        if (firstBone >= 0) boneHead(world, bodyOf[firstBone] ?? 0, firstBoneHalf, PLACES, at);
        continue;
      }
      const first = startBone[j] ?? -1;
      if (severed[j] === 1 && first >= 0 && KNOWN[p] === 1) {
        boneHead(world, bodyOf[first] ?? 0, halfOf[first] ?? 0, PLACES, at);
        const x = (PLACES[at] ?? 0) - (PLACES[p * 3] ?? 0);
        const y = (PLACES[at + 1] ?? 0) - (PLACES[p * 3 + 1] ?? 0);
        const z = (PLACES[at + 2] ?? 0) - (PLACES[p * 3 + 2] ?? 0);
        turnedBack(WORLD_ROT, p * 4, x, y, z, out.translation, at);
        continue;
      }
      turnedOn(WORLD_ROT, p * 4, out.translation, at, PLACES, at);
      for (let c = 0; c < 3; c++) PLACES[at + c] = (PLACES[at + c] ?? 0) + (PLACES[p * 3 + c] ?? 0);
    }
  };

  /** Where a bone is in a pose, as a place and a turn. */
  const place = (j: number, worldMatrices: Float32Array, out: Float64Array): void => {
    const p = parents[j] ?? -1;
    if (p < 0) return;
    const hx = worldMatrices[p * 16 + 12] ?? 0;
    const hy = worldMatrices[p * 16 + 13] ?? 0;
    const hz = worldMatrices[p * 16 + 14] ?? 0;
    standsAt(worldMatrices, j, END);
    const tx = END[0] ?? 0;
    const ty = END[1] ?? 0;
    const tz = END[2] ?? 0;

    out[0] = (hx + tx) / 2;
    out[1] = (hy + ty) / 2;
    out[2] = (hz + tz) / 2;

    /*
     * **The rotation is the start joint's, carried through the relation captured at rest**,
     * which is the inverse of what `writePose` reads: `jointRotation · conj(bodyToStart)`.
     *
     * It was the shortest arc from +y onto the bone, which points the capsule correctly and
     * throws away the bone's twist about its own length — so a joint with two bones below it, a
     * wrist with a thumb beside the fingers, came back turned about the first and put the
     * second somewhere else. The joint's world matrix alone would be wrong too, wherever a
     * rig's bind orientation is not the bone direction, which is most rigs; the captured
     * relation is what absorbs that. **What would make it wrong** is a pose that stretches a
     * bone, which a ragdoll's rigid bones cannot follow either way.
     */
    matrixRotation(worldMatrices, p, START_ROT, 0);
    multiplyByConjugate(START_ROT, bodyToStart, j * 4, TMP);
    out[3] = TMP[0] ?? 0;
    out[4] = TMP[1] ?? 0;
    out[5] = TMP[2] ?? 0;
    out[6] = TMP[3] ?? 1;
  };

  const root = firstBone;
  return {
    ...carriedBones(world, { bodyOf, parents, place }),
    bodyOf,
    joints,
    boneCount,
    jointAt,
    parents,
    severed,
    writePose(out: PoseTarget): void {
      /*
       * Two passes, because a joint's local rotation needs its parent's world rotation and a rig
       * is not obliged to list parents first. The first recovers every joint a body speaks for.
       */
      for (let j = 0; j < joints; j++) KNOWN[j] = recoverJoint(world, j, WORLD_ROT, j * 4) ? 1 : 0;
      for (let j = 0; j < joints; j++) {
        if (KNOWN[j] !== 1) {
          // No bone at either end: leave the joint as the pose already had it.
          continue;
        }
        const p = parents[j] ?? -1;
        if (p >= 0 && KNOWN[p] === 1) {
          conjugateMultiply(WORLD_ROT, p * 4, WORLD_ROT, j * 4, out.rotation, j * 4);
        } else {
          /* A root, or a joint whose parent no bone speaks for: its rotation in the frame the
             caller places the character's node in, which `rootX` and its two siblings answer. */
          copy4(WORLD_ROT, j * 4, out.rotation, j * 4);
        }
        if (p < 0) continue;
        /*
         * **Placed along its own bone as the body holds it**, at the rig's length: the body's +y,
         * in the parent's frame. For the first bone under a joint that is the rig's offset exactly,
         * because the joint turns with that body; for a second or third — a thigh beside the spine,
         * a clavicle beside the neck — it is what keeps the branch on its own body. Placed by the
         * rig's offset, every branch but the first was swung by the first one's turn: reported as
         * a foot 0.24 m and an arm 0.17 m from their bodies after a fall. A joint with no bone of
         * its own keeps the rig's offset. **What would make it wrong** is a bone the body
         * stretches, which a rigid capsule cannot.
         */
        const body = bodyOf[j] ?? -1;
        if (body >= 0 && KNOWN[p] === 1) {
          boneInParentFrame(
            world,
            body,
            2 * (halfOf[j] ?? 0) * (restScale[j] ?? 1),
            WORLD_ROT,
            p * 4,
            out.translation,
            j * 3,
          );
        } else {
          out.translation[j * 3] = localRest[j * 3] ?? 0;
          out.translation[j * 3 + 1] = localRest[j * 3 + 1] ?? 0;
          out.translation[j * 3 + 2] = localRest[j * 3 + 2] ?? 0;
        }
        out.scale[j * 3] = 1;
        out.scale[j * 3 + 1] = 1;
        out.scale[j * 3 + 2] = 1;
      }
      if (severed.includes(1)) apart(out);
    },
    drive(w: PhysicsWorld, pose: PoseTarget, weight: number | ArrayLike<number>): void {
      for (let c = 0; c < jointCount; c++) {
        const body = bodyOf[c] ?? -1;
        /* Nor one that an animation carries, which is where the pose has it already. */
        if (body < 0 || w.bodies.type[body] !== BODY_DYNAMIC) continue;
        /*
         * **A bone is steered by the joint it starts at**, the one whose rotation points it — the
         * forearm by the elbow — which is the same joint `writePose` reads it back as. Steered by
         * the joint it ends at, a pose's elbow bend went into the upper arm.
         */
        const j = parents[c] ?? -1;
        if (j < 0) continue;
        const asked = typeof weight === 'number' ? weight : (weight[j] ?? 0);
        if (!(asked > 0)) continue;
        const k = asked > 1 ? 1 : asked;
        /*
         * The target is the pose's local rotation composed onto the parent's *current* world
         * rotation, so a driven limb follows the animation relative to a body that may itself have
         * been knocked aside — which is what a partial ragdoll is.
         */
        const p = parents[j] ?? -1;
        if (p >= 0 && recoverJoint(w, p, PARENT_ROT, 0)) {
          multiplyRaw(PARENT_ROT, 0, pose.rotation, j * 4, TARGET_ROT, 0);
        } else {
          copy4(pose.rotation, j * 4, TARGET_ROT, 0);
        }
        readBodyRotation(w, body, TMP);
        multiplyInto(TMP, bodyToStart, c * 4, CURRENT_ROT, 0);
        // Twice the vector part of target · conj(current) is the rotation that closes the gap.
        conjugateMultiply(CURRENT_ROT, 0, TARGET_ROT, 0, ERROR_ROT, 0);
        let ex = ERROR_ROT[0] ?? 0;
        let ey = ERROR_ROT[1] ?? 0;
        let ez = ERROR_ROT[2] ?? 0;
        if ((ERROR_ROT[3] ?? 1) < 0) {
          ex = -ex;
          ey = -ey;
          ez = -ez;
        }
        // A proportional pull on angular velocity, which the solver then reconciles with the joints.
        const gain = 20 * k;
        w.bodies.angX[body] = (w.bodies.angX[body] ?? 0) + 2 * ex * gain;
        w.bodies.angY[body] = (w.bodies.angY[body] ?? 0) + 2 * ey * gain;
        w.bodies.angZ[body] = (w.bodies.angZ[body] ?? 0) + 2 * ez * gain;
      }
    },
    sync(w: PhysicsWorld, worldMatrices: Float32Array): void {
      for (let j = 0; j < jointCount; j++) {
        const body = bodyOf[j] ?? -1;
        if (body < 0) continue;
        place(j, worldMatrices, PLACE);
        w.bodies.posX[body] = PLACE[0] ?? 0;
        w.bodies.posY[body] = PLACE[1] ?? 0;
        w.bodies.posZ[body] = PLACE[2] ?? 0;
        w.bodies.rotX[body] = PLACE[3] ?? 0;
        w.bodies.rotY[body] = PLACE[4] ?? 0;
        w.bodies.rotZ[body] = PLACE[5] ?? 0;
        w.bodies.rotW[body] = PLACE[6] ?? 1;

        /* At rest, which is the half that makes it a reaction rather than a continuation: a body
           carrying the speed of a two-second fall is thrown across the character the instant it
           is written into the pose. */
        w.bodies.velX[body] = 0;
        w.bodies.velY[body] = 0;
        w.bodies.velZ[body] = 0;
        w.bodies.angX[body] = 0;
        w.bodies.angY[body] = 0;
        w.bodies.angZ[body] = 0;
        w.wakeIsland(body);
      }
    },
    rootX(): number {
      return root < 0 ? 0 : boneHeadX(world, bodyOf[root] ?? 0, firstBoneHalf);
    },
    rootY(): number {
      return root < 0 ? 0 : boneHeadY(world, bodyOf[root] ?? 0, firstBoneHalf);
    },
    rootZ(): number {
      return root < 0 ? 0 : boneHeadZ(world, bodyOf[root] ?? 0, firstBoneHalf);
    },
  };
}

const WORLD_ROT = new Float32Array(512 * 4);
/** Whether `writePose` recovered each joint's rotation this call: 1 if a body speaks for it. */
const KNOWN = new Uint8Array(512);
/** Where each joint is in the world as it is drawn, for a doll that is in pieces. */
const PLACES = new Float64Array(512 * 3);
const START_ROT = new Float32Array(4);
/** One joint anchor in a body's own frame, filled by `restAnchor` and read at once. */
const REST_ANCHOR = new Float64Array(3);
const PARENT_ROT = new Float32Array(4);
const TARGET_ROT = new Float32Array(4);
const CURRENT_ROT = new Float32Array(4);
const ERROR_ROT = new Float32Array(4);

/*
 * A bone's head, from the body standing along it: the centre, half a bone back along the body's
 * own +y.
 *
 * **Written out per component rather than rotating a vector**, because a caller asks for one
 * number at a time and the three columns of a quaternion's rotation matrix are three short
 * expressions. This is +y turned by the body's rotation — the second column — and nothing else,
 * so an axis it does not need costs nothing. `alignYTo` at build time is the other half of the
 * same fact: a capsule stands along +y, so +y is where the bone points.
 *
 * The cost is that the three do not share the multiplies they have in common. That is the trade a
 * per-axis accessor makes, and it is a handful of arithmetic against a call a consumer makes once
 * or three times a frame.
 */
function boneHeadX(world: PhysicsWorld, body: number, half: number): number {
  const x = world.bodies.rotX[body] ?? 0;
  const y = world.bodies.rotY[body] ?? 0;
  const z = world.bodies.rotZ[body] ?? 0;
  const w = world.bodies.rotW[body] ?? 1;
  return (world.bodies.posX[body] ?? 0) - half * 2 * (x * y - z * w);
}

function boneHeadY(world: PhysicsWorld, body: number, half: number): number {
  const x = world.bodies.rotX[body] ?? 0;
  const z = world.bodies.rotZ[body] ?? 0;
  return (world.bodies.posY[body] ?? 0) - half * (1 - 2 * (x * x + z * z));
}

function boneHeadZ(world: PhysicsWorld, body: number, half: number): number {
  const x = world.bodies.rotX[body] ?? 0;
  const y = world.bodies.rotY[body] ?? 0;
  const z = world.bodies.rotZ[body] ?? 0;
  const w = world.bodies.rotW[body] ?? 1;
  return (world.bodies.posZ[body] ?? 0) - half * 2 * (y * z + x * w);
}

function readBodyRotation(world: PhysicsWorld, body: number, out: Float64Array): void {
  out[0] = world.bodies.rotX[body] ?? 0;
  out[1] = world.bodies.rotY[body] ?? 0;
  out[2] = world.bodies.rotZ[body] ?? 0;
  out[3] = world.bodies.rotW[body] ?? 1;
}

/** The rotation part of a column-major 4x4, as a quaternion. */
function matrixRotation(m: Float32Array, index: number, out: Float32Array, at: number): void {
  const o = index * 16;
  const m00 = m[o] ?? 1;
  const m01 = m[o + 4] ?? 0;
  const m02 = m[o + 8] ?? 0;
  const m10 = m[o + 1] ?? 0;
  const m11 = m[o + 5] ?? 1;
  const m12 = m[o + 9] ?? 0;
  const m20 = m[o + 2] ?? 0;
  const m21 = m[o + 6] ?? 0;
  const m22 = m[o + 10] ?? 1;
  const trace = m00 + m11 + m22;
  if (trace > 0) {
    const s = Math.sqrt(trace + 1) * 2;
    out[at + 3] = s / 4;
    out[at] = (m21 - m12) / s;
    out[at + 1] = (m02 - m20) / s;
    out[at + 2] = (m10 - m01) / s;
  } else if (m00 > m11 && m00 > m22) {
    const s = Math.sqrt(1 + m00 - m11 - m22) * 2;
    out[at + 3] = (m21 - m12) / s;
    out[at] = s / 4;
    out[at + 1] = (m01 + m10) / s;
    out[at + 2] = (m02 + m20) / s;
  } else if (m11 > m22) {
    const s = Math.sqrt(1 + m11 - m00 - m22) * 2;
    out[at + 3] = (m02 - m20) / s;
    out[at] = (m01 + m10) / s;
    out[at + 1] = s / 4;
    out[at + 2] = (m12 + m21) / s;
  } else {
    const s = Math.sqrt(1 + m22 - m00 - m11) * 2;
    out[at + 3] = (m10 - m01) / s;
    out[at] = (m02 + m20) / s;
    out[at + 1] = (m12 + m21) / s;
    out[at + 2] = s / 4;
  }
}

/** A rotation taking +y onto the given unit direction, by the shortest arc. */
function alignYTo(dx: number, dy: number, dz: number, out: Float64Array): void {
  const dot = dy;
  if (dot > 0.999999) {
    out[0] = 0;
    out[1] = 0;
    out[2] = 0;
    out[3] = 1;
    return;
  }
  if (dot < -0.999999) {
    // Opposite: a half turn about any perpendicular axis.
    out[0] = 0;
    out[1] = 0;
    out[2] = 1;
    out[3] = 0;
    return;
  }
  // Axis is +y crossed with the direction; the half-angle form avoids a trig call.
  const ax = dz;
  const az = -dx;
  const w = 1 + dot;
  const len = Math.sqrt(ax * ax + az * az + w * w) || 1;
  out[0] = ax / len;
  out[1] = 0;
  out[2] = az / len;
  out[3] = w / len;
}

/**
 * A world-space offset from joint `p`, expressed in `p`'s own frame: the inverse of the matrix's
 * upper 3x3 applied to it, so a scaled joint is undone as well as a rotated one.
 */
function intoParentFrame(
  m: Float32Array,
  p: number,
  dx: number,
  dy: number,
  dz: number,
  out: Float32Array,
  at: number,
): void {
  const o = p * 16;
  const a = m[o] ?? 1;
  const b = m[o + 4] ?? 0;
  const c = m[o + 8] ?? 0;
  const d = m[o + 1] ?? 0;
  const e = m[o + 5] ?? 1;
  const f = m[o + 9] ?? 0;
  const g = m[o + 2] ?? 0;
  const h = m[o + 6] ?? 0;
  const i = m[o + 10] ?? 1;
  const ei = e * i - f * h;
  const fg = f * g - d * i;
  const dh = d * h - e * g;
  const det = a * ei + b * fg + c * dh;
  if (Math.abs(det) < 1e-12) {
    out[at] = dx;
    out[at + 1] = dy;
    out[at + 2] = dz;
    return;
  }
  const inv = 1 / det;
  out[at] = (ei * dx + (c * h - b * i) * dy + (b * f - c * e) * dz) * inv;
  out[at + 1] = (fg * dx + (a * i - c * g) * dy + (c * d - a * f) * dz) * inv;
  out[at + 2] = (dh * dx + (b * g - a * h) * dy + (a * e - b * d) * dz) * inv;
}

/** `a · conj(b)` into a Float64 quaternion, for turning a joint's rotation back into a body's. */
function multiplyByConjugate(
  a: Float32Array,
  b: Float32Array,
  bAt: number,
  out: Float64Array,
): void {
  const ax = a[0] ?? 0;
  const ay = a[1] ?? 0;
  const az = a[2] ?? 0;
  const aw = a[3] ?? 1;
  const bx = -(b[bAt] ?? 0);
  const by = -(b[bAt + 1] ?? 0);
  const bz = -(b[bAt + 2] ?? 0);
  const bw = b[bAt + 3] ?? 1;
  out[0] = aw * bx + ax * bw + ay * bz - az * by;
  out[1] = aw * by - ax * bz + ay * bw + az * bx;
  out[2] = aw * bz + ax * by - ay * bx + az * bw;
  out[3] = aw * bw - ax * bx - ay * by - az * bz;
}

/**
 * A body's own +y at `length`, turned by the body and then back by the inverse of a parent's world
 * rotation: the bone as the body holds it, in the parent's frame.
 */
function boneInParentFrame(
  world: PhysicsWorld,
  body: number,
  length: number,
  parent: Float32Array,
  parentAt: number,
  out: Float32Array,
  outAt: number,
): void {
  const bx = world.bodies.rotX[body] ?? 0;
  const by = world.bodies.rotY[body] ?? 0;
  const bz = world.bodies.rotZ[body] ?? 0;
  const bw = world.bodies.rotW[body] ?? 1;
  /* The body's +y in the world, scaled. */
  const vx = 2 * length * (bx * by - bw * bz);
  const vy = length * (1 - 2 * (bx * bx + bz * bz));
  const vz = 2 * length * (by * bz + bw * bx);
  /* Turned by the conjugate of the parent's rotation: v + 2w(u×v) + 2u×(u×v), u = −q.xyz. */
  const ux = -(parent[parentAt] ?? 0);
  const uy = -(parent[parentAt + 1] ?? 0);
  const uz = -(parent[parentAt + 2] ?? 0);
  const w = parent[parentAt + 3] ?? 1;
  const cx = uy * vz - uz * vy;
  const cy = uz * vx - ux * vz;
  const cz = ux * vy - uy * vx;
  out[outAt] = vx + 2 * (w * cx + (uy * cz - uz * cy));
  out[outAt + 1] = vy + 2 * (w * cy + (uz * cx - ux * cz));
  out[outAt + 2] = vz + 2 * (w * cz + (ux * cy - uy * cx));
}

/** Where a bone begins: half of it back along its body's own +y. */
function boneHead(
  world: PhysicsWorld,
  body: number,
  half: number,
  out: Float64Array,
  at: number,
): void {
  const b = world.bodies;
  const [x, y, z, w] = [b.rotX[body] ?? 0, b.rotY[body] ?? 0, b.rotZ[body] ?? 0, b.rotW[body] ?? 1];
  out[at] = (b.posX[body] ?? 0) - half * 2 * (x * y - w * z);
  out[at + 1] = (b.posY[body] ?? 0) - half * (1 - 2 * (x * x + z * z));
  out[at + 2] = (b.posZ[body] ?? 0) - half * 2 * (y * z + w * x);
}

/** A direction of `from` turned by a quaternion of `q`, and one told in the world turned back into it. */
function turnedOn(
  q: Float32Array,
  qAt: number,
  from: Float32Array,
  at: number,
  out: Float64Array,
  to: number,
): void {
  turnInto(
    q[qAt] ?? 0,
    q[qAt + 1] ?? 0,
    q[qAt + 2] ?? 0,
    q[qAt + 3] ?? 1,
    from[at] ?? 0,
    from[at + 1] ?? 0,
    from[at + 2] ?? 0,
    out,
    to,
  );
}
function turnedBack(
  q: Float32Array,
  qAt: number,
  x: number,
  y: number,
  z: number,
  out: Float32Array,
  to: number,
): void {
  turnInto(
    -(q[qAt] ?? 0),
    -(q[qAt + 1] ?? 0),
    -(q[qAt + 2] ?? 0),
    q[qAt + 3] ?? 1,
    x,
    y,
    z,
    out,
    to,
  );
}
function turnInto(
  qx: number,
  qy: number,
  qz: number,
  qw: number,
  x: number,
  y: number,
  z: number,
  out: Float32Array | Float64Array,
  at: number,
): void {
  const tx = 2 * (qy * z - qz * y);
  const ty = 2 * (qz * x - qx * z);
  const tz = 2 * (qx * y - qy * x);
  out[at] = x + qw * tx + (qy * tz - qz * ty);
  out[at + 1] = y + qw * ty + (qz * tx - qx * tz);
  out[at + 2] = z + qw * tz + (qx * ty - qy * tx);
}

/** `conj(a) · b` into `out`. */
function multiplyConjugate(
  a: Float64Array,
  b: Float32Array,
  bAt: number,
  out: Float32Array,
  at: number,
): void {
  const ax = -a[0];
  const ay = -a[1];
  const az = -a[2];
  const aw = a[3];
  const bx = b[bAt] ?? 0;
  const by = b[bAt + 1] ?? 0;
  const bz = b[bAt + 2] ?? 0;
  const bw = b[bAt + 3] ?? 1;
  out[at] = aw * bx + ax * bw + ay * bz - az * by;
  out[at + 1] = aw * by - ax * bz + ay * bw + az * bx;
  out[at + 2] = aw * bz + ax * by - ay * bx + az * bw;
  out[at + 3] = aw * bw - ax * bx - ay * by - az * bz;
}

/** `a · b` where `a` is a Float64 quaternion, into `out`. */
function multiplyInto(
  a: Float64Array,
  b: Float32Array,
  bAt: number,
  out: Float32Array,
  at: number,
): void {
  const ax = a[0];
  const ay = a[1];
  const az = a[2];
  const aw = a[3];
  const bx = b[bAt] ?? 0;
  const by = b[bAt + 1] ?? 0;
  const bz = b[bAt + 2] ?? 0;
  const bw = b[bAt + 3] ?? 1;
  out[at] = aw * bx + ax * bw + ay * bz - az * by;
  out[at + 1] = aw * by - ax * bz + ay * bw + az * bx;
  out[at + 2] = aw * bz + ax * by - ay * bx + az * bw;
  out[at + 3] = aw * bw - ax * bx - ay * by - az * bz;
}

/** `a · b` for two Float32 quaternions. */
function multiplyRaw(
  a: Float32Array,
  aAt: number,
  b: Float32Array,
  bAt: number,
  out: Float32Array,
  at: number,
): void {
  const ax = a[aAt] ?? 0;
  const ay = a[aAt + 1] ?? 0;
  const az = a[aAt + 2] ?? 0;
  const aw = a[aAt + 3] ?? 1;
  const bx = b[bAt] ?? 0;
  const by = b[bAt + 1] ?? 0;
  const bz = b[bAt + 2] ?? 0;
  const bw = b[bAt + 3] ?? 1;
  out[at] = aw * bx + ax * bw + ay * bz - az * by;
  out[at + 1] = aw * by - ax * bz + ay * bw + az * bx;
  out[at + 2] = aw * bz + ax * by - ay * bx + az * bw;
  out[at + 3] = aw * bw - ax * bx - ay * by - az * bz;
}

/** `conj(a) · b` for two Float32 quaternions. */
function conjugateMultiply(
  a: Float32Array,
  aAt: number,
  b: Float32Array,
  bAt: number,
  out: Float32Array,
  at: number,
): void {
  const ax = -(a[aAt] ?? 0);
  const ay = -(a[aAt + 1] ?? 0);
  const az = -(a[aAt + 2] ?? 0);
  const aw = a[aAt + 3] ?? 1;
  const bx = b[bAt] ?? 0;
  const by = b[bAt + 1] ?? 0;
  const bz = b[bAt + 2] ?? 0;
  const bw = b[bAt + 3] ?? 1;
  out[at] = aw * bx + ax * bw + ay * bz - az * by;
  out[at + 1] = aw * by - ax * bz + ay * bw + az * bx;
  out[at + 2] = aw * bz + ax * by - ay * bx + az * bw;
  out[at + 3] = aw * bw - ax * bx - ay * by - az * bz;
}

function copy4(from: Float32Array, fromAt: number, to: Float32Array, toAt: number): void {
  to[toAt] = from[fromAt] ?? 0;
  to[toAt + 1] = from[fromAt + 1] ?? 0;
  to[toAt + 2] = from[fromAt + 2] ?? 0;
  to[toAt + 3] = from[fromAt + 3] ?? 1;
}
