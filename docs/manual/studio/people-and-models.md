---
title: People, models and fights
description: Put people in a game with DriftEngine Studio, bring in models and motions made elsewhere, give one the other's moves, and edit a fighter's frames.
---

# People, models and fights

## People you shape

**Add, Somebody** puts a person in the scene, made by the engine: height, build, muscle, face, hair and
clothes are sliders and colours under **Person**. They walk, run, jump, climb steps and look about with no
clips to find. **Player** and **Enemy** in the same list are people who do something. An enemy's **Mind** finds
its way: it walks round walls and through doors to whoever it chases or wherever it patrols, over the solid ground
of the scene, and walks straight at them where there is none. A mind that **Follows a plan** reads its
**Plan** a line at a time, the first that holds being what it does:

```text
flee when hurt
chase when sees and not far
patrol
```

It can chase, flee, patrol, wander, go home or stand, and wait on whether it sees somebody, is hurt, has them near or
far, or it is night, joined by `and`, each perhaps with `not`. A plan it cannot follow is said under **Problems**.

A coat or a skirt moves with the legs. **Coat and skirt** says what cloth it is instead, a raincoat or wool, and it hangs
and swings: over a raised knee, on the floor under somebody who fell, and round whatever is solid beside them.

### A real body

Under **Person**, **Made of** says which of two kinds somebody is. **Simple shapes** is light, suits any style and is
what everybody starts as. **A real body** is a person out of a sculpted body and a measured head:

![Six people made in the studio, each with their own face, build, hair and clothes](pictures/people.webp)

- **Face** is a number, and each is somebody else. 0 is the average of everybody. **Figure** goes from a man's body and
  face to a woman's, and **Build** and **Muscle** change the face as well as the body.
- **Hair** is strands, in the same cuts. **Fullness** is how much there is of it, **Hair length** how long it is for
  its cut, and **Lighter tips** how much lighter it ends than it grows. Long hair and a ponytail hang, and swing after
  a head that turns. **Beard** is a short one, of hairs.
- Hands have fingers that close, eyes look about and blink, and everything in **Top**, **Bottoms**, **Shoes** and
  **On the head** is cut for the body it is on, however heavy or tall. Nobody is ever undressed: with **Bare** chosen
  for both, they wear what goes under.

Every motion, grip, fall and fight works on both kinds alike, so one can be made into the other at any time.

What it costs is drawing: about 86,000 triangles on a computer and 29,000 on a phone, which is picked by itself, and a
download of 2.9 MB for the first of them, which a game with none never asks for. On a desktop graphics card one takes
about three times as long to draw as a simple person: six of them 1.7 ms at 1440p, and six simple people 0.6. Use them for the few who are seen near, and simple
people for a crowd.

A blade, a torch, a blaster or a pack is further down the same list, under **For somebody to hold or
wear**. Drop it on them in the list on the left and it goes into their hand.

Their skin is drawn as skin: light goes into it, is reddened under it and comes out a little way off, so a
face is soft where a painted one would be hard, and an ear with the sun behind it glows.

They are alive as they are drawn. Their feet stay where they stand while the rest of them turns or is pushed, and step when they
have to; their head and arms come after the body and go on past it as it stops; and the head turns to whoever they fight or whoever
is near. Under **Alive** each can be turned down or off, and **Looks at** names what the head turns to instead. It is in the picture
only: nothing a rule can measure changes, and while you edit a scene they are as they were posed.

Somebody whose **Health** says **It falls down limp** at nothing falls as a body falls when it runs out: pushed
away from whoever felled them, onto whatever is under them, and lying where they land. Only what is solid
holds them up, so a scene with nothing solid under its ground lets them fall through it.

## Models you bring

Drop a file anywhere on the page: `.drft`, GLB, glTF, FBX, OBJ, STL, USDZ or 3MF, with its pictures beside
it. A card says how large it is, how many triangles it has, which clips are in it, and whether its
skeleton is a person's. If it is, one press makes it the player, an enemy or a fighter, or puts it in the
place of somebody already there, and it does every motion the engine's own people do.

A file that holds only a motion, as the usual libraries give a take without its skin, is given to whoever
should learn it.

A large file that was made in another program says how large it is, and **Make it a .drft** turns it into the engine's own in its
place: smaller, and sooner there for whoever plays. Everything that named the file goes on naming it. To change the model
itself, open it in [the workshop](workshop.md).

Its pictures may be PNG, JPEG or WebP, and also the TGA, DDS, EXR and KTX2 that shops and tools still
write: the studio reads them itself, beside a model and as pictures of their own. An EXR is a sky that
holds real light, as an HDR is, and colour wherever else it is used. EXR files saved with ZIP or no
compression are read; save one with another compression again with ZIP.

> [!NOTE]
> A model is somebody's work. **Name, where it is from, and its licence**, in the menu of the file, is
> printed in the credits of what you deliver.

**Make with words**, beside the files, asks a service you have an account with for a character, a model, a
picture, a sound or music. Your browser asks it directly with your own key, and it is paid for there.

A large world baked into regions, each with coarser copies of itself, is drawn at the detail its distance earns:
each region at the coarsest copy that differs from the finest by less than a pixel and a half, changed with a
crossfade, and the finer copies fetched as they are needed.

A place photographed into Gaussian splats, as a capture tool writes it, `.splat`, a `.ply` of splats or `.sog`,
is brought in the same way and stands where it is put, as a **Captured place**. It is drawn among what is built,
behind what stands in front of it, and shows the light it was taken in rather than the scene's.

## Animations made here

**Animation**, under the scene, makes a motion by hand. **New animation** begins one standing; it is made for
people, so every person and every model whose skeleton is a person's can do it, or for the bones of the model
that is picked, where its skeleton is no person's.

- The bones are drawn over whoever does it, and a press on a dot picks one. Its turn is set by number beside
  the keys; a hip moves as well as turns.
- A hand, a foot or the head can be dragged where it should be: the arm or the leg reaches for it, its elbow or
  knee bent the way it was, and the head looks at it.
- Every change is a key where the playhead is. Move the playhead on the ruler, press a key to change how it goes
  on to the next or to take it out, and press the play button to watch it.
- **Key the whole pose**, **Mirror the pose**, **Copy** and **Paste** work on the moment at the playhead, and
  **Keep the pose** puts one aside under a name for later.

**New animation** can also begin from any of the engine's motions, or from a clip of a model whose skeleton is a
person's, as keys to change: a clip made for one skeleton is then done by every person. The animation's menu cuts
what is before or after the playhead, and mixes another animation into it by an amount, as a walk with a limp.
**Do it like a person…** runs the animation through [DriftAnimator](../simulation/driftanimator.md): what is between its poses is
done the way recorded people did it, its feet stay where they stand and its arms keep out of the body. **How much** goes from 0, as it
is with its joints looked after, to 1. **What it is** says whether they do it or it is done to them: a blow they take and a fall have hold of
them at once. Where a hand or a foot has to be just where it is at the playhead, as a blow does, say which.
What a body could not do is told when it is finished. The recordings are fetched the first time, twelve megabytes, and never by a game.

Where all of somebody is off at once or stops dead, with nothing that would push or stop them, it is said beside the keys with the moment it
is at. **Even out its time**, there and in the animation's menu, deals the time out anew: the same poses, some of them a little sooner or
later, so that it gathers speed and loses it again. What lands stays when it is, and messages and hands that rest go along.

**Say a message here** puts a message at the playhead, which rules wait for each time it is passed: a footstep, the
moment a blow lands. It is kept in time by the game itself, so a game played again says it at the same moments.

The agent makes movements as well. Ask for a kick of your own, a way to sit down or a dance, and it tells DriftAnimator a few poses,
reads what a body could not do, puts that right and looks at the result on somebody.

An **Animator** on a person, or on a model with a person's skeleton, says what is done in each state it is seen in,
standing, walking, running, jumping and falling, with the engine's own motion where it says nothing. Walking becomes
running little by little as it goes faster, and **Its upper body** is played over the arms, chest and head whatever
the legs do, as a wave while walking. A model's file menu downloads it as GLB or `.drft` with every animation made
here that it can do, for any other tool.

A model of somebody with no skeleton is given one with **Give it a skeleton…**, on its card when it is brought in
and under **Animation** when it is picked. A person's points are laid in it, along its arms whether they are out
or down; drag each onto the joint it is, add a bone from any point for a tail, hair or what it holds, and press
**Bind it**. The model is saved again with its skin bound to those bones, and does every motion people do. It
stands upright facing forward to be fitted well.

How much each bone moves each point of a model with a skeleton is painted with **Paint its weights…**, under
**Animation** when it is picked. The model stands as it was bound, with its points in colour for the bone picked
in the list or by a press on it: red where that bone moves a point all the way, blue where it does not move it at
all. A brush gives the bone more, gives it less, or smooths each point toward the points around it, and every
point's shares still add up to the whole. **Keep it** saves the model with its new weights; one brought as another
format is saved as a `.drft`, which the thing then uses.

A person's or a model's **Motion** then names it, under **Made here**, as it names the engine's own motions, and a
rule can change it while the game is played.

A model brought with shapes of its own, morph targets such as a face's smile and blink, keeps their names. Its
**Shapes** field sets how far each goes, `smile=0.5, blink=1`, and the shapes of the picked model are listed under
**Animation** beside the bones: a value set there is a key at the playhead, in a row of its own, so a face can
smile as it speaks. A model with shapes needs no skeleton for it.

## Fighters and their moves

Two fighters and a match are a versus game: rounds, health, blocks and strings. **Moves**, at the bottom,
has everything a fighter can do.

![The moves of a fighter: their names, the buttons and their frames, with the uppercut open and shown on the fighter.](pictures/moves.webp)

Pick one and it is shown on the fighter in the view, with its reach drawn. Drag along its frames to see
any moment of it. Yellow is before it can hit, red is while it hits and blue is after, and the numbers
under it are the ones the game uses. **Goes on into** is how one move becomes a string.

[People, fights and races](../games/people-fights-and-races.md) has the rest, cars and races among it.
