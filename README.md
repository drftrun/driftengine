<p align="center">
  <a href="https://driftengine.dev"><img src="docs/images/readme/hero.webp" alt="DriftEngine, the WebGPU game engine for the web" width="100%"></a>
</p>

<p align="center">
  <b><a href="https://driftengine.dev">Website</a></b> &nbsp;·&nbsp;
  <b><a href="https://driftengine.dev/docs">Docs</a></b> &nbsp;·&nbsp;
  <b><a href="https://driftengine.dev/demos">Demos</a></b> &nbsp;·&nbsp;
  <b><a href="https://driftengine.dev/examples">Examples</a></b> &nbsp;·&nbsp;
  <b><a href="https://studio.driftengine.dev">Studio</a></b> &nbsp;·&nbsp;
  <b><a href="https://discord.gg/UrHMg4pAT6">Discord</a></b>
</p>

<p align="center">
  <a href="https://www.npmjs.com/package/@driftengine/core"><img alt="npm" src="https://img.shields.io/npm/v/@driftengine/core?logo=npm&label=%40driftengine%2Fcore&style=flat-square&labelColor=16161a&color=1c9b7c"></a>
  <a href="https://www.npmjs.com/package/@driftengine/core"><img alt="Downloads" src="https://img.shields.io/npm/dm/@driftengine/core?label=downloads&style=flat-square&labelColor=16161a&color=1c9b7c"></a>
  <a href="https://www.npmjs.com/org/driftengine"><img alt="Packages" src="https://img.shields.io/badge/packages-30-1c9b7c?style=flat-square&labelColor=16161a"></a>
  <a href="packages/core/README.md"><img alt="Core size" src="https://img.shields.io/badge/core%20gzipped-911.0%20KB-1c9b7c?style=flat-square&labelColor=16161a"></a>
  <a href="LICENSE"><img alt="Licence" src="https://img.shields.io/npm/l/@driftengine/core?label=licence&style=flat-square&labelColor=16161a&color=1c9b7c"></a>
  <a href="https://github.com/drftrun/driftengine/actions/workflows/test.yml"><img alt="Tests" src="https://img.shields.io/github/actions/workflow/status/drftrun/driftengine/test.yml?branch=main&label=tests&style=flat-square&labelColor=16161a"></a>
</p>

DriftEngine is a 3D game engine in strict TypeScript. It draws through WebGPU, and through WebGL2 wherever a browser has no
usable device. One build runs in a browser tab and as an installed application for Linux, Windows, macOS and Android.

```sh
npm create @driftengine@latest my-game
```

Or ask a coding agent for a game: [it knows the engine](#with-a-coding-agent), and it can look at what it made.

## Built for places like this

<p align="center">
  <a href="https://open3.driftengine.dev"><img src="docs/images/readme/open3.webp" alt="OPEN3: a kick lands in a burst of light" width="100%"></a><br>
  <b><a href="https://open3.driftengine.dev">OPEN3</a></b>, a fighting game in a browser tab. Hair, clothes and faces that move, and every blow on the same step on both computers. In beta.
</p>

<p align="center">
  <a href="https://studio.driftengine.dev/g/the-ninth-grave"><img src="docs/images/readme/grave.webp" alt="The Ninth Grave: a hall of painted columns, lit by fires and one beam of daylight" width="100%"></a><br>
  <b><a href="https://studio.driftengine.dev/g/the-ninth-grave">The Ninth Grave</a></b>, an adventure of exact jumps, old places and worse company. Fires in their bowls, and one beam of daylight that finds its way down.
</p>

<table>
  <tr>
    <td width="33%"><img src="docs/images/readme/open3-2.webp" alt="OPEN3: two fighters face each other, with the health bars over them" width="100%"></td>
    <td width="33%"><img src="docs/images/readme/grave-2.webp" alt="The Ninth Grave: a gate between two statues, at the end of a canyon" width="100%"></td>
    <td width="33%"><img src="docs/images/readme/grave-3.webp" alt="The Ninth Grave: a mirror turns a beam of light" width="100%"></td>
  </tr>
</table>

More of what is made with it is on the [showcase](https://driftengine.dev/showcase).

## What it does

<table>
  <tr>
    <td width="33%" valign="top"><a href="https://driftengine.dev/docs/rendering/driftlight"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/images/readme/figure-lamps-dark.webp"><img src="docs/images/readme/figure-lamps-light.webp" alt="Lamps over a floor that each of them lights" width="100%"></picture></a><br><b><a href="https://driftengine.dev/docs/rendering/driftlight">Every lamp in a city, lit</a></b><br><sub>Hundreds of lamps are shaded exactly, and DriftLight sums the thousands past those into a volume the walls shadow.</sub></td>
    <td width="33%" valign="top"><a href="https://driftengine.dev/docs/rendering/driftray"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/images/readme/figure-bounce-dark.webp"><img src="docs/images/readme/figure-bounce-light.webp" alt="A lit wall that colours the floor beside it" width="100%"></picture></a><br><b><a href="https://driftengine.dev/docs/rendering/driftray">Light that bounces</a></b><br><sub>DriftRay traces light from surface to surface in compute, so it runs on any WebGPU card and follows a moving sun.</sub></td>
    <td width="33%" valign="top"><a href="https://driftengine.dev/docs/rendering/fog-and-weather"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/images/readme/figure-rain-dark.webp"><img src="docs/images/readme/figure-rain-light.webp" alt="Rain on a floor that is dry under a roof" width="100%"></picture></a><br><b><a href="https://driftengine.dev/docs/rendering/fog-and-weather">Weather you can stand in</a></b><br><sub>Rain wets the ground, stops under a roof and lies in puddles. One wind moves the trees, the smoke and the sea.</sub></td>
  </tr>
  <tr>
    <td width="33%" valign="top"><a href="https://driftengine.dev/docs/rendering/gpu-driven"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/images/readme/figure-many-dark.webp"><img src="docs/images/readme/figure-many-light.webp" alt="A great many blocks in a wave" width="100%"></picture></a><br><b><a href="https://driftengine.dev/docs/rendering/gpu-driven">A million things at once</a></b><br><sub>Copies are culled on the card, crowds move in the vertex stage, and worlds are larger than a float can count.</sub></td>
    <td width="33%" valign="top"><a href="https://driftengine.dev/docs/simulation/people-in-a-world"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/images/readme/figure-stairs-dark.webp"><img src="docs/images/readme/figure-stairs-light.webp" alt="Somebody who walks up stairs with a hand on the rail" width="100%"></picture></a><br><b><a href="https://driftengine.dev/docs/simulation/people-in-a-world">People who find their feet</a></b><br><sub>Every foot finds its step, a hand closes round what it holds, and a blow runs through the whole body.</sub></td>
    <td width="33%" valign="top"><a href="https://driftengine.dev/docs/simulation/ragdolls-and-cloth"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/images/readme/figure-coat-dark.webp"><img src="docs/images/readme/figure-coat-light.webp" alt="Cloth that falls over a block" width="100%"></picture></a><br><b><a href="https://driftengine.dev/docs/simulation/ragdolls-and-cloth">Cloth and hair</a></b><br><sub>A coat falls over a raised knee. Hair is drawn hair by hair, some sixty thousand on a head, or as cards.</sub></td>
  </tr>
  <tr>
    <td width="33%" valign="top"><a href="https://driftengine.dev/docs/simulation/rigid-bodies"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/images/readme/figure-fall-dark.webp"><img src="docs/images/readme/figure-fall-light.webp" alt="Blocks that have fallen on each other" width="100%"></picture></a><br><b><a href="https://driftengine.dev/docs/simulation/rigid-bodies">Physics</a></b><br><sub>Rigid bodies, seven kinds of joint, vehicles, ragdolls and characters, with a fingerprint for every tick.</sub></td>
    <td width="33%" valign="top"><a href="https://driftengine.dev/docs/concepts/determinism"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/images/readme/figure-rewind-dark.webp"><img src="docs/images/readme/figure-rewind-light.webp" alt="A stack of blocks and a line of time under it" width="100%"></picture></a><br><b><a href="https://driftengine.dev/docs/concepts/determinism">A run that replays exactly</a></b><br><sub>Fixed steps and frozen seeds give the same session on any machine, to the last bit. Replays and rollback follow from it.</sub></td>
    <td width="33%" valign="top"><a href="https://driftengine.dev/docs/systems/playing-online"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/images/readme/figure-peers-dark.webp"><img src="docs/images/readme/figure-peers-light.webp" alt="Two floors that send each other small lights" width="100%"></picture></a><br><b><a href="https://driftengine.dev/docs/systems/playing-online">Played together</a></b><br><sub>Lockstep and rollback from one core, and rooms by a code to play in with friends.</sub></td>
  </tr>
  <tr>
    <td width="33%" valign="top"><a href="https://driftengine.dev/docs/scripting/driftscript"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/images/readme/figure-swap-dark.webp"><img src="docs/images/readme/figure-swap-light.webp" alt="A block that is swapped in a ring while it turns" width="100%"></picture></a><br><b><a href="https://driftengine.dev/docs/scripting/driftscript">Rules that change while it runs</a></b><br><sub>DriftScript is compiled as you save and swapped into the running game, which goes on from where it was.</sub></td>
    <td width="33%" valign="top"><a href="https://driftengine.dev/docs/content/drft"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/images/readme/figure-stream-dark.webp"><img src="docs/images/readme/figure-stream-light.webp" alt="Blocks of a world that arrive round a walker" width="100%"></picture></a><br><b><a href="https://driftengine.dev/docs/content/drft">Models that open early</a></b><br><sub>The .drft format streams what is nearest first. It took a courtyard from 1.67 GB to 355 MB.</sub></td>
    <td width="33%" valign="top"><a href="https://driftengine.dev/docs/systems/recording"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/images/readme/figure-film-dark.webp"><img src="docs/images/readme/figure-film-light.webp" alt="A block that hops, and a strip of pictures of it" width="100%"></picture></a><br><b><a href="https://driftengine.dev/docs/systems/recording">A running game, filmed</a></b><br><sub>One command turns a page into a video with every picture in it, however slow the machine, and with its sound.</sub></td>
  </tr>
</table>

**Nothing in it decides what your game is.** There is no character type, no level format, no HUD. The API takes positions,
colours, sizes and time, so what you build keeps its own shape, and a piece you outgrow is a piece you replace.

<details>
<summary><b>All of it, in detail</b></summary>
<br>

**Rendering**

- **Two backends, one picture.** WebGPU by default and WebGL2 beneath it, behind one API. A device
  is accepted by drawing a probe frame and reading it back, not by asking whether it exists, and a
  refused one falls back with the reason in words.
- **Light with a shape.** Directional, clustered point and spot lights with IES profiles and
  cookies, rectangular area lights whose shadows have the emitter's penumbra, spherical-harmonic
  irradiance and a GGX-prefiltered specular chain.
- **DriftLight** sums a scene's thousands of fixed lights once into an occluded sparse volume that
  stands in wherever the frame's own lights do not reach: within 5% of exact shading, for 0.3 to
  0.4 ms at 1440p.
- **DriftRay** traces bounced light on WebGPU, marching rays through a signed distance field of the
  scene in compute into the probe volume the shading already reads. Held to a path tracer.
- **DriftTR** draws the world at the output size divided by 1.3 to 2 and reconstructs it from a
  jittered history, refusing the history wherever depth, motion or normals say it is another surface.
- **A GPU-driven pipeline**, opt-in on WebGPU: instance and cluster culling, a depth reduction, a
  visibility buffer and material binning, each pass checked against a TypeScript reference on a
  device.
- **A frame that behaves like a camera**: metered and local exposure, ambient occlusion, temporal
  antialiasing, bloom, depth of field, motion blur, tone mapping and a colour grade.
- **Air, water and weather**: a sky and celestial clock that follow a latitude and a season, height
  fog, one wind every system samples, rain that stops under a roof, light shafts through a medium,
  Gerstner water, planar and screen-space reflection, refraction, and order-independent
  transparency.
- **Surfaces that are more than a sheet**: relief that is looked into, with its own shadows and water
  standing in it, flat mirrors any material shows at its own roughness, and surfaces written by the
  game, in one language for both backends, that read up to four pictures.
- **Crowds and big scenes**: instanced batches that cull, crowds animated from bone textures in the
  vertex stage, static draws recorded once into render bundles, and worlds larger than a float whose
  simulation never rebases.
- **Light baked by the engine itself**: a level's light traced on every processor thread, kept in its file and drawn on a phone for the
  price of a picture, with another look in a second and people lit by the same bake.
- **What a place keeps of what happened there**: holes and scorches with a relief of their own, snow that is pressed in, chips that lie
  where they fell, smoke a lamp can light, hot air, gusts with a lee behind walls, and a wood of cards that the sun lights.
- **Pictures within a budget**: every one packed for the card as it loads, the largest made smaller first, and a level let go of in
  one call.
- **Textures a phone samples**: BC, ETC2, EAC and ASTC blocks upload as they are; a KTX2 file passes
  through as its blocks; and a BC texture loaded on a device without BC is re-encoded as ETC2 in a
  worker and swapped in behind the handle it was drawn with.

**Simulation and play**

- **Deterministic by construction**: a fixed-step loop, a seeded generator whose sequence is frozen,
  and physics with a per-tick fingerprint, so a replay is the same run and a desync names the tick
  it began at.
- **Physics**: rigid bodies, seven joint types, ray and shape queries, sensors, a character
  controller, a raycast vehicle, ragdolls, and cloth with two-way coupling.
- **Animation**: skeletons, blend trees, two-bone IK, morph targets, retargeting, and secondary
  motion sampled at any time, so it scrubs backwards with the playhead.
- **Everything around a game**: input from every device through one action map, cameras that cut,
  audio buses with placed sounds and rooms, entities and prefabs, navigation meshes, lockstep and
  rollback netcode, a 2D layer for sprites, and WebXR sessions.
- **What every game has**: menus made of rows with settings, keys and credits, the right button drawn for the pad in somebody's hands,
  dialogue with subtitles and voices that take turns, music that follows the game, doors and lifts that mind who is in them, and
  saves that go on from every version you ever published.
- **DriftScript**, the engine's scripting language, compiled by the bundler, hot-reloaded in place,
  and bound to the engine through `drift/*` modules.

**Content**

- **`.drft`**, a streaming container that glTF, OBJ, STL, USD, 3MF, FBX and Blender files bake into: quantised meshes,
  instanced copies, textures kept as their blocks, baked light, what is solid and where one can walk, and regions that stream nearest
  first. It took the courtyard below from 1.67 GB to 355 MB. A file can be sealed until its key is given out.
- **Gaussian splats** drawn among meshes, **DriftTexture** materials decoded on the device, and
  **DriftCapture**, which turns a video clip into a walkable surface with colliders on the player's
  own machine.
- **Hair** as cards on every browser or hair by hair with WebGPU, some sixty thousand on a head, out of the same few hundred
  locks, so a game picks for each person and each distance.
- **DriftAnimator**, which makes a person's movement from a few poses, done the way recorded people move,
  and says what no body could do of it.
- **The DriftEngine editor**, for games made of files: scenes, rules in words, timelines, scripts and an
  agent in a browser tab, and a game that is delivered to the web, a desktop or a store. On your own
  computer with `npx @driftengine/editor@latest <folder>`, or online as DriftEngine Studio at
  studio.driftengine.dev.
- **The `driftengine` command**: models, levels, light, people, movement, sound and pictures made and checked, a running game
  photographed, measured and compared, and a release that is whole or does not happen. Each task answers a program with `--json`.
- **Tooling**: an editor with undo, play-in-editor and a scrubber that runs the simulation
  backwards; scripts and shaders as nodes; and in-game inspector, console and profiler panels.

</details>

## Everything around the code, too

Most of the work on a game is not writing it. A model has to become a file that loads fast, a level has to be lit and looked over
for holes, somebody has to notice that a change in one room made another one dark. One command does it, on your own machine:

```sh
npm install --save-dev @driftengine/cli            # the command is in this package
npx driftengine                                    # what there is, by what it is for
npx driftengine bake crate.glb -o public/crate.drft --pack
npx driftengine light level.drft --lights lights.json -o public/level.drft
npx driftengine shoot --at hall --act walk --count 6
```

<table>
  <tr>
    <td width="50%" valign="top"><a href="docs/manual/content/a-level-in-one-file.md"><img src="docs/manual/content/pictures/hall.webp" alt="A hall of laid stone with a pillar, sand along its walls and a brick room behind a doorway" width="100%"></a><br><b><a href="docs/manual/content/a-level-in-one-file.md">A level out of twenty lines</a></b><br><sub>Rooms said as boxes come out laid in stone, with what is stood on, where one starts, where somebody can walk and its light in one file, and a command that stands everywhere in it and looks for holes.</sub></td>
    <td width="50%" valign="top"><a href="docs/manual/simulation/people-as-files.md"><img src="docs/manual/simulation/pictures/moves.webp" alt="A walk and a run on the same person, eight moments of each" width="100%"></a><br><b><a href="docs/manual/simulation/people-as-files.md">People, and how they move</a></b><br><sub>Somebody out of a description, with a face that moves. Any recording on any character, cut, looped, mirrored and with its feet on the ground, and skin that comes through a jacket found before a player finds it.</sub></td>
  </tr>
  <tr>
    <td width="50%" valign="top"><a href="docs/manual/studio/workshop.md"><img src="docs/manual/studio/pictures/workshop.webp" alt="The model workshop with a wooden table in it" width="100%"></a><br><b><a href="docs/manual/studio/workshop.md">A workshop for models</a></b><br><sub>Cut, bevel, sculpt, paint and hinge in a browser tab. Every change is a step you can say otherwise, and all of them go again over the next version of the file.</sub></td>
    <td width="50%" valign="top"><a href="docs/manual/tools/looking-at-a-game.md"><img src="docs/manual/tools/pictures/shoot.webp" alt="Six moments of one walk through a small game, on one sheet" width="100%"></a><br><b><a href="docs/manual/tools/looking-at-a-game.md">Your game, looked at</a></b><br><sub>The same picture each time, what a change changed, what a picture costs by pass, every screen in every language, a thousand rounds played by a script, and the game on the phone in your hand.</sub></td>
  </tr>
</table>

**Work in any format, ship `.drft`.** Before you write a tool of your own, look [whether it is there](docs/manual/tools/before-you-write-a-tool.md).
A game that has tools already asks `npx driftengine adopt`, which names what the engine does instead, and
[moves over one job at a time](docs/manual/tools/moving-a-game-to-the-engines-tools.md).

## Measured in a browser

<table>
  <tr>
    <td width="25%" valign="top"><h3>0.95 ms</h3><sub>a frame of 1,000,000 objects, one mesh repeated</sub></td>
    <td width="25%" valign="top"><h3>0.43 ms</h3><sub>a frame with 256 coloured lamps</sub></td>
    <td width="25%" valign="top"><h3>45,056</h3><sub>separate draws at 60 frames a second, and 75,776 on a phone</sub></td>
    <td width="25%" valign="top"><h3>4,194,304+</h3><sub>copies of one mesh at 60 frames a second, and 851,968 on a phone</sub></td>
  </tr>
</table>

DriftEngine 4.21.0 on 17 December 2026, WebGPU in Chrome at 1280 by 720, on an AMD RDNA 4 card and a Galaxy S23 Ultra.
[The method, and every engine's results](https://driftengine.dev/blog/webgpu-engines-measured), the rows it loses among them.

## One courtyard through a day

<table>
  <tr>
    <td width="25%"><img src="docs/images/sponza-noon.jpg" alt="The courtyard at noon"><br><sub><b>Noon</b></sub></td>
    <td width="25%"><img src="docs/images/sponza-golden-hour.jpg" alt="The upper gallery at golden hour"><br><sub><b>Golden hour</b></sub></td>
    <td width="25%"><img src="docs/images/sponza-blue-hour.jpg" alt="The courtyard's end wall at blue hour"><br><sub><b>Blue hour</b></sub></td>
    <td width="25%"><img src="docs/images/sponza-night-candles.jpg" alt="The courtyard at night, candlelit to the far end"><br><sub><b>Night</b></sub></td>
  </tr>
</table>

Intel's Sponza (2022), drawn from [`demo/sponza.ts`](demo/sponza.ts). The model is not in this repository, and
[`CREDITS.md`](CREDITS.md) names it. `npm run demo` opens the scenes that are in it: a city at dusk, a night court, a storm at sea and more.

## Getting started

```sh
# a lit cube and a rule in DriftScript
npm create @driftengine@latest my-game
# or a complete 3D game
npm create @driftengine@latest my-game -- --template first-game

cd my-game && npm install && npm run dev
```

That is a Vite and TypeScript project with the engine, DriftScript, the `driftengine` command, a test runner and
`npm run check`, which typechecks, tests, and photographs the game on WebGPU and on WebGL2 into
`.driftengine/look/`. To add the engine to a project you already have, `npm install
@driftengine/core`, and `npm install --save-dev @driftengine/cli` for the command.

### With a coding agent

Ask for a game and get one. In Claude Code:

```sh
claude plugin install driftengine --marketplace drftrun/driftengine
```

In a session, `/plugin install driftengine --marketplace drftrun/driftengine`. In Codex, Cursor and others:

```sh
npx skills add drftrun/driftengine -g
```

That installs two skills. [`make-a-game`](skills/make-a-game/SKILL.md) takes a request to a game that has been played: the
design, the project, the order to build in, and what to check. [`driftengine`](skills/driftengine/SKILL.md) knows the engine: the shape
of a program, the rules the compiler cannot check, the traps that look like engine faults, and where every manual page
and example is. For Claude the engine's local tools come with them, which read the manual and look at, play and measure the game.

A started project carries both skills for the agents that read `.agents/skills/` and `.claude/skills/`, and an `AGENTS.md`,
which most read on their own. Add them to a project you have with
`npm create @driftengine@latest . -- --skill`. The manual's
[Working with a coding agent](docs/manual/start/with-an-agent.md) has the rest.

**Start from [`examples/`](examples/README.md)**: small runnable programs, one capability each,
from a single lit mesh to a complete 3D game. `npm run examples` serves them. The smallest,
`examples/starter`, is also the quickstart in [`@driftengine/core`'s README](packages/core/README.md),
and the manual at [driftengine.dev/docs](https://driftengine.dev/docs) runs an example beside every
chapter.

Import from the package barrels and nothing deeper: `@driftengine/core` is the whole public surface
of the runtime. The packages resolve to compiled JavaScript by default, so any bundler and Node
itself take them as they are.

**To develop against a checkout of the engine**, depend on it by path and name the `drift-source`
condition, so your bundler reads the engine's TypeScript and an edit is live without a build:

```json
"dependencies": { "@driftengine/core": "file:../driftengine/packages/core" }
```

```js
// vite.config.js
import { defaultClientConditions, defineConfig } from 'vite';

export default defineConfig({
  // Spread, because `conditions` replaces Vite's defaults rather than extending them.
  resolve: { conditions: ['drift-source', ...defaultClientConditions] },
});
```

Taking the source needs `allowImportingTsExtensions: true` in the tsconfig that typechecks your
project, because the packages' relative imports name `.ts` files.

## Packages

**Thirty packages, and a consumer takes only what it uses:**

<details>
<summary><b>All twenty-eight, and what each weighs</b></summary>
<br>

| Package                                                      | What it is                                                                                                                                              | Gzipped               |
| ------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------- |
| [`@driftengine/core`](packages/core/README.md)               | The runtime: loop, both renderers, cameras, input, scene graph, geometry and text. Re-exports physics                                                   | **911.0 KB**          |
| [`@driftengine/physics`](packages/physics/README.md)         | Rigid bodies, joints, queries, a character controller, a vehicle, ragdolls and cloth. Imports nothing else                                              | **56.2 KB**           |
| [`@driftengine/animation`](packages/animation/README.md)     | Skeletons, clips sampled at a time you supply, blend trees, IK, morph targets, springs, and feet, limbs and a head that are alive                       | **19.2 KB over core** |
| [`@driftengine/animator`](packages/animator/README.md)       | DriftAnimator: a person's movement from a few poses, done the way recorded people do it, and a check of what no body can do                             | **26.0 KB**           |
| [`@driftengine/hair`](packages/hair/README.md)               | Hair drawn hair by hair out of a few hundred locks, swinging and shaded by itself, and cards that swing by the same locks                               | **24.6 KB over core** |
| [`@driftengine/audio`](packages/audio/README.md)             | Buses and stems, placed sounds, rooms, synthesis and rhythm analysis                                                                                    | **10.9 KB over core** |
| [`@driftengine/assets`](packages/assets/README.md)           | Model readers, the streaming loader, KTX2, and ETC2 encoding for phones                                                                                 | **42.8 KB over core** |
| [`@driftengine/light`](packages/light/README.md)             | The light of a level traced beforehand and made into pages, in Node or in a page, with no other program                                                 | **33.3 KB**           |
| [`@driftengine/drft`](packages/drft/README.md)               | The `.drft` container. Declares no runtime dependency                                                                                                   | **23.3 KB**           |
| [`@driftengine/splats`](packages/splats/README.md)           | Gaussian splat captures: readers, view-dependent colour, an off-frame sort and a pass among meshes                                                      | **16.6 KB over core** |
| [`@driftengine/texture`](packages/texture/README.md)         | DriftTexture: a material as a latent and a decode program sampled on the device, in content-addressed tiles                                             | **2.3 KB**            |
| [`@driftengine/capture`](packages/capture/README.md)         | DriftCapture: a video to a surface, colliders, a navigation mesh and proposed entities, on the player's device                                          | **78.0 KB**           |
| [`@driftengine/terrain`](packages/terrain/README.md)         | Heightfields whose patches meet at different detail without cracks, and a query that answers the drawn surface                                          | **1.4 KB over core**  |
| [`@driftengine/nav`](packages/nav/README.md)                 | Navigation meshes baked from geometry, and the shortest paths over them                                                                                 | **10.6 KB**           |
| [`@driftengine/ui2d`](packages/ui2d/README.md)               | Batched sprites, sheets, tilemaps, an interface tree with layout and focus, and what draws one                                                          | **11.1 KB over core** |
| [`@driftengine/entities`](packages/entities/README.md)       | Entities with generational identity, components, queries, systems, prefabs and scenes                                                                   | **0.9 KB**            |
| [`@driftengine/network`](packages/network/README.md)         | One rewind core for lockstep and prediction, rooms by a code, matches with strangers, and desyncs named by tick. No renderer                            | **2.4 KB**            |
| [`@driftengine/script`](packages/script/README.md)           | The `drift/*` bindings that describe the engine to DriftScript                                                                                          | **58.9 KB over core** |
| [`@driftengine/chemistry`](packages/chemistry/README.md)     | Thermochemistry of bulk matter: heat, phase changes, burning, an atmosphere and smoke                                                                   | **18.1 KB**           |
| [`@driftengine/ai`](packages/ai/README.md)                   | Provider-neutral agent sessions, typed tools and budgets, with a loop that never waits on a provider                                                    | **1.7 KB**            |
| [`@driftengine/xr`](packages/xr/README.md)                   | WebXR sessions, eye views and projections, controllers and hand joints                                                                                  | **10.6 KB**           |
| [`@driftengine/editor`](packages/editor/README.md)           | The editor for games made of files, as `npx @driftengine/editor@latest <folder>`; and the model of a scene editor: a tree, an inspector, play-in-editor | **10.4 KB**           |
| [`@driftengine/game`](packages/game/README.md)               | A game as files: scenes, components, rules and timelines, editing with undo, and the player that runs them                                              | **185.1 KB**          |
| [`@driftengine/tools`](packages/tools/README.md)             | The inspector, console, profiler and network panel a shipped game can carry, over an undo stack                                                         | **5.6 KB**            |
| [`@driftengine/media`](packages/media/README.md)             | Clip encoding and frame delivery. Carries `mp4-muxer` so core does not                                                                                  | **11.3 KB**           |
| [`@driftengine/package`](packages/package/README.md)         | Turns a built game into an installable Linux, Windows, macOS, Android or iOS application                                                                | **a build tool**      |
| [`@driftengine/native-host`](packages/native-host/README.md) | The engine on a native window and device — Node, Dawn and SDL — for the packager's native target                                                        | **a Node host**       |
| [`@driftengine/create`](packages/create/README.md)           | Starts a game: a Vite and TypeScript project, its instructions for a coding agent, and the engine's skill                                               | **a command**         |
| [`@driftengine/cli`](packages/cli/README.md)                 | `npx driftengine`: models, light, sound and movement made, checked and packed, and a running game photographed, measured and compared                   | **a command**         |
| [`@driftengine/mcp`](packages/mcp/README.md)                 | Local tools for a coding agent: the manual and API of the installed version, and the game to look at, play and measure                                  | **a command**         |

The sizes are the floors `scripts/size-gate.test.mjs` asserts, measured from a real bundle, and
`scripts/packages.test.mjs` fails when this table disagrees with them or with the directory.

**DriftScript is its own package on its own version line**:
[`driftscript`](https://www.npmjs.com/package/driftscript), MIT, from
[drftrun/driftscript](https://github.com/drftrun/driftscript), with an editor client on the
[Visual Studio Marketplace](https://marketplace.visualstudio.com/items?itemName=DriftTech.driftscript-vscode).
This engine pins it exactly. Every `drift/*` module the language specifies is described here but
two: `drift/core`, whose provider is the loop that runs a script, and `drift/prefab`, whose one
function is named `spawn`, a keyword no import list can hold: `ecs.instantiate` makes an entity
from a prefab instead. The linker refuses an unprovided module by name at link time.

</details>

## Shipping

The same build ships in a tab and as an installed application. `drift-package` wraps a web bundle
in a desktop shell around a bundled Chromium, an Android APK around the system WebView, or an iOS
host, from one manifest; its native target runs the engine on Dawn and SDL with no browser at all.

```sh
npx drift-package doctor                     # what is configured, and how each target would sign
npx drift-package bootstrap                  # fetch the toolchain each target needs
npx drift-package build --target=linux-x64
```

[`docs/SHIPPING.md`](docs/SHIPPING.md) is the route from a web build to a store, and
[`packages/package/README.md`](packages/package/README.md) is the reference under it.

## Documentation

| Document                                             | Its one job                                                                         |
| ---------------------------------------------------- | ----------------------------------------------------------------------------------- |
| [driftengine.dev/docs](https://driftengine.dev/docs) | The manual and the API reference, with a running example beside every chapter       |
| [`CAPABILITIES.md`](docs/CAPABILITIES.md)            | What the engine does and does not do, with a test behind every absent row           |
| [`HANDBOOK.md`](docs/HANDBOOK.md)                    | Working with imported models, and what to do when one comes out wrong               |
| [`ARCHITECTURE.md`](docs/ARCHITECTURE.md)            | The package split, the boundaries, and the rules every package obeys                |
| [`RENDERING.md`](docs/RENDERING.md)                  | How the picture is made, and the approaches each effect tried and dropped           |
| [`FORMAT.md`](docs/FORMAT.md)                        | The `.drft` container specification, and which model formats are read at which tier |
| [`SHIPPING.md`](docs/SHIPPING.md)                    | Turning a web build into an installed application                                   |
| [`PORTING.md`](docs/PORTING.md)                      | Upgrading across a major release                                                    |
| [`ROADMAP.md`](docs/ROADMAP.md)                      | What comes next, in what order, and why                                             |
| [`IMPROVEMENTS.md`](docs/IMPROVEMENTS.md)            | Findings that are measured and not yet taken                                        |

Each package's README carries its full surface. The release notes are in
[`packages/core/CHANGELOG.json`](packages/core/CHANGELOG.json), and `npm run changelog` prints them.

## What does not exist yet

Absent rather than hidden behind an API that answers nothing. Each bullet names one row of
[`docs/CAPABILITIES.md`](docs/CAPABILITIES.md), whose sentinel turns the suite red on the day the
work lands.

- Screen-space GI: one bounce traced against the frame's own depth and colour. A probe grid
  carries the static bounce today.
- A fitted LTC table for an area light's specular. The highlight is an analytic integral over the
  rectangle; the fit exists, and uploading it as a table is unwritten.
- Learned reconstruction: a trained network refining the finished picture was tried and withdrawn,
  because on scenes it had not seen it did no better than a linear filter.
- Frame generation: no frames are synthesised between the ones the simulation produces.
- Tiled world streaming: a world is one container, streamed nearest first, rather than tiles
  fetched and dropped by distance.
- The native host on Windows and macOS: the Linux x64 target is built and measured.

**Written, and not yet run on the hardware it is for.** WebXR enters sessions and reads eye views,
controllers and hand joints, and drawing into a headset is not built: a session shows nothing inside
the headset yet. The iOS host is written and has never been compiled on a Mac.

**Declined.** `drift/core` and `drift/prefab` stay unbound for the reasons above, and chemistry
declines nine phenomena at the design — fluid dynamics, detonation and seven more — each with what
would reverse it recorded in the capability map.

## Development

```sh
npm install
npm run typecheck   # strict TypeScript, both configs
npm test            # vitest
npm run build       # each package's dist
npm run demo        # the scenes in demo/, one button each
```

[`AGENTS.md`](AGENTS.md) is the engineering doctrine this repository is held to: the game/engine
boundary, allocation-free hot paths, both backends for every rendering change, determinism, and few
tests that each protect a contract. [`CONTRIBUTING.md`](CONTRIBUTING.md) is what a change has to
satisfy. Questions and work in progress are welcome on [Discord](https://discord.gg/UrHMg4pAT6);
bugs belong in an issue here. Security reports follow [`SECURITY.md`](SECURITY.md).

To look at a model in the demo harness, bake it first; nothing under `models/` or
`demo/dev/public/` is committed:

```sh
npm run driftengine -- bake path/to/model.glb -o demo/dev/public/car.drft
```

## Licence

Apache-2.0 — see [`LICENSE`](LICENSE). Every dependency the browser engine ships is MIT or
Apache-2.0. The one copyleft package in the graph, `codec-parser` (LGPL-3.0-or-later, under the
native host's audio decoder), is never bundled: a packaged game carries it as a replaceable file
with the licence text beside it, and the packager refuses to bundle any copyleft library.

## Attribution

Distributing this engine or a work built on it means reproducing [`NOTICE`](NOTICE) — in your
source, your documentation, or a credits or licences screen. Every package barrel opens with that
line in the comment form a minifier keeps, so a bundle carries it without any work on your part.
Use it for anything, commercially included, and say where it came from.

**The boot badge is a request, not a condition.** A web build shows the engine's mark for three
seconds after its first frame, with the fixed loop held so nothing is spent behind it. `{ splash:
false }` or `?splash=0` turns it off, and the licence does not say otherwise; leaving it on is how a
new engine becomes known. [`CREDITS.md`](CREDITS.md) names everything here that came from
somewhere else.
