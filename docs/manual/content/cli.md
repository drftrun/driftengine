---
title: The driftengine command
description: Every task of npx driftengine by what it is for: models, levels and their light, people, sound, a running game looked at, and a release.
covers: ['Tooling', 'The driftengine command']
packages: ['@driftengine/cli']
areas: ['cli']
---

# The driftengine command

Much of making a game is not writing it. A model has to become a file that loads fast, a level has to
be lit and looked over for holes, and somebody has to notice that a change in one room made another
one dark. `npx driftengine` does that work, from a terminal, in a build and for a coding agent alike.

**Install `@driftengine/cli` first.** The command is in that package and is called `driftengine` once it is in your project; there is no
package of that name to fetch. A project started with `npm create @driftengine` has it already.

```sh
npm install --save-dev @driftengine/cli
npx driftengine
npx driftengine bake --help
```

After that, the second line prints the list below. The third says what one task takes, with examples. Everything
runs on your own machine: there is no service to ask and no account to make, and you need not have a
modelling program.

## Every task

<!-- generated commands -->
**A running game**

| Command | What it does |
| --- | --- |
| `shoot` | Pictures of the game: a place, something somebody does, a hand from near by |
| `freeze` | Pictures of the game as it is now, kept under a name to compare with later |
| `compare` | What changed in the pictures since they were frozen, side by side and marked |
| `check` | All of a project's checks, until one finds something new |
| `watch` | What nobody does in how people move: feet that slide, hands that leap |
| `measure` | What a picture costs: processor, graphics card by pass, memory, late shaders |
| `tryout` | The game played to its end thousands of times with nobody watching |
| `ui-check` | Every screen of the interface at many sizes and in every language |
| `saves` | Every save of every older version gone on from, each in turn |
| `phone` | The game on a real phone at home, and what goes wrong there told here |
| `lan` | The last build that passed its checks, at an address for your home |

**Models**

| Command | What it does |
| --- | --- |
| `bake` | A model file, or a folder with one in it, made into a .drft |
| `model` | A model made or changed by steps: shapes, cuts, surfaces, collision, light |
| `view` | A model, an effect or a sound alone: what is in it, what is wrong, a picture |
| `export` | A .drft written as a .glb, to open it in a modelling tool |
| `diff` | What two models have, side by side: whether anything was lost |
| `pack-model` | A .glb made small and left a .glb, for whoever has to have one |

**Levels and their light**

| Command | What it does |
| --- | --- |
| `check-level` | Holes, faces from behind, ground that is not solid, things that float |
| `light` | A level's light baked into it, with no other program |

**People**

| Command | What it does |
| --- | --- |
| `person` | Somebody out of a description: body, clothes, hair, bones, a face |
| `worn` | Clothes over every movement: skin through them, them in the body, stretched |
| `motion` | Recorded movement (BVH, FBX, GLB) as clips on your own characters |

**Pictures and effects**

| Command | What it does |
| --- | --- |
| `pictures` | Pictures packed for desktop and phone cards, beside the ones they are of |
| `texture` | A surface as pictures, made from a name and a seed, or fetched with its licence |
| `fx` | Fire, dust, steam and a blast, baked as pictures that lamps can light |
| `far` | Pictures of a model from all round it, for one card where it is far away |
| `font` | A font's letters as one picture that stays sharp at any size |

**Sound and talk**

| Command | What it does |
| --- | --- |
| `sound` | A folder of recordings made into a bank of sounds, evened, cut and encoded |
| `listen` | The game’s own mix measured: how loud, what clips, what nobody hears |
| `dialogue` | A dialogue file and its recordings: missing, clipped, too fast, other words |
| `lips` | What a mouth does beside a recording, for a face that speaks |

**To players**

| Command | What it does |
| --- | --- |
| `pack` | A game with code of its own, made into the folder DriftEngine Studio takes |
| `credits` | Who made what is in the game, and under what terms, in one file |
| `release` | A version of the game: checked, numbered, built, marked and sent, or none of it |
| `key` | A key to seal files with, kept where git leaves it out |
| `seal` | Files that open only with a key: models, pictures, sounds, texts |

**Your own code**

| Command | What it does |
| --- | --- |
| `adopt` | What of your own code the engine does by now, and what is new for this game |
<!-- end generated -->

## Models

Work in any format you like, and ship `.drft`. That is the whole rule.

```sh
npx driftengine bake crate.glb -o public/crate.drft --pack
npx driftengine bake ./a-bought-bundle -o public/props.drft --max-texture 1024 --collider hull
npx driftengine bake public --all --dry
```

`bake` reads a model in any format [the importers](importing-models.md) read and writes a [`.drft`
file](drft.md). Given a folder, it looks through it for every model, picks the format it reads best
and says what it passed over, because a bought asset usually ships the same model several times.
`--from` names the format instead. `--all` bakes every model in a folder beside itself, and with
`--dry` it only says what each would weigh.

On the way it joins corners that are the same, finds copies of one mesh and writes them once, rounds
numbers to a step no picture shows, puts the pictures inside, and makes the coarse outline a loader
draws while the rest arrives. Every step it takes is printed with what it changed, and what it could not read
is named. `--pack` makes geometry, shapes and movements as small as they get, about a third of the bytes.
`--max-texture` is the option to know: pictures are most of nearly every model. `--smallest` packs the file once more by
what repeats in it, for a sixth to a half less, and only an engine from 4.35.0 on reads it.

It says which parts came back to the last bit and which were rounded, and which have their vertices in another order than
the model had. Where something of yours goes by that order, `--keep-order` leaves it.

`--limits body.json` says how far a character's joints go and stops the bake for a movement no body
could do, naming the joint and the moment: see [A character's
body](../simulation/bodies.md#told-when-it-is-made). A `.blend` is read directly, and where it holds
something only Blender can work out, such as a modifier, the Blender on your machine is asked. Without one,
what was left out is listed.

`view` says what is in a model and what looks wrong with it, and takes pictures of it from every side.
`model` makes one, or changes one, by steps: [Models by steps](models-by-steps.md) is its page.

## The way back out

```sh
npx driftengine export public/model.drft -o model.glb
```

`export` writes a container as a glTF 2.0 binary, so a baked character or level opens in Blender or
any glTF editor, is improved there, and bakes back with `bake`. What glTF has a field for goes in that
field: the meshes, the materials, the skeleton with the bone names a game binds by, every clip by
name, the attachment points as nodes under the bones they follow, and the lamps. What it has no field
for, the entity manifest, the colliders, the regions and the meshes drawn many times, rides in the
file's `extras`, which Blender keeps. Export from Blender with custom properties, punctual lights and
attributes included, or the lamps and the engine's own vertex values are left out of what it saves.

A container the baker wrote comes back byte for byte. What a modelling tool changed comes back as it
changed it: an edited material is read from its glTF fields, a moved lamp stands where it was moved,
and the baker says which of the engine's own values it could not restore. A world built from kit
pieces and a Gaussian splat capture are refused, since glTF has no form for either, and a picture
held as raw texels or block-compressed goes out as PNG. In code, `drftToGlb` does the export and
`bakeModel` is the bake the command runs.

`diff` compares what two files mean and not how their bytes lie, so a `.glb` and an `.fbx` of the
same thing can be shown to come out the same:

```sh
npx driftengine diff before.drft after.drft
```

Two files with baked light are held against each other by that as well: how much of it differs, and by how much.

`pack-model` is for whoever has to ship a `.glb`: it stays one, in a fifth of the bytes or less, for
any program that reads `EXT_meshopt_compression`. It is also there as `npx driftengine-pack`, out of
`@driftengine/assets`, for a project that wants nothing else.

## Levels and their light

`check-level` stands wherever a player can stand, looks all the way round, and says where the sky
comes through, where feet sink in and what floats. It ends with 1 where it found something, so a build
can stop there. With `--reach` it walks: from the places of `--stand` to everywhere somebody gets to, up what `--climb`
allows and down what they may drop, and tells of holes and falls on the way. `--camera 3.5` looks round from each of those
places as a camera that far behind them does, and tells where it is inside of something. `light` works a level's light out beforehand. [A level in one
file](a-level-in-one-file.md) and [Baked light](baked-light.md) go through both.

## People

`person` writes somebody out of a description, `motion` puts recorded movement on your own characters,
and `worn` looks for skin that comes through clothes in any of it. [People as
files](../simulation/people-as-files.md) has all three.

## Pictures and effects

```sh
npx driftengine texture bricks --seed 3 --wear 0.5 -o public/surfaces
npx driftengine texture "mossy cobblestone" --from polyhaven -o public/surfaces
npx driftengine pictures public/surfaces
npx driftengine fx fire -o public/effects
npx driftengine far public/oak.drft
npx driftengine font --font ./Display.ttf --glyphs ./glyphs.txt --out ./public/fonts
```

- **`texture`** makes the three pictures of a surface out of a name and a number, which need no licence,
  or fetches one that somebody photographed, with who made it written beside it for your credits.
- **`pictures`** packs pictures beforehand for the cards of computers and of phones: see [Pictures and
  memory](pictures-and-memory.md).
- **`fx`** bakes fire, dust, steam and a blast as pictures that lamps can light, and **`far`** takes
  pictures of a model from all round it, for one card where it is far away. Both are in [Marks and small
  effects](../rendering/marks-and-effects.md).
- **`font`** turns a TrueType font and a list of characters into the picture and the numbers that
  [distance-field text](../rendering/text-and-overlays.md) draws. More fonts after the first are asked in
  their order for what it has not got.

`view` shows an effect by itself, with a lamp on each side of it and with none:

```sh
npx driftengine view public/effects/blast.fx.json -o blast.png
```

## Sound and talk

`sound` makes a bank out of a folder of recordings and `listen` measures your game's own mix: both are in
[Sounds from recordings](sounds.md). `view door.wav -o door.png` says how long and how loud one recording is and what is wrong with it,
and draws it. `dialogue` and `lips` are for lines that somebody speaks: [Talk,
voices and subtitles](../interface/dialogue.md).

## A running game

`shoot`, `freeze`, `compare`, `watch`, `measure`, `tryout`, `ui-check`, `saves`, `phone` and `lan` look at
your game while it runs. They need one call in it, `forTools()`, and [Looking at a running
game](../tools/looking-at-a-game.md) begins with that.

`check` runs all of what your project checks, one after another, and stops at the first that finds something new. What
it runs is in `driftengine.checks.json`, each of these commands or any other:

```json
{
  "walks": "watch --act walk --bare",
  "level": "check-level levels/hall.drft",
  "doors": { "run": "node tools/doors.mjs", "faults": "^off by" }
}
```

`npx driftengine check --learn` keeps what is found now as known, in `driftengine.known.json`, which belongs in your
repository. Those are counted from then on and not stopped at, whatever their numbers are, and one that is gone is told
as gone. The check that found something new the last time goes first, and then the quickest.

## To your players

`release` checks, numbers, builds and sends a version, or does none of it. `pack` makes the folder that
DriftEngine Studio takes. `credits` writes down who made what is in the game. [From your machine to your
players](../systems/shipping.md) goes through a release. `key` and `seal` keep a file shut until its key is
given out: [Keeping files sealed](keeping-files-sealed.md).

## Your own code

```sh
npx driftengine adopt
```

This reads your project and says which of its files do what the engine does by now. It changes nothing.
[Before you write a tool](../tools/before-you-write-a-tool.md) is the same list by what you want to do.

## In your build

Vite can bake as it builds, so that nobody has to remember:

```ts sample=snippets/vite-plugin.ts#plugin
import { driftEngine } from '@driftengine/cli/vite';

/** As `vite.config.ts` exports it. A model is then asked for as `import hall from './models/hall.glb?url'`. */
export const config = { plugins: [driftEngine({ bake: { 'max-texture': 2048 } })] };
```

Every model the game imports is then shipped as a `.drft`, whatever it was made in. Whoever makes the
model goes on in their own program and saves over the same file. It is baked again when it has changed.

## For a program and for an agent

Every task takes `--json` and answers with one object, however it ended:

```json
{
  "task": "check-level",
  "ok": false,
  "said": ["public/hall.drft: 2 wrong and 0 to look at, from 77 places with 109,571 lines of sight in 1.0 s"],
  "wrong": 2,
  "found": [{ "kind": "hole", "at": [4.19, 1.56, -0.7], "from": [3.47, 1.68, 1.2] }],
  "places": 77
}
```

Where it could not do its work, `error` has `what` is wrong, `where`, and a `fix`. The exit code is 0
where it went well, 1 where it did not, 2 where it was asked wrongly and 70 where the tool itself failed. An
option that is spelt wrongly is refused with the one that was meant, and never passed over.

What was made is kept in `node_modules/.cache/driftengine` by what it was made from. The same task on the
same files answers at once, and deleting that folder costs nothing but time. Pictures a task takes go to
`.driftengine`, which belongs in your `.gitignore`.

A coding agent that uses [the engine's local server](../start/with-an-agent.md) runs the same tasks with
its `run_tool`.

## In a checkout of the engine

What follows is for whoever changes the engine itself, and runs from its repository.

### The visual gate

A test cannot see a picture, so a change to rendering is checked by photographing held frames
before and after it:

```sh
npm run demo                               # in one terminal
node scripts/shots.mjs capture before
node scripts/shots.mjs capture after       # after the change, with the server restarted
node scripts/shots.mjs diff before after
```

`?hold=N` freezes every scene at the same frame, so two captures of one build differ in no pixel
and any difference is the change. `--backend=webgl2` photographs the other backend under its own
name, so a comparison never compares a backend with itself. `--delta` is how far a pixel must move
to count, and a faint effect needs it lower than the default. `--islands` sorts the changed pixels
into regions so a defect stands out from noise, and `--base` with `--scenes=0` points the gate at a
page of your own. The capture refuses a software renderer, whose pictures would compare nothing
real.

`probe-check.mjs` drives the backend acceptance probe and prints what it costs to compile every
shader the engine ships on this machine.

### The frame audit

```sh
node scripts/frame-audit.mjs                       # a phone viewport
node scripts/frame-audit.mjs --desktop
node scripts/frame-audit.mjs --url=https://example.com/your-game/
```

A clock on a desktop cannot say why a frame is slow on a phone: a phone's GPU is bound by memory
traffic a desktop's hides. `frame-audit` counts what a frame moves instead, the passes, which
attachments are stored and loaded and how many bytes that is, by wrapping the page's own WebGPU
calls before its scripts run. Those numbers are the same on every device, so they can be read here
and trusted there.

### The dev servers

| Command            | What it serves                                                                                                  |
| ------------------ | --------------------------------------------------------------------------------------------------------------- |
| `npm run examples` | The examples this manual runs, every one at its own address; `?backend=webgl2` forces the other backend.        |
| `npm run demo`     | The engine's own scenes, the pages the visual gate photographs.                                                 |
| `npm run editor`   | The editor, from this checkout's source. Outside it, `npx @driftengine/editor@latest <folder>` is the same one. |
