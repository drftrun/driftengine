/**
 * What a rig and its clips are, as data.
 *
 * **Here for the reason `MeshData` is here**, and stated in that file's header: these are the
 * boundary objects between the container and everything that uses one. `SKIN` and `ANIM` are
 * chunks, so what they carry belongs to the format package — which also means the two packages
 * that meet over a rig, `@driftengine/assets` producing one and `@driftengine/animation` consuming
 * one, do so without either depending on the other. Both already depend on this.
 *
 * Nothing here has behaviour. `Skeleton`, `Pose` and `sampleClip` live in the animation package,
 * which re-exports these types so a consumer imports from one place.
 */

/** One joint: where it hangs and what it is called. */
export interface Joint {
  /**
   * Index of this joint's parent, or -1 for a root. **Always less than this joint's own index.**
   *
   * Parents-first is a requirement rather than a convention: a palette is resolved in index order
   * and reads each joint's parent as it goes, so a nearly-sorted rig is wrong in one limb — which
   * reads as a bad animation rather than as a data error. The importer sorts, because it is also
   * the layer that can remap every index naming a joint; `Skeleton` refuses an unsorted one.
   */
  readonly parent: number;
  /** The name the source rig gave it, which is what retargeting matches on. */
  readonly name: string;
}

/**
 * A joint that no clip turns: it is so much of the way another has turned, worked out after everything else. A shoulder's pad that goes
 * half as far as its arm, and a forearm that takes a third of the palm's turn, so that no one ring of skin is wrung for all of it.
 *
 * Half a turn and not the half of two shapes, which is what a vertex weighted between two joints is, and why that one shrinks.
 */
export interface JointFollow {
  readonly joint: number;
  /** Whose turn it goes along with. */
  readonly of: number;
  /** What that turn is told in, a joint above it: the one it hangs from where absent. */
  readonly in?: number;
  /** How much of it: a half where absent. Less than nought goes the other way. */
  readonly share?: number;
  /** All of it where absent, or only what goes round `axis`, or only what does not. */
  readonly turn?: 'all' | 'twist' | 'swing';
  /** What a twist goes round, in the frame of `of` as it is at rest. Needed where `turn` is one of the two. */
  readonly axis?: JointDirection;
}

/** Which of a joint's three transforms a track drives. */
export type TrackPath = 'translation' | 'rotation' | 'scale';

/** One joint's keys for one of its three transforms. */
export interface JointTrack {
  readonly joint: number;
  readonly path: TrackPath;
  /** Ascending, in seconds. One entry per key. */
  readonly times: Float32Array;
  /** Three floats a key for translation and scale, four for rotation. */
  readonly values: Float32Array;
}

export interface AnimationClip {
  readonly name: string;
  readonly durationSec: number;
  readonly tracks: readonly JointTrack[];
  /** What of a body rests on it in this clip, and when. */
  readonly rests?: readonly ClipRest[];
}

/**
 * A hand, or a foot, that lies on somebody for part of a clip: arms that are crossed, a hand on a hip, a chin on a fist. It is said, because
 * how near a hand is does not tell whether it is on something or on its way past.
 */
export interface ClipRest {
  /** The joint of the hand that rests. */
  readonly joint: number;
  /** The joints whose part of the body it may lie on. */
  readonly on: readonly number[];
  /** From when to when it is wholly there, in seconds. It comes and goes over a quarter of a second at either end. */
  readonly from: number;
  readonly to: number;
  /** Which way its fingers point, in the model as the first of `on` is at rest. The way they are animated where absent. */
  readonly fingers?: JointDirection;
}

/** A body as a grid, kept in cubes of eight cells a side and only where they are near something. */
export interface BodySolid {
  /** How large a cell is, in the mesh's own metres, where the first one begins, and how many cubes there are each way. */
  readonly cell: number;
  readonly low: readonly [number, number, number];
  readonly cubes: readonly [number, number, number];
  /** Where each cube is among those that are kept, or −1. */
  readonly at: Int32Array;
  /** How far each cell's middle is from the outside, less than 0 within, in hundredths of a millimetre. */
  readonly far: Int16Array;
  /** Which part each goes with, as a place in `joints`. 255 where it is near nothing. */
  readonly part: Uint8Array;
  readonly joints: readonly number[];
  /** Places on its outside, six numbers each: where, and which way it faces. And which part each is. */
  readonly skin: Float32Array;
  readonly skinPart: Uint8Array;
}

/** A direction in a joint's own frame as it is at rest, of any length but nought. */
export type JointDirection = readonly [x: number, y: number, z: number];

/** A joint that turns about one line, as a knee does: how far each way, in degrees from how it is at rest. */
export interface HingeLimit {
  readonly joint: number;
  readonly kind: 'hinge';
  /** The line it turns about. Its thumb's way, `to` is counted the way the fingers of a right hand curl. */
  readonly axis: JointDirection;
  readonly from: number;
  readonly to: number;
  /** How far it gives off that line, whichever way: a recorded knee is never a machine's. Nought where absent. */
  readonly play?: number;
}

/**
 * How far a ball twists where that depends on which way its bone points: an arm behind a back is not turned over as one in front of it is.
 *
 * A square grid over the swing. Both of its sides go from -1 to 1, which is the sine of half of how far the bone has swung: a row a step
 * from `away` to `toward`, and in each a column a step from `other` to `aside`. What lies between four of them is between what they say.
 */
export interface TwistGrid {
  /** How many a side, two at least. */
  readonly side: number;
  /** `side * side` of each, in degrees, a row after a row. */
  readonly from: readonly number[];
  readonly to: readonly number[];
}

/** A joint that swings every way and twists, as a shoulder does: how far, in degrees. */
export interface BallLimit {
  readonly joint: number;
  readonly kind: 'ball';
  /** Which way its bone goes at rest: what it twists about. */
  readonly axis: JointDirection;
  /** The middle of where that bone may point, where rest is not it: an arm at rest hangs near the end of its room. */
  readonly about?: JointDirection;
  /** The way the first of `swing` is counted. What of it lies along the bone is left out. */
  readonly toward: JointDirection;
  /** How far the bone goes from the middle: `toward`, away from it, to `middle x toward`, and away from that. */
  readonly swing: readonly [toward: number, away: number, aside: number, other: number];
  /** How far it twists about itself, from rest, as `HingeLimit` counts. */
  readonly twist: readonly [from: number, to: number];
  /** And where that is not the same wherever it points. Then this is asked and `twist` is not. */
  readonly twists?: TwistGrid;
  /**
   * It folds, as an elbow does: `toward` and `away` are how far about one line, `aside` and `other` how far the bone is out of the plane it folds in, and the twist is what it is turned over by once it is folded. Each by itself and **the same however far it is folded**, where the room of a ball is an ellipse: that
   * is as wide as it says for a straight arm, and next to nothing for one that is folded up, where a guard is held.
   */
  readonly folds?: true;
}

/**
 * How far one joint goes. A joint with none is free.
 *
 * Told in the joint's own frame at rest and not in the model's, so it holds however the body above it is turned, and goes with
 * a skeleton that is carried from one file to another.
 */
export type JointLimit = HingeLimit | BallLimit;

/**
 * A skin: the joints, their inverse bind matrices, and nothing about how it is played.
 *
 * `inverseBind` is sixteen floats a joint, column-major, in the same order as `joints`. An entry
 * takes a vertex from model space into that joint's bind-pose space, which is what makes a palette
 * identity at the bind pose whatever the bind pose is.
 */
export interface DrftSkin {
  readonly joints: readonly Joint[];
  readonly inverseBind: Float32Array;
  /** How far its joints go. Data, and nothing is kept to it until somebody asks: see `JointLimits` of `@driftengine/animation`. */
  readonly limits?: readonly JointLimit[];
  /** Its joints that go along with others. Done by whoever poses it, as `JointFollowers` of `@driftengine/animation`. */
  readonly follows?: readonly JointFollow[];
  /** What it is as something solid, dressed as it is: what hands are kept out of and laid on. */
  readonly solid?: BodySolid;
}
