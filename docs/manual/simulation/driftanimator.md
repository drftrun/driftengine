---
title: DriftAnimator
description: A person's movement made out of a few poses, done the way recorded people do it, with every joint looked after and what no body could do said.
packages: ['@driftengine/animator']
covers: ['DriftAnimator']
areas: ['animator']
---

# DriftAnimator

An animation of a person is usually hundreds of joint angles somebody set or somebody's movement in a studio with cameras.
DriftAnimator makes one from a few poses that say where things are: the hips here, the left hand there on frame ten, the right foot in
the air. What happens between them comes from recorded people, so the knee leads a kick and the weight goes before the step.

It is a tool for making movements, `@driftengine/animator`, 25.6 KB gzipped. A game plays the result as any clip and carries nothing
of it. In [DriftEngine Studio](/docs/studio/people-and-models) the agent makes movements with it, and **Do it like a person** runs an
animation through it.

## Who moves

`personRig` is a skeleton with the parts named: which joint is the chest, which the left forearm. A body is told as it was built,
standing and facing ahead: x to its left, y up, z ahead, in metres. Every turn is from how it was built, so a movement means the same on
a child and a giant, and poses are carried to a body by the length of its legs.

## A movement

<!-- run: driftanimator -->

The example asks for a movement of two people, one tall and one a child, out of the same poses:

```ts sample=driftanimator/main.ts#poses
/** What each movement is, for whoever does it: metres are for legs of 0.8 and carried to any others. */
const GUARD = {
  hips: [0, 0.83, 0],
  pelvis: [-35, 4, 0],
  chest: [-28, 12, 0],
  leftHand: { at: [0.05, 1.3, 0.4], elbow: [0.5, -1, 0], palm: 20, grip: 1 },
  rightHand: { at: [-0.08, 1.28, 0.2], elbow: [-0.5, -1, -0.2], palm: 20, grip: 1 },
  leftFoot: { at: [0.1, 0.27], turn: -8, heel: 4 },
  rightFoot: { at: [-0.12, -0.2], turn: -50, heel: 20, knee: [-0.7, 0, 0.7] },
} as const;
const MOVEMENTS: Record<string, Pick<MovementAsked, 'poses' | 'loop' | 'landing'>> = {
  wave: {
    poses: [
      { at: 0, pose: {} },
      {
        at: 20,
        pose: {
          chest: [0, -2, -4],
          rightHand: { at: [-0.4, 1.6, 0.18], elbow: [-1, -0.4, 0], grip: 0 },
        },
      },
      { at: 32, pose: { rightHand: { at: [-0.28, 1.64, 0.2] } } },
      { at: 44, pose: { rightHand: { at: [-0.46, 1.58, 0.18] } } },
      { at: 56, pose: { rightHand: { at: [-0.28, 1.64, 0.2] } } },
      { at: 90, pose: { chest: [0, 0, 0], rightHand: { fromShoulder: [0.07, -0.5, 0.06] } } },
    ],
  },
  sit: {
    poses: [
      { at: 0, pose: {} },
      { at: 24, pose: { hips: [0, 0.68, -0.2], pelvis: [0, 24, 0], chest: [0, 38, 0] } },
      { at: 48, pose: { hips: [0, 0.48, -0.38], pelvis: [0, -4, 0], chest: [0, 6, 0] } },
      { at: 100, pose: {} },
    ],
  },
  kick: {
    landing: { limb: 'foot', side: 'R', frame: 18 },
    poses: [
      { at: 0, pose: GUARD },
      {
        at: 10,
        pose: { hips: [0, 0.86, 0], rightFoot: { air: [-0.1, 0.7, 0.3], knee: [-0.1, 0.8, 1] } },
      },
      {
        at: 18,
        pose: {
          hips: [0, 0.86, 0.1],
          pelvis: [20, -18, 0],
          leftFoot: { turn: 20 },
          rightFoot: { air: [0, 1.02, 0.96], knee: [0, 0.7, 1], hang: -10 },
        },
      },
      { at: 22, pose: {} },
      { at: 60, pose: GUARD },
    ],
  },
};
```

Frames are sixty a second. What a pose leaves out is as in the one before it, and `{}` first is somebody standing with their hands by
their sides. Places are for legs of 0.8 metres from hip to ankle.

| In a pose                        | What it is                                                                                  |
| -------------------------------- | ------------------------------------------------------------------------------------------- |
| `hips`                           | Where they are: to the left, up, ahead. 0.88 up is standing                                 |
| `pelvis`, `chest`, `head`        | Turned to the left, leant ahead, leant to the left, in degrees, each by itself              |
| `leftHand.at`                    | Where the wrist is. `fromShoulder` instead tells it from the shoulder, going with the chest |
| `leftHand.elbow`, `palm`, `grip` | Which way the elbow points, how the palm is turned, how closed the hand is                  |
| `leftHand.held`                  | 1 keeps it to its place whatever the chest does                                             |
| `leftFoot.at`, `turn`, `heel`    | Where the ball of a standing foot is, which way it points, how far the heel is up           |
| `leftFoot.air`, `hang`, `knee`   | Where the ankle of a foot off the floor is, how the toes hang, which way the knee points    |

`landing` is what arrives and when: a hand, a foot, an elbow or a knee that is exactly where the poses have it on that frame. A foot that
comes down on its sole, as a stamp does, says `stamps` with it: it lands on a bent leg and stays level for a moment. `loop`
goes round, with its last pose its first again. `looks` is what the head turns to.

## The way people do it

```ts sample=driftanimator/main.ts#make
/** Work one movement out for both of them, with the recordings or without. */
async function make(name: string, natural: boolean): Promise<string[]> {
  if (natural && actors.some((one) => one.crowd === null)) {
    const recordings = await openRecordings(await (await fetch(people)).arrayBuffer());
    for (const one of actors) one.crowd = new Crowd(recordings, one.rig);
  }
  const asked = MOVEMENTS[name] as (typeof MOVEMENTS)[string];
  const wrong: string[] = [];
  for (const one of actors) {
    const crowd = natural && one.crowd !== null ? one.crowd : undefined;
    const { movement, findings } = makeMovement({ ...asked, rig: one.rig, crowd });
    one.clip = movementClip(movement, name);
    wrong.push(...findings.map((found) => found.says));
  }
  return wrong;
}
```

A `Crowd` is everybody who was recorded, on one body. Every other frame of the movement asks who was nearest to it, in where
everything is and how fast it goes, and the one way through them is taken that stays nearest to what was asked. Going on with what
somebody was doing is free; leaving them for somebody else costs. Their mirror images are asked as well.

The package brings 115 minutes of people at a martial art, under CC0, in an 11.9 MB file. That suits blows, kicks and falls. Where
nothing lands, the trunk and the feet stay as they were posed and the hands nearly so, and `meant` sets each from 0, as somebody real
had it, to 1.

Making a `Crowd` ready takes about three seconds and 110 MB, and a movement about a second, so keep it and work in a worker.

## Kept out of itself

Whoever does a movement has other legs, another chest and other clothes on than whoever it came from. So the last that happens to
every movement is this:

- no knee folds farther than 122 degrees with its foot in the air, or 146 with the weight on it;
- two legs that would go through each other go round: the one that is on its way somewhere, on one side for the whole of it;
- a forearm or a hand that is in the trunk is bent out of it, from a wrist that stays where it was.

How thick somebody is comes from the length of their legs. A body that is stout, or thin, or goes without trousers, gives
`personRig` a `girth` of its own: the trunk, the legs, the hands, and how far the knees fold.

Give `makeMovement` a body's `limits` and every joint is kept to them as the movement is made: an elbow or a knee is swung round so that
the hand or the foot stays where its pose put it. A joint that is let go there, one of an arm that hangs wrong, is left as it was posed.
See [A character's body](bodies.md#how-far-joints-go).

## What is done to somebody

A blow that is taken, a guard that is hit, being knocked down: whoever it happens to does not ease out of how they stood. `struck`
says so. From the second frame on they are somebody who was hit, with only their feet still going over from where they were, and with
`falls` as well not those. Put the first pose at frame 3 or 4, already well on its way.

## What a body cannot do

`findings` is what was left wrong, worst frame first in each part, with a sentence that says what to change: `under-the-floor`,
`slides`, `back-to-front`, `bent`, `jumps`, `through` for legs in each other or an arm in the trunk, `folded` for a knee, `reversed`
for one bent the wrong way, `past` for a joint farther than its limit, `rolled` for a sole over to a side, `sideways` for a hand at its wrist, `late` for a fall that takes
its time, and `snaps` for a whole body that is off at once or stops dead with nothing that would do that to it. `checkMovement` says the same of any movement, from wherever it came. It cannot tell whether
a movement is any good, only that a body could do it.

## Even time

A near pose with a lot of time and a far one with little make somebody hang there and be off at once, with every pose right. `evenTime`
deals the time out anew: the same poses in the same order, some of them up to nine frames sooner or later, so that all of it gathers
speed and loses it again. It is as long as it was.

```ts sample=snippets/animator.ts#even
/** The same poses with nothing sudden between them, and the frame at which a step in it is heard now. */
export function smoothed(movement: Movement, step: number): { movement: Movement; step: number } {
  const { movement: even, shows } = evenTime(movement);
  return { movement: even, step: shows.findIndex((moment) => moment >= step) };
}
```

Only what stops somebody may stop them, and that stays on its frame: a `landing`, the floor, and whatever frame `stops` names, as one in
which they are hit. `pinned` frames stay when they are and are gone through at speed. `shows` says which moment of the old one each frame
is, for what is told by time beside it. One that is even already comes back as it is, and so does one that could only be made even by
sliding a foot or having a hand jump. A stop that was meant, somebody who freezes, is evened as well unless it is pinned on both sides.

## Playing it

`movementClip` is the movement as a clip for `@driftengine/animation`, a track a joint, for a skeleton whose joints are the rig's. One
whose joints were bound with turns of their own gives those as `rest`.

```ts sample=driftanimator/main.ts#play
/* Played as any clip is, with a rest before it begins again. */
for (const { clip, pose, skeleton } of actors) {
  if (clip === null) continue;
  sampleClip(clip, Math.min(time % (clip.durationSec + 0.6), clip.durationSec - 1e-4), pose);
  skeleton.applyPose(pose);
}
```

A clip ends where its movement does. What keeps a body alive while it plays, feet that stand as it turns, limbs that weigh something
and a head that looks, is in [Animation](animation.md#a-body-that-is-alive), and the example turns that on with its last switch.

`livelier` takes a movement that is there already, from a clip or a capture, and does it again this way. `sparseKeys` writes one as the
few keys each joint cannot do without, which is how it becomes an animation somebody can change by hand.
