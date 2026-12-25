/**
 * `drift/animation` — Track A, complete, and the one binding with a trap to disarm.
 *
 * **`BlendTree` allocates its own scratch poses, and without a bind pose they start at zero
 * translation.** `sampleClip` leaves a channel no track mentions exactly as it found it, so a
 * rotation-only clip — which is most of them — preserves whatever translations the pose already
 * held. `blendPoses` cannot do that: it interpolates *every* channel of two poses. So a tree or a
 * state machine built without a bind pose collapses every joint onto its parent's origin, and the
 * symptom is a figure folded in on itself rather than an error.
 *
 * The TypeScript constructor makes `bind` optional, and that is right there: its caller is holding
 * the skeleton and knows what a rest pose is. **A script never meets that argument**, because a
 * script does not build a tree — it drives one its host built and handed it, which is what
 * `blendSet` and `blendAt` are for and what the block above them explains. `reach` is this file's
 * worked example of the rule that used to live here: its pole hint is required at the boundary
 * because a chain that is already straight has no plane to bend in, and a script author meets that
 * trap first.
 *
 * **`blendPoses` does not take one and must not be given one**, which the paraphrase this binding
 * was first written from got wrong. It writes into a caller-owned `out`, so the caller already
 * controls what the untouched channels start as; adding a bind-pose parameter here would be
 * inventing an argument the engine does not have. The rule belongs to the thing that allocates.
 */
import {
  type AnimationClip,
  type AwakeHead,
  type BlendTree,
  type CharacterBody,
  type EasyStance,
  type JointLimits,
  type LimbWeight,
  type Lying,
  type Pose,
  type QuietBody,
  type RootMotion,
  Skeleton,
  type SteadyFeet,
  blendPoses,
  createPose,
  createRootMotion,
  extractRootMotion,
  packPose,
  poseLanes,
  restPose,
  sampleClip,
  solveTwoBone,
  stripRootMotion,
  unpackPose,
} from '@driftengine/animation';
import { type PhysicsWorld, Reel, exactCos, exactSin, type ReelTrack } from '@driftengine/core';
import { type CapabilityDefinition, type OpaqueType, defineCapability } from 'driftscript';

export const ANIMATION_MODULE = 'drift/animation';

export const ANIMATION_TYPES: readonly OpaqueType[] = [
  {
    module: ANIMATION_MODULE,
    name: 'Skeleton',
    doc: 'A joint hierarchy, parents before children.',
  },
  { module: ANIMATION_MODULE, name: 'Pose', doc: 'One set of joint transforms.' },
  { module: ANIMATION_MODULE, name: 'Clip', doc: 'Keyframed tracks over time.' },
  { module: ANIMATION_MODULE, name: 'Blend', doc: 'A blend tree over clips.' },
  { module: ANIMATION_MODULE, name: 'Motion', doc: "A root's displacement over an interval." },
  { module: ANIMATION_MODULE, name: 'Feet', doc: 'The feet of one body, and where they stand.' },
  { module: ANIMATION_MODULE, name: 'Weight', doc: 'The weight of one body’s head and limbs.' },
  { module: ANIMATION_MODULE, name: 'Head', doc: 'The head of one body, and what it looks at.' },
  {
    module: ANIMATION_MODULE,
    name: 'Stance',
    doc: 'How one body stands at ease: which leg it is on, and for how much longer.',
  },
  {
    module: ANIMATION_MODULE,
    name: 'Quiet',
    doc: 'What never stops in one body: its breath, its weight and its hands.',
  },
  { module: ANIMATION_MODULE, name: 'Limits', doc: 'How far the joints of one skeleton go.' },
  {
    module: ANIMATION_MODULE,
    name: 'Body',
    doc: 'One character’s body: its pose, and all that is done to it.',
  },
  { module: ANIMATION_MODULE, name: 'Reel', doc: 'The last poses somebody was drawn in, by when.' },
];

/** Where a body stands, as a script has it: a place and which way it faces, in radians to its left. */
const STANDS = [
  { name: 'x', type: 'f32' },
  { name: 'y', type: 'f32' },
  { name: 'z', type: 'f32' },
  { name: 'heading', type: 'f32' },
  { name: 'dt', type: 'f32' },
] as const;

const define = (
  name: string,
  params: readonly { name: string; type: string }[],
  returns: string,
  effects: CapabilityDefinition['effects'],
  deterministic: boolean,
  doc: string,
): CapabilityDefinition =>
  defineCapability({
    module: ANIMATION_MODULE,
    name,
    signature: `fn(${params.map((p) => `${p.name}: ${p.type}`).join(', ')}) -> ${returns}`,
    params: [...params],
    returns,
    effects,
    deterministic,
    doc,
    implementation: `${ANIMATION_MODULE}.${name}`,
  });

export const ANIMATION_CAPABILITIES: readonly CapabilityDefinition[] = [
  define(
    'pose',
    [{ name: 'jointCount', type: 'u32' }],
    'Pose',
    ['pure'],
    true,
    'A new pose at rest. This is where a bind pose comes from; take one and keep it.',
  ),
  define(
    'toRest',
    [
      { name: 'pose', type: 'Pose' },
      { name: 'jointCount', type: 'u32' },
    ],
    'void',
    ['animation.write'],
    false,
    'Return a pose to rest without allocating another, which is what a state machine does on re-entry.',
  ),
  define(
    'sample',
    [
      { name: 'clip', type: 'Clip' },
      { name: 'at', type: 'f32' },
      { name: 'into', type: 'Pose' },
    ],
    'void',
    ['animation.write'],
    false,
    'Sample a clip at a time. A channel no track mentions is left as it was, so a rotation-only clip preserves the rest of the pose.',
  ),
  define(
    'blend',
    [
      { name: 'a', type: 'Pose' },
      { name: 'b', type: 'Pose' },
      { name: 'amount', type: 'f32' },
      { name: 'into', type: 'Pose' },
    ],
    'void',
    ['animation.write'],
    false,
    'Blend two poses into a third, clamped at the ends. Safe when `into` is also `a` or `b`. It interpolates every channel, so `into` decides what an untouched joint blends from.',
  ),
  /*
   * **A script drives a tree; it does not build one. And `blendTree` used to say otherwise.**
   *
   * That capability took a `Skeleton` and handed it to `new BlendTree(skeleton as never, …)`,
   * whose first parameter is the *root node* of the graph. Run, it threw `Cannot read properties
   * of undefined (reading 'length')` — measured 2026-08-28, not reasoned about — because `prepare`
   * asked a skeleton for its children. Nothing caught it: `host.test.ts` asserted that the
   * *compiler* required three arguments, which it did, and no test ever called the implementation.
   * A capability nobody could use, with a message naming nothing a script author could act on.
   *
   * **Why building one is a design and not an oversight.** A tree is a graph of nodes, and a
   * script has no node value: it would need a `clip` node, a `lerp`, a set with a list of stops
   * and a weight per stop, and then a name for the whole shape. That is a surface to design, and
   * `docs/IMPROVEMENTS.md` carries it with what it needs.
   *
   * **What works today is the shape DriftScript 1.8.1 opened.** A host builds the tree in
   * TypeScript, where the skeleton and the clips already are, and hands it to a system through
   * `uses`; the script then sets its parameters and evaluates it. So these two are the whole
   * script-side surface of a blend tree, and they are enough for the case the language was given
   * `uses` for.
   */
  define(
    'blendSet',
    [
      { name: 'tree', type: 'Blend' },
      { name: 'parameter', type: 'String' },
      { name: 'value', type: 'f32' },
    ],
    'void',
    ['animation.write'],
    false,
    "Set one of a tree's parameters. A name no node in that tree declares is refused by name, because a typo that silently did nothing would present as an animation that will not respond. Both kinds of parameter are set this way: a blend weight, and a clock — the time a `clip` node named for its own sampling.",
  ),
  define(
    'blendAt',
    [
      { name: 'tree', type: 'Blend' },
      { name: 'at', type: 'f32' },
      { name: 'into', type: 'Pose' },
    ],
    'void',
    ['animation.write'],
    false,
    'Evaluate a whole tree into a pose. `at` is the clock for every node that did not name one of its own, so a tree of ordinary clips is sampled at one time and a node with a clock reads that parameter instead.',
  ),
  define(
    'reach',
    [
      { name: 'skeleton', type: 'Skeleton' },
      { name: 'pose', type: 'Pose' },
      { name: 'root', type: 'u32' },
      { name: 'mid', type: 'u32' },
      { name: 'tip', type: 'u32' },
      { name: 'targetX', type: 'f32' },
      { name: 'targetY', type: 'f32' },
      { name: 'targetZ', type: 'f32' },
      /*
       * The pole hint decides the one thing a target cannot: which way the joint bends. Required
       * for the same reason as the bind pose — a chain that is already straight has no plane to
       * bend in, and without a hint the elbow flips unpredictably as a character turns. The engine
       * requires it too; it is listed here so a reader of the signature knows what it is for.
       */
      { name: 'poleX', type: 'f32' },
      { name: 'poleY', type: 'f32' },
      { name: 'poleZ', type: 'f32' },
    ],
    'bool',
    ['animation.write'],
    false,
    'Bend a two-bone chain so its tip reaches a target. Answers whether it was reachable; an unreachable target straightens the chain toward it rather than giving up.',
  ),
  /*
   * **A reel is one body's here, where the engine's holds any numbers.** A script has no way to lay out
   * lanes, and what it would lay out is a pose: so the host's two calls a track, `begin` and `put`, are
   * one, and `seek` and `read` another. Where that body stands is the script's own two or three numbers,
   * which is why `showAgain` answers false rather than leaving a stale pose to be believed.
   */
  define(
    'reel',
    [
      { name: 'pictures', type: 'u32' },
      { name: 'jointCount', type: 'u32' },
    ],
    'Reel',
    ['pure'],
    true,
    'Room for the last poses of one body, to show them again. At one a step, sixty are a second. Take one and keep it.',
  ),
  define(
    'record',
    [
      { name: 'reel', type: 'Reel' },
      { name: 'at', type: 'f32' },
      { name: 'pose', type: 'Pose' },
    ],
    'void',
    ['animation.write'],
    false,
    'Keep a pose as it was drawn at a moment, over the oldest one. A moment before the last is time gone back, and what came after it is forgotten.',
  ),
  define(
    'showAgain',
    [
      { name: 'reel', type: 'Reel' },
      { name: 'at', type: 'f32' },
      { name: 'into', type: 'Pose' },
    ],
    'bool',
    ['animation.write'],
    false,
    'The pose at a moment, between the two that were kept either side of it. Past either end it is that end. False, and `into` left as it was, while nothing has been kept.',
  ),
  define(
    'reelFrom',
    [{ name: 'reel', type: 'Reel' }],
    'f32',
    ['pure'],
    true,
    'The first moment there is a pose of.',
  ),
  define(
    'reelTo',
    [{ name: 'reel', type: 'Reel' }],
    'f32',
    ['pure'],
    true,
    'The last moment there is a pose of.',
  ),
  /*
   * **Root motion is two calls and it is a mistake to make only one of them.** `rootMotion` hands
   * the caller the displacement and `stripRoot` takes it out of the pose; a script that extracts
   * without stripping moves its character twice, at exactly double speed, with nothing failing.
   * Both descriptions say so, because a script author has no signature to read.
   *
   * The displacement is read back through separate accessors, the shape `hitX` and `input.axisX`
   * already use — a script has no way to receive an engine record. Here the accessors take the
   * `Motion` rather than reading a scratch the last call wrote, so two characters extracted in one
   * frame do not clobber each other; the raycast surface keys its scratch on the world for the
   * same reason, and animation has no equivalent handle to key on.
   */
  define(
    'motion',
    [],
    'Motion',
    ['pure'],
    true,
    'A new root displacement, at zero. Take one and keep it; nothing here allocates per frame.',
  ),
  define(
    'rootMotion',
    [
      { name: 'clip', type: 'Clip' },
      { name: 'joint', type: 'u32' },
      { name: 'from', type: 'f32' },
      { name: 'to', type: 'f32' },
      { name: 'into', type: 'Motion' },
    ],
    'void',
    ['animation.write'],
    false,
    'How far the root travelled between two times, in its own frame at `from`. Loops are accumulated, so a clip that wraps between the two times still answers a step forward. Pair every call with `stripRoot` or the character moves twice.',
  ),
  define(
    'stripRoot',
    [
      { name: 'clip', type: 'Clip' },
      { name: 'joint', type: 'u32' },
      { name: 'pose', type: 'Pose' },
    ],
    'void',
    ['animation.write'],
    false,
    "Pin a sampled pose's root to the clip's value at time zero, so the displacement `rootMotion` handed you is not also in the pose. Every other joint is left as it was.",
  ),
  define(
    'motionX',
    [{ name: 'motion', type: 'Motion' }],
    'f32',
    ['pure'],
    true,
    "The displacement along the root's own x axis at the earlier time.",
  ),
  define(
    'motionY',
    [{ name: 'motion', type: 'Motion' }],
    'f32',
    ['pure'],
    true,
    "The displacement along the root's own y axis at the earlier time.",
  ),
  define(
    'motionZ',
    [{ name: 'motion', type: 'Motion' }],
    'f32',
    ['pure'],
    true,
    "The displacement along the root's own z axis at the earlier time.",
  ),
  define(
    'motionTurnX',
    [{ name: 'motion', type: 'Motion' }],
    'f32',
    ['pure'],
    true,
    'The x part of the rotation the root turned through, as a quaternion.',
  ),
  define(
    'motionTurnY',
    [{ name: 'motion', type: 'Motion' }],
    'f32',
    ['pure'],
    true,
    'The y part of the rotation the root turned through, as a quaternion.',
  ),
  define(
    'motionTurnZ',
    [{ name: 'motion', type: 'Motion' }],
    'f32',
    ['pure'],
    true,
    'The z part of the rotation the root turned through, as a quaternion.',
  ),
  define(
    'motionTurnW',
    [{ name: 'motion', type: 'Motion' }],
    'f32',
    ['pure'],
    true,
    'The w part of the rotation the root turned through, as a quaternion. One means it did not turn.',
  ),
  /*
   * The five that keep a body alive. Their host builds them, as it does a blend tree, since what they are built from is a
   * skeleton and which joint of it is which.
   *
   * `told` and `left` are required where TypeScript lets them be nothing: a pose that is still mixed with the movement before has
   * its feet where neither has them, and without these they are held there.
   */
  define(
    'steadyFeet',
    [
      { name: 'feet', type: 'Feet' },
      { name: 'pose', type: 'Pose' },
      ...STANDS,
      { name: 'on', type: 'bool' },
      { name: 'told', type: 'Pose' },
      { name: 'left', type: 'f32' },
    ],
    'bool',
    ['animation.write'],
    false,
    'Hold the feet of a pose where they stand while the body goes over them, and have them step when it has gone too far. `on` is whether it is on its feet at all. `told` is the pose its movement has by itself and `left` how much of the movement before is still mixed into `pose`, from 1 to 0: `pose` again and 0 where nothing is. Answers whether the pose changed.',
  ),
  define(
    'beginFeet',
    [{ name: 'feet', type: 'Feet' }],
    'void',
    ['animation.write'],
    false,
    'Say that another movement begins with the next `steadyFeet`, so that the feet go over to it by their place and are not dragged.',
  ),
  define(
    'limbWeight',
    [
      { name: 'weight', type: 'Weight' },
      { name: 'pose', type: 'Pose' },
      ...STANDS,
      { name: 'amount', type: 'f32' },
      { name: 'loose', type: 'f32' },
      { name: 'firm', type: 'u32' },
    ],
    'bool',
    ['animation.write'],
    false,
    'Leave the head and the limbs of a pose behind as its body turns, and bring them on past it as it stops. `amount` is 1 for anybody and 0 for none, `loose` is 0 on the feet and near 1 for somebody who falls senseless, and `firm` adds up the limbs that do just as they are told: 1 the left arm, 2 the right arm, 4 the left leg, 8 the right leg, 16 the head. Answers whether the pose changed.',
  ),
  define(
    'awakeHead',
    [
      { name: 'head', type: 'Head' },
      { name: 'pose', type: 'Pose' },
      ...STANDS,
      { name: 'awake', type: 'f32' },
      { name: 'follows', type: 'f32' },
      { name: 'toX', type: 'f32' },
      { name: 'toY', type: 'f32' },
      { name: 'toZ', type: 'f32' },
    ],
    'bool',
    ['animation.write'],
    false,
    'Give a head small looks of its own, as much as `awake` says, and turn it towards a place as much as `follows` says: 0 looks at nothing. Answers whether the pose changed.',
  ),
  define(
    'easyStance',
    [
      { name: 'stance', type: 'Stance' },
      { name: 'pose', type: 'Pose' },
      { name: 'dt', type: 'f32' },
      { name: 'amount', type: 'f32' },
      { name: 'pace', type: 'f32' },
    ],
    'bool',
    ['animation.write'],
    false,
    'Have a body that stands with nothing to do put its weight on one leg, and after a while on the other. Before `quietBody`. `amount` is 1 for somebody at ease and 0 for somebody who has something to do, and `pace` how soon they go over: 1 waits, 4 is full of itself. Answers whether the pose changed, which it does not for who walks, sits or has a foot up.',
  ),
  define(
    'quietBody',
    [
      { name: 'quiet', type: 'Quiet' },
      { name: 'pose', type: 'Pose' },
      { name: 'dt', type: 'f32' },
      { name: 'amount', type: 'f32' },
      { name: 'worn', type: 'f32' },
      { name: 'stands', type: 'bool' },
      { name: 'firm', type: 'u32' },
    ],
    'bool',
    ['animation.write'],
    false,
    'Have a body breathe, shift its weight and stir over a pose, wherever the pose has nothing for it to do. Before `steadyFeet` and the rest. `amount` is 1 for anybody and 0 for a statue, `worn` is 1 for somebody out of breath, `stands` is whether it is on its own feet, and `firm` adds up the arms that hold something: 1 the left, 2 the right. Answers whether the pose changed.',
  ),
  define(
    'holdJoints',
    [
      { name: 'limits', type: 'Limits' },
      { name: 'pose', type: 'Pose' },
    ],
    'u32',
    ['animation.write'],
    false,
    'Bring every joint of a pose that is past its end back to it. Answers how many were.',
  ),
  /*
   * A body is built by its host, for the reason a blend tree is. What TypeScript leaves out is said here: a reach has its weight and a joint
   * that is let go its strength, since a script author meets a limp arm before the page that says why.
   */
  define(
    'bodyPose',
    [{ name: 'body', type: 'Body' }],
    'Pose',
    ['pure'],
    true,
    'The pose a body is animated by: write it every frame, before `bodyShow`.',
  ),
  define(
    'bodyReach',
    [
      { name: 'body', type: 'Body' },
      { name: 'limb', type: 'String' },
      { name: 'x', type: 'f32' },
      { name: 'y', type: 'f32' },
      { name: 'z', type: 'f32' },
      { name: 'weight', type: 'f32' },
    ],
    'void',
    ['animation.write'],
    false,
    'Have a limb reach for a place in the world in the next `bodyShow`, and in that one alone. `limb` is what its host calls it, and `weight` how much of it is done, 1 for all.',
  ),
  define(
    'bodyRest',
    [
      { name: 'body', type: 'Body' },
      { name: 'limb', type: 'String' },
      { name: 'on', type: 'String' },
      { name: 'weight', type: 'f32' },
    ],
    'void',
    ['animation.write'],
    false,
    'Lay a hand on them in the next `bodyShow`, and in that one alone. `on` names the joints whose part of them it may lie on, with a space between, the one it is meant for first. Let `weight` come and go over a quarter of a second.',
  ),
  define(
    'bodyShow',
    [{ name: 'body', type: 'Body' }, ...STANDS],
    'void',
    ['animation.write'],
    false,
    'Put a body in the pose that was written, with its limbs reaching, its joints held, its hands kept out of it, and whatever is loose as it lies. Once a frame, where it stands.',
  ),
  define(
    'bodyBefore',
    [
      { name: 'body', type: 'Body' },
      { name: 'world', type: 'PhysicsWorld' },
      { name: 'dt', type: 'f32' },
    ],
    'void',
    ['physics.write'],
    false,
    'What a body does in the world before it is stepped. Call it every tick, and `bodyAfter` once the world was.',
  ),
  define(
    'bodyAfter',
    [
      { name: 'body', type: 'Body' },
      { name: 'world', type: 'PhysicsWorld' },
    ],
    'void',
    ['physics.write'],
    false,
    'Have any joint that bore more than it bears give, after the world was stepped.',
  ),
  define(
    'bodyFall',
    [
      { name: 'body', type: 'Body' },
      { name: 'world', type: 'PhysicsWorld' },
      { name: 'pushX', type: 'f32' },
      { name: 'pushY', type: 'f32' },
      { name: 'pushZ', type: 'f32' },
      { name: 'strength', type: 'f32' },
    ],
    'void',
    ['physics.write'],
    false,
    'Let go of all of a body: it falls the way it was going, and is pushed as fast as that in metres a second. `strength` is how hard it still tries for its pose, limp at 0 and staggering at 0.2.',
  ),
  define(
    'bodyLoosen',
    [
      { name: 'body', type: 'Body' },
      { name: 'world', type: 'PhysicsWorld' },
      { name: 'joint', type: 'String' },
      { name: 'strength', type: 'f32' },
    ],
    'void',
    ['physics.write'],
    false,
    'Let go of one joint and all that hangs from it: an arm that hangs from somebody who walks on.',
  ),
  define(
    'bodyRise',
    [
      { name: 'body', type: 'Body' },
      { name: 'seconds', type: 'f32' },
    ],
    'void',
    ['animation.write'],
    false,
    'Take back everything of a body that is loose, over so many seconds, from how it lies into what it is animated by. Put it where it is to stand first, by `bodyLies`.',
  ),
  define(
    'bodyState',
    [{ name: 'body', type: 'Body' }],
    'String',
    ['pure'],
    true,
    'Whether a body is `up`, has something `hanging`, is `down`, or is `rising`.',
  ),
  define(
    'bodyLies',
    [
      { name: 'body', type: 'Body' },
      { name: 'head', type: 'String' },
    ],
    'bool',
    ['animation.write'],
    false,
    'Find out how a body lies, for `bodyLiesX`, `bodyLiesZ` and `bodyLiesFacing` to say. `head` is the joint its head is. Answers whether it is on its back.',
  ),
  define(
    'bodyLiesX',
    [{ name: 'body', type: 'Body' }],
    'f32',
    ['pure'],
    true,
    'Where the hips of a body were when `bodyLies` looked, along x.',
  ),
  define(
    'bodyLiesZ',
    [{ name: 'body', type: 'Body' }],
    'f32',
    ['pure'],
    true,
    'Where the hips of a body were when `bodyLies` looked, along z.',
  ),
  define(
    'bodyLiesFacing',
    [{ name: 'body', type: 'Body' }],
    'f32',
    ['pure'],
    true,
    'Which way a body will face once it is up, by how it lay when `bodyLies` looked, in radians to its left.',
  ),
];

/** One body's poses, with the room a picture of it is written out in. */
interface PoseReel {
  readonly reel: Reel;
  readonly track: ReelTrack;
  readonly numbers: Float32Array;
}

/**
 * The implementations.
 *
 * `blendTree` passes the bind pose straight through to the engine's optional parameter — the
 * requirement lives entirely in the *description*, which is exactly where a capability boundary
 * should hold a rule. The engine's own callers keep their option; script authors get the safe
 * behaviour without the engine changing.
 */
export function animationImplementation(): Record<string, unknown> {
  /* Where the body stands as the matrix the engine takes, written again for each call: one script runs at a time. */
  const at = new Float64Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
  const stand = (x: number, y: number, z: number, heading: number): Float64Array => {
    const c = exactCos(heading);
    const s = exactSin(heading);
    at[0] = at[10] = c;
    at[2] = -s;
    at[8] = s;
    at[12] = x;
    at[13] = y;
    at[14] = z;
    return at;
  };
  const feetNow = { on: true, left: 0, told: null as Pose | null };
  const weightNow = { amount: 1, loose: 0, firm: 0 };
  const easeNow = { amount: 1, pace: 1 };
  const quietNow = { amount: 1, worn: 0, stands: true, firm: 0 };
  const to = new Float64Array(3);
  const headNow = { awake: 1, follows: 1, to };
  const place: [number, number, number] = [0, 0, 0];
  const reachNow = { weight: 1 };
  const restNow = { on: [] as readonly string[], weight: 1 };
  const letGo = { strength: 0, push: [0, 0, 0] as [number, number, number] };
  /* How each body lay when it was last asked: a script cannot be handed the record, as it cannot a ray's hit. */
  const lay = new WeakMap<CharacterBody, Lying>();
  const layOf = (body: CharacterBody): Lying => {
    let known = lay.get(body);
    if (known === undefined) lay.set(body, (known = { x: 0, y: 0, z: 0, yaw: 0, faceUp: false }));
    return known;
  };
  /* The joints a hand rests on, by how a script says them: the same few words every frame. */
  const named = new Map<string, readonly string[]>();
  return {
    steadyFeet: (
      feet: SteadyFeet,
      pose: Pose,
      x: number,
      y: number,
      z: number,
      heading: number,
      dt: number,
      on: boolean,
      told: Pose,
      left: number,
    ) => {
      feetNow.on = on;
      feetNow.left = left;
      feetNow.told = left > 0 ? told : null;
      return feet.step(pose, stand(x, y, z, heading), dt, feetNow);
    },
    beginFeet: (feet: SteadyFeet) => feet.begin(),
    limbWeight: (
      weight: LimbWeight,
      pose: Pose,
      x: number,
      y: number,
      z: number,
      heading: number,
      dt: number,
      amount: number,
      loose: number,
      firm: number,
    ) => {
      weightNow.amount = amount;
      weightNow.loose = loose;
      weightNow.firm = firm;
      return weight.step(pose, stand(x, y, z, heading), dt, weightNow);
    },
    awakeHead: (
      head: AwakeHead,
      pose: Pose,
      x: number,
      y: number,
      z: number,
      heading: number,
      dt: number,
      awake: number,
      follows: number,
      toX: number,
      toY: number,
      toZ: number,
    ) => {
      headNow.awake = awake;
      headNow.follows = follows;
      to[0] = toX;
      to[1] = toY;
      to[2] = toZ;
      return head.step(pose, stand(x, y, z, heading), dt, headNow);
    },
    easyStance: (stance: EasyStance, pose: Pose, dt: number, amount: number, pace: number) => {
      easeNow.amount = amount;
      easeNow.pace = pace;
      return stance.step(pose, dt, easeNow);
    },
    quietBody: (
      quiet: QuietBody,
      pose: Pose,
      dt: number,
      amount: number,
      worn: number,
      stands: boolean,
      firm: number,
    ) => {
      quietNow.amount = amount;
      quietNow.worn = worn;
      quietNow.stands = stands;
      quietNow.firm = firm;
      return quiet.step(pose, dt, quietNow);
    },
    holdJoints: (limits: JointLimits, pose: Pose) => limits.apply(pose),
    bodyPose: (body: CharacterBody) => body.pose,
    bodyReach: (
      body: CharacterBody,
      limb: string,
      x: number,
      y: number,
      z: number,
      weight: number,
    ) => {
      place[0] = x;
      place[1] = y;
      place[2] = z;
      reachNow.weight = weight;
      body.reach(limb, place, reachNow);
    },
    bodyRest: (body: CharacterBody, limb: string, on: string, weight: number) => {
      let joints = named.get(on);
      if (joints === undefined)
        named.set(on, (joints = on.split(/\s+/).filter((one) => one !== '')));
      restNow.on = joints;
      restNow.weight = weight;
      body.rest(limb, restNow);
    },
    bodyShow: (body: CharacterBody, x: number, y: number, z: number, heading: number, dt: number) =>
      body.show(stand(x, y, z, heading), dt),
    bodyBefore: (body: CharacterBody, world: PhysicsWorld, dt: number) =>
      body.beforeStep(world, dt),
    bodyAfter: (body: CharacterBody, world: PhysicsWorld) => body.afterStep(world),
    bodyFall: (
      body: CharacterBody,
      world: PhysicsWorld,
      x: number,
      y: number,
      z: number,
      strength: number,
    ) => {
      letGo.push[0] = x;
      letGo.push[1] = y;
      letGo.push[2] = z;
      letGo.strength = strength;
      body.fall(world, letGo);
    },
    bodyLoosen: (body: CharacterBody, world: PhysicsWorld, joint: string, strength: number) =>
      body.loosen(world, joint, { strength }),
    bodyRise: (body: CharacterBody, seconds: number) => body.rise(seconds),
    bodyState: (body: CharacterBody) => body.state,
    bodyLies: (body: CharacterBody, head: string) => body.lies(head, layOf(body)).faceUp,
    bodyLiesX: (body: CharacterBody) => layOf(body).x,
    bodyLiesZ: (body: CharacterBody) => layOf(body).z,
    bodyLiesFacing: (body: CharacterBody) => layOf(body).yaw,
    pose: (jointCount: number) => createPose(jointCount),
    toRest: (pose: Pose, jointCount: number) => restPose(jointCount, pose),
    sample: (clip: AnimationClip, at: number, into: Pose) => sampleClip(clip, at, into),
    blend: (a: Pose, b: Pose, amount: number, into: Pose) => blendPoses(a, b, amount, into),
    blendSet: (tree: BlendTree, parameter: string, value: number) => tree.set(parameter, value),
    blendAt: (tree: BlendTree, at: number, into: Pose) => tree.evaluate(at, into),
    reel: (pictures: number, jointCount: number): PoseReel => {
      const reel = new Reel({ pictures });
      const track = reel.track(poseLanes(jointCount));
      return { reel, track, numbers: new Float32Array(track.width) };
    },
    record: ({ reel, track, numbers }: PoseReel, at: number, pose: Pose) => {
      if (!reel.begin(at)) return;
      packPose(pose, numbers);
      track.put(numbers);
    },
    showAgain: ({ reel, track, numbers }: PoseReel, at: number, into: Pose) => {
      if (!reel.seek(at) || !track.read(numbers)) return false;
      unpackPose(numbers, into);
      return true;
    },
    reelFrom: ({ reel }: PoseReel) => reel.from,
    reelTo: ({ reel }: PoseReel) => reel.to,
    motion: () => createRootMotion(),
    rootMotion: (clip: AnimationClip, joint: number, from: number, to: number, into: RootMotion) =>
      extractRootMotion(clip, joint, from, to, into),
    stripRoot: (clip: AnimationClip, joint: number, pose: Pose) =>
      stripRootMotion(clip, joint, pose),
    motionX: (motion: RootMotion) => motion.translation[0] as number,
    motionY: (motion: RootMotion) => motion.translation[1] as number,
    motionZ: (motion: RootMotion) => motion.translation[2] as number,
    motionTurnX: (motion: RootMotion) => motion.rotation[0] as number,
    motionTurnY: (motion: RootMotion) => motion.rotation[1] as number,
    motionTurnZ: (motion: RootMotion) => motion.rotation[2] as number,
    motionTurnW: (motion: RootMotion) => motion.rotation[3] as number,
    reach: (
      skeleton: Skeleton,
      pose: Pose,
      root: number,
      mid: number,
      tip: number,
      targetX: number,
      targetY: number,
      targetZ: number,
      poleX: number,
      poleY: number,
      poleZ: number,
    ) =>
      solveTwoBone(
        skeleton,
        pose,
        root,
        mid,
        tip,
        [targetX, targetY, targetZ],
        [poleX, poleY, poleZ],
      ),
  };
}
