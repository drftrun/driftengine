---
title: The model workshop
description: A model opened by itself in DriftEngine Studio: taken hold of, cut, painted, sculpted and lit, with every change kept as a step you can say otherwise.
packages: ['@driftengine/editor', '@driftengine/cli']
plain: ['Shift', 'Ctrl', 'Alt']
---

# The model workshop

A model that is nearly right used to mean another program, another week and somebody who knows it. The workshop
opens a model by itself, puts what can be done with it beside it, and keeps every change as a step, so nothing you do to it
is final and all of it can be done again on the next version.

![The workshop with a wooden table in it: its parts and pictures on the left, the table on its stage in the middle, and what can be done with it on the right.](pictures/workshop.webp)

## Open a model

- **In a game**: the menu of a model among the files opens it, and **New model…** begins one from nothing.
- **On the studio's first page**, **A model** is the workshop with no game round it.
- **On your own computer**, without a game round it:

```sh
npx @driftengine/editor@latest hall.glb
```

It takes every format the engine reads. The file is followed while it is open: export it again from the program it came
from, and it is read again and every step gone through once more. What you keep is `hall.drft` beside it, and the first file stays as
it was.

## Take hold of it

Press a part in the picture or in the list. `Shift` takes another one along. The handles over it follow the four tools:
`Q` chooses, `W` moves, `E` turns, `R` sizes.

**As it looks** opens the other ways to look: its shape alone as clay, each part in a colour of its own, which way its faces look, how
a picture lies on it, how large its triangles are, and its baked light alone. Beside it are its triangles drawn over it, what it is
bumped into as, and where the light on the stage comes from.

## Do something with it

What can be done stands on the right: **Add a shape**, **Parts**, **Shape**, **Surface**, **The whole model**, **People**, **What it is
for**, and **Movements** where it has any. Each opens with its measures, filled in with what is usual, and shows what it does
before you say yes.

Everything there is one of the [steps](../content/models-by-steps.md#what-there-is), so it is all the same whether you press it here, write it
into a file or have an agent do it.

**What was done** is a list. Press a step to say it otherwise, or take it out: those after it are gone through again on what is left.
A step that has nothing to do any more, since the part it was about is gone, says so and stays where you can see it.

## With a brush

The brush sculpts: **build** lays clay on, **carve** takes it away, and there are **smooth**, **grab**, **inflate**, **flatten**,
**crease** and **pinch**. `[` and `]` make it smaller and larger. `Shift` smooths and `Ctrl` carves for as long as they are held, and a
pen presses as hard as you do. **Mirror** does on one side what you do on the other. **Add detail** splits triangles under the brush until
there are enough of them for what you draw. Every stroke can be taken back until you keep them.

## With a hand

The other tool chooses faces, edges or points: one with a press, more with `Shift`, and a whole flat side at once. Then pull them out,
inset them, bevel an edge, cut a line all the way round, close a hole, join points, or move them by the handles. **Soft reach** takes what
is near along, less the farther away it is.

## Keep it

**Keep it** writes the `.drft`. In a game, everything that named the old file names the new one. The menu beside it saves a copy as `.drft` or
`.glb`, **saves its steps** as a file, and goes through **steps from a file**: that file is what `npx driftengine model` takes, so what you did
by hand here can be part of a build.

## With an agent

Ask for it in words: "take the helpers out and give the lid a hinge". An agent has the same steps, looks at pictures of what came out,
and leaves them in the same list for you to change. [Work with an agent](agent.md) says how to have one.
