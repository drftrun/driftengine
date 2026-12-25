# `@driftengine/animator`

DriftAnimator: a person's movement from a few poses, done the way recorded people do it, with every joint looked after.

**26,173 bytes gzipped**, measured by `scripts/size-gate.test.mjs` against `scripts/fixtures/size/animator-only.ts`. Nothing
else in the engine imports it, and a game does not need it to play what it made: it is for whoever makes movements, in a tool, a
build step or an editor. The editor and its agent use it for `make_motion`.

```ts
import { Crowd, makeMovement, openRecordings, personRig } from '@driftengine/animator';

const rig = personRig({ joints, at, part });
const people = await fetch(recordings).then((answer) => answer.arrayBuffer());
const crowd = new Crowd(await openRecordings(people), rig);

const { movement, findings } = makeMovement({
  rig,
  crowd,
  landing: { limb: 'hand', side: 'L', frame: 10 },
  poses: [
    { at: 0, pose: guard },
    { at: 10, pose: { chest: [-84, 18, 0], leftHand: { at: [0, 1.31, 1.1], held: 1 } } },
    { at: 30, pose: guard },
  ],
});
for (const { says } of findings) console.log(says);
```

## Poses

A pose says where things are: the hips, which way the pelvis, the chest and the head face and lean, each hand, each foot on the
floor or off it. It does not say how joints turn. Three to eight of them are a movement. Places are told for somebody whose legs are
0.8 metres from hip to ankle and carried to any other body.

## Real people

With a `Crowd`, what is between the poses is somebody's own movement: for as long as it fits one person's, and then the next one's
where the two are most alike. The feet stay where the poses put them, and what lands is where and when they say. Without one it is
the poses themselves, with every joint still looked after.

`recordings/karate.people` is 115 minutes of people at a martial art, 11.9 MB, under CC0: see its own README. It suits blows, kicks
and falls best. For anything else the hands and the trunk keep close to the poses by themselves, and `meant` says how close. Fetch it
where a movement is made and not where a game is played. On one body it takes about 110 MB of memory and three seconds to make ready,
and a movement after that about a second, so keep the `Crowd` and make it in a worker.

## Kept out of itself

No knee folds farther than a dressed one does, a leg goes round the other and not through it, and forearms and hands stay out of the
trunk. How thick somebody is goes by the length of their legs, or by a `girth` given to `personRig`. A foot that lands with `stamps`
comes down on a level sole, and a sole goes over with a shin that lies down rather than stay flat under it. A movement that is done
to somebody, a blow they take or a fall, says `struck` and does not ease out of their stance.

## What a body cannot do

`checkMovement` takes any movement and says what nobody could do of it, with the frame and what to change: a foot under the floor, one
that slides, a leg turned too far, a knee still bent as a kick lands, folded too far or bent the wrong way, a sole rolled to a side, a
hand bent aside at its wrist, legs or an arm through the body, a hand that jumps, a fall that begins late, a body that is off at once or stops
dead with nothing that would do that to it. `makeMovement` puts right what it can and returns the rest.

`evenTime` puts the last one right: the same poses in the same order, and time dealt out between them so that all of it gathers speed
and loses it again. What lands, the floor and any frame that is pinned stay when they are.

## What it is not

It moves people. Two bodies that hold on to each other are not worked out together, hands close and open as a whole, and nothing here
runs while a game is played: what keeps a body alive then is in `@driftengine/animation`. `livelier` takes a movement that is there already and does it again the way somebody would.

The arithmetic is Node's and the browser's own, and reads no clock and no random number, so the same poses make the same movement on
one machine. A movement is kept as its result and never made again in a run that has to replay.
