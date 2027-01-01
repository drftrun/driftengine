---
title: People as files
description: Somebody made out of a description, recorded movement put on your own characters by a plan, hair and clothes by measures, and a check for skin.
covers: ['People as files']
packages: ['@driftengine/cli', '@driftengine/animation', '@driftengine/game']
---

# People as files

A character is the most work there is in a game: a body, a face that does things, hair, clothes that stay outside of the
skin, a skeleton, and thirty movements for that skeleton. All of it can be made here, and all of it comes out as a
`.drft` that any game loads. Characters of your own go the same way from wherever they are finished.

## Somebody out of a description

```json
{
  "body": "real",
  "height": 1.82,
  "hair": "short",
  "top": "jacket",
  "topColor": "#3f6ea8",
  "features": { "jawWide": 0.6, "noseLong": 0.4 }
}
```

```sh
npx driftengine person guard.json -o public/guard.drft --look guard.png
npx driftengine person --fields
```

A `real` body has skin, eyes with lids, teeth, a skeleton with fingers, and ten shapes of its face under the names that
`AwakeFace` and `Speaking` play. Two lighter ones for far away are in the same file. `features` are what one says of a face, 1 being
as much as people mostly differ, and `--fields` prints all of them. `simple` is a plain figure for a game that wants one.

The bodies and clothes come out of work that is free of any claim, and the heads out of a model under the MIT licence. Its
notice is in the file, and goes where the file goes: `npx driftengine credits` writes it down with the others.

## Movement

```sh
npx driftengine motion engine --on public/guard.drft --clip walk,run,sit -o public/motion/guard.drft
npx driftengine motion walk.bvh --on public/guard.drft --loop -o walk.drft
```

`engine` is the engine's own movements, 59 of them, which nobody has a claim on. Anything else is a recording of yours:
BVH, which most free recordings come in, FBX or GLB. The skeleton it was made on does not matter. Joints are
found by their names, whichever tool named them.

For all the movements of a game, write down once what is taken from where:

```json
{
  "bodies": { "guard": "public/guard.drft", "smith": "models/smith.glb" },
  "out": "public/motion/{body}.drft",
  "clips": {
    "walk": { "recording": "takes/walk.bvh", "loops": "find", "begins": "left" },
    "run": { "recording": "engine", "clip": "run" },
    "fall": { "recording": "takes/falls.fbx", "from": 1.2, "to": 2.6 },
    "leap": { "recording": "takes/leap.bvh" },
    "leap other side": { "recording": "takes/leap.bvh", "mirrored": true }
  }
}
```

```sh
npx driftengine motion motion.json --look moves.png
```

![A walk and a run on the same person in a blue jacket, eight moments of each side by side.](pictures/moves.webp)

`loops` is for what goes round, and `"find"` looks for the two moments that meet best. One of the engine's own says by itself
whether it does. On each body the feet are set down on
the ground they stood on, and arms are moved out of a body that is wider than the one that was recorded. Then every
clip is looked over: one with a knee that bends the wrong way, or a foot that leaps, is named with its moment, and nothing
is written until you took another stretch, said that it is meant (`lets`), or asked for it all the same with `--report`.

**A walk is played by how far somebody has gone, and not by the clock**, or their feet slide whenever they are slower than
whoever was recorded. How far each movement goes at every moment is written into the file beside it:

```ts sample=snippets/people-files.ts#takes
const file = readDrft(await (await fetch('/motion/guard.drft')).arrayBuffer());
const takes = JSON.parse(dataNamed(file.data, 'takes') as string) as Record<string, TakeNotes>;
const walk = takes['walk'] as TakeNotes;

/** The moment of the walk to show for somebody who has come so far, in metres: no foot slides, whatever their pace. */
export const moment = (metres: number) => secondsAt(walk, metres);
```

When its feet come down is there as well, for the sound of steps.

## Two together

A hand on a shoulder is in the shoulder on another body, or beside it. Two clips that were recorded together are put in the plan
as a pair, with who holds what:

```json
{
  "bodies": { "guard": "public/guard.drft", "smith": "models/smith.glb" },
  "out": "public/motion/{body}.drft",
  "clips": {},
  "pairs": {
    "help up": {
      "one": { "recording": "takes/help-a.bvh" },
      "two": { "recording": "takes/help-b.bvh" },
      "place": [0, 0.6, 180],
      "holds": [{ "by": 0, "hand": "right", "on": "leftUpperArm", "from": [1, 0, 0] }]
    }
  }
}
```

They are drawn out of each other, and each hold is laid on the skin, for every two of the bodies.

## Hair, a head and clothes

Seven of the [steps for models](../content/models-by-steps.md) are for people. They work on somebody made here and on a character of
yours:

```json
{
  "steps": [
    { "do": "person", "look": { "body": "real", "top": "none" } },
    { "do": "hair", "top": 0.09, "sides": 0.02, "parting": "left", "colour": "#5a3a22" },
    { "do": "wear", "kind": "top", "long": 0.62, "sleeves": 0.24, "room": 0.02, "colour": "#7a2f2a" },
    { "do": "drape", "what": "top", "of": "shirt", "full": 0.05 }
  ]
}
```

- **`hair`** is what one says to a barber, in metres, and is grown on whatever head there is.
- **`head`** lays a sculpt or a scan of a head on somebody. Their eyes, teeth, hair and everything their face does go along.
- **`wear`** makes a top, trousers, a skirt or a belt by its measures, held by the bones the skin under it is held by, up to eight of
  them at one place.
  A top is open `neck` metres from the skin of the neck, as far all round, and `neckBehind` says it for a back that is cut higher.
  Put on first what goes under: a jumper and then the trousers it is tucked into. What is under an edge goes with that edge, so it stays in
  there however they bend.
- **`drape`** gives a garment its folds. It is sewn a little larger than it lies, `full`, let fall once on whoever wears it, and how it
  comes to rest is kept as a normal map.
- **`hold`** is for what bends and was made elsewhere: a shoe that was melted out of three shapes, a glove, a garment of yours. Each of its corners
  goes with what the skin nearest to it goes with.
- **`fit`** is for what is stiff, such as a holster or a plate: it goes on one bone and never bends, and is moved out until none of
  it is in the body.

### Folds

A garment that is lifted off the skin lies as smooth as the skin does. `drape` hangs it up in cloth for once: half a minute while the model
is made, and nothing in the game, since the garment keeps its triangles and its bones.

- **`of`** is the cloth, of the same names as anywhere: `silk`, `shirt`, `drill`, `wool`, `denim`, `raincoat`, `leather`.
- **`full`** is how much larger it is sewn than it lies. At 0.05 a shirt has the folds of a shirt, and at 0 far fewer.
- They stand with their arms down as it falls. `clip` and `at` have it fall in a moment of one of their movements, for somebody who sits
  most of the time.
- **What it has on goes along.** Every place on the garment gets a place of its own in its pictures, so a pattern, a print and a weave
  are drawn anew where they were, `size` texels a side. Put pictures on first and drape last.

![The same person from four sides in a brown jumper and dark trousers with soft folds at the elbows, the waist and the knees.](pictures/sewn.webp)

Both were cut from the skin by their measures and let fall once, in a minute and a half for the two.

### Bands, fabrics, seams and gathers

A jumper is more than a brown surface. All of this is said in the same recipe:

```json
{
  "from": "models/guard.glb",
  "steps": [
    { "do": "wear", "on": "skin", "kind": "top", "name": "jumper", "long": 0.55, "sleeves": 0.5, "bands": 0.055, "colour": "#6d5538", "bandColour": "#4d3b27" },
    { "do": "pattern", "what": "jumper", "of": "knit" },
    { "do": "pattern", "what": "jumper-bands", "of": "rib" },
    { "do": "drape", "what": "jumper", "of": "wool", "full": 0.06, "size": 2048, "gathers": 0.45, "seams": true }
  ]
}
```

- **`bands`** of `wear` is how wide a band there is at the neck, the hem and the cuffs of a top, or at the waist of trousers and a skirt.
  It is a part by itself, named after the garment, so it is dyed with `bandColour` and has a fabric of its own. The cloth over it stands
  out a little, as it does where a cuff holds it together.
- **`knit`, `rib`, `cables`, `twill` and `cloth`** of `pattern` are fabrics in their real size: a stitch of a jumper is five millimetres wide,
  and `cables` has one of its cables down the middle of the chest.
  At 2048 texels a side they can be told from near by; a small picture shows their colour and not their threads.
- **`gathers`** of `drape` is how much longer sleeves or legs are sewn over their cuffs: sleeves that are pushed up, trousers gathered at
  the ankle.
- **`seams`** draws the lines it is sewn by: down both sides, over the shoulders, round the armholes, through the fork. **`stitched`** puts a
  row of stitches to either side of them.
- **`pockets`** and **`fly`** draw what is sewn on: two patches behind and two slanted pockets before on trousers, one on the chest of a
  top, and the fly of trousers. They are in the same picture as the folds, so they cost nothing more, and want 2048 texels a side.
- **`loops`** of `wear` sets five belt loops on the waist of trousers or a skirt. They are built and not drawn, since they are seen from
  the side, and are part of the band: `"jeans-bands"`.

To look at the cut alone, `driftengine model guard.json -o guard.drft --quick` leaves out what takes long and changes no shape: the folds, and
baked light.

They are the folds of one pose, and are there in all of them; what swings is [cloth](ragdolls-and-cloth.md#cloth-on-a-character). Its
outline stays as it was cut, and the lighter levels of a model have no folds.

## Clothes over every movement

```sh
npx driftengine worn public/guard.drft --moves public/motion/guard.drft -o worst.png
```

Every corner of the skin that lies under cloth is held against that cloth in every pose of every movement. It says where skin comes
through and at which moment, where one garment comes through another, where cloth goes into the body, and where it is stretched to
several times what it was made. `-o` has a picture of the worst of each, from near by and from where nothing is before it.

A skirt that swings by itself in the game is kept off them by that, and is not asked here.

The movements have to be theirs. A file that was made for somebody of another size is refused, with how much smaller they were and
which bone is off by how much, since every check of it would be of the wrong person. `otherBody` asks the same in your own code.

It ends with 1 where skin comes through, so a build can stop there; `--report` says the same and ends with 0. Cloth in the body and
cloth that is stretched are there to be looked at: where a limb bends far, all that hangs on bones is a little of both.

## What comes next

[People in a world](people-in-a-world.md) begins where this ends: the same person on stairs, at a rail, struck, and looking at
somebody. [Animation](animation.md) is about mixing movements, and [DriftAnimator](driftanimator.md) makes one from a few poses.
