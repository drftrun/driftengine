---
title: Models by steps
description: A model made or changed by a list of steps in a file: shapes, cuts, surfaces, wear, hinges, bodies, gone through again on every new export.
covers: ['Models by steps']
packages: ['@driftengine/cli']
---

# Models by steps

A model that was bought or exported is nearly never ready. The helpers have to go, the lid has to turn on
its hinge, the picture is four times too large, and next week the same model comes again with a longer
handle and all of it is to be done once more.

So what is done to a model is written down, as steps in a small file, and gone through again on whatever
comes. The same steps make a model out of nothing.

```json
{
  "steps": [
    { "do": "box", "name": "top", "size": [1.6, 0.05, 0.8], "at": [0, 0.75, 0], "round": 0.01 },
    { "do": "box", "name": "leg", "size": [0.07, 0.75, 0.07], "at": [-0.7, 0, -0.32], "round": 0.006 },
    { "do": "copy", "what": "leg", "by": [1.4, 0, 0] },
    { "do": "copy", "what": "leg*", "by": [0, 0, 0.64] },
    { "do": "pattern", "of": "wood", "colour": "#8a5a33", "seed": 4 },
    { "do": "join", "name": "table" },
    { "do": "collide", "as": "pieces", "most": 5 }
  ]
}
```

```sh
npx driftengine model recipes/table.json -o public/table.drft
npx driftengine view public/table.drft -o table.png --sides 2
```

![A wooden table on a grey floor, photographed from two sides, with its grain running along the top and a shadow under it.](pictures/table.webp)

That is 4,860 triangles, three pictures and five boxes to bump into, in 150 KB. No picture was
looked for: `wood` is drawn from its name, a colour and a seed, and another seed is another board of the
same tree.

## Changing one that is there

`from` is the file the steps begin with, in any format the engine reads:

```json
{
  "from": "crane.glb",
  "steps": [
    { "do": "remove", "what": "helper*" },
    { "do": "pictures", "most": 1024 },
    { "do": "hinge", "what": "arm", "at": [0, 4.2, 0], "from": -160, "to": 160 },
    { "do": "spot", "name": "hook", "at": [6.1, 3.9, 0], "on": "arm" },
    { "do": "collide", "as": "pieces", "most": 12 }
  ]
}
```

A single step can be handed over on the command line, without a file:

```sh
npx driftengine model hall.glb --do '{"do":"remove","what":"helper*"}' -o hall.drft
```

**Parts go by their names**, those they have in the program they were made in: `door` for one, `door*` for
all that begin so, `material:oak` for whatever wears that surface, `under:crane` for everything that hangs
on it, `#3` for one without a name. `view` lists them.

A step that is told something it does not take says so, with what it does take, and nothing is written.
`npx driftengine model --steps` lists all of them and `--about hinge` says what one of them takes.

## What there is

| For                      | Steps                                                                                                                                                     |
| ------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The whole model          | `origin`, `size`, `name`                                                                                                                                  |
| Where its parts are      | `move`, `turn`, `scale`, `place`, `mirror`, `copy`                                                                                                        |
| Which parts there are    | `remove`, `keep`, `rename`, `join`, `split`                                                                                                               |
| Its triangles            | `weld`, `smooth`, `simplify`, `flip`, `levels`                                                                                                            |
| New shapes               | `box`, `ball`, `cylinder`, `tube`, `ring`, `capsule`, `sheet`, `lathe`, `extrude`, `sweep`, `wall`, `arch`, `stairs`, `letters`, `rock`, `ground`, `tree` |
| Shapes out of others     | `cut`, `unite`, `cross`                                                                                                                                   |
| Whole places             | `rooms`, `loose`                                                                                                                                          |
| How it looks             | `surface`, `pattern`, `picture`, `pictures`, `paint`, `wrap`, `slide`                                                                                     |
| Years                    | `round`, `weather`                                                                                                                                        |
| Light                    | `light`, `lamp`                                                                                                                                           |
| What a game does with it | `hinge`, `spot`, `role`, `solids`, `walkable`, `collide`, `data`, `behave`                                                                                |
| Movements                | `movement`                                                                                                                                                |
| People                   | `person`, `head`, `hair`, `wear`, `drape`, `fit`                                                                                                          |
| By hand                  | `sculpt`, `edit`                                                                                                                                          |

`rooms`, `solids`, `walkable`, `role` and `spot` make a level: see [A level in one
file](a-level-in-one-file.md). The six for people are in [People as
files](../simulation/people-as-files.md).

## Old things

Nothing that was used has a sharp edge, and nothing that stood outside is one colour. `round` takes the
edges off, and `weather` wears the paint off what sticks out, leaves dirt where nothing wipes it away and
makes narrow places darker, in the part's own colours:

```json
{ "do": "weather", "wear": 0.6, "dirt": 0.3, "under": "#9a958c" }
```

A colour lies on the points of a mesh, so `weather` splits triangles until there are enough of them, and
the table above comes out at 56,000. Put `{ "do": "simplify", "error": 0.002 }` after it: that keeps what
is painted where it is and brings the table to 2,764, with its wear.

## Doors and handles

`hinge` says that a part turns or slides, about what and how far. `spot` gives a place a name: a handle, a
seat, the end of a barrel. Both are kept in the file, and a game asks for them by name:

```ts sample=snippets/thing.ts#thing
/** `nodes` are the file's own, as `readDrft` and `DrftLoader` hand them over. */
const chest = new Thing(nodes);

/** The lid goes as far as its hinge lets it, and answers how far that was. */
export const open = (degrees: number) => chest.set('lid', degrees);

/** Where somebody's hand goes to lift it, wherever the lid is by now: a matrix. */
export const handle = () => chest.spot('handle');

/** Each part where it is: none of this makes anything new. */
export function draw(renderer: RendererApi): void {
  meshes.forEach((mesh, i) => renderer.drawMesh(mesh, chest.matrixOf(i)));
}
```

An object whose custom properties in Blender say the same is read the same way, so an artist can put them
in where the model is made.

## With a brush and a hand

`sculpt` is what a brush did along a way that a hand went, and `edit` is what was done to a chosen piece of
a mesh: faces pulled out, an edge bevelled, a hole closed. Nobody writes those by hand. They come out of
[the workshop](../studio/workshop.md), where you see the model, take hold of it and get the same list of
steps in the end:

```json
{ "do": "edit", "act": "pull", "where": { "facing": [0, 1, 0] }, "much": 0.2 }
```

## Again, on a new export

Keep the recipe beside the model and give it a line in your `package.json`. When the artist sends the next
version, the line does everything again. A step whose part is not there any more stops and names it, which is
how you find out that a door was renamed before your players do.
