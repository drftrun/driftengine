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
/* By how steep it is where they walk. A round of both feet goes so far then, and no foot slides. */
gone += (PACE * dt) / goes;
goes = playGait(rig, 'walk', gone, person.slope, placed);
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
| They go down a stair with long strides and their heels kicked up, as they run on a floor    | `playGait` \*, by `slope`                               |
| A knee, a back or a hand is in the floor                                                    | `OverGround`, with `skin`                               |
| An arm swings through a pose nobody was in as one movement goes over to the next            | `CarryOver`, by `begins`                                |
| A hand stops short with the arm out straight, or lies beside the rail                       | `reach` with `palm`, which is `ArmReach` and `HandTurn` |
| A hand is inside a coat, or jumps from the front of them to the side                        | `BodyTouch`, with `touch`                               |
| A leg, a back or a head is turned another way in the next picture, and nobody said why      | `Momentum`                                              |
| A hand is a hand's breadth somewhere else in the next picture                               | `CalmHands`                                             |
| A hand or an elbow is somewhere else in the next picture, for it was told another goal      | `CarryGoal` \*                                          |
| A knee jerks as its foot passes close to its own hip, in a climb that is worked out         | `EvenAhead` \*                                          |
| They go forward in jolts at 144 pictures a second, and evenly at 60                         | `BetweenSteps` \*, found by `checkShown`                |
| A knee or an elbow falls out to the side, or changes sides                                  | limits, and `BendSide` for `solveTwoBone`               |
| A wrist is wrung, an elbow or a shoulder goes thin                                          | `helperJoints` \*                                       |
| They are hit and nothing of them moves but the clip                                         | `Jolt`, by `hit` and `land`                             |
| A card stands on a fist, or is read with the wrist bent back                                | `holds`, with a `pinchOn`                               |
| They pick something up, or read it, and look over it                                        | `minds`, beside `looksAt`                               |
| They look through whoever they talk to, or show nothing but the white of their eyes         | `AwakeHead`, and `AwakeEyes` with `eyes`                |
| Their face does nothing                                                                     | `AwakeFace` \*                                          |
| Their mouth is still while they speak                                                       | `Speaking` \*                                           |
| They stand like a statue                                                                    | `QuietBody`, `EasyStance`, `LimbWeight`                 |
| A ponytail stands out, goes through a shoulder or lies over a face                          | `HangingChain`, with `tails`                            |
| A weapon is aimed from the chest, a hand's breadth under the eye                            | `Aiming` with `eye` and `sights` \*                     |
| A blow misses whoever is taller                                                             | `OntoMark` \*                                           |
| Two of them stand in each other                                                             | `KeptApart`, then `BodyTouch.keepOff` \*                |
| A foot is in a wall they stop at                                                            | `SteadyFeet`, with `wall`                               |
| They kneel with both knees in the air                                                       | `ownPlaces`, as the pose comes in                       |
| They climb through a low ceiling                                                            | `edgeBefore` \*, before `OnEdge`                        |
| A knee or an elbow twitches with every breath of somebody who stands                        | `settle` and `overBy` in what you put right yourself \* |
| A knee flies round as a leg goes straight out to the side or straight up                    | `HumanLegs`, with `legs`                                |
| A hand is folded against a chest, or short of a handle, and nothing says so                 | `lacksOf`, and `reaches` for the watch \*               |
| Something looks wrong and you cannot say what                                               | `FigureWatch` \*                                        |

### A hand that is told another goal

`CarryOver` has a movement go on into the next. A hand that you send to a place yourself goes by a goal, and
when that is another place from one frame to the next, `CarryGoal` has it go on from where it is, with the
speed it had. A goal that only moves is followed at once, however fast:

```ts sample=snippets/people.ts#goal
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
```

### Stairs have a gait of their own

A run made on a floor has strides as long as three treads and a heel that comes up to the hip. On a stair that is
wrong however well each foot is put down. The engine has four more gaits for it: `walkDown`, `walkUp`, `runDown`
and `runUp`, with short quick steps, feet that go close over the edges, and hips that keep to the line of the
stair. `playMotion` plays them by name.

`playGait` chooses for you. It is told how steep the ground is, which `PersonBody` knows as `slope`, and poses the
flat gait, the one for stairs, or some of both. A round of both feet goes less far on a stair, so it answers how
far, and you go on by that before the next picture:

```ts sample=person/main.ts#walk
/* By how steep it is where they walk. A round of both feet goes so far then, and no foot slides. */
gone += (PACE * dt) / goes;
goes = playGait(rig, 'walk', gone, person.slope, placed);
person.pose.translation.set(placed.pose.translation);
person.pose.rotation.set(placed.pose.rotation);
/* A little ahead of them on the rail, which goes up with the stairs: a palm on it from above, and fingers round it. */
RAIL[0] = STAIRS_X + 0.36;
RAIL[1] = evenly(z + 0.2) + 0.9;
RAIL[2] = z - LONG / 2 + 0.2;
person.reach('left', RAIL, ON_RAIL);
person.show(model, dt, WALKING);
```

Up to a rise of one in seven nothing changes, and from three in eight it is all stairs. A single step is walked over
with the flat walk. For somebody of another height, multiply what it answers by their height over 1.75.

### A movement that is known when it begins

A climb, a step over a log, a reach for a handle: worked out from a few places, its knees and elbows jerk where
those change. What evens a limb as it goes comes late. `EvenAhead` looks both ways, since it is told the whole of
it at once, and puts each foot that stands back to where you had it:

```ts sample=snippets/people.ts#ahead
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
```

### Something thin between their fingers

`reach` with `thick` shuts a hand round a bar. A card, a key or a letter is held another way: it lies along the
first fingers and the thumb presses on it. `pinchOn` finds that once, for one hand and one thickness, and
`fleshOf` measures how thick the fingertips are on what is drawn.

```ts sample=snippets/people.ts#reads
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
```

- `reads` is `'eyes'` for their own, or a place, for somebody they show it to. The forearm rolls and the wrist
  bends as far as those go without being asked, and what is left is read at a slant, as everybody does.
- **`at` decides how natural it looks.** Elbow height, some forty centimetres ahead, is where people read:
  there the wrist is straight. Held up before the face it is not, whatever turns it.
- How the thing stands in the pinch is found once, for the wrist, as the reading begins. Give it an `angle`
  where it only goes one way.
- Their head goes down to it by itself. For anything else they are on, what a hand is about to pick up, give
  `minds: 1` beside `looksAt`. Without it `looksAt` is a glance.

### Nothing of them leaps

`begins` says that another movement starts. `Momentum` is for the leap nobody announced: a state that changed
in the middle of a stride, a target that jumped. Each joint goes on as it was going and is where it is told a
third of a second later. What is smooth goes through to the last bit. Feet that stand and hands that have
hold of something stay where they are while the rest comes after.

`leaps` says how sudden is sudden. It is 3 unless you say, which no blow is over. For somebody who only walks
and runs set it to 1, and smaller leaps are caught as well. Limbs you name in `firm` do as they are told.

It counts. `person.momentum.caught` is how often it had to, and `who` is the joint it was last. In somebody
who walks and stands that is 0, so have a test read it: a number there is a leap further up that you can now
go and find.

### Rules that turn them faster than anybody turns

Whoever plays wants to go the other way now, so rules turn somebody round in a fifth of a second, and both of their feet
whirl under them. Give `turns: 540` in the options of `PersonBody`, in degrees a second: they are drawn on their way
round while the game has them there already, and their feet step under them. Leave it out for somebody who aims with all
of themselves, or bring their upper body round by itself.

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

To mend something you may want all of it: `onFault` in the options is told of each of them in every picture as it is
seen, with one object that is used again, so write down what somebody was doing right there.

Three more are what nobody finds by looking at places:

- **`jerks`** is a joint that turns another way from one picture to the next. A knee that spins about its own
  shin moves nothing and is what everybody sees. A walk has six degrees of it, a run eleven and a hard blow
  twenty-eight, so thirty is let by. Give `see` the pose your game asked for as `told`, and what a recording had
  of its own is not asked after. For somebody who only walks, `lets: { jerks: 12 }` finds more.
- **`limps`** is hips that come lower on one foot than on the other, or one foot that stands farther out, step
  after step, on level ground.
- **`crosses`** is a foot that carries them on the other foot's side of their hips. From the front both legs are
  a bow.

**One good playback proves nothing.** A knee that falls out to the side may do so from one moment of the
stride in eight, and on one leg. Play what you check from several moments of it, on either foot first, and
at 30 pictures a second as well as at 144. And look at it, close and from two sides: a posture that nobody
would have is a number in no test.

### Somebody who holds still

What is let by of somebody who moves hides all that is wrong with somebody who does not. Thirty degrees and four
centimetres are right for a run, and a knee that twitches by four millimetres with every breath is nowhere near them,
and seen by everybody. Tell `checkShown` from when on they hold still:

```ts sample=snippets/people.ts#still
/** Somebody who comes to a stand and holds still from two and a half seconds on: nothing of them may twitch. */
export const holdsStill = (begins: () => ShownPlay): void =>
  refuseClips(checkShown('waits', skeleton.joints, begins, { seconds: 8, still: { from: 2.5 } }));
```

From then on no joint may go more than a millimetre and a half farther in a sixtieth of a second than in the one
before. Have them walk there first and begin a second after they stopped, since what shakes was mostly put there by
the way they came. Try a floor, a slope and a stair, and both 57 and 110 pictures a second.

### Two orders

What somebody did before is still in them: a foot on its way, a spring that has a speed. A run and a kneel can each be
right by itself, and a run out of a kneel throw a leg.

```ts sample=snippets/people.ts#orders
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
```

`checkShownMoves` plays them on one body without beginning anew, in the order you tell them and then the other way
round, and says with each finding which order it was in. One that is alone is played twice. Give `orders` for those
that your game has. A body here is what plays a named movement: `plays(name)` once, and `show` in every picture.

### A place nobody can reach

A hand that is sent where it cannot be is drawn as near as it comes, so no picture says that something is missing. The
watch does, once it is told:

```ts sample=snippets/people.ts#reaches
/** Beside what is drawn, by how much a hand cannot be where it was sent. */
export function seenReaching(watch: FigureWatch, person: PersonBody, dt: number): void {
  watch.see(person.shown, model, dt, {
    stands: true,
    reaches: [{ name: 'the hand on the door', lacks: person.lacksOf('right') }],
  });
}
```

`misses` is what it finds, too far and too near by themselves, from a centimetre on.

### A pose nobody ever stood in

A pose can break no rule and still be strange: an arm out behind them, a trunk bent one way over legs that go the
other. `PoseRarity` finds those by the clips your game has. It ships no data of its own.

```ts sample=snippets/people.ts#rare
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
```

`of(pose)` answers for the `whole` of them and for the `trunk`, `leftArm`, `rightArm`, `leftLeg` and `rightLeg` by
themselves, so a test can say which arm it is:

- **`inAHundred`** is how many of a hundred of the gathered poses are as far from the others as this one is. At 100
  it is a pose like many. At 1 it is as rare as the rarest hundredth of what you gave it. At 0 it is farther from
  all of them than any of them is.
- **`far`** is how far it is from the nearest, in degrees. A shoulder counts for more than a wrist.

What the left does is known of the right, and which way they face is not asked. A clip you look over that is one of
those you gathered is measured by the others and by itself two seconds off, so it does not find itself everywhere.

**Rare is not wrong.** A hard blow, a fall and a high kick are rare and as they should be. Use it to find the ten
pictures of a minute that are worth a look, and never to refuse one. Give it all the clips you have: by a walk
alone, everybody who sits is strange.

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
What somebody has on them is as solid as they are: a holster, a bag, a belt with pouches. `wornThings` makes boxes of
them, each on its joint, as a mesh that goes into `bakeSolid` beside the body, and hands go round those as well.

Of two people, show whoever is held first and whoever holds them after: a hand is laid on somebody where they are,
and until they were shown that is where they were in the last picture.

### Down for something on the ground

A hand sent to the floor takes them down for it, on feet that stay: hips and knees first, the pelvis upright and
the small of the back bent, as far as it needs and no farther. A table bends nobody.

```ts sample=snippets/people.ts#takesUp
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
```

The hand that is not sent lies on their knee meanwhile. `stoops: 0` leaves them standing, for somebody who only
points at it. Let `weight` come over half a second or more, and go again the same way.

### Down on one knee

A kneel is three things in turn: they walk there, **stand for three tenths of a second** so that both feet arrive,
and go down over six tenths. Set down in one step they are on their knees with their feet on the way.

```ts sample=snippets/people.ts#kneels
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
```

`ownPlaces` says that the pose is one that has its feet somewhere of its own. Whoever only stands is let by ten
centimetres and thirty degrees before a foot steps, or they would step all the time, and a kneel from close by would
leave both feet where they are and both knees in the air. At 1 it is two and a half centimetres, and each foot takes a
small step, one after the other. Bring it up with the pose. `kneel` and `crouch` are movements of the engine's own
people and say it by themselves, in a game made of files as well. Sitting on heels, a machine that is worked with a
foot and a stance on a board are poses of the same kind.

### An arm that is left over

Give one hand of a movement for two something of its own, and the other goes on with half of what it did. That is a
hand in the air that holds nothing, and it is seen at once. `person.frees('left', { weight })` in each picture has it
hang as the arms of people do who only stand, a little out and with its palm to the thigh. With `on: 'thigh'` its palm
lies there, of somebody who sits, kneels or is down on their heels.

- **Ask first whether that hand holds something.** It is left where it is then.
- Let `weight` come over a third of a second. What lies on a thing lets go of it before the arm begins to swing, or
  its fingers go through that on their way.

### An arm from one pose into another

Two poses blended joint by joint take a hand from a belly to a hip in a bow, and halfway it is in the body. `LimbBlend`
goes by where the hand and the elbow are. Blend the two poses as ever, and then have it do the arm:
`leftArm.blend(pose, folded, hanging, t)`.

An arm that is all but straight says little of where its elbow points, so the least thing has it on the other side. Tell
`LedLimb` or `OntoMark` with `fold` which way it goes, in the space of its upper bone, for as long as that is so.

### What your own solving has to know

`solveTwoBone` puts a hand or a foot on a place and takes three things in good faith:

- **A pole** says which way the middle points. Take it before anything bends the hips: told by the front of a
  thigh once the pelvis is tipped, it lies nearly along the leg, and the knee falls out to the side. Give a
  `BendSide` as `side`, one a limb, and the middle stays on the side it was on while the pole says nothing.
  For an elbow that is to go on bending the way it does, say `keepsBend: true` and do not give the elbow itself as
  the pole: that is a place in the room, and may stand on the far side once the arm has been swung to its target.
- **Limits**, or a knee bends whichever way the pole has it. Their zero is not the pose a skeleton was bound
  in. `personLimits` counts from how a body is made, a thigh half lifted and an arm held a little ahead, so
  the same numbers hold for a skeleton bound with its arms out and for one with its arms down.
- **`ease`** slows a limb over the last of its length, so that a knee does not snap straight. On a foot that
  stands that is seen as sliding: near full stretch it is drawn in by it, two to four centimetres. Leave it
  out for feet that hold.

Turn one joint and only what hangs from it has changed: `skeleton.applyPose(pose, joint)` resolves that limb
and nothing else, and `isPosed` has `solveTwoBone` do the same. A person has eighty joints, and an arm eight.

**Take the pole from the pose, and from nowhere else.** Told from straight ahead of the body for a foot that is sent
and from the movement for one that is not, a knee is in two places, and goes from the one to the other in the picture
where you begin or end. `kneePole` reads it off the pose there is, blended or not. For a leg that is all but straight,
within seven centimetres of the line from hip to ankle, it comes over to where the thigh faces, little by little.

```ts sample=snippets/people.ts#lacks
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
```

`lacks` is by how much a limb cannot be there. An unreachable place still gives a picture: too far, and the arm is out
straight short of it; too near, and it is folded as far as it folds and the hand is somewhere else. An arm of 27 and 22
centimetres whose elbow stops 40 degrees before shut reaches nothing nearer than 17. Both bodies answer the same with
`lacksOf('right')`.

### Putting something right without a twitch

Whatever you correct yourself, two things make it be seen.

- **Leaving it while it is small.** Off by less than two millimetres is let by, comes to two millimetres, and is put
  right all at once; with every breath it comes and goes. `overBy(by, wide)` is what is past a limit without a corner
  where that begins: nothing well before it, all of it well after. A leg that is nearly straight makes ten times as much
  of whatever its foot is off by, at its knee.
- **Beginning at full speed.** A share of what is left in every picture is quickest in the first one. `settle` and
  `Settling` begin from rest, never go past, and are worked out, so thirty pictures a second and a hundred and
  forty-four come to the same.

```ts sample=snippets/people.ts#settles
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
```

What has to be there in this very picture, a hand on a rail, is put there. What led to it settles. And a search by
halves has to go on to a hundredth of a millimetre, or end in a straight line between the last two: in steps of a
tenth of one a knee moves by two.

### A foot stops before a wall

A stride knows nothing of what is before it, so whoever stops at a wall has the foot that was ahead in it. Say what
stands in the way and it comes down before it, beside it where they turn about, and is slowed and not stopped at once:

```ts sample=snippets/people.ts#wall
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
```

It is asked twice a foot, at the height of a shin, since what is lower than that is ground. Hands and knees are not
kept out of a wall by it. Whoever is led by `SteadyFeet` alone gives it the same `wall`, and people in games made of
files have it from everything that is solid and stands still.

### A foot that something of yours moves

A belt, ice, a shove: `person.moves('left', x, z)`, or `moves` of a `SteadyFeet` of your own, says that a foot was taken so far over the ground and is there
from now on. All that is remembered of it goes along. Moved in the pose alone, it is back in the next picture.
What holds a leg aside in every picture anew needs `putBack` after it instead.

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

`edgeBefore` finds the one before somebody in a `PhysicsWorld`, and measures the air on both sides of it. Room on top
is half of it: they are over the edge with head and back before any of them is in over it, so what hangs low on the
side they come from is in their way as well.

```ts sample=snippets/people.ts#ledge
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
```

`before` and `above` are how much air there is, up to what they need, and `hasWall` is what `hang` asks for. An edge
without the room is still one to hang from.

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

It does for any height, from a belt to a wall that is hung from, and from standing, walking or a run.

- **It sets out from the whole person as they were drawn last**, so do not call `begins` for it: they would be
  carried over twice, and a foot goes back a hand's breadth in the first picture.
- Say `firm: LIMBS.leftArm | LIMBS.rightArm` in `show` while their hands hold, up to 0.6 of the way. Without it
  those arms swing like any that hang.
- Give it a second and a half or more. In less the elbows and the foot that comes up are faster than anybody's.
- Whoever runs up to it needs a tenth of a second to brake. Stop the body in one picture and the rest of them
  stops with it.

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
const SHAPES = ['blink', 'jaw', 'smile', 'press', 'glare', 'bare'] as const;
const weights = new Float32Array(SHAPES.length);
export function feels(runs: number, isHit: boolean, dt: number): Float32Array {
  if (isHit) face.hurts(0.8);
  face.step(dt, { effort: runs });
  face.into(SHAPES, weights);
  return weights; // for renderer.setMorphWeights
}
```

### A mouth that speaks

A recorded line has its mouth beside it: five numbers many times a second, each from 0 to 1, for how far the jaw is
open, the corners are back, the lips are round, the lower lip is under the teeth and the lips are shut. They come from
outside, from a tool that hears which sound is spoken when, and are a third of a kilobyte a second in a file.
`Speaking` plays them on the face, over whatever else that does:

```ts sample=snippets/people.ts#speaks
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
```

- **`mouth` is five bytes to a moment, as base64**, 0 for none of it and 255 for all, in the order above. `speechTrack`
  takes numbers from 0 to 1 as well, and says what is wrong with a file as it is loaded.
- **`seconds` comes from the sound and not from your frames**: an audio context's `currentTime` less when the sound was
  started. Begin a little before it, with a number below 0, and the mouth opens before the first word. Null cuts a line
  off, and the mouth goes to rest.
- **A mouth sets out for a sound before it and is slow to leave it**, by `lead` and `lag` in seconds. A line whose tool saw
  to that has `lead: 0` and `lag: 0` in its file. Lips that shut go by neither. They have met at the moment the file says so,
  whatever came before, since an M, a B or a P with open lips is what people notice first.
- **It comes last**, after the mood. Eyes and brows are left alone, a smile stays, and what opens the mouth goes while the
  lips are shut.
- **Your mesh may have other names.** `shapes` says which of its shapes say each of the five and how much of each, and a number
  below 0 takes one away: `{ open: { gape: 0.6 }, round: { pucker: 1, grin: -0.7 }, shut: { seal: 1 } }`. `SPEAKS` is what
  it goes by unless told.
- A jaw that is a joint and no shape is turned by `speaks.mouth`, which has the five as they are now.

Many heads have a jaw, a smile and pressed lips, and neither of the shapes an O and an F need. Those two can be made out of
the others as the head is loaded:

```ts sample=snippets/people.ts#mouth
/** An O and an F for a head that has neither, out of a jaw that opens, a smile and lips that are pressed. */
export function givenAMouth(head: MeshData): MeshData {
  const lips = lipsOf(head, { jaw: 'jaw', smile: 'smile', press: 'press' });
  const { round, bite } = speechShapes(head, lips);
  return addMorphTarget(addMorphTarget(head, round, undefined, 'round'), bite, undefined, 'bite');
}
```

`lipsOf` finds where the lips are, how wide the mouth is and how far the jaw drops. Look at what it found, draw both
shapes at their full weight, and give `speechShapes` other numbers where they fit better. Teeth and a tongue are a mesh
of their own, or they go along with the lips. `addMorphTarget` puts any shape on a mesh, after those it has, with how far it
moves each point and how far it turns the surface there. See [Morph targets](animation.md#morph-targets).

### Faces that belong to nobody

A cast needs people who look different and who share one picture, one set of teeth and every smile. `FaceMaker` makes
them from the one head your game brings, each from a seed:

```ts sample=snippets/people.ts#faces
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
```

- `from(seed, strength)` is one of them: `skin` is a mesh for the renderer with every shape of the head, `eyes` and
  `teeth` have a matrix for the meshes your head draws those with. A strength of 0 is your head and 1 is as much as
  people differ. The same seed is the same face again.
- `cast(count)` answers seeds and not faces: those farthest from each other to look at, out of many that were drawn.
- `lidsOnEyes` comes first and once. It puts eyeballs of their real size in, lays the lids on them and has both meet on
  the ball as they shut. It needs an opening in the skin at each eye, or `rim`, the points of its edge.
- `jaw` and `moods` keep a mouth shut at rest and a frown out of everybody.

How people differ is made from your head and its marks: jaw, chin, nose, cheekbones, brows, eyes, lips, skull and ears,
with a little that is uneven. **Those amounts are chosen and not measured.** If you have a model made from many people,
give its shapes as the second argument, each with `offsets` for every point and its `spread`.

A face takes some 60 milliseconds to make, so make them as the game loads. Each is a mesh of its own. Hair, lashes and
eyebrows that are meshes of their own do not follow, and below the mark at the neck nobody differs, so all of them fit
one body.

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

## Skin under clothes

Skin that nobody sees costs, and comes through whatever is tight. So it is cut away as somebody is dressed, and by
how far it lies under a garment's edge that goes wrong at once: an open collar is looked into to a hand's depth, and
through a hole there one sees the inside of a back. One that is right as they stand opens on nothing when
their head falls back.

```ts sample=snippets/people.ts#hidden
/** Once, as somebody is dressed: their skin without what nobody will ever see of it. */
export function dressed(body: MeshData, clothes: readonly MeshData[], lifted: readonly Pose[]) {
  const poses = [...headHangs(skeleton.joints, person, rest), ...lifted];
  return withoutHidden(body, skinInSight(body, clothes, skeleton, poses));
}
```

`skinInSight` looks at them from 160 sides in every pose you give it and says of each vertex from how many it is
seen. `headHangs` is a head that hangs back, forward and to either side, which is what a collar needs. Add a pose
with lifted arms for a sleeve and one who bends for a hem. `withoutHidden` keeps what is seen from three sides or
more, with a finger's breadth round it, since cloth moves.

- **Give it everything that is drawn of them** beside the skin: every garment, and a head that is a mesh of its own.
  Not hair that is cards, which one sees through.
- It takes four or five seconds a pose for a whole person. Do it once, in a bake or as they are made, never in a
  frame.
- Where a head is sewn on, two sheets of skin meet and each goes with its own joints. As the head falls back a gap
  opens between them that no missing skin explains. A band of the body's own skin kept a few millimetres under the
  head's closes it. Check that band by itself: hang the head in sixteen ways, tilted to either side among them, and
  take out whatever of the band is outside the skin above it in any of them. Unchecked, it comes through under the
  jaw the moment a head is tilted, and the five ways that find a hole do not find that.

## Two who hold each other

`fitPair(one, two, { place, holds })` brings two movements that belong together on to the two bodies they are for: a hand
on a back lies on that back, whoever it is. It chooses one place and one way for the elbow for all of a hold, so that
an arm goes round and not through, draws the two apart where they are in each other and lets them come back, and leaves
their feet where they stand.

- `off` is how far each hold is from its place, and `inside` how deep its hand and its forearm are, in metres. Have your
  build stop on a forearm that is deeper than a few centimetres: somebody small does not get round everybody.
- `from` is the side the hand comes from, as the other one stands built, and `along` how far down the bone it lies.
- `lands: [{ by: 0, joint: 'rightHand', at: 0.6 }]` says a blow: that hand is on them at that moment where it was in the
  recording, two centimetres deep. Nobody else knows that it has to arrive, and drawn out of each other it does not.
  `landed` is how far each is from there, and `NaN` for one that missed as it was recorded.
- Two of one kind need a skeleton and a `BodyTouch` each.
- The same movement fitted to forty pairs is nearly the same one forty times. `clipChanges(clip, fitted, rest)` keeps one
  as what differs, in whole numbers, and `clipWithChanges` puts it together again: five of them for both people were 75 KB.

In a game, show whoever is held first. For a hand on a thing, `handOn` finds once how it lies there out of the thing's
own mesh, each finger shut until its skin touches, and answers with numbers to keep with the thing. Give `at` for
something it is laid on and `about` for something it goes round: a rail lies at the roots of the fingers and not in the
palm. `gaps` and `deep` say how near each finger came and how deep anything is.

## Bringing in a movement

A recording or a bought clip is of somebody else's skeleton. What is to be done to it, in the order in which
each has what it needs:

1. `PersonRetarget` puts it on yours. It goes by which way the bones point, so either may be bound with their
   arms out or down, with any number of joints in the back. Feet that stood go on standing, for legs of any
   length, and collar bones go with the arms where the recording knows of none.
2. `personLimits` and `checkClip` say where it goes past what a body does.
3. `bakeSolid` makes them solid as they are dressed, and `personHands` finds their hands, for a `BodyTouch`.
4. `restsOf` reads off it which hand lies on what, on the body it was made on. Look that over before you keep
   it: a hand held still a finger over a knee is taken for one that lies there.
5. `fitClip` lays a grip that was told in pieces in one place, where that is no worse (`oneGrip`). After it no arm
   is in anything, what lies on something is on it still, and no joint of an arm is past where it goes, by whatever gives least: every joint from the collar bones to the hands a little, all of them together and over
   the whole of the clip. It takes about a second for each second of it, once, in your build.
6. `watchClip` says what is left.

`fitClip` never puts one limb right after another. Each such step is right by its own rule, and what comes out
of a few of them is a wrist nobody has. What it gives is a smooth line, so it cannot tremble.
Head, back, hips and legs are as they were recorded, to the last bit. `gives: 'all'` has them give as well, for
somebody whose belly is in both thighs as they sit or bow, which no arm can mend: `after` says how deep anything
still is. Look at what comes of it, since a back that gives for every arm that passes begins to sway: a head that
turned round three times in a second of walking did it five times. Thighs brush in everybody who walks, so legs may
be as deep in each other as they were recorded, up to `brush`. `gave` says which joints gave most and by
how many degrees, which is where to look first. `settleClip` moves arms and hands only, for a clip whose rest
is to stay as it is.

**A hand that has hold of something, or lands on it, stays there: `keeps`.** Name the joint and from when to when,
and it is where the movement has it to a tenth of a millimetre in every picture of that time, with shoulder, elbow
and wrist making the room. It is the place of that joint alone. A hand's joint is its wrist, so name a joint of the
fingers too where knuckles are to stay. Where the place itself is inside a broader body the place wins, and `held`
says of each how deep its arm still is, and when.

**A clip that goes over into others keeps both its ends: `ends`.** Its first and last picture are as they were, to the
last bit, and what is given comes and goes in so many seconds: 0.12 is about how quickly an arm moves. What those two
pictures have in the body stays in it, and `after` counts it, so look at `when` before you take it for a failure.

**A lifted arm takes its collar bone along: `carryCollars`.** Past the first thirty degrees a third of it is the
shoulder's, in anybody. A movement recorded with few markers has none of that, and it shows at every sleeve. Do it before
`fitClip`. An arm points where it pointed, so its hand goes along by a few centimetres. For a hand that is to stay,
give `fitClip` the clip from before as `original`, and `keeps` goes by that. A clip whose shoulders move already is
given only what is missing.

```ts sample=snippets/people.ts#lands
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
```

**Choose somebody who stands still by their hands as well as by their hips.** A recording can have quiet hips
and busy hands, somebody who fiddles or talks, and played as a wait it reads as nervous. `watchClip` measures
what moves; for a wait, both hands within a few centimetres for as long as it lasts is still.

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
```

`cutSkin` is for another day: it cuts somebody's skin at a joint, for an arm that comes off.

## Moving a finished game over, a part at a time

A game that moves its people by code of its own goes over to `PersonBody` in steps, each of which can be played, and
each of which takes something out. Two of a kind fight: a foot that your code holds and `SteadyFeet` holds as well is
pulled to and fro between them. So the rule for every step is the same: **turn the part on, take yours out in the same
step, and compare.**

**Before the first step**, have numbers. Play the game's movements through `checkShownMoves` with what you draw today,
once standing still and once in two orders, and keep what it finds. Without that every later picture is an opinion.

1. **Nothing at all.** Write your finished pose into `person.pose` and have every limb `firm`, with no limits and no
   leaps. What comes out is what you wrote, to the last bit: the sample is below. Draw from `skeleton.palette`. If a
   picture has changed, the pose goes in somewhere other than you think, and now is the time to find that.
2. **From one movement into the next.** Call `begins()` in the picture another one starts, and take your blend out. Write
   the new movement alone into `pose`. Call `placed()` where they are put somewhere else.
3. **Feet.** Say `stands` truthfully: not in the air, not sitting, not hanging. Your foot lock goes, and so does
   whatever shifted hips for it. Play a gait as fast as the body really goes from its first step on; most of what slides
   is that.
4. **The ground.** Give `ground`, then `wall`. Your rays for each foot go; the one function that asks your world stays.
   Where you had a way of your own for stairs, `playGait` is the last of it.
5. **How far joints go.** Leave `limits` out now, and they are a person's. Clips that were let through before are named by
   `checkClip`: mend those and not the limits. For legs that your rules lead, `legs: true`.
6. **Hands.** `reach` in place of your own solving, one hand at a time. An arm that your code still poses stays `firm`:
   it is neither late nor calmed, and goes over when you are ready. What they hold is `holds`.
7. **What they do beside that.** `hit`, `land`, `looksAt`, `idles`, `tails`. These take nothing out, so they come late.
8. **Flesh.** `skin` keeps them out of the ground and `touch` keeps hands out of clothes. Last, since both put right what
   the others leave.

The first step, whole. Without `firm` it would not be nothing: limbs have weight, and a hand is calmed.

```ts sample=snippets/people.ts#nothing
/** Everything of them goes just as it is told. Take a limb out of it as it goes over. */
const EVERY = LIMBS.leftArm | LIMBS.rightArm | LIMBS.leftLeg | LIMBS.rightLeg | LIMBS.head;
export const asItWas = new PersonBody(skeleton, { person, rest, limits: null, leaps: 0 });
export function first(finished: Pose, dt: number): void {
  asItWas.pose.translation.set(finished.translation);
  asItWas.pose.rotation.set(finished.rotation);
  asItWas.pose.scale.set(finished.scale);
  asItWas.show(model, dt, { stands: false, breathes: 0, firm: EVERY });
}
```

After each step play the same check again. A number that went up is that step's, and there is only the one to look at.
Look at it as well, close and from two sides, before you go on.

What stays yours: which movement, how fast, where the body is, and when. What a game writes after `show` nothing here
knows of, and it is back in the next picture; a foot that something of yours moves is told with `person.moves`.

Halfway is a place to stay. A game whose feet and ground went over and whose arms are its own is whole, and can be
shipped.

## From a script

[DriftScript](../scripting/driftscript.md) has all of this in `drift/animation`. A script makes somebody once,
from what its page hands over:

```drs sample=snippets/people.drs#make
// Once, as the game loads: their skeleton standing as it was built, which joint is which part, what they are drawn
// with, and a seed of their own.
fn somebody(skeleton: Skeleton, parts: PersonParts, rest: Pose, skin: PersonSkin) -> PersonBody {
    return animation.person(skeleton, parts, rest, skin, 7)
}
```

Making people brings seventy kilobytes of code with it, so a page says that it wants that:
`bindModule(module, { people: peopleMakers })`, which comes from `@driftengine/script/people`. A page that makes its people in
TypeScript leaves it out and hands them to the script, which can do everything else with them. Do that for
somebody with a ragdoll, eyes that are joints, a ponytail or a coat to keep their hands out of.

Each frame a script writes all of the pose, says what is so, and shows them:

```drs sample=snippets/people.drs#walk
// One frame of somebody on the stairs, a hand on the rail to their left. Answers whether they have hold of it.
fn climbs(who: PersonBody, rest: Pose, walk: Clip, stairs: GroundAt, at: f32, dt: f32,
          x: f32, y: f32, z: f32, railX: f32, railY: f32, railZ: f32) -> bool {
    // All of the pose is written, since a clip leaves what it says nothing of as the last picture had it.
    let pose = animation.personPose(who)
    animation.copyPose(rest, pose)
    animation.sample(walk, at, pose)

    // For this picture alone: a palm on the rail from above, its fingers round it, and a glance ahead.
    animation.personPalm(who, Side.Left, railX, railY, railZ, 0, -1, 0, 1, 0, 0.5, 0.018, 1)
    animation.personLooksAt(who, x, y + 1.5, z + 4, 0)
    animation.personShow(who, x, y, z, 0, dt, true, stairs)
    return animation.personShortOf(who, Side.Left) < 0.01
}
```

- **What you say is for one picture.** `personReach`, `personPalm`, `personReads`, `personLooksAt` and `personNow`
  hold for the next `personShow` and are gone after it. Say them again in each frame they are meant for.
- **Write the rest pose first.** A clip leaves what it says nothing of as it was found, and that is as the last
  picture left it. So `copyPose` comes before `sample`.
- **The ground is always asked for.** `flatGround` is a floor, `terrainGround` a terrain, and `worldGround` whatever
  is solid in a physics world. For the last, leave out the layer of the people who stand there.
- `personNow` says how much they wait, breathe, are worn out and let go of themselves, and which limbs do just as they
  are told.
- `personFrees` lets an arm hang that is left over.
- `personBegins`, `personPlaced`, `personHit` and `personLand` are the methods of those names. `personBody` has the
  `Body` in them, for `bodyFall` and `bodyRise`.

`pinch` finds how a hand holds a card as the game loads. `personReads` turns it to their own eyes,
`personReadsWithBoth` has the other hand on it too, and `personShowsTo` holds it up for somebody else. After the
picture `personThing` puts a node where it is.

At an edge the script says where the edge is, and takes the body there itself:

```drs sample=snippets/people.drs#climb
data Climbing {
    // Where they are along the edge, how long they have hung there, and how much of getting up is done.
    along: f32 = 0
    hung: f32 = 0
    done: f32 = 0
}

// They hang from an edge along x for two seconds, a wall under it and its top away from +z, and get up on to it.
fn getsUp(it: mut Climbing, edge: OnEdge, pose: Pose, height: f32, wallZ: f32, dt: f32) {
    let facing: f32 = 3.14159
    animation.edgeAt(edge, 0, height, wallZ, 0, 1)
    let under = height - animation.edgeHangs(edge)
    let before = wallZ + animation.edgeClear(edge)
    if it.hung < 2 {
        it.hung = it.hung + dt
        animation.edgeHang(edge, pose, it.along, under, before, facing, dt, math.min(1, it.hung * 10), true)
        return
    }
    if it.done == 0 {
        animation.edgeBegin(edge, it.along, under, before, facing)
    }
    it.done = math.min(1, it.done + dt / 2.3)
    // The body goes up first, and then in over the edge.
    let up = math.min(1, it.done * 1.5)
    let over = math.max(0, it.done * 2 - 1)
    let upon = wallZ - animation.edgeStands(edge)
    animation.edgeClimb(edge, pose, it.along, under + (height - under) * up, before + (upon - before) * over, facing, it.done)
}
```

The parts can be had alone as well: `uneven` and `layOnGround` for a body that is no `PersonBody`, `feetMove` for a foot
your game took somewhere, and `fit` for a clip that was made on somebody else. `figureWatch` is the watch from
[Finding it](#finding-it): `watchSee` each picture, then `watchFound` says how many things were wrong and `watchSays`
names each. [What a script can reach](../scripting/reach.md#driftanimation) has every function with what it takes.

## In a game made of files

People in the Studio have all of this without being asked. They stand on stairs and slopes with their feet, walk
and run up and down them with the gaits for that,
fold and reel with a blow, give at the knees as they land, and look at whom their head turns to. `Steady
feet`, `Weight`, `Awake` and `Breathes`, under Alive, say how much. See
[People, fights and races](../games/people-fights-and-races.md).
