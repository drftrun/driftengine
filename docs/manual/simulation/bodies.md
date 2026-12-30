---
title: A character's body
description: How far joints go, limbs that reach, hands kept out of a body and laid on it, falling and getting up again, and joints that break, all in one object.
packages: ['@driftengine/animation', '@driftengine/physics', '@driftengine/game']
covers: ['Animation']
areas: ['animation', 'physics']
---

# A character's body

A clip says where every joint is. What a body does with that is more: a knee bends one way, a hand
that reaches takes its arm with it, a palm on a hip lies flat on it, and somebody who is hit goes
on falling the way they ran. Each of those is a module of `@driftengine/animation` and can be used
alone. `CharacterBody` runs them together, in the one order in which none undoes another.

In the example somebody stands with their hands on their hips. Have them walk, or reach for a ball.
Then knock them down and watch them get up from how they lie, let an arm hang, or take one off.

For stairs, rails, ledges, blows and everything else that a person meets in a world, `PersonBody` has this
body in it: [People in a world](people-in-a-world.md).

<!-- run: body -->

## A person to begin with

```ts sample=body/main.ts#person
/** Somebody made out of nothing, and how far each of their joints goes, worked out from where the joints are. */
const figure = figureOf(personLook({ topColor: '#2f6f73', bottomsColor: '#2b2d36' }));
const { rig, mesh } = figure;
const rest = restOfRig(rig);
const skeleton = new Skeleton(SKELETON_JOINTS, rig.inverseBind);
const limits = new JointLimits(SKELETON_JOINTS, rest, limitsOfRig(rig), 'hard');
```

`figureOf(look)` makes a person out of nothing, dressed as `personLook` says: a mesh held by twenty
joints. A model of your own arrives as the same things, a skin's joints and its inverse binds, and
`bindPose(joints, inverseBind)` is how it was built.

## How far joints go

A limit is data, told in the joint's own frame as it is at rest, in degrees. There are two kinds. A
`hinge` turns about one line from `from` to `to`: a knee, an elbow, a toe. A `ball` swings its bone
into a room of four quarters, `toward`, away, aside and the other side, and twists about it. A
shoulder twists less behind a back than in front of a chest, and `twists` says that as a small grid
over the swing.

`personLimits(joints, rest, parts)` works all of them out for a person from where their joints are,
once you say which joint is which part. Its numbers were measured on people who were recorded, and
hold in fewer than one frame in a hundred of what others did.

`new JointLimits(joints, rest, limits, mode)` keeps a pose to them, with one mode for all of it or
one a joint: `hard` stops at the end, `soft` slows into it, `report` only says how far past each is,
in `past`, and `off` lets it go. `limits.apply(pose)` changes the pose in place and allocates
nothing. A joint that is past is brought to the nearest place it could be, and not back along the
way it came.

The same numbers hold everywhere: `solveTwoBone` and `solveChain` take them as `limits`, a ragdoll
is built from them, and DriftAnimator makes movements within them. A joint that nobody said a limit
of goes anywhere, as before.

An elbow is a ball that `folds`: how far it folds, how far out of that plane its bone goes and how far it turns over
are asked each by itself, and are the same at every fold. One room for all three let a bent elbow go where no elbow
goes and stopped a straight one. A person's folds by 155 degrees and turns over by 90 either way.

`freeAxes(joints, limits)` names every way of a joint that nobody said a limit of. A joint with a limit and one way
left free is mostly a slip of whoever wrote it, so a bake says those by itself.

**A leg has a reader of its own**, since a knee to its side is within every limit there is. `new HumanLegs(joints, parts,
rest)` keeps the ankle where it is and brings the knee round to where a person's goes, and `legs: true` has `PersonBody`
do it. Its `room` is how far most people's go: a thigh turned in 12 degrees and out 16, or 42 with the leg drawn up;
spread 30, or 45 drawn up; lifted 122. Give others for a dancer. Recorded people keep well within it: standing, nine
of ten are turned between -7 and 20 degrees and spread between 7 and 29.

## All of it in one object

```ts sample=body/main.ts#body
const hands = personHands(SKELETON_JOINTS, rest, PERSON_PARTS);
const body = new CharacterBody(skeleton, {
  rest,
  limits,
  doll,
  states,
  /* Solid, dressed as they are: a second of work, once. */
  touch: new BodyTouch(skeleton, solidOf(figure), hands, { limits }),
  limbs: { right: { ...hands.right, pole: [-1, -0.6, -0.6] } },
});
```

Everything but the pose they rest in may be left out, and what is left out is not done. Each frame,
write the animation into `body.pose`, say what reaches and what rests, and `show` it where the
character stands:

```ts sample=body/main.ts#frame
/** What they are animated into this frame, what of them reaches and what rests, and then all of it shown. */
function pose(now: number, dt: number): void {
  const isRising = rose < UP_IN;
  if (isRising) playMotion(rig, 'rise', ((rose += dt) / UP_IN) * 0.75, placed);
  else playMotion(rig, does === 'walk' ? 'walk' : 'stand', now, placed);
  body.pose.translation.set(placed.pose.translation);
  body.pose.rotation.set(placed.pose.rotation);
  if (does === 'reach' && !isRising) body.reach('right', ball, { ease: 0.04 });
  if (does === 'stand' && !isRising) {
    /* Brought about there first, elbows out: what rests is laid down from where it is. */
    for (const [joint, turn] of ELBOWS_OUT) body.pose.rotation.set(turn, joint * 4);
    body.rest('left', ON_LEFT_HIP);
    body.rest('right', ON_RIGHT_HIP);
  }
  body.show(model, dt);
}
/** Both arms with their elbows out, as an animator would leave them. */
const ELBOWS_OUT: readonly (readonly [number, number[]])[] = [
  [at('leftUpperArm'), [0.43, -0.29, 0.02, 0.86]],
  [at('leftLowerArm'), [-0.55, -0.4, 0.01, 0.73]],
  [at('rightUpperArm'), [0.43, 0.29, -0.02, 0.86]],
  [at('rightLowerArm'), [-0.55, 0.4, -0.01, 0.73]],
];
/** What each hand lies on, the part it is meant for first, and which way its fingers point: to their left, up and ahead. */
const ON_LEFT_HIP = { on: ['hips', 'leftUpperLeg', 'spine'], fingers: [-0.45, -0.75, 0.5] };
const ON_RIGHT_HIP = { on: ['hips', 'rightUpperLeg', 'spine'], fingers: [0.45, -0.75, 0.5] };
```

`show` has the limbs reach, holds the joints, lays hands down and keeps them out, turns what
follows another joint, and puts whatever is loose where it lies. That order matters. A limb that
reaches after its joints were held is past them again, and a joint that follows another has to
follow where that one ended up. Draw with `skeleton.palette` and the matrix you showed it by,
standing or not.

`reach` takes a place in the world and holds for that frame. Its `ease` lets a limb slow down as it
comes to its full length, so that an elbow does not snap straight, and `weight` does part of it.

## Falling, and getting up

```ts sample=body/main.ts#world
const world = new PhysicsWorld({ allowSleep: false });
world.addBody({ type: BODY_STATIC, shape: boxShape(20, 0.5, 20), y: -0.5, friction: 0.8 });
/** Their ragdoll, built from the same joints and kept to the same limits, and which of its joints gave. */
skeleton.applyPose(rest);
const doll = ragdollFromBones(world, PARENT, skeleton.world, {
  density: 985,
  limits: limitsOfRig(rig),
});
const states = new DollStates(doll);
```

A joint is the animation's or it is loose, and that is all that being hit, falling and getting up
are. `body.fall(world, { push })` lets go of all of them, at the speed they were going, so somebody
who is felled in a run falls along it. `body.loosen(world, joint)` lets go of one and what hangs
from it: the rest walks on and carries the arm. With `strength` a loose limb still tries for the
animation, limp at 0 and staggering at 0.2.

```ts sample=body/main.ts#events
/** What happens to them, once: the world is told, and the body does the rest. */
let lies = 0;
/** How long they have been getting up, and how long it takes them. */
let rose = Infinity;
const UP_IN = 1.5;
function strike(): void {
  isNew = false;
  if (happens === 'knocked down') {
    /* From the front, on top of however they were moving, so that they land on their back. */
    const hard = does === 'walk' ? -3.2 : -2;
    body.fall(world, { push: [hard * Math.sin(stands.yaw), 0.5, hard * Math.cos(stands.yaw)] });
    lies = 2.4;
  }
  states.set(world, at('leftUpperArm'), happens === 'an arm comes off' ? 'severed' : 'whole');
  states.set(world, at('leftLowerArm'), happens === 'an arm hangs' ? 'broken' : 'whole');
  if (happens === 'an arm hangs') body.loosen(world, 'leftUpperArm');
  if (happens === 'nothing') body.rise(0.6);
}
const lying: Lying = { x: 0, y: 0, z: 0, yaw: 0, faceUp: false };
function getUp(): void {
  /* Stood where they lie and as they will look, and brought up from there: how they lie is remembered in the world. */
  body.lies('head', lying);
  stands.x = lying.x;
  stands.z = lying.z;
  stands.yaw = lying.yaw;
  place();
  /* From how they lie into the motion that gets somebody up off their back, which is under way by the time it is all theirs. */
  body.rise(0.45);
  rose = 0;
}
```

`lies` says where they are, which way they will look once they are up, and whether they are on their
back, which is what a game chooses its motion by. `rise(seconds)` takes them back over that time
from how they lie. Put the character where it is to stand first: how they lie is remembered in the
world and does not move with it.

The world is stepped between the body's two halves of a tick:

```ts sample=body/main.ts#tick
body.beforeStep(world, dt);
world.step(dt);
body.afterStep(world);
```

With `solid: true` the ragdoll is in the world while they stand as well, carried along by the
animation, and `body.jointHit(index)` says which joint a ray found.

The fall is as reproducible as the pose it began from. A game that has to be the same on every
computer builds its ragdoll from numbers of its own run, and not from what was drawn.

## Joints that break

`DollStates` keeps each joint of a ragdoll `whole`, `broken` or `severed`. The second hangs by its
socket and goes anywhere. The third holds nothing, and what hung from it is a body of its own.
None ever gives unless it is told what it bears:

- `breaks` and `severs`, as a `pull` in newton seconds and a `turn` in newton metre seconds, in one
  tick. Lying still, a joint of an ordinary person bears up to 3.5 newton seconds, and up to 16 as
  they fall from standing.
- `wears`, above which every tick adds up, for a joint that is worn down.

`step` tells you of each that gives: which joint, how hard and where, for a sound and a rule of your
own. `states.set(world, joint, 'severed')` does it outright, `save()` is all of it in two bits a
joint, and `load` puts another body in the same pieces.

```ts sample=body/main.ts#pieces
/** The skin cut where the arm comes off, on the same skeleton, and what closes the cut. */
const cut = cutSkin(mesh, PARENT, at('leftUpperArm'));
cut.caps?.colors.set(cut.caps.colors.map((_, i) => [0.72, 0.66, 0.58][i % 3] ?? 0));
const whole = [renderer.createMesh(mesh)];
const inTwo = [cut.mesh, ...(cut.caps === null ? [] : [cut.caps])].map((one) =>
  renderer.createMesh(one),
);
```

`cutSkin(mesh, parents, joint)` cuts the skin along the line where either side holds half of it, so
the cut is smooth however coarse the triangles are. Both pieces are closed and stay on the same
skeleton, so one palette draws them wherever they lie. `caps` is what closes them, a mesh of its own
for a material of its own.

## Hands that touch

Every joint of an arm can be right and its hand be inside a coat. `bakeSolid(meshes)` makes somebody
solid, dressed as they are: how far any place near them is from their outside, and which joint that
part of the outside goes with. It is made once, takes a second or two, and answers in any pose.
Clothes with two faces are no trouble: their insides are left out, and layers count as one body. `litresOf(solid)`
says how much there is of somebody: about as many litres as they have kilograms, and more in a coat. One that is
hollow, which hands go through, is named as it is made.

`new BodyTouch(skeleton, solid, hands, { limits })` then does two things. It brings a hand or a
forearm that is too deep out to the surface, starting a little before it is needed and letting go
slowly. And it lays a hand on what it is said to rest on: the palm turns to what is under it, goes
round until the fingers point as they were told, comes down, and each finger closes until it
touches. `personHands(joints, rest, parts)` works both hands out.

That a hand rests is said, and never guessed from how near it is:

- `body.rest('left', { on: ['hips', 'leftUpperLeg'] })`, for a frame, like `reach`.
- `rests` in an `AnimationClip`: which hand, on which joints, from when to when. `touch.restIn(clip,
seconds)` asks for what is due.
- `of` rests it on somebody else, given their `BodyTouch` and where both stand.

A hand that rests holds on to what it lies on, so it stays there while they breathe and turn, and it
comes and goes over a quarter of a second. `touch.isLaid` says whether one still lies or is on its
way off.

**Arms that are crossed** are two hands that rest on each other's arm: each on the other's upper arm
and forearm, at the same time. Then neither is laid with its palm. Both forearms lie on the chest,
one over the other, each hand straight on from its forearm and in under the other arm. How, is worked
out from the body and its clothes, once, so an animation only has to bring the hands together in front of
them. The hand that comes to rest last is on top, and of two at once the one that is said last.
`touch.foresee('left', 'right')`, before a game begins, finds it for the left over the right and
saves the frame it would be found in.

Two bodies are kept out of each other the same way. `touch.keepOff(pose, { touch, model, mine })`
stops every limb at the other's skin, from its elbow or knee to its end: a fist that is animated
through a chest stops on it, on the side it came from. Make a `BodyTouch` of its own for it with
the arms and the legs, and call it for each of the two once both are posed. A third argument names
the joints that stop a limb, where that is not all of them: a blow that is not guarded brushes an arm
aside. `overlaps` says how deep
the two trunks are in each other, for a game that draws them a little apart.

Both arms cost 0.04 ms a frame while nothing touches. A hand that rests costs about a quarter of a
millisecond, and more in the first quarter of a second, while its place is looked for. For a clip that plays often, `settleClip(clip, touch)` works it out once and gives back a
clip with the hands already there.

## Told when it is made

A movement no body could do is best turned away when the model is baked. `checkClip` finds joints
that are past their ends, `checkTouch` finds a hand that is inside the body, one that should rest
and is in the air, and one that jumps, and `refuseClips` throws with all of it. `checkSkin` finds
hard parts that shrink because two joints share them.

`checkShown` asks the same of a movement as your game plays it: with the rules in steps, a hand bent onto
something, and frames that are not all as long as each other. It answers with a joint that turns another
way from one frame to the next, one that is off the way it was going, and one that stands still in one frame and
goes twice as far in the next:

```ts sample=snippets/people.ts#shown
/** A climb as the game plays it: the rules in steps, a picture between two of them, at four rates of pictures, two of them uneven. A build stops on what is past. */
export const climbIsShown = (begins: () => ShownPlay): void =>
  refuseClips(checkShown('climb', skeleton.joints, begins, { seconds: 1.4, degrees: 20 }));
```

The baker, a task of [`@driftengine/cli`](../content/cli.md), does the same from a file beside the model:

```sh
npx driftengine bake person.glb --limits body.json
```

```json
{
  "person": {
    "neck": "neck",
    "head": "head",
    "left": { "upperArm": "upperarm.L", "forearm": "forearm.L", "hand": "hand.L", "thigh": "thigh.L", "shin": "shin.L", "foot": "foot.L", "toe": "toe.L" },
    "right": { "upperArm": "upperarm.R", "forearm": "forearm.R", "hand": "hand.R", "thigh": "thigh.R", "shin": "shin.R", "foot": "foot.R", "toe": "toe.R" }
  },
  "solid": true,
  "rests": { "idle": [{ "hand": "left", "on": ["hips", "thigh.L"], "from": 0.4, "to": 3 }] },
  "mend": true
}
```

`limits` says a joint's own, `follows` has one joint go a share of another's turn, `free` lets a
joint go farther in one clip, an arm that hangs wrong in it, and `rigid` refuses a hard part that two
joints hold. Without `mend` a hand that is wrong stops the bake, and names the clip, the frame and
how far. What the baker knew goes into the container, and a reader finds it as `limits`, `follows`
and `solid` of a skin and `rests` of a clip.

## From DriftScript

A script is handed a `Body` its host built, as it is a blend tree, and runs it with functions of
`drift/animation`: `bodyPose` to write the animation into, `bodyReach` and `bodyRest`, `bodyShow`
once a frame, `bodyBefore` and `bodyAfter` round the world's step, `bodyFall`, `bodyLoosen`,
`bodyLies` and `bodyRise`. `holdJoints` keeps any pose to its limits.

## In a game made of files

A person has `joints`, anywhere, soft or hard, and `solid`, which keeps their hands out of them. An
animation says `free` and `rests`. Both are off until a game turns them on, but for a hand that an
animation says rests, which is laid down wherever it plays. See
[People, fights and races](../games/people-fights-and-races.md).
