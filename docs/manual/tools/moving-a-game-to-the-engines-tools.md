---
title: Moving a game to the engine's tools
description: Job by job for a game that has tools of its own: what to run instead, how to see that the two agree, what differs, and what can be deleted then.
packages: ['@driftengine/cli', '@driftengine/assets']
---

# Moving a game to the engine's tools

A game that has been worked on for a year has its own programs for its models, its light and its pictures. They
work. They are also yours to repair, and nobody else's game makes them better. This page is about replacing them one at
a time without losing anything that works.

**The order is always the same:** run the engine's beside yours on the same thing, compare what comes out, switch over,
and only then delete. Take one job at a time and commit after each. A tool that does something the engine's does not is
worth keeping, and worth [telling us about](https://github.com/drftrun/driftengine/issues).

## See what there is

```sh
npm install --save-dev @driftengine/cli
npx driftengine adopt
npx driftengine freeze before
```

`adopt` names your files job by job. `freeze` keeps a picture of every place in the game as it is now: after each job,
`npx driftengine compare before now` says what changed on the screen, and mostly that has to be nothing. It needs
[one call in the game](looking-at-a-game.md#one-call-in-the-game), which is the first thing to add.

## Every model a .drft

**Do:** put [the plugin](../content/cli.md#in-your-build) into `vite.config.ts`, and import models as
`import hall from './models/hall.glb?url'`. A build then ships each of them as a `.drft`. For models that are asked for by a
path that is put together while the game runs, bake the folder once:

```sh
npx driftengine bake public/models --all --dry
npx driftengine bake public/models --all --pack
```

**Load it:** `DrftLoader` streams a `.drft` onto the screen and draws it. A game that dresses its own meshes goes on with
`readModel`, which reads a `.drft` in the same shape as every other format, so only the file's name changes:

```ts sample=snippets/moving.ts#read
const url = '/models/hall.drft'; // it was hall.glb
const bytes = await (await fetch(url)).arrayBuffer();
const { meshes, materials } = await readModel({ name: url, bytes: new Uint8Array(bytes) });
```

**Compare:** `npx driftengine diff old.drft new.drft`, or `npx driftengine view` on both files.

**What differs:** corners that are the same are one, so counts of points go down. Numbers are rounded to a step that no picture
shows; pieces that have to meet, such as a kit of walls, want `--exactly 0.0001` beside `--pack`. Pictures stay as they are unless
`--max-texture` is said.

**Delete then:** the export script's compression, what makes textures smaller, `pack-model` in your scripts, and the `.glb`
files under `public/`. Keep the files your artist works on.

## What was done in a modelling program

**Do:** write what a script did there as [steps](../content/models-by-steps.md): remove, rename, cut, join, hinge, pictures. Look
at each with `view`.

**Compare:** `npx driftengine view new.drft --sides 4 -o new.png`, and the same for the old one.

**What differs:** a modifier that only the other program has, such as a cloth that was simulated there, has no step. Keep
that script, and let `bake` take what it writes.

**Delete then:** the scripts that clean up, scale, turn, rename and join. That is usually most of them.

## Light

**Do:** write what shines into a `lights.json`, in the numbers your game draws with, and run `driftengine light`. [Baked
light](../content/baked-light.md) is the page.

**Compare:** `npx driftengine shoot --at hall` with either, side by side. Begin with `--rays 32 --density 6`: seconds each time,
and good enough to see whether it is as bright as before.

**What differs:** a page here holds what a white surface gives back. A lamp of yours that was made brighter in the bake than it is
in the game to look right needs its real number now. A page you have already and like can stay: `bake --light` takes it.

**Delete then:** the scene that existed only for baking, what turned its pictures into yours, the second set of coordinates
made by hand, and the code that put pages on walls, since the loader does.

## Levels

**Do:** `solids`, `walkable`, `role` and `spot` as steps, so that what is bumped into and where one starts are [in the level's
file](../content/a-level-in-one-file.md), and `check-level` in your build.

**Compare:** walk through both. `check-level` says where feet and floor are apart.

**What differs:** solids come from what is drawn. An invisible wall has to be something: a part with the role `solid` that your
game does not draw.

**Delete then:** collision models, the table of starting places, and the tool that looked for holes.

## People and movement

**Do:** one [plan](../simulation/people-as-files.md#movement) for all movements, with your recordings and your characters in it.
`worn` over all of them.

**Compare:** `npx driftengine motion motion.json --look moves.png` beside your own strip of the same moments, and
`npx driftengine watch` in the game before and after.

**What differs:** movements stand on the spot, and how far each goes is in the file. A game that moved somebody by the clock
now asks `secondsAt` for the moment that belongs to the metres they have come, and their feet stop sliding.

**Delete then:** whatever renamed joints, planted feet, looked for loops or mirrored clips.

## Pictures and letters

**Do:** `loadSurfacePicture` in place of a loader of your own, and `driftengine pictures` beforehand. `driftengine texture` for
surfaces, and `driftengine font` for letters.

**Compare:** `renderer.heldBytes()` before and after, and `compare` for the picture.

**What differs:** colours at the edge of what is see-through are filled in from beside it, so a white rim round leaves goes away.

**Delete then:** the converter, the list of formats by device, and what let go of pictures when memory was short.

## Sound

**Do:** put the recordings into folders by name and run `driftengine sound`. [Sounds from recordings](../content/sounds.md).

**Compare:** `npx driftengine listen` before and after. How loud each kind of sound is has to stay.

**What differs:** every take is made as loud as the others. Where one was meant to be quieter, say so in `sounds.json`.

**Delete then:** what cut, evened and encoded them, and the code that picked a take by chance.

## Pictures of the game, and what they cost

**Do:** `shoot`, `freeze`, `compare`, `measure`, `watch`, `tryout` and `ui-check`, with [`forTools()`](looking-at-a-game.md) in the
game.

**Compare:** the same place both ways. `shoot` gives the same pixels each time, since the clock stands still.

**What differs:** a tool of yours that let the game run while it took pictures never had the same two twice.

**Delete then:** everything that opened a browser to look at the game.

## Saves

**Do:** give what is there a version, and hand `SaveSlots` a `before` that reads the saves from before it. [A save that outlives
its version](../systems/saves.md#a-save-that-outlives-its-version).

**Compare:** `npx driftengine saves saves/` with one save of every version you ever published. Do this before you delete anything.

## A release

**Do:** write the commands you run into `driftengine.json` and use `driftengine release`. [From your machine to your
players](../systems/shipping.md).

**Compare:** `npx driftengine release patch` on a branch of its own, and read the tag.

## When it is done

Run `adopt` once more. What it still names is either worth another look or worth keeping. Then ask it again after each
update of the engine: it says what is new in what your game uses, and what it could drop since.
