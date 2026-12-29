/**
 * A person from a script: `PersonBody` and what it is made of, the other half of `drift/animation`.
 *
 * **What is so of somebody for one picture is said in calls of its own before `personShow`, and is good for that one alone**: where a hand goes, what they look at, which arm does as it is told. A script has no record it could hand over, and one call of twenty
 * numbers is one nobody reads. That it ends with the picture is on purpose. A thing that stayed until it was taken back would leave an arm stiff for the rest of a game whose script returned early once.
 *
 * What TypeScript lets somebody leave out is asked for here where leaving it out makes a wrong picture and no error:
 *
 * - **the ground**, for `personShow` and `figureWatch`: without it feet stay as high as the floor they were recorded on, and on stairs they are in the stone. `flatGround` is for a floor;
 * - **the skin**, for `person`: without it nothing keeps a knee or a back out of the ground, and nothing says so;
 * - **the seed**: two people without one breathe and shift their weight together;
 * - **the limits**, for `layOnGround`, `figureWatch` and `fit`: without them an ankle is turned past where it goes to have its sole flat, and a watch never says that a joint is past;
 * - **which way the fingers point**, for `personPalm`: up, which is what is meant where nothing is said, is no way at all for a hand that lies on something from above;
 * - **how thick a thing and a fingertip are**, for `pinch`: with the wrong ones fingers are in a key or hover over it.
 *
 * What it gives up: how a hand is turned as four numbers, how much the trunk helps it, a thing's angle in the pinch, and hands that are kept out of a coat. Those a host says in TypeScript, on the same person. What would make it wrong is scripts that write
 * those four numbers themselves.
 */
import {
  type AnimationClip,
  type Edge,
  type FigureFound,
  type FigureWatch,
  type GroundAt,
  type HowToHold,
  type JointLimits,
  type OnEdge,
  type PersonBody,
  type PersonJoints,
  type Pinch,
  type Pose,
  type Reaches,
  type Skeleton,
  type SteadyFeet,
  type UnevenGround,
  watchClip,
} from '@driftengine/animation';
import type { BodyTouch } from '@driftengine/animation';
import { type PhysicsWorld, type SceneNode, createRayHit } from '@driftengine/core';
import type { Terrain } from '@driftengine/terrain';
import type { CapabilityDefinition, OpaqueType } from 'driftscript';

import { ANIMATION_MODULE, AT, type Param, STANDS, define, standsAt } from './animationDefine.ts';
import type { PeopleMakers, PersonSkin } from './peopleMakers.ts';
import { type Variant, hostEnum } from './variants.ts';

/** Named alternatives and not strings: a hand that is spelled wrong is refused where it is written, and not in the picture it is reached with. */
const LIMB = hostEnum(
  ANIMATION_MODULE,
  'Limb',
  ['LeftHand', 'RightHand', 'LeftFoot', 'RightFoot'],
  'What of somebody is sent somewhere.',
);
const LIMB_NAMES: readonly Reaches[] = ['left', 'right', 'leftFoot', 'rightFoot'];
const SIDE = hostEnum(
  ANIMATION_MODULE,
  'Side',
  ['Left', 'Right'],
  'Their left or their right, of a hand, a foot or a leg.',
);
const SIDE_NAMES = ['left', 'right'] as const;
type SideName = (typeof SIDE_NAMES)[number];

const type = (name: string, doc: string): OpaqueType => ({ module: ANIMATION_MODULE, name, doc });

export const PERSON_TYPES: readonly OpaqueType[] = [
  type(
    'PersonBody',
    'A person, whole: the pose they are animated by, and everything between that and the picture.',
  ),
  type('PersonParts', 'Which joint of a skeleton is which part of a person, from the host.'),
  type('PersonSkin', 'What somebody is drawn with, as it is bound to their skeleton.'),
  type('GroundAt', 'How high the ground is, wherever it is asked.'),
  type('UnevenGround', 'Both feet of one body, on whatever is under them.'),
  type('OnEdge', 'Somebody at an edge: hanging from it, going along it and getting up on to it.'),
  type('Pinch', 'How one hand holds a thin thing: a card, a key, a sheet of paper.'),
  type('FigureWatch', 'Somebody watched as they are drawn, for what nobody does.'),
  type('BodyTouch', 'What keeps the hands of a body out of it, from the host.'),
  LIMB.type,
  SIDE.type,
];

const PERSON: Param = { name: 'person', type: 'PersonBody' };
const POSE: Param = { name: 'pose', type: 'Pose' };
const HAND: Param = { name: 'hand', type: 'Side' };
const PINCH: Param = { name: 'pinch', type: 'Pinch' };
const EDGE: Param = { name: 'edge', type: 'OnEdge' };
const WATCH: Param = { name: 'watch', type: 'FigureWatch' };
const LIMITS: Param = { name: 'limits', type: 'Limits' };
const GROUND: Param = { name: 'ground', type: 'GroundAt' };
const num = (name: string): Param => ({ name, type: 'f32' });
const at = (of: string): Param[] => [num(`${of}X`), num(`${of}Y`), num(`${of}Z`)];
const PLACE: readonly Param[] = [num('x'), num('y'), num('z')];
/** What everything about a person is made from. */
const FROM: readonly Param[] = [
  { name: 'skeleton', type: 'Skeleton' },
  { name: 'parts', type: 'PersonParts' },
  { name: 'rest', type: 'Pose' },
];
/** What makes something: once, as a game loads. */
const makes = (name: string, params: readonly Param[], returns: string, doc: string) =>
  define(name, params, returns, ['pure'], false, doc, true);
/** What is done to somebody, or said of them for the next picture. */
const does = (name: string, params: readonly Param[], doc: string, returns = 'void') =>
  define(name, params, returns, ['animation.write'], false, doc);
/** What is asked of somebody. A pose goes through sines two machines need not agree on, so no step that is replayed may go by it. */
const asks = (name: string, params: readonly Param[], returns: string, doc: string) =>
  define(name, params, returns, ['pure'], false, doc);

export const PERSON_CAPABILITIES: readonly CapabilityDefinition[] = [
  makes(
    'person',
    [...FROM, { name: 'skin', type: 'PersonSkin' }, { name: 'seed', type: 'u32' }],
    'PersonBody',
    'Make somebody, once, and keep them. `rest` is the skeleton standing as it was built, `skin` keeps them out of the ground by what they wear, and `seed` is theirs alone, or two people breathe together. The host passes `people: peopleMakers` for it, or makes them itself.',
  ),
  asks(
    'personPose',
    [PERSON],
    'Pose',
    'The pose somebody is animated by: write all of it every frame, before `personShow`. A clip says nothing of some joints, so `copyPose` their rest into it before `sample`.',
  ),
  asks(
    'personShown',
    [PERSON],
    'Pose',
    'The pose somebody was drawn in last, after everything that is done to it: for `watchSee`, `record` or something of your own.',
  ),
  asks(
    'personBody',
    [PERSON],
    'Body',
    'The body in somebody, for `bodyFall`, `bodyLoosen`, `bodyRise`, `bodyState` and the rest. Draw them with `personShow` and not with `bodyShow`.',
  ),
  does(
    'personShow',
    [PERSON, ...STANDS, { name: 'stands', type: 'bool' }, GROUND],
    'Everything between the pose that was written and the picture, once a frame. `stands` is whether they are on their feet: not in the air, not sitting, not held. `ground` is how high it is about them, `flatGround` for a floor.',
  ),
  does(
    'personLooksAt',
    [PERSON, ...PLACE, num('minds')],
    'What somebody looks at in the next `personShow`, and in that one alone. `minds` is how much of them is on it: 0 is a glance, and 1 is reading it or looking where a hand is about to go.',
  ),
  does(
    'personNow',
    [
      PERSON,
      num('idles'),
      num('breathes'),
      num('worn'),
      num('loose'),
      { name: 'firm', type: 'u32' },
    ],
    'What is so of somebody in the next `personShow`, and in that one alone: 0, 1, 0, 0 and 0 where nothing is said. `idles` has them shift their weight and look about, `breathes` stir, `worn` pant, and `loose` let go of themselves, a little as they are hit and more in the air. `firm` adds up the limbs that do just as they are told: 1 the left arm, 2 the right arm, 4 the left leg, 8 the right leg, 16 the head.',
  ),
  does(
    'personWind',
    [PERSON, ...PLACE],
    'The wind on what hangs from somebody in the next `personShow`, in metres a second.',
  ),
  does(
    'personBegins',
    [PERSON, num('seconds')],
    'What is written into their pose from now on is another movement, and the one before goes on into it for so many seconds: 0.15 for most, 0.06 for somebody who is struck, 0.2 for somebody who falls.',
  ),
  does(
    'personPlaced',
    [PERSON],
    'Somebody was put somewhere else, or is seen for the first time in a while. Farther than anybody goes in a frame it is done by itself.',
  ),
  does(
    'personReach',
    [PERSON, { name: 'limb', type: 'Limb' }, ...PLACE, num('weight')],
    'Have the wrist or the ankle of somebody be at a place in the world, in the next `personShow` and in that one alone. Let `weight` come and go over a quarter of a second. For a palm on something it is `personPalm`.',
  ),
  does(
    'personPalm',
    [PERSON, HAND, ...PLACE, ...at('palm'), ...at('fingers'), num('thick'), num('weight')],
    'Lay a palm on something in the next `personShow`, and in that one alone. The place is the middle of the thing, `palm` which way the palm looks and `fingers` which way they point, all in the world. `thick` is how far it is from the middle of the thing to the palm, and the fingers close round it: 0 for a wall or a table.',
  ),
  does(
    'personFrees',
    [PERSON, HAND, { name: 'onThigh', type: 'bool' }, num('weight')],
    'An arm that is left over has nothing to do in the next `personShow`, and in that one alone: it hangs, or with `onThigh` its palm lies on their thigh where that is near level. Let `weight` come over a third of a second, and never for a hand that holds something.',
  ),
  does(
    'personHolds',
    [PERSON, HAND, PINCH, num('weight')],
    'Have a hand hold a thin thing in the next `personShow`, and in that one alone, where the movement has that hand.',
  ),
  does(
    'personReads',
    [PERSON, HAND, PINCH, ...PLACE, num('weight')],
    'Have somebody read a thin thing they hold at a place in the world, turned to their own eyes, in the next `personShow` and in that one alone. Elbow height and forty centimetres ahead is where people read.',
  ),
  does(
    'personReadsWithBoth',
    [
      PERSON,
      HAND,
      PINCH,
      ...PLACE,
      { name: 'other', type: 'Pinch' },
      num('right'),
      num('up'),
      num('weight'),
    ],
    'The same with their other hand on it as well, so far to the right and up on it from where the first one has it, as they see it.',
  ),
  does(
    'personShowsTo',
    [PERSON, HAND, PINCH, ...PLACE, ...at('to'), num('weight')],
    'Have somebody hold a thin thing up at a place for whoever is at another to read, from the side of the fingers, in the next `personShow` and in that one alone.',
  ),
  define(
    'personThing',
    [PERSON, HAND, { name: 'node', type: 'Node' }],
    'void',
    ['scene.write'],
    false,
    'Put a node where the thing in a hand is as they were drawn last: its middle where it is pinched, x to its right, y up and z out of its front. The node is one with nothing over it. It throws where that hand never held anything.',
  ),
  does(
    'personHit',
    [PERSON, ...PLACE, ...at('by')],
    'Strike somebody at a place in the world, by something that goes that way and is as heavy as that is long: 1 nearly fells anybody, 0.3 is a slap.',
  ),
  does(
    'personLand',
    [PERSON, num('speed')],
    'Somebody comes down on their feet, so fast, in metres a second.',
  ),
  asks(
    'personShortOf',
    [PERSON, HAND],
    'f32',
    'How far a hand that was sent somewhere is from there, in metres: 0 where it has it. Ask before something is taken that nobody reaches.',
  ),

  define(
    'flatGround',
    [num('height')],
    'GroundAt',
    ['pure'],
    true,
    'Ground that is as high everywhere. Take one and keep it.',
    true,
  ),
  define(
    'terrainGround',
    [{ name: 'terrain', type: 'Terrain' }],
    'GroundAt',
    ['physics.read'],
    true,
    'The ground of a terrain, and none where it ends. Take one and keep it.',
    true,
  ),
  define(
    'worldGround',
    [
      { name: 'world', type: 'PhysicsWorld' },
      { name: 'mask', type: 'i32' },
    ],
    'GroundAt',
    ['physics.read'],
    true,
    'The ground of a physics world: the first body under a place, of the layers in `mask`. Leave the layer of whoever stands there out, or they stand on themselves. Take one and keep it.',
    true,
  ),

  makes(
    'limitsOf',
    FROM,
    'Limits',
    'How far the joints of a person go, eased toward their ends. Take one and keep it.',
  ),
  makes(
    'uneven',
    FROM,
    'UnevenGround',
    'What lays the feet of one body on the ground, for a body that is no `PersonBody`: that has one. Take one and keep it.',
  ),
  does(
    'layOnGround',
    [
      { name: 'uneven', type: 'UnevenGround' },
      POSE,
      ...STANDS,
      { name: 'on', type: 'bool' },
      GROUND,
      LIMITS,
    ],
    'Lay a pose on the ground as it is, after everything else that is done to it: feet up or down to what is under them, soles on a slope, hips down for the lower foot. `on` is whether it is on its feet. Answers whether the pose changed.',
    'bool',
  ),
  does(
    'unevenPlaced',
    [{ name: 'uneven', type: 'UnevenGround' }],
    'The body was put somewhere else, and stands on what is there at once.',
  ),
  does(
    'feetMove',
    [{ name: 'feet', type: 'Feet' }, { name: 'side', type: 'Side' }, num('x'), num('z')],
    'Something of yours took a foot so far over the ground, and it is there from now on: a belt it stands on, ice, somebody who shoves it. Moved in the pose alone it is back in the next picture.',
  ),

  makes(
    'atEdge',
    [...FROM, LIMITS],
    'OnEdge',
    'What has somebody hang from an edge and get up on to it. Its skeleton is the one they are drawn with. Take one and keep it.',
  ),
  does(
    'edgeAt',
    [EDGE, ...PLACE, num('outX'), num('outZ')],
    'Say where the edge is, before the rest and whenever it is another one: a place on it, and which way is out of the wall toward who hangs there. It stays until it is said again.',
  ),
  does(
    'edgeHang',
    [EDGE, POSE, ...STANDS, num('weight'), { name: 'hasWall', type: 'bool' }],
    'Have them hang from the edge, hand over hand as the body is moved along it, and leave the skeleton as they are drawn. `pose` is what the rest of them does. `weight` comes over a tenth of a second, and `hasWall` is whether there is a wall for their feet.',
  ),
  does(
    'edgeBegin',
    [EDGE, ...AT],
    'They begin to get up, from how the skeleton was drawn last. Once, before the first `edgeClimb`.',
  ),
  does(
    'edgeClimb',
    [EDGE, POSE, ...AT, num('done')],
    'Have them get up on to the edge, so much of it done, 0 to 1, and leave the skeleton as they are drawn. Take the body from under the edge to upon it meanwhile, however your game does.',
  ),
  does('edgeForget', [EDGE], 'They take hold anew the next time they hang.'),
  does('edgeLead', [EDGE, { name: 'side', type: 'Side' }], 'Which leg goes up first.'),
  asks(
    'edgeHangs',
    [EDGE],
    'f32',
    'How far under the edge the feet of somebody who hangs there are, in metres: put the body there.',
  ),
  asks('edgeClear', [EDGE], 'f32', 'How far from the wall somebody is who hangs there, in metres.'),
  asks(
    'edgeStands',
    [EDGE],
    'f32',
    'How far in over the edge somebody stands once they are up, in metres.',
  ),

  makes(
    'pinch',
    [...FROM, { name: 'side', type: 'Side' }, num('thick'), num('flesh')],
    'Pinch',
    'Find how a hand holds a thing so thick, in metres: 0.0007 is a card. `flesh` is how much there is from the last bone of a finger to its pad, 0.008 for most. Some hundredths of a second, as a game loads.',
  ),
  makes(
    'fit',
    [
      { name: 'clip', type: 'Clip' },
      { name: 'touch', type: 'BodyTouch' },
      FROM[1] as Param,
      FROM[2] as Param,
      LIMITS,
    ],
    'Clip',
    'Put a movement on a body it was not made on, so that no arm is in a hip and no joint of one past where it goes. Arms alone give for it. The clip itself where nothing was wrong. A second of it takes about a second, so it is done once, as a game loads.',
  ),

  makes(
    'fitKeeping',
    [
      { name: 'clip', type: 'Clip' },
      { name: 'touch', type: 'BodyTouch' },
      FROM[1] as Param,
      FROM[2] as Param,
      LIMITS,
      { name: 'joint', type: 'u32' },
      num('from'),
      num('to'),
      num('ends'),
    ],
    'Clip',
    'As `fit`, and one joint stays exactly where the movement has it from one second to another: a hand that lands on something, by its wrist. With `ends` above 0 the first and the last picture stay as they were, and what is given comes and goes over so many seconds, for a movement that goes over into another. 0.12 is about right for that.',
  ),
  makes(
    'carryCollars',
    [{ name: 'clip', type: 'Clip' }, ...FROM, num('share')],
    'Clip',
    'Have an arm that is lifted take its collar bone along, as anybody’s does: about a third of the way, `share` 0.33. A movement brought over from a body without collar bones never has it, and every sleeve shows it. Before `fit`.',
  ),

  makes(
    'figureWatch',
    [...FROM, GROUND, LIMITS],
    'FigureWatch',
    'What watches somebody as they are drawn: a hand that is somewhere else in the next picture, a foot that slides, a joint past where it goes. For a test, or while a game is made.',
  ),
  does(
    'watchTold',
    [WATCH, { name: 'told', type: 'Pose' }],
    'The pose they were given before anything was done to it, for the next `watchSee` alone: a sudden turn that is in there is the movement’s own. Not the pose that is drawn, or no turn is ever sudden.',
  ),
  does(
    'watchSee',
    [WATCH, POSE, ...STANDS, { name: 'stands', type: 'bool' }, { name: 'isCut', type: 'bool' }],
    'One picture more of them, as they are drawn: `personShown`. `isCut` says that they were put somewhere else, or it is taken for a leap.',
  ),
  define(
    'watchFound',
    [WATCH],
    'u32',
    ['animation.write'],
    false,
    'Look through what was seen so far, and answer how many things were wrong. `watchSays` has each of them. For the end, and not for every picture.',
    true,
  ),
  asks(
    'watchSays',
    [WATCH, { name: 'index', type: 'u32' }],
    'String',
    'One of the things the last `watchFound` or `watchClip` found, the worst first, as a sentence with the joint and the second.',
  ),
  does('watchClear', [WATCH], 'Nothing was seen yet.'),
  define(
    'watchClip',
    [WATCH, { name: 'clip', type: 'Clip' }, FROM[2] as Param, { name: 'stands', type: 'bool' }],
    'u32',
    ['animation.write'],
    false,
    'Watch a clip by itself from its beginning to its end, and answer how many things are wrong with it. `stands` is whether they are on their feet in it, or a jump is said to float.',
    true,
  ),
];

/** A ray that finds no ground this far down finds none: a body looks for it from half a metre over itself, and what is farther off than this it does not stand on. */
const DEEP = 4;

/** How a hand has a thing, written again every picture: one object for each way of holding it, since a hold that is not read has no reader and not one that is nobody. */
interface HandHolds {
  readonly at: Float64Array;
  readonly to: Float64Array;
  readonly plain: { weight: number };
  readonly eyes: { reads: 'eyes'; at: Float64Array; weight: number };
  readonly both: {
    reads: 'eyes';
    at: Float64Array;
    weight: number;
    other: { pinch: Pinch; x: number; y: number } | undefined;
  };
  readonly shows: { reads: Float64Array; at: Float64Array; weight: number; isTurnedAway: true };
}
/** What was said of somebody since they were shown last. */
interface Said {
  readonly now: {
    stands: boolean;
    ground: GroundAt;
    looksAt: Float64Array | null;
    minds: number;
    idles: number;
    breathes: number;
    worn: number;
    loose: number;
    firm: number;
    readonly wind: Float64Array;
  };
  readonly sees: Float64Array;
  readonly hands: Readonly<Record<SideName, HandHolds>>;
}

/** What a watch was told for its next picture, and what it found when it was asked last. */
interface Watched {
  told: Pose | null;
  found: readonly FigureFound[];
}

const handHolds = (): HandHolds => {
  const [at, to] = [new Float64Array(3), new Float64Array(3)];
  return {
    at,
    to,
    plain: { weight: 1 },
    eyes: { reads: 'eyes', at, weight: 1 },
    both: { reads: 'eyes', at, weight: 1, other: undefined },
    shows: { reads: to, at, weight: 1, isTurnedAway: true },
  };
};
const said = (): Said => ({
  now: {
    stands: true,
    ground: () => Number.NaN,
    looksAt: null,
    minds: 0,
    idles: 0,
    breathes: 1,
    worn: 0,
    loose: 0,
    firm: 0,
    wind: new Float64Array(3),
  },
  sees: new Float64Array(3),
  hands: { left: handHolds(), right: handHolds() },
});

/** How a matrix that is no larger than one is turned, into four numbers: by whichever of them is largest, since the root of a small one is mostly rounding. */
function turnFrom(m: ArrayLike<number>, out: Float32Array): void {
  const of = (row: number, column: number): number => m[column * 4 + row] as number;
  const [xx, yy, zz] = [of(0, 0), of(1, 1), of(2, 2)];
  const w = xx + yy + zz;
  const i = w > xx && w > yy && w > zz ? 3 : xx > yy && xx > zz ? 0 : yy > zz ? 1 : 2;
  if (i === 3) {
    const s = Math.sqrt(w + 1) * 2;
    out[0] = (of(2, 1) - of(1, 2)) / s;
    out[1] = (of(0, 2) - of(2, 0)) / s;
    out[2] = (of(1, 0) - of(0, 1)) / s;
    out[3] = s / 4;
    return;
  }
  const j = (i + 1) % 3;
  const k = (i + 2) % 3;
  const s = Math.sqrt(Math.max(0, 1 + of(i, i) - of(j, j) - of(k, k))) * 2;
  out[i] = s / 4;
  out[j] = (of(j, i) + of(i, j)) / s;
  out[k] = (of(k, i) + of(i, k)) / s;
  out[3] = (of(k, j) - of(j, k)) / s;
}

/** What makes somebody, or a refusal that says how to have it. */
function made(people: PeopleMakers | undefined, what: keyof PeopleMakers): PeopleMakers {
  if (people === undefined)
    throw new Error(
      `animation.${what}: this host makes nobody. Pass \`people: peopleMakers\` from @driftengine/script/people to \`bindModule\`, or make them in TypeScript and hand them to the script.`,
    );
  return people;
}

/** The implementations, for `animationImplementation`. */
export function personImplementation(people?: PeopleMakers): Record<string, unknown> {
  const stand = standsAt();
  const f = Math.fround;
  /* Written once for each person, and kept with them for as long as they are. */
  const known = new WeakMap<PersonBody, Said>();
  const of = (person: PersonBody): Said => {
    let one = known.get(person);
    if (one === undefined) known.set(person, (one = said()));
    return one;
  };
  const side = (variant: Variant): SideName => {
    const name = SIDE_NAMES[SIDE.code(variant)];
    if (name === undefined) throw new Error(`\`${variant.tag}\` is no side: Left or Right`);
    return name;
  };
  const place = new Float64Array(3);
  const way = new Float64Array(3);
  const points = new Float64Array(3);
  const put = (into: Float64Array, x: number, y: number, z: number): Float64Array => {
    into[0] = x;
    into[1] = y;
    into[2] = z;
    return into;
  };
  const sent = { weight: 1 };
  const laid = { palm: way, fingers: points, thick: 0, weight: 1 };
  const freed = { weight: 1, on: 'nothing' as 'nothing' | 'thigh' };
  const cut = { seconds: 0.15 };
  const thing = new Float32Array(16);
  const lays = {
    on: true,
    ground: (() => Number.NaN) as GroundAt,
    limits: undefined as JointLimits | undefined,
  };
  /* Where each edge is. */
  const edges = new WeakMap<OnEdge, { at: Float64Array; out: Float64Array }>();
  const edgeOf = (edge: OnEdge): Edge => {
    const one = edges.get(edge);
    if (one === undefined)
      throw new Error('animation.edgeAt says where an edge is, before anybody hangs from it');
    return one;
  };
  const hanging = { weight: 1, hasWall: true };
  const seen = { stands: true, isCut: false };
  let seenAs: { stands: boolean; isCut: boolean; told: Pose } | null = null;
  /* What each watch was told for its next picture, and what it found last. */
  const watches = new WeakMap<FigureWatch, Watched>();
  const watchOf = (watch: FigureWatch): Watched => {
    let one = watches.get(watch);
    if (one === undefined) watches.set(watch, (one = { told: null, found: [] }));
    return one;
  };
  const keeps = (watch: FigureWatch, all: readonly FigureFound[]): number => {
    watchOf(watch).found = all;
    return all.length;
  };

  return {
    person: (skeleton: Skeleton, parts: PersonJoints, rest: Pose, skin: PersonSkin, seed: number) =>
      made(people, 'person').person(skeleton, parts, rest, skin, seed),
    personPose: (person: PersonBody) => person.pose,
    personShown: (person: PersonBody) => person.shown,
    personBody: (person: PersonBody) => person.body,
    personShow: (
      person: PersonBody,
      x: number,
      y: number,
      z: number,
      heading: number,
      dt: number,
      stands: boolean,
      ground: GroundAt,
    ) => {
      const { now } = of(person);
      now.stands = stands;
      now.ground = ground;
      person.show(stand(x, y, z, heading), dt, now);
      now.looksAt = null;
      now.minds = now.idles = now.worn = now.loose = now.firm = 0;
      now.breathes = 1;
      now.wind.fill(0);
    },
    personLooksAt: (person: PersonBody, x: number, y: number, z: number, minds: number) => {
      const { now, sees } = of(person);
      now.looksAt = put(sees, x, y, z);
      now.minds = minds;
    },
    personNow: (
      person: PersonBody,
      idles: number,
      breathes: number,
      worn: number,
      loose: number,
      firm: number,
    ) => {
      const { now } = of(person);
      now.idles = idles;
      now.breathes = breathes;
      now.worn = worn;
      now.loose = loose;
      now.firm = firm;
    },
    personWind: (person: PersonBody, x: number, y: number, z: number) => {
      put(of(person).now.wind, x, y, z);
    },
    personBegins: (person: PersonBody, seconds: number) => {
      cut.seconds = seconds;
      person.begins(cut);
    },
    personPlaced: (person: PersonBody) => person.placed(),
    personReach: (
      person: PersonBody,
      limb: Variant,
      x: number,
      y: number,
      z: number,
      weight: number,
    ) => {
      const what = LIMB_NAMES[LIMB.code(limb)];
      if (what === undefined)
        throw new Error(`\`${limb.tag}\` is no limb: LeftHand, RightHand, LeftFoot or RightFoot`);
      sent.weight = weight;
      person.reach(what, put(place, x, y, z), sent);
    },
    personPalm: (
      person: PersonBody,
      hand: Variant,
      x: number,
      y: number,
      z: number,
      palmX: number,
      palmY: number,
      palmZ: number,
      fingersX: number,
      fingersY: number,
      fingersZ: number,
      thick: number,
      weight: number,
    ) => {
      put(way, palmX, palmY, palmZ);
      put(points, fingersX, fingersY, fingersZ);
      laid.thick = thick;
      laid.weight = weight;
      person.reach(side(hand), put(place, x, y, z), laid);
    },
    personFrees: (person: PersonBody, hand: Variant, onThigh: boolean, weight: number) => {
      freed.on = onThigh ? 'thigh' : 'nothing';
      freed.weight = weight;
      person.frees(side(hand), freed);
    },
    personHolds: (person: PersonBody, hand: Variant, pinch: Pinch, weight: number) => {
      const which = side(hand);
      const { plain } = of(person).hands[which];
      plain.weight = weight;
      person.holds(which, pinch, plain);
    },
    personReads: (
      person: PersonBody,
      hand: Variant,
      pinch: Pinch,
      x: number,
      y: number,
      z: number,
      weight: number,
    ) => {
      const which = side(hand);
      const { at, eyes } = of(person).hands[which];
      put(at, x, y, z);
      eyes.weight = weight;
      person.holds(which, pinch, eyes);
    },
    personReadsWithBoth: (
      person: PersonBody,
      hand: Variant,
      pinch: Pinch,
      x: number,
      y: number,
      z: number,
      other: Pinch,
      right: number,
      up: number,
      weight: number,
    ) => {
      const which = side(hand);
      const { at, both } = of(person).hands[which];
      put(at, x, y, z);
      const has = (both.other ??= { pinch: other, x: 0, y: 0 });
      has.pinch = other;
      has.x = right;
      has.y = up;
      both.weight = weight;
      person.holds(which, pinch, both as HowToHold);
    },
    personShowsTo: (
      person: PersonBody,
      hand: Variant,
      pinch: Pinch,
      x: number,
      y: number,
      z: number,
      toX: number,
      toY: number,
      toZ: number,
      weight: number,
    ) => {
      const which = side(hand);
      const { at, to, shows } = of(person).hands[which];
      put(at, x, y, z);
      put(to, toX, toY, toZ);
      shows.weight = weight;
      person.holds(which, pinch, shows);
    },
    personThing: (person: PersonBody, hand: Variant, node: SceneNode) => {
      person.thing(side(hand), thing);
      turnFrom(thing, node.rotation);
      node.setPosition(thing[12] as number, thing[13] as number, thing[14] as number);
    },
    personHit: (
      person: PersonBody,
      x: number,
      y: number,
      z: number,
      byX: number,
      byY: number,
      byZ: number,
    ) => person.hit(put(place, x, y, z), put(way, byX, byY, byZ)),
    personLand: (person: PersonBody, speed: number) => person.land(speed),
    personShortOf: (person: PersonBody, hand: Variant) => f(person.shortOf(side(hand))),

    flatGround:
      (height: number): GroundAt =>
      () =>
        height,
    terrainGround:
      (terrain: Terrain): GroundAt =>
      (x, z) => {
        const u = x - (terrain.origin[0] ?? 0);
        const v = z - (terrain.origin[2] ?? 0);
        const covers = u >= 0 && v >= 0 && u <= terrain.extentX && v <= terrain.extentZ;
        /* A terrain answers its nearest edge from outside, and nobody stands on that. */
        return covers ? terrain.heightAt(x, z) : Number.NaN;
      },
    worldGround: (world: PhysicsWorld, mask: number): GroundAt => {
      const hit = createRayHit();
      const filter = { mask };
      /* A ray that begins in something finds that at once, and it is a wall beside them and no ground. */
      return (x, z, y) =>
        world.raycast(x, y, z, 0, -1, 0, DEEP, hit, filter) && hit.fraction > 0
          ? hit.y
          : Number.NaN;
    },

    limitsOf: (skeleton: Skeleton, parts: PersonJoints, rest: Pose) =>
      made(people, 'limitsOf').limitsOf(skeleton, parts, rest),
    uneven: (skeleton: Skeleton, parts: PersonJoints, rest: Pose) =>
      made(people, 'uneven').uneven(skeleton, parts, rest),
    layOnGround: (
      uneven: UnevenGround,
      pose: Pose,
      x: number,
      y: number,
      z: number,
      heading: number,
      dt: number,
      on: boolean,
      ground: GroundAt,
      limits: JointLimits,
    ) => {
      lays.on = on;
      lays.ground = ground;
      lays.limits = limits;
      return uneven.lay(pose, stand(x, y, z, heading), dt, lays);
    },
    unevenPlaced: (uneven: UnevenGround) => uneven.settle(),
    feetMove: (feet: SteadyFeet, which: Variant, x: number, z: number) =>
      feet.moves(side(which), x, z),

    atEdge: (skeleton: Skeleton, parts: PersonJoints, rest: Pose, limits: JointLimits) =>
      made(people, 'atEdge').atEdge(skeleton, parts, rest, limits),
    edgeAt: (edge: OnEdge, x: number, y: number, z: number, outX: number, outZ: number) => {
      const long = Math.sqrt(outX * outX + outZ * outZ);
      if (!(long > 1e-6))
        throw new Error('animation.edgeAt: which way is out of the wall is no way at all');
      let one = edges.get(edge);
      if (one === undefined)
        edges.set(edge, (one = { at: new Float64Array(3), out: new Float64Array(3) }));
      put(one.at, x, y, z);
      put(one.out, outX / long, 0, outZ / long);
    },
    edgeHang: (
      edge: OnEdge,
      pose: Pose,
      x: number,
      y: number,
      z: number,
      heading: number,
      dt: number,
      weight: number,
      hasWall: boolean,
    ) => {
      hanging.weight = weight;
      hanging.hasWall = hasWall;
      edge.hang(pose, stand(x, y, z, heading), edgeOf(edge), dt, hanging);
    },
    edgeBegin: (edge: OnEdge, x: number, y: number, z: number, heading: number) =>
      edge.begin(stand(x, y, z, heading), edgeOf(edge)),
    edgeClimb: (
      edge: OnEdge,
      pose: Pose,
      x: number,
      y: number,
      z: number,
      heading: number,
      done: number,
    ) => edge.climb(pose, stand(x, y, z, heading), edgeOf(edge), done),
    edgeForget: (edge: OnEdge) => edge.forget(),
    edgeLead: (edge: OnEdge, which: Variant) => {
      edge.lead = side(which);
    },
    edgeHangs: (edge: OnEdge) => f(edge.hangs),
    edgeClear: (edge: OnEdge) => f(edge.clear),
    edgeStands: (edge: OnEdge) => f(edge.stands),

    pinch: (
      skeleton: Skeleton,
      parts: PersonJoints,
      rest: Pose,
      which: Variant,
      thick: number,
      flesh: number,
    ) => made(people, 'pinch').pinch(skeleton, parts, rest, side(which), thick, flesh),
    fit: (
      clip: AnimationClip,
      touch: BodyTouch,
      parts: PersonJoints,
      rest: Pose,
      limits: JointLimits,
    ) => made(people, 'fit').fit(clip, touch, parts, rest, limits),
    fitKeeping: (
      clip: AnimationClip,
      touch: BodyTouch,
      parts: PersonJoints,
      rest: Pose,
      limits: JointLimits,
      joint: number,
      from: number,
      to: number,
      ends: number,
    ) =>
      made(people, 'fitKeeping').fitKeeping(
        clip,
        touch,
        parts,
        rest,
        limits,
        { joint, from, to },
        ends,
      ),
    carryCollars: (
      clip: AnimationClip,
      skeleton: Skeleton,
      parts: PersonJoints,
      rest: Pose,
      share: number,
    ) => made(people, 'carryCollars').carryCollars(clip, skeleton, parts, rest, share),

    figureWatch: (
      skeleton: Skeleton,
      parts: PersonJoints,
      rest: Pose,
      ground: GroundAt,
      limits: JointLimits,
    ) => made(people, 'figureWatch').figureWatch(skeleton, parts, rest, ground, limits),
    watchTold: (watch: FigureWatch, pose: Pose) => {
      watchOf(watch).told = pose;
    },
    watchSee: (
      watch: FigureWatch,
      pose: Pose,
      x: number,
      y: number,
      z: number,
      heading: number,
      dt: number,
      stands: boolean,
      isCut: boolean,
    ) => {
      const one = watchOf(watch);
      if (one.told === null) {
        seen.stands = stands;
        seen.isCut = isCut;
        watch.see(pose, stand(x, y, z, heading), dt, seen);
        return;
      }
      seenAs ??= { stands, isCut, told: one.told };
      seenAs.stands = stands;
      seenAs.isCut = isCut;
      seenAs.told = one.told;
      one.told = null;
      watch.see(pose, stand(x, y, z, heading), dt, seenAs);
    },
    watchFound: (watch: FigureWatch) => keeps(watch, watch.found()),
    watchSays: (watch: FigureWatch, index: number) => {
      const { found } = watchOf(watch);
      const one = found[index];
      if (one === undefined)
        throw new RangeError(`${index} is outside the ${found.length} that were found`);
      return one.says;
    },
    watchClear: (watch: FigureWatch) => {
      watch.clear();
      watches.delete(watch);
    },
    watchClip: (watch: FigureWatch, clip: AnimationClip, rest: Pose, stands: boolean) =>
      keeps(watch, watchClip(clip, watch, rest, stands)),
  };
}
