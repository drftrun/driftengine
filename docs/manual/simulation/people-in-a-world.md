---
title: People in a world
description: Feet on stairs, hands on rails, blows, eyes, climbing, aiming and ponytails, told by what looks wrong with a character and what cures it.
packages: ['@driftengine/animation', '@driftengine/hair', '@driftengine/game']
covers: ['Animation']
areas: ['animation']
---

# People in a world

A clip is made on a flat floor, by itself, for a body of one size. In a game the floor is a staircase, the
rail is a hand lower, somebody is in the way, and the next movement begins in the middle of this one. What
is seen then is a foot in the stone, a hand beside the rail and an elbow across the room for one picture.

Each of those has a cure of its own in `@driftengine/animation`, and `PersonBody` has all of them, in the
one order in which none undoes another. This chapter goes from what you see to what cures it.

In the example one person goes up and down stairs with a hand on the rail, one hangs from a ledge and gets
up on to it, and one stands on a slope and is struck. All three are given movements made on a flat floor.

<!-- run: person -->

## All of it from one object

```ts sample=person/main.ts#person
const person = new PersonBody(skeleton, {
  person: PERSON_PARTS,
  rest,
  seed,
  skin: { meshes: [mesh], inverseBind: rig.inverseBind },
});
```

`person` says which joint is which part, and `rest` is the skeleton standing as it was built. With `skin`,
the meshes they are dressed in, they are also kept out of the ground by what they wear. Each frame, write
the movement into `pose`, say what reaches where, and `show` it:

```ts sample=person/main.ts#told
/** A palm on the rail from above and fingers round it, and what is so of them. Made once and not in every picture. */
const ON_RAIL = { palm: [0, -1, 0], fingers: [1, 0, 0.5], thick: 0.018 };
const WALKING = { stands: true, ground: onStairs, looksAt: AHEAD };
```

```ts sample=person/main.ts#walk
playMotion(rig, 'walk', now * 0.78, placed);
person.pose.translation.set(placed.pose.translation);
person.pose.rotation.set(placed.pose.rotation);
/* A little ahead of them on the rail, which goes up with the stairs: a palm on it from above, and fingers round it. */
RAIL[0] = STAIRS_X + 0.36;
RAIL[1] = evenly(z + 0.2) + 0.9;
RAIL[2] = z - LONG / 2 + 0.2;
person.reach('left', RAIL, ON_RAIL);
person.show(model, dt, WALKING);
```

`ground` is whatever your game asks its world for, looked for downwards from a height and answered in
metres, or not a number where there is nothing. Then draw with `skeleton.palette` and the matrix you showed
it by.

- `reach` sends a hand or a foot somewhere for one frame. A hand is told by its `palm`, which way that looks,
  and `place` is then where the rail is and not where a wrist would have to be. With `thick` its fingers close
  round it.
- `begins({ seconds })` when what you write from now on is another movement. This one goes on into it.
- `hit(place, by)` and `land(speed)` for a blow and a landing.
- `placed()` when they were put somewhere else. Farther than anybody goes in a frame it is done by itself.
- `body` is the `CharacterBody` in it, for falling, getting up and joints that give. See
  [A character's body](bodies.md).

## What you see, and what cures it

`PersonBody` does all of these but the ones marked with a star, which are yours to add where you want them.

| What you see                                                                                | What cures it                                           |
| ------------------------------------------------------------------------------------------- | ------------------------------------------------------- |
| A foot slides while it stands, goes back as it is picked up, or through the other leg       | `SteadyFeet`                                            |
| A foot is in the stair, or over it; hips jump from step to step; soles are level on a slope | `UnevenGround`, with `ground`                           |
| A knee, a back or a hand is in the floor                                                    | `OverGround`, with `skin`                               |
| An arm swings through a pose nobody was in as one movement goes over to the next            | `CarryOver`, by `begins`                                |
| A hand stops short with the arm out straight, or lies beside the rail                       | `reach` with `palm`, which is `ArmReach` and `HandTurn` |
| A hand is inside a coat, or jumps from the front of them to the side                        | `BodyTouch`, with `touch`                               |
| A hand is a hand's breadth somewhere else in the next picture                               | `CalmHands`                                             |
| A knee or an elbow falls out to the side, or changes sides                                  | limits, and `BendSide` for `solveTwoBone`               |
| A wrist is wrung, an elbow or a shoulder goes thin                                          | `helperJoints` \*                                       |
| They are hit and nothing of them moves but the clip                                         | `Jolt`, by `hit` and `land`                             |
| They look through whoever they talk to, or show nothing but the white of their eyes         | `AwakeHead`, and `AwakeEyes` with `eyes`                |
| Their face does nothing                                                                     | `AwakeFace` \*                                          |
| They stand like a statue                                                                    | `QuietBody`, `EasyStance`, `LimbWeight`                 |
| A ponytail stands out, goes through a shoulder or lies over a face                          | `HangingChain`, with `tails`                            |
| A weapon is aimed from the chest, a hand's breadth under the eye                            | `Aiming` with `eye` and `sights` \*                     |
| A blow misses whoever is taller                                                             | `OntoMark` \*                                           |
| Two of them stand in each other                                                             | `KeptApart`, then `BodyTouch.keepOff` \*                |
| Something looks wrong and you cannot say what                                               | `FigureWatch` \*                                        |

## Finding it

A clip can be right, and the slope, the rail and the blow each be right, and all of them together throw an
elbow across the room for one picture. So look at what is drawn, after everything is done to it:

```ts sample=snippets/people.ts#watch
/** In a test that plays the game, on what was drawn: every one of them is a sentence with the joint and the second. */
const watch = new FigureWatch(skeleton.joints, person, rest, { ground: () => 0 });
export function seen(shown: Pose, dt: number, stands: boolean, isCut: boolean): void {
  watch.see(shown, model, dt, { stands, isCut });
}
export const wrong = (): readonly string[] => watch.found().map(({ says }) => says);

/** Or a clip by itself, as it is brought in. */
export const wrongIn = (clip: AnimationClip): readonly string[] =>
  watchClip(clip, watch, rest).map(({ says }) => says);
```

`found()` names what leaps, races, shakes, slides, sinks, floats or is past where a joint goes, each once
for a joint, where it is worst, with the second it is at. Play your game in a test for a minute with it and
have the test fail with those sentences. Say when it is a cut, or it is taken for a leap.

**One good playback proves nothing.** A knee that falls out to the side may do so from one moment of the
stride in eight, and on one leg. Play what you check from several moments of it, on either foot first, and
at 30 pictures a second as well as at 144. And look at it, close and from two sides: a posture that nobody
would have is a number in no test.

## Hands

`ArmReach` puts a hand somewhere the way somebody does. The trunk leans and the shoulder comes along once
the arm is nearly out, the elbow goes where the wrist has it easy and not into the belly, and a hand is
turned over by its forearm:

```ts sample=snippets/people.ts#reach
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
```

A hand round a thing closes until it touches, each finger by itself. It is found once and laid over any
movement:

```ts sample=snippets/people.ts#grip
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
```

An arm that somebody else has hold of comes along by where it is held, with `LedLimb`. A hand that rests on
a hip or on somebody else is `BodyTouch`, in [A character's body](bodies.md).

### What your own solving has to know

`solveTwoBone` puts a hand or a foot on a place and takes three things in good faith:

- **A pole** says which way the middle points. Take it before anything bends the hips: told by the front of a
  thigh once the pelvis is tipped, it lies nearly along the leg, and the knee falls out to the side. Give a
  `BendSide` as `side`, one a limb, and the middle stays on the side it was on while the pole says nothing.
- **Limits**, or a knee bends whichever way the pole has it. Their zero is not the pose a skeleton was bound
  in. `personLimits` counts from how a body is made, a thigh half lifted and an arm held a little ahead, so
  the same numbers hold for a skeleton bound with its arms out and for one with its arms down.
- **`ease`** slows a limb over the last of its length, so that a knee does not snap straight. On a foot that
  stands that is seen as sliding: near full stretch it is drawn in by it, two to four centimetres. Leave it
  out for feet that hold.

Turn one joint and only what hangs from it has changed: `skeleton.applyPose(pose, joint)` resolves that limb
and nothing else, and `isPosed` has `solveTwoBone` do the same. A person has eighty joints, and an arm eight.

## Several things at once

An upper body can do something else than the legs, and one walk that goes ahead can go any way while the
body faces another:

```ts sample=snippets/people.ts#layers
/** From the waist up: a throw over whatever the legs do. */
const upper = new PoseLayer(skeleton.joints, 'spine');
const stride = new StrideTurn(skeleton.joints, person);
export function mixes(pose: Pose, thrown: Pose, share: number, goes: number, dt: number): number {
  /* `goes` is which way they walk less which way they face. Backwards the clip runs the other way about. */
  stride.step(pose, goes, dt);
  upper.over(pose, thrown, share);
  return stride.pace;
}
```

What is aimed has a frame of its own, between the shoulders and along the line, and the hands are put on
it. Told by the hand instead, it would swing with every stride:

```ts sample=snippets/people.ts#aim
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
```

With `eye`, where the eye is that they aim with, and `sights`, what they hold is before that eye: places on it
are told from the eye then, with the sights so far along +z.

A blow is made for somebody of one height. `OntoMark` brings it over onto whoever it is for, up, down and
across, and no nearer than it was made to go:

```ts sample=snippets/people.ts#mark
const fist = new OntoMark({ arm: right });
/** As the blow begins: where the hand is when it lands, which the clip says at that moment of it. */
export const strikes = (lands: ArrayLike<number>): void => fist.begin(lands);
export const goesOut = (
  pose: Pose,
  face: ArrayLike<number>,
  toLanding: number,
  dt: number,
): number => fist.step(pose, face, toLanding, dt);
```

These go into the pose before `show`.

## Blows and landings

```ts sample=snippets/people.ts#jolt
const jolt = new Jolt(skeleton.joints, person);
/** Where it lands in the world, and which way it goes: 1 long is the heaviest an ordinary person stands up to. */
export const struck = (at: ArrayLike<number>, by: ArrayLike<number>): void => jolt.hit(at, by);
export function shaken(pose: Pose, dt: number): void {
  jolt.step(dt);
  jolt.apply(pose, model);
}
```

It goes by where they are struck and which way. Struck in the face a head goes back over its neck. Struck in
the middle they fold over it. An arm gives by itself. Ten blows at once are no more than the heaviest of
them, and it is over in half a second. For one that fells somebody, let go of them with
`CharacterBody.fall`.

## At an edge

`OnEdge` is told where the edge is and not where the body is, so a hand that holds and a foot that is down
stay where they are, however your game moves the body meanwhile:

```ts sample=person/main.ts#edge
const atEdge = new OnEdge((climbs as Person).skeleton, PERSON_PARTS, (climbs as Person).rest);
const edge: Edge = { at: [0.2, LEDGE, -0.6], out: [0, 0, 1] };
const HANGING = { weight: 1, hasWall: true };
```

While they hang there, put the body `hangs` under the edge and `clear` of the wall. Moved along it, they go
hand over hand:

```ts sample=person/main.ts#hang
atEdge.hang(placed.pose, model, edge, dt, HANGING);
```

Then `begin` once, and `climb` with how far they are, from 0 to 1. In the end they stand `stands` in over
the edge:

```ts sample=person/main.ts#climb
if (!isUp) atEdge.begin(model, edge);
isUp = true;
/* The body goes there however the game has it go: up first, and then in over the edge. */
const over = Math.max(0, up * 2 - 1);
put(
  model,
  aside,
  LEDGE - atEdge.hangs * (1 - Math.min(1, up * 1.5)),
  -0.6 + atEdge.clear - (atEdge.clear + atEdge.stands) * over,
  Math.PI,
);
atEdge.climb(placed.pose, model, edge, up);
```

It does for any height, from a belt to a wall that is hung from.

## What hangs from them

A ponytail, a braid or the end of a belt is a row of joints. It is left behind and comes after, keeps its
length, is turned no farther than it may be, and lies on the body it hangs from:

```ts sample=snippets/people.ts#tail
const tail = new HangingChain(skeleton.joints, {
  joints: ['tail1', 'tail2', 'tail3', 'tail4'],
  bars: personBars(skeleton.joints, person, rest, outline),
});
export const swings = (pose: Pose, wind: ArrayLike<number>, dt: number): void =>
  tail.step(pose, model, dt, { wind });
```

Hair that is drawn hair by hair goes as one with the same joints: `tieLocks` says which of it hangs by them,
`tiedJoints` where they have gone, and `hair.tell` hands it on before `hair.move`.

## A face

`AwakeFace` answers with eight numbers from 0 to 1 for how it is with somebody and what happens to them: they
screw up their eyes at a bang, bare their teeth as they are hurt, breathe through their mouth after a run and
are never quite still. Which shape of your mesh each of them is, is yours to say:

```ts sample=snippets/people.ts#face
const face = new AwakeFace(3);
/** The shapes of the mesh, in its order. */
const SHAPES = ['blink', 'jaw', 'smile', 'glare', 'bare'] as const;
const weights = new Float32Array(SHAPES.length);
export function feels(runs: number, isHit: boolean, dt: number): Float32Array {
  if (isHit) face.hurts(0.8);
  face.step(dt, { effort: runs });
  face.into(SHAPES, weights);
  return weights; // for renderer.setMorphWeights
}
```

## Skin that keeps its size

A vertex that two joints share goes to the sum of two turns, which is smaller than either. At a hundred and
thirty degrees it is less than half. The remedy is joints in between that go part of the way, which most
models come without. `helperJoints` puts them in, from where the joints are:

```ts sample=snippets/people.ts#helpers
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
```

The baker does the same with `"helpers": true` beside `person` in the file that `--limits` names. Apply the
followers after everything that turns a joint, and before the skeleton is posed.

`PoseShapes` drives shapes of a mesh by a pose: knuckles that come out as a hand closes.

## Bringing in a movement

A recording or a bought clip is of somebody else's skeleton. What is to be done to it, in the order in which
each has what it needs:

1. `PersonRetarget` puts it on yours. It goes by which way the bones point, so either may be bound with their
   arms out or down, with any number of joints in the back. Feet that stood go on standing, for legs of any
   length, and collar bones go with the arms where the recording knows of none.
2. `personLimits` and `checkClip` say where it goes past what a body does.
3. `bakeSolid` makes them solid as they are dressed, and `personHands` finds their hands, for a `BodyTouch`.
4. `settleClip` has hands out of the body, and on it where the clip says they rest, evened out over the whole
   clip. Legs, hips and back are left as they were: thighs brush in everybody who walks, and pushed apart
   they sway.
5. `watchClip` says what is left.

```ts sample=snippets/people.ts#retarget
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
  const settled = settleClip(own, touch, { rest });
  return { clip: settled, wrong: watchClip(settled, watch, rest).map(({ says }) => says) };
}
/** And once more with left for right. */
export const mirrored = (clip: AnimationClip, theirs: RetargetPerson): AnimationClip =>
  retargetPersonClip(
    clip,
    new PersonRetarget(theirs, { joints: skeleton.joints, rest, person }, { isMirrored: true }),
  );
```

`cutSkin` is for another day: it cuts somebody's skin at a joint, for an arm that comes off.

## In a game made of files

People in the Studio have all of this without being asked. They stand on stairs and slopes with their feet,
fold and reel with a blow, give at the knees as they land, and look at whom their head turns to. `Steady
feet`, `Weight`, `Awake` and `Breathes`, under Alive, say how much. See
[People, fights and races](../games/people-fights-and-races.md).
