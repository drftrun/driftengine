# @driftengine/animation

Skeletons, clips, poses, and the graphs over them.

**Cost: 15.5 KB gzipped on top of core, and 40.4 KB more for a whole person in a world.** Measured by `scripts/size-gate.test.mjs`, which fails if it
drifts more than 3% — the number is derived from the same floors that gate asserts, so a README
quoting a stale one is a red suite rather than a thing somebody notices.

## What it is

A `Skeleton` resolves a `Pose` into a skinning palette. A clip is **sampled as a pure function of a
time you supply** — `sampleClip(clip, seconds, out)` reads no clock of its own, which is what lets an
animation be part of a replay rather than something layered on top of one. Above that: `blendPoses`
and additive layers, a `BlendTree`, a crossfading state machine over parameters you name, two-bone
IK, morph targets, retargeting by joint name, root motion, and **secondary motion** —
`sampleSpring(settings, anchorAt, seconds, out)` for one damped spring and `sampleSpringChain` for a
chain of them, which is hair, a coat, an antenna or a chain reacting to what the subject is doing.

`poseLanes`, `packPose` and `unpackPose` lay a pose out for core's `Reel`, which keeps the last seconds of
what was drawn and shows any moment of them again: limbs bend round their joints between two pictures,
forwards or backwards, with nothing simulated twice.

Skinning and morphing run on both backends as vertex-shader permutations, so **a mesh with no rig
carries none of their instructions**. glTF's skins, animations and morph targets import, and `.drft`
carries them.

## A body that is alive

Five classes that put right what no clip can know, over any pose of a person and after everything else has posed it. Each is of use
without the others, allocates nothing, and leaves a pose as it was to the last bit where it is asked for nothing.

```ts
const ease = new EasyStance(joints, parts, restPose, { seed });
const quiet = new QuietBody(joints, parts, restPose, { seed });
const feet = new SteadyFeet(joints, parts, restPose);
const weight = new LimbWeight(joints, parts);
const head = new AwakeHead(joints, parts, seed);

ease.step(pose, dt, { amount: hasNothingToDo ? 1 : 0, pace: 1 });
quiet.step(pose, dt, { amount: 1, worn: 0, stands: true, firm: 0 });
feet.step(pose, worldMatrix, dt, { on: true, left: 0, told: null });
weight.step(pose, worldMatrix, dt, { amount: 1, loose: 0, firm: 0 });
head.step(pose, worldMatrix, dt, { awake: 1, follows: 1, to: someone });
skeleton.applyPose(pose);
```

- **`EasyStance`** stands whoever has nothing to do on one leg, that hip up and the shoulder over it down, and after a while on the other. It goes by where
  the weight of the body is, so a pose that is on one leg already is not sent farther, and hands on a hip go along with it.
- **`QuietBody`** is what never stops: a breath, weight that goes from foot to foot, a hand that turns over and takes hold again. How far each part goes
  was measured on people standing as still as they could, and a part that is busy already gets none of it.
- **`SteadyFeet`** holds a foot that stands to its place on the ground while the body turns, shifts or is pushed over it, and steps
  when the body has gone too far. One movement goes over into the next by the feet's places and not by the turns of the legs. `putBack` has
  them there again once joints were kept to their limits or the body was moved, which take a standing foot along.
- **`LimbWeight`** lets the head and the limbs go after the movement on springs in the world, a little on the feet and a lot in the
  air. The movement is what they come back to, so nothing can shake, and they cannot meet the ground either: that is a ragdoll's.
- **`AwakeHead`** gives a head small looks of its own, slower over a body that stands still, and turns it after a place, as far as a neck goes without
  the body.

About 15 microseconds a person a frame for all five. **They belong to the picture**: what a simulation asks of a pose it asks before
them. On a lift, the matrix is the body's from the lift, or the feet are left behind by it.

## A body that does what bodies do

- **`JointLimits`** keeps a pose to how far joints go: a hinge for a knee, and for a shoulder a room that is its own each way and a twist that depends on
  where it points. The numbers are data, worked out for a person by `personLimits`, carried by a skin in its container, and the same ones a
  ragdoll and `solveTwoBone` take.
- **`BodyTouch`** keeps hands out of a body and lays them on it, palm, fingers and elbow, on a grid that `bakeSolid` makes once of the meshes somebody is
  dressed in. That a hand rests is said, by a clip or by the game, and never guessed. It holds on to what it lies on. Two hands that
  rest on each other's arm are arms that are crossed, on the chest and in under each other. And it keeps limbs out of somebody else: a fist stops at whom it hits.
- **`JointFollowers`** has one joint go a share of another's turn, a pad with half of an arm, with none of the shrinking that two weights give it.
- **`cutSkin`** cuts a skin where a limb came off into two closed pieces on the same skeleton. **`skinInSight`** and **`withoutHidden`** leave out only what of a skin nobody can ever see under clothes.
- **`CharacterBody`** runs all of these and a ragdoll in the one order in which none undoes another.

```ts
const body = new CharacterBody(skeleton, { rest, limits, touch, doll, limbs });
sampleClip(walk, seconds, body.pose);
body.reach('right', handle);
body.rest('left', { on: ['hips', 'thigh.L'] });
body.show(worldMatrix, dt);
```

`checkClip`, `checkTouch` and `checkSkin` find what no body could do, for a build, `fitClip` puts a whole clip on a body it was not made on, and `settleClip` mends what a hand does wrong. The manual's page is
[A character's body](../../docs/manual/simulation/bodies.md), and its example `examples/body/`.

## A person in a world

- **`PersonBody`** takes a clip each frame and does everything else to a person, in the one order that works: over from the movement before, feet held and laid on the ground as it
  is, hands and feet sent somewhere, blows and landings, joints, hands out of the body, nothing in the floor, eyes, and whatever hangs from them.
- **`UnevenGround`** walks stairs and slopes with calm hips and every foot on its step, however a game takes the body up. **`OverGround`** keeps the rest of them out of the ground by what they wear.
- **`ArmReach`** and **`HandTurn`** put a palm on a rail and close a hand round it, with the trunk's help and an elbow that has it easy. **`Grip`** closes a hand on anything, and **`Pinch`** holds a card between thumb and fingers, turned to whoever reads it.
- **`CarryOver`** goes on into the next movement with the speed of the last. **`PoseLayer`**, **`StrideTurn`** and **`Aiming`** have an upper body do another thing than the legs.
- **`Stoop`** goes down for what lies on the ground, on feet that stay, and **`FreeArm`** has an arm hang or lie on a thigh that has nothing to do.
- **`OnEdge`** hangs from a ledge, goes along it and gets up on to it, at any height, from standing or from a run. **`OntoMark`**, **`KeptApart`** and **`LedLimb`** are for two people.
- **`Jolt`** is a blow that runs through a body, **`HangingChain`** a ponytail that lies on a back, **`Momentum`** the last word on every joint and **`CalmHands`** on a hand, **`AwakeEyes`** and **`AwakeFace`** what they see and feel.
- **`helperJoints`** gives a skin joints in between, so that a wrist is not wrung. **`PersonRetarget`** brings a movement over from any other skeleton.
- **`FigureWatch`** and **`watchClip`** find what nobody does, in sentences, for a test to fail with.

The manual's page goes from what looks wrong to what cures it: [People in a world](../../docs/manual/simulation/people-in-a-world.md). Its example is `examples/person/`.

## Things that cost time before they were written down

**A blend needs a bind pose and does not take one.** `blendPoses(a, b, t, out)` has no bind-pose
parameter — the bind pose belongs to `BlendTree`, which allocates its own scratch poses. Reaching
for one on `blendPoses` is reading a paraphrase rather than the signature.

**Nothing here allocates per frame, and `out` is why.** Every sampler and every blend fills a
caller-owned target. A version returning a fresh `Pose` reads better and allocates one per joint per
frame, which is the shape `AGENTS.md` forbids in a hot path.

**Root motion is two calls and it is a mistake to make only one of them.**
`extractRootMotion(clip, rootJoint, fromSec, toSec, motion)` answers how far the root travelled, in
the root's own frame at `fromSec`, so you apply it as `position += worldRotation * motion.translation`
and `worldRotation = worldRotation * motion.rotation`. Then `stripRootMotion(clip, rootJoint, pose)`
pins the pose's root to the clip's value at time zero. **Extract without stripping and the character
moves twice, at exactly double speed, with nothing failing.**

Loops are accumulated rather than subtracted, which is the part you would otherwise have to write
yourself and get wrong: sampling the root at both times and subtracting answers a full stride
_backwards_ every time the clip wraps. What it gives up is a vertical bob authored on the root —
that leaves the pose with everything else and becomes motion you apply, so if your height is owned
by a physics controller and you ignore `translation[1]`, the bob is in neither.

**Secondary motion is sampled, not advanced, and that is what it is for.** `sampleSpring` takes a
time and an `anchorAt(t, out)` that must itself be a pure function of the time it is handed. It never
carries state between calls, so dragging a playhead backwards gives the same pose the forward pass
gave. The cost is arithmetic per sample instead of per frame: about ninety substeps of a four-multiply
2x2 for one spring, paid in whichever direction the caller is moving.

**`anchorAt` is called at times before the one you asked for**, going back `springSettleSec(settings)`
— which is how long the spring takes to forget, `-ln(1e-3) / (ζω)`. An anchor that reads a clock, or
that answers differently on a second call for one time, breaks the property silently. If yours comes
from a clip, sample the clip at the time it is handed.

**Damping of exactly 0 throws, and that is not a validation nicety.** An undamped spring rings
forever, so no lookback is long enough to sample it purely and there is no honest answer to return.
Anything above zero forgets. 1 is critical damping, which never overshoots; above 1 sags in.

**A chain is `sampleSpringChain`, and it is not the same as calling `sampleSpring` per link.** Each
link's anchor is where the link above it actually is — lagging and overshooting — so a chain
remembers longer than any of its links and needs `springChainSettleSec`, which is longer than
`springSettleSec` and grows with depth. It also has to march on one grid: evaluating a link on its
own would need its parent at every substep and the grandparent at every substep of each of those,
which is `steps^depth` anchor calls for the same answer.

## Where to start

`sampleClip` into a `Pose`, `Skeleton.palette` out of it, and `applyPoseToNode` for a rig you want to
drive without skinning at all.

Part of [DriftEngine](../../README.md). See [`docs/ARCHITECTURE.md`](../../docs/ARCHITECTURE.md)
for how the packages divide, and why some features are compiled into core on demand instead.
