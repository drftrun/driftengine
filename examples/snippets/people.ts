/**
 * What is done to a person between their movement and the picture, a piece at a time.
 *
 * A snippet, typechecked with the examples and quoted by the manual's chapter on people in a world.
 */
import {
  Aiming,
  BodyTouch,
  CarryGoal,
  EvenAhead,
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
  checkShown,
  refuseClips,
  solveTwoBone,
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
  Settling,
  overBy,
  kneePole,
  checkShownMoves,
  LIMBS,
  PersonBody,
} from '@driftengine/animation';
import type {
  FaceMarks,
  GroundAt,
  MadeFace,
  Outline,
  PersonJoints,
  Pinch,
  Pose,
  RetargetPerson,
  SpeechTrack,
  ShownPlay,
  WallAt,
  ReachLacks,
  ShownBody,
} from '@driftengine/animation';
import { addMorphTarget } from '@driftengine/core';
import type { AnimationClip, MeshData } from '@driftengine/drft';
import { createEdgeFound, createRayHit, edgeBefore } from '@driftengine/physics';
import type { EdgeFound, PhysicsWorld } from '@driftengine/physics';

declare const skeleton: Skeleton;
declare const rest: Pose;
declare const person: PersonJoints;
declare const outline: Outline;
declare const model: Float32Array;
declare const arm: { readonly upper: number; readonly fore: number; readonly hand: number };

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

// #region shown
/** A climb as the game plays it: the rules in steps, a picture between two of them, at four rates of pictures, two of them uneven. A build stops on what is past. */
export const climbIsShown = (begins: () => ShownPlay): void =>
  refuseClips(checkShown('climb', skeleton.joints, begins, { seconds: 1.4, degrees: 20 }));
// #endregion

// #region goal
const hold = new CarryGoal();
/** A hand on whatever the game says, which may be another thing in the next picture. */
export function holdsOn(
  pose: Pose,
  place: ArrayLike<number>,
  turn: ArrayLike<number>,
  shoulder: ArrayLike<number>,
  elbow: ArrayLike<number>,
  dt: number,
): void {
  hold.see(place, dt, { turn, root: shoulder, pole: elbow });
  solveTwoBone(skeleton, pose, arm.upper, arm.fore, arm.hand, hold.at, hold.pole, {
    tipTurn: hold.turn,
  });
}
// #endregion

// #region ahead
const evens = new EvenAhead(skeleton, person);
/** A step up onto a ledge that is worked out when it begins: `climbs` writes the pose of any second of it. */
export function stepsUp(climbs: (second: number, out: Pose) => void): void {
  evens.begin(1.1, climbs, [
    { foot: 'right', from: 0, to: 0.55 },
    { foot: 'left', from: 0.45, to: 1.1 },
  ]);
}
export function showsStep(
  climbs: (second: number, out: Pose) => void,
  second: number,
  pose: Pose,
): void {
  climbs(second, pose);
  evens.apply(pose, second);
}
// #endregion

// #region ledge
const edge = createEdgeFound();
/** Whether there is an edge before them to get up on to: one that is found is where `OnEdge` has it, and `climbs` says whether they have the room. */
export const climbsHere = (
  world: PhysicsWorld,
  feet: ArrayLike<number>,
  toward: ArrayLike<number>,
  own: number,
): EdgeFound | null =>
  edgeBefore(world, { from: feet, toward, filter: { ignore: own } }, edge) && edge.climbs
    ? edge
    : null;
// #endregion

// #region kneels
/** So long they stand before they go down, and so long that takes, in seconds. */
const [ARRIVES, DOWN] = [0.3, 0.6];
/** `at` is how long it is since they stopped walking. What they are to do, and how much of it is one that says where its feet are. */
export function goesDown(
  person: PersonBody,
  at: number,
  was: string,
): { readonly name: string; readonly ownPlaces: number } {
  const name = at < ARRIVES ? 'stand' : 'kneel';
  if (name !== was) person.begins({ seconds: name === 'kneel' ? DOWN : 0.2 });
  return { name, ownPlaces: Math.min(1, Math.max(0, (at - ARRIVES) / DOWN)) };
}
// #endregion

// #region settles
/** A lamp that is held up toward whatever is looked at, by something of the game's own. */
const lamp = new Settling(3);
export function holdsUp(wants: ArrayLike<number>, isCut: boolean, dt: number): Float64Array {
  if (isCut) lamp.put(wants);
  /* Within a hundredth of it after 6.6 divided by that: half a second. */
  else lamp.comes(wants, 13, dt);
  return lamp.is;
}
/** How far a hand is to be moved for a table, by how deep it is in it: from a centimetre before it touches. */
export const outOf = (deep: number): number => overBy(deep, 0.01);
// #endregion

// #region lacks
const lacks: ReachLacks = { tooFar: 0, tooNear: 0 };
/** A foot of something with legs of its own on its place, with its knee where it had it. Says what it cannot have. */
export function steps(
  pose: Pose,
  leg: { readonly thigh: number; readonly shin: number; readonly foot: number },
  fold: ArrayLike<number>,
  place: ArrayLike<number>,
  limits: JointLimits,
): string | null {
  skeleton.applyPose(pose);
  kneePole(skeleton, leg.thigh, leg.shin, leg.foot, fold, pole);
  solveTwoBone(skeleton, pose, leg.thigh, leg.shin, leg.foot, place, pole, { limits, lacks });
  if (lacks.tooNear > 0.01) return `${(lacks.tooNear * 100).toFixed(0)} cm too near to fold to`;
  return lacks.tooFar > 0.01 ? `${(lacks.tooFar * 100).toFixed(0)} cm too far` : null;
}
const pole = new Float64Array(3);
// #endregion

// #region still
/** Somebody who comes to a stand and holds still from two and a half seconds on: nothing of them may twitch. */
export const holdsStill = (begins: () => ShownPlay): void =>
  refuseClips(checkShown('waits', skeleton.joints, begins, { seconds: 8, still: { from: 2.5 } }));
// #endregion

// #region orders
/** The moves of a game one after another on one body, and by itself once more the other way round. */
export const inAnyOrder = (somebody: () => ShownBody): void =>
  refuseClips(
    checkShownMoves(
      [
        { name: 'walk', seconds: 1.3 },
        { name: 'kneel', seconds: 1.2 },
        { name: 'run', seconds: 1.2 },
      ],
      skeleton.joints,
      somebody,
    ),
  );
// #endregion

// #region reaches
/** Beside what is drawn, by how much a hand cannot be where it was sent. */
export function seenReaching(watch: FigureWatch, person: PersonBody, dt: number): void {
  watch.see(person.shown, model, dt, {
    stands: true,
    reaches: [{ name: 'the hand on the door', lacks: person.lacksOf('right') }],
  });
}
// #endregion

// #region nothing
/** Everything of them goes just as it is told. Take a limb out of it as it goes over. */
const EVERY = LIMBS.leftArm | LIMBS.rightArm | LIMBS.leftLeg | LIMBS.rightLeg | LIMBS.head;
export const asItWas = new PersonBody(skeleton, { person, rest, limits: null, leaps: 0 });
export function first(finished: Pose, dt: number): void {
  asItWas.pose.translation.set(finished.translation);
  asItWas.pose.rotation.set(finished.rotation);
  asItWas.pose.scale.set(finished.scale);
  asItWas.show(model, dt, { stands: false, breathes: 0, firm: EVERY });
}
// #endregion

// #region wall
const hit = createRayHit();
/** What stands in the way of a foot: a ray into the world the game has already. */
export const wallIn =
  (world: PhysicsWorld, solid: number): WallAt =>
  (x, y, z, dx, dz, far, looks) => {
    if (!world.raycast(x, y, z, dx, 0, dz, far, hit, { mask: solid })) return Infinity;
    looks[0] = hit.nx;
    looks[1] = hit.nz;
    return far * hit.fraction;
  };
/** And told with the ground, as they are shown. */
export function onTheirWay(
  person: PersonBody,
  model: Float32Array,
  dt: number,
  wall: WallAt,
  ground: GroundAt,
): void {
  person.show(model, dt, { stands: true, ground, wall });
}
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
