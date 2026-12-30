---
title: Before you write a tool
description: By what you want to do: the command, or the part of the engine, that does it already, so that a game's own code is about the game.
packages: ['@driftengine/cli']
---

# Before you write a tool

Every game grows a folder of small programs: one that takes pictures, one that shrinks textures, one that
finds the holes in a level. They take a week each to be right, and only their own game has them. What most games
wrote for themselves is in the engine now, so look here first. It is as good a page for a coding agent as for you.

For a project that is there already, ask the project:

```sh
npx driftengine adopt
```

It reads your code, names the files that look like one of these, says what does it instead and how to see that
the two agree, and changes nothing. After an update it also says what is new among the things this game uses.

## Files

| You want                                                         | There is                                                                                               |
| ---------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| A model out of another program into the game                     | `driftengine bake`, or [the plugin](../content/cli.md#in-your-build) that does it in your build        |
| A model cut, cleaned, hinged or made from nothing                | `driftengine model`: [Models by steps](../content/models-by-steps.md)                                  |
| To know what is in a model and see it from every side            | `driftengine view`                                                                                     |
| A `.drft` back in a modelling program                            | `driftengine export`                                                                                   |
| To know whether two models are the same                          | `driftengine diff`                                                                                     |
| A `.glb` made small, for something else that reads one           | `driftengine pack-model`                                                                               |
| Pictures for a wall or a floor                                   | `driftengine texture`, or `surfacePattern` in the game itself, which downloads nothing                 |
| Pictures packed for the card and held within the memory there is | `driftengine pictures`, `loadSurfacePicture`: [Pictures and memory](../content/pictures-and-memory.md) |
| Letters that stay sharp at any size                              | `driftengine font`                                                                                     |
| Fire, dust, steam or a blast                                     | `driftengine fx`: [Marks and small effects](../rendering/marks-and-effects.md)                         |
| A wood on a hill without a million triangles                     | `driftengine far` and `FarAway`                                                                        |
| Files nobody opens before the day                                | `driftengine key` and `driftengine seal`: [Keeping files sealed](../content/keeping-files-sealed.md)   |

## Levels and light

| You want                                                       | There is                                                                                            |
| -------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| Rooms, a hall, a cellar to walk in today                       | The step `rooms`, or `buildLevel` in code: [A level in one file](../content/a-level-in-one-file.md) |
| What is bumped into, where one starts, where somebody can walk | The steps `solids`, `spot` and `walkable`                                                           |
| Holes, backs of walls, things that hang in the air, found      | `driftengine check-level`                                                                           |
| Light that was worked out beforehand                           | `driftengine light`: [Baked light](../content/baked-light.md)                                       |
| Snow that keeps footprints, holes in a wall, chips that fall   | `SoftGround`, `Marks`, `Debris`: [Marks and small effects](../rendering/marks-and-effects.md)       |
| A door, a lift or a press that knows when somebody is in it    | `DrivenPart`: [Characters](../simulation/characters.md#doors-lifts-and-presses)                     |

## People

| You want                                            | There is                                                                   |
| --------------------------------------------------- | -------------------------------------------------------------------------- |
| Somebody with a face, hair and clothes              | `driftengine person`: [People as files](../simulation/people-as-files.md)  |
| Recorded movement on your own character             | `driftengine motion`                                                       |
| Skin that comes through a jacket, found             | `driftengine worn`                                                         |
| Feet on stairs, hands on a rail, somebody who reels | `PersonBody`: [People in a world](../simulation/people-in-a-world.md)      |
| Feet that slide, hands that leap, found             | `driftengine watch`                                                        |
| A mouth that moves with a recording                 | `driftengine lips`: [Talk, voices and subtitles](../interface/dialogue.md) |

## Sound and talk

| You want                                                            | There is                                                                              |
| ------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| Recordings evened, cut and packed, and played by name               | `driftengine sound`: [Sounds from recordings](../content/sounds.md)                   |
| To know how loud the game is and what nobody hears                  | `driftengine listen`                                                                  |
| Music in layers that follows the game, or long songs without a wait | `Score` and `Music`                                                                   |
| Lines in several languages with their recordings                    | `Dialogue`, `Subtitles` and `Voices`, and `driftengine dialogue` to look them through |

## The interface

| You want                                                | There is                                                                           |
| ------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| A title, a pause, settings, keys and credits            | `Menu`: [Menus made of rows](../interface/interface.md#menus-made-of-rows)         |
| The right button drawn for the pad somebody holds       | `PromptFinder` and `PromptSigns`                                                   |
| Every screen looked at in every size and language       | `driftengine ui-check`                                                             |
| Saves that last through updates and tell which is later | `SaveSlots`, and `driftengine saves` to try them all: [Saves](../systems/saves.md) |

## Looking and measuring

| You want                                               | There is                                                               |
| ------------------------------------------------------ | ---------------------------------------------------------------------- |
| Pictures of the game, the same ones each time          | `driftengine shoot`: [Looking at a running game](looking-at-a-game.md) |
| What a change changed                                  | `driftengine freeze`, then `driftengine compare`                       |
| What a picture costs, on the processor and on the card | `driftengine measure`                                                  |
| Quality that goes by what a machine can do             | `AutoLevel`                                                            |
| The balance of a game tried a thousand times           | `driftengine tryout`                                                   |
| The game on a real phone, with what goes wrong there   | `driftengine phone`                                                    |

## Getting it out

| You want                                          | There is                                                                           |
| ------------------------------------------------- | ---------------------------------------------------------------------------------- |
| A version checked, numbered, built and sent       | `driftengine release`: [From your machine to your players](../systems/shipping.md) |
| The game on DriftEngine Studio                    | `driftengine pack`                                                                 |
| The last good build for the people at home        | `driftengine lan`                                                                  |
| Who made what, for the credits                    | `driftengine credits`                                                              |
| An installer for Windows, macOS, Linux or a phone | `@driftengine/package`: [Packaging](../systems/packaging.md)                       |

## When you write one after all

Something is always missing. Then `defineTask` of `@driftengine/cli` gives a tool of yours what the others have: one
declaration that is the command line, its help, `--json` and what an agent is told. And if it is of use to a second game, [tell
us](https://github.com/drftrun/driftengine/issues): most of this page began as somebody's folder.
