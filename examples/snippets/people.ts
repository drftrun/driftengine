/**
 * What is done to a person between their movement and the picture, a piece at a time.
 *
 * A snippet, typechecked with the examples and quoted by the manual's chapter on people in a world.
 */
import {
  Aiming,
  BodyTouch,
  ArmReach,
  AwakeFace,
  FaceMaker,
  FigureWatch,
  headHangs,
  HangingChain,
  Jolt,
  JointFollowers,
  JointLimits,
  OntoMark,
  PersonRetarget,
  PoseLayer,
  PoseRarity,
  Skeleton,
  Speaking,
  bakeSolid,
  carryCollars,
  StrideTurn,
  barOf,
  gripOn,
  fitClip,
  fleshOf,
  helperJoints,
  lipsOf,
  personBars,
  pinchOn,
  personHands,
  personLimits,
  lidsOnEyes,
  restsOf,
  retargetPersonClip,
  speechShapes,
  speechTrack,
  watchClip,
  skinInSight,
  withoutHidden,
} from '@driftengine/animation';
import type {
  FaceMarks,
  MadeFace,
  Outline,
  PersonBody,
  PersonJoints,
  Pinch,
  Pose,
  RetargetPerson,
  SpeechTrack,
} from '@driftengine/animation';
import { addMorphTarget } from '@driftengine/core';
import type { AnimationClip, MeshData } from '@driftengine/drft';

declare const skeleton: Skeleton;
declare const rest: Pose;
declare const person: PersonJoints;
declare const outline: Outline;
declare const model: Float32Array;

// #region watch
/** In a test that plays the game, on what was drawn: every one of them is a sentence with the joint and the second. */
const watch = new FigureWatch(skeleton.joints, person, rest, { ground: () => 0 });
export function seen(shown: Pose, dt: number, stands: boolean, isCut: boolean): void {
  watch.see(shown, model, dt, { stands, isCut });
}
export const wrong = (): readonly string[] => watch.found().map(({ says }) => says);

/** Or a clip by itself, as it is brought in. */
export const wrongIn = (clip: AnimationClip): readonly string[] =>
  watchClip(clip, watch, rest).map(({ says }) => says);
// #endregion

declare const clips: readonly AnimationClip[];

// #region rare
/** Made once, of every clip the game has. */
const rarity = new PoseRarity(skeleton.joints, person, rest, clips);
/** Of what was drawn: a picture in which an arm is where next to none of them has one, to be looked at. */
export function strange(shown: Pose, second: number): string | null {
  const { leftArm, rightArm } = rarity.of(shown);
  const arm = leftArm.inAHundred < rightArm.inAHundred ? leftArm : rightArm;
  if (arm.inAHundred >= 0.5) return null;
  return `an arm at ${second.toFixed(2)} s, ${arm.far.toFixed(0)} degrees from any`;
}
/** And where a clip is rarest that was made or brought in, the rarest part of it first. */
export const rarestIn = (clip: AnimationClip): readonly string[] =>
  rarity.rarestIn(clip).map(({ says }) => says);
// #endregion

// #region reach
const right = new ArmReach(skeleton, person, 'right', rest);
/** A cup, and how the hand is to be turned round it. What is missing is told: a hand that is not there holds nothing. */
export function takes(
  pose: Pose,
  cup: ArrayLike<number>,
  turn: ArrayLike<number>,
  dt: number,
): boolean {
  return right.reach(pose, cup, dt, { turn }) < 0.01;
}
// #endregion

// #region grip
const hands = personHands(skeleton.joints, rest, person);
/** Found once, for a handle two and a half centimetres thick that lies across the palm. */
const grip = gripOn(
  skeleton.joints,
  rest,
  {
    hand: hands.right.tip,
    palm: hands.right.palm ?? [1, 0, 0],
    fingers: hands.right.fingers ?? [],
  },
  barOf([0.03, -0.085, -0.1], [0.03, -0.085, 0.1], 0.0125),
);
export const holds = (pose: Pose, share: number): void => grip.apply(pose, share);
// #endregion

// #region layers
/** From the waist up: a throw over whatever the legs do. */
const upper = new PoseLayer(skeleton.joints, 'spine');
const stride = new StrideTurn(skeleton.joints, person);
export function mixes(pose: Pose, thrown: Pose, share: number, goes: number, dt: number): number {
  /* `goes` is which way they walk less which way they face. Backwards the clip runs the other way about. */
  stride.step(pose, goes, dt);
  upper.over(pose, thrown, share);
  return stride.pace;
}
// #endregion

// #region aim
const aiming = new Aiming(skeleton.joints, person, rest, { blade: 20 });
const left = new ArmReach(skeleton, person, 'left', rest);
/** Where each hand is on what they hold, told from between the shoulders with +z along the line. */
const [STOCK, GUARD] = [
  [-0.1, -0.06, 0.24, 0, 0, 0, 1],
  [0.02, -0.05, 0.46, 0, 0, 0, 1],
];
const place = new Float64Array(7);
export function aims(
  pose: Pose,
  along: ArrayLike<number>,
  up: number,
  hasFired: boolean,
  dt: number,
): void {
  if (hasFired) aiming.kick({ up: 6, back: 0.04 });
  aiming.step(pose, model, dt, { along, up });
  right.reach(pose, aiming.held(STOCK, place), dt, { weight: up, trunk: 0 });
  left.reach(pose, aiming.held(GUARD, place), dt, { weight: up, trunk: 0 });
}
// #endregion

// #region mark
const fist = new OntoMark({ arm: right });
/** As the blow begins: where the hand is when it lands, which the clip says at that moment of it. */
export const strikes = (lands: ArrayLike<number>): void => fist.begin(lands);
export const goesOut = (
  pose: Pose,
  face: ArrayLike<number>,
  toLanding: number,
  dt: number,
): number => fist.step(pose, face, toLanding, dt);
// #endregion

// #region takesUp
/** `share` goes from 0 to 1 on the way down and back to 0 with the thing in their hand. */
export function takesUp(person: PersonBody, thing: ArrayLike<number>, share: number): void {
  if (share > 0)
    person.reach('right', thing, {
      weight: share,
      palm: [0, -1, 0],
      fingers: [0, 0, 1],
      thick: 0.02,
    });
}
// #endregion

// #region tail
const tail = new HangingChain(skeleton.joints, {
  joints: ['tail1', 'tail2', 'tail3', 'tail4'],
  bars: personBars(skeleton.joints, person, rest, outline),
});
export const swings = (pose: Pose, wind: ArrayLike<number>, dt: number): void =>
  tail.step(pose, model, dt, { wind });
// #endregion

// #region jolt
const jolt = new Jolt(skeleton.joints, person);
/** Where it lands in the world, and which way it goes: 1 long is the heaviest an ordinary person stands up to. */
export const struck = (at: ArrayLike<number>, by: ArrayLike<number>): void => jolt.hit(at, by);
export function shaken(pose: Pose, dt: number): void {
  jolt.step(dt);
  jolt.apply(pose, model);
}
// #endregion

// #region hidden
/** Once, as somebody is dressed: their skin without what nobody will ever see of it. */
export function dressed(body: MeshData, clothes: readonly MeshData[], lifted: readonly Pose[]) {
  const poses = [...headHangs(skeleton.joints, person, rest), ...lifted];
  return withoutHidden(body, skinInSight(body, clothes, skeleton, poses));
}
// #endregion

// #region helpers
/** Once, as a model is loaded. Its clips, its limits and its joints' numbers are as they were. */
export function helped(inverseBind: Float32Array, meshes: readonly MeshData[]) {
  const {
    joints,
    inverseBind: bind,
    rest: bound,
    follows,
    meshes: skins,
  } = helperJoints({ joints: skeleton.joints, inverseBind }, person, meshes);
  return {
    skeleton: new Skeleton(joints, bind),
    followers: new JointFollowers(joints, bound, follows),
    skins,
  };
}
// #endregion

// #region face
const face = new AwakeFace(3);
/** The shapes of the mesh, in its order. */
const SHAPES = ['blink', 'jaw', 'smile', 'press', 'glare', 'bare'] as const;
const weights = new Float32Array(SHAPES.length);
export function feels(runs: number, isHit: boolean, dt: number): Float32Array {
  if (isHit) face.hurts(0.8);
  face.step(dt, { effort: runs });
  face.into(SHAPES, weights);
  return weights; // for renderer.setMorphWeights
}
// #endregion

// #region speaks
/** What a tool wrote beside the recording: `{ "rate": 50, "mouth": "AAAAAAoFAAAA…" }`. */
export const lineOf = (file: string): SpeechTrack => speechTrack(JSON.parse(file));

/** The shapes the face had, and after them the two it was given to speak with. */
const speaks = new Speaking([...SHAPES, 'round', 'bite']);
const spoken = new Float32Array(SHAPES.length + 2);
/** `seconds` is how far into the sound whatever plays it is. A `line` of null is nobody speaking. */
export function says(line: SpeechTrack | null, seconds: number, dt: number): Float32Array {
  face.step(dt, { joy: 0.3 });
  face.into(SHAPES, spoken);
  speaks.step(dt, line, seconds);
  speaks.over(spoken);
  return spoken; // for renderer.setMorphWeights
}
// #endregion

// #region mouth
/** An O and an F for a head that has neither, out of a jaw that opens, a smile and lips that are pressed. */
export function givenAMouth(head: MeshData): MeshData {
  const lips = lipsOf(head, { jaw: 'jaw', smile: 'smile', press: 'press' });
  const { round, bite } = speechShapes(head, lips);
  return addMorphTarget(addMorphTarget(head, round, undefined, 'round'), bite, undefined, 'bite');
}
// #endregion

// #region retarget
/** One of theirs as one of ours, with its hands out of the coat ours wears, and what is still wrong with it. */
export function broughtIn(
  clip: AnimationClip,
  theirs: RetargetPerson,
  clothes: readonly MeshData[],
) {
  const ours = { joints: skeleton.joints, rest, person };
  const own = retargetPersonClip(clip, new PersonRetarget(theirs, ours));
  const limits = new JointLimits(
    skeleton.joints,
    rest,
    personLimits(skeleton.joints, rest, person),
  );
  const touch = new BodyTouch(skeleton, bakeSolid(clothes), hands, { limits });
  /* What lies on what is read off it once; look it over, and keep it with the clip. */
  const rests = restsOf(own, touch, { person, rest });
  const { clip: fitted, gave } = fitClip({ ...own, rests }, touch, { person, rest, limits });
  const wrong = watchClip(fitted, watch, rest).map(({ says }) => says);
  return { clip: fitted, gave, wrong };
}
/** And once more with left for right. */
export const mirrored = (clip: AnimationClip, theirs: RetargetPerson): AnimationClip =>
  retargetPersonClip(
    clip,
    new PersonRetarget(theirs, { joints: skeleton.joints, rest, person }, { isMirrored: true }),
  );
// #endregion

// #region lands
/** One that goes over into others, whose left hand is on something from one second to another, with its shoulders in it. */
export function landed(own: AnimationClip, touch: BodyTouch, from: number, to: number) {
  const { clip, held } = fitClip(carryCollars(own, skeleton.joints, { person, rest }), touch, {
    person,
    rest,
    original: own,
    keeps: [{ joint: person.left.hand, from, to }],
    ends: 0.12,
  });
  const [hand] = held;
  /* A centimetre of an arm in a coat is cloth. More is for somebody to look at, at `hand.when`. */
  return { clip, isRight: hand !== undefined && hand.off < 0.001 && hand.inside < 0.01 };
}
// #endregion

declare const card: Readonly<Record<'left' | 'right', Pinch>>;
// #region reads
/** A letter in their right hand, turned to their own eyes, with the other hand at its corner. */
export function reads(
  person: PersonBody,
  at: ArrayLike<number>,
  weight: number,
  out: Float32Array,
) {
  person.holds('right', card.right, {
    reads: 'eyes',
    at,
    weight,
    other: { pinch: card.left, x: -0.1, y: 0 },
  });
  /* After `show`: where the letter is, to draw it there. */
  person.thing('right', out);
}
// #endregion
/** How each hand has it, found once as a game loads. */
export const cardOf = (meshes: readonly MeshData[]): Record<'left' | 'right', Pinch> => {
  const pinch = (side: 'left' | 'right'): Pinch => {
    const { tip, palm = [0, -1, 0], fingers = [] } = hands[side];
    const hand = { hand: tip, palm, fingers };
    return pinchOn(skeleton.joints, rest, hand, {
      thick: 0.0007,
      flesh: fleshOf(meshes, skeleton.joints, rest, hand),
    });
  };
  return { left: pinch('left'), right: pinch('right') };
};

declare const marks: FaceMarks;
declare const teeth: Float32Array;

// #region faces
/** The one head of the game, once, as it loads: what is where on it, and which of its shapes do what. */
export function crowd(skin: MeshData, count: number): MadeFace[] {
  const head = lidsOnEyes({
    skin,
    marks, // corners of the eyes and the mouth, nose, chin, jaw, cheekbones, brows, ears, crown
    eyes: [
      { middle: [0.0315, 0, 0.0655], radius: 0.012 }, // as large as an eye really is, in metres
      { middle: [-0.0315, 0, 0.0655], radius: 0.012 },
    ],
    teeth,
    blink: 'blink',
    jaw: 'jawOpen',
    moods: ['frown', 'smile'],
  });
  const maker = new FaceMaker(head);
  /** People who are as unlike each other as can be found. A seed is all there is to keep of one. */
  return maker.cast(count).map((seed) => maker.from(seed));
}
// #endregion
