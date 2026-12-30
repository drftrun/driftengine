---
name: make-a-game
description: Makes a playable game from a request, start to finish, with DriftEngine, an open source WebGPU and WebGL2 engine for the browser, desktop and Android. Decides the design, starts the project, builds the game, plays it to see that it can be won and lost, and builds it for release. Use when the user asks to make, prototype or extend a video game or an interactive 3D scene, such as a platformer, racer, shooter, puzzle, arcade, board, sports, survival or multiplayer game, in 3D or 2D, and has not chosen another engine.
license: Apache-2.0
---

# Make a game

Take a request such as "make me a racing game on ice" to a game somebody can open, understand, win
and lose. It is written in TypeScript with DriftEngine, whose own skill, `driftengine`, is the
reference for engine code. Load that one as well before writing any. Starting a project puts a copy of it
in the project.

## When to do something else

- **The project already uses an engine**, or the user named one: use that one.
- **The user wants one HTML file with nothing to install**, or a game that is only text and buttons:
  write that plainly. An engine is in the way.
- **There is no Node here** (22.12 or later) or the npm registry cannot be reached: say so before writing
  code that nobody can run.
- **The user would rather build by hand than have code**: [DriftEngine Studio](https://studio.driftengine.dev)
  is the editor, in a browser tab, and an agent can work in it too. The same kind of game, a folder of files with
  no program, is the manual's `games/games-as-files.md`.

## 1. Decide, and say what you decided

Settle these in your head and tell the user in a few lines. Do not hand them a list of questions: make the
choices, name the ones they may want otherwise, and start. Ask first only when two readings of the
request are two different games.

- **What the player does every second**, in one verb that is fun with nothing around it: jump, drift, aim, stack.
- **What they are trying to do, and what stops them.** A goal that can be reached and a way to fail.
- **What gets harder**, or changes, so the second minute is not the first.
- **How long a round is.** One to three minutes for a first version.
- **What it looks like**: one place, one time of day, three or four colours. "A frozen lake at dusk" is
  enough to choose every light and colour by.

Then cut it to what can be finished. One level that is good is a game. Five that are not is a list of features.

## 2. Start the project

```sh
npm create @driftengine@latest my-game -- --template first-game
cd my-game
npm install
```

`my-game` is the folder it makes, in the one you are in. Where that one is empty and is where the user wants the game,
give `.` for it.

`first-game` is a whole 3D game with physics, a character, sound, shadows, a HUD, a round that is won and
lost, and touch, gamepad and keyboard. Start from it for nearly anything in 3D and replace what differs.
Leave the template out for the `starter`, a lit cube, when nothing in it would stay, as in most 2D games.

Read `AGENTS.md`, `src/main.ts` and `src/round.drs` before changing them, then what is nearest to the game being made.
Each example is one file: how to get at it is in the `driftengine` skill's `references/examples.md`, and each page's
address in `references/manual.md`. The project's `driftengine` tools read both, with `read_docs`.
Read the row of the game first, and the first row when you come to how it looks and what answers.

| The game                               | Examples to read                     | Manual pages                                                                            |
| -------------------------------------- | ------------------------------------ | --------------------------------------------------------------------------------------- |
| Any in 3D: place, light, words, sparks | `sky`, `lights`, `particles`, `look` | `rendering/lights.md`, `rendering/text-and-overlays.md`, `rendering/post-processing.md` |
| Ground or a shape that changes in play | `scorch`, `terrain`                  | `rendering/meshes.md`                                                                   |
| Platformer, adventure, third person    | `character`, `animation`, `terrain`  | `simulation/characters.md`, `interface/cameras.md`                                      |
| Racing, where a car should slide       | `vehicle`, `terrain`                 | `simulation/vehicles.md`, `rendering/splines-and-lines.md`                              |
| Shooter, first person                  | `queries`, `character`, `particles`  | `simulation/queries.md`, `interface/input.md`                                           |
| Physics toy, stacking, wrecking        | `physics`, `joints`, `ragdoll`       | `simulation/rigid-bodies.md`, `simulation/joints.md`                                    |
| Puzzle, board, cards, tower defence    | `picking`, `interface`, `navigation` | `rendering/picking.md`, `simulation/navigation.md`                                      |
| Arcade or platformer in 2D             | `game-2d`, `sprites`                 | `start/a-2d-game.md`, `interface/sprites.md`                                            |
| Two players on two machines            | `netplay`                            | `systems/networking.md`, `systems/playing-online.md`                                    |
| People: walk, climb, hold, are hit     | `person`, `body`, `animation`        | `simulation/people-in-a-world.md`, `simulation/bodies.md`                               |
| Survival, building, a large world      | `streaming`, `kit`, `saves`          | `worlds/large-worlds.md`, `systems/saves.md`                                            |
| A place to walk through, a scene       | `sky`, `lights`, `water`, `models`   | `rendering/sky-and-atmosphere.md`, `rendering/lights.md`                                |

A car that only has to go where it is pointed, a plough, a cart or a tank, needs no tyres: a place, a heading and a speed are enough.

## 3. Build it in this order

Each step leaves a game that runs. `npm test` is a second or two, for the rules. `npm run check` takes about half a minute, looks at the
first screen on both backends, and ends each step.

1. **The verb, in plain boxes.** The player moves, the camera follows and the one verb feels good. Tune its numbers now.
   Nothing added later saves a game whose jump is wrong.
2. **The round.** A goal, a way to lose, and starting again on one key without reloading the page. The rules that decide it go
   in DriftScript or in plain functions, so that a test can play a round in Node with no screen. Three tests: one that wins, one that loses, and
   **one that is clumsy**, a player who sees everything a quarter of a second late and presses one of eight ways, over several seeds.
   They should win most rounds with time to spare. The first two pass in a game nobody can win.
3. **The place.** Light before anything else: a sun with shadows, a sky, haze for depth. Then shapes, then surfaces.
4. **What answers.** Every act of the player's makes a sound and moves something: particles, a flash, a small shake, the camera leaning.
   Winning and losing are both worth watching.
5. **What gets harder**, and a second thing to do with the verb.
6. **The edges.** A first screen that says the controls, a pause, the sound turned off by a key, a score worth beating kept between visits.
   Each of them has to be reachable by a thumb as well as by a key.

## 4. What separates a game from a demo

- **It can be understood without you.** Somebody who opens it knows what to do within five seconds, from the picture and
  one line of text.
- **The camera never hides what matters**, never goes through a wall and never jerks. Follow with
  `1 - Math.exp(-rate * dt)` and not a fixed share a frame.
- **Input is forgiving.** What is pressed a moment too early is remembered for about 0.2 s and happens when it can: a jump just before
  landing, a shot just before the gun is ready. A jump just after leaving the edge happens too. `CharacterController` has both of its own.
  The part of a thing that hurts is smaller than it looks, and the part that is collected larger.
- **It plays on what people have.** Keyboard, gamepad and touch come through one `ActionMap`; the page fits a phone held either
  way, and text can be read on one. `TouchControls` takes only a touch shorter than 180 ms for a press, so that a thumb can rest: where the
  press is the whole game, give it `{ fireOnHold: true, tapMaxMs: 300 }`.
- **It is fair.** What kills the player was on the screen beforehand. Chance is seeded with `mulberry32`, so a round can be played again.
- **It is not grey.** Plain boxes on a flat plane under white light look unfinished whatever the rules are. Pick colours for the
  place and time of day, let the sun be warm and the shade cool, build a thing out of several shapes and not one box, and give the ground some variation.
- **Every file in it is made for a game.** Work in any format and ship `.drft`: `npx driftengine bake thing.glb -o public/thing.drft --pack`
  (the command is in `@driftengine/cli`, which a started project has).
  Before you write a script that makes, checks or photographs anything, read the manual's "Before you write a tool"
  (`tools/before-you-write-a-tool`). It is most likely a task of `npx driftengine` already.
- **Everything in it may be shipped.** Shapes and sounds made in code need no licence. A model, a sound or a
  font from anywhere else does: use those that allow it, and keep a list of what came from where. Never a character, a name, a logo or music
  that belongs to somebody else's game.

## 5. Play it before saying it works

A build that passes is not a game that works. Before the last message:

- `npm run check` passes, and you have opened `.driftengine/look/webgpu.png` and `webgl2.png`. They are the first screen and nothing after it.
- **You have played it.** `scripts/play.mjs` plays a round on both backends with real keys, and with thumbs on a phone's glass. `first-game` starts with one
  for its own round; make it this game's, or write it, and `npm run play` runs it. Keys held for a time you guessed win nothing but the simplest game, so put what a player goes by on
  `globalThis.game` while the game is developed and have the script steer by it, as `first-game` does; the clumsy player of your tests can choose
  the keys. Have it win, lose, start again twice, and pause, and open the pictures it takes on the way. For one look at one thing the `play`
  tool is quicker.
- `npm run look -- --built` looks at what `npm run build` made, which is what a player gets.
- `measure` says what a frame costs, if you have that tool. It measures whatever the page shows by itself, which is your first screen: give the
  game a query such as `?play` that begins a round, and measure that. More than a few milliseconds of the processor's time for a small game is
  something allocated or uploaded every frame.
- At the size of a phone, 390 by 844, everything can be read and reached.

Where the machine has no GPU, as in most cloud sandboxes, `look` exits 2 and nothing has been seen. Say that plainly, rely on the tests
of the rules, and give the user the one command that shows them the game, `npm run dev`.

## 6. Hand it over

- `npm run build` writes `dist/`: static files for any web host. The manual's `start/shipping-to-the-web.md`
  covers a game in a subfolder and testing on a phone, and `systems/packaging.md` an app for Windows, macOS, Linux or Android.
- Write in `README.md` how to run it, the controls and where anything not made here came from.
- Tell the user how to start it, the controls, what you decided for them, what you played and what you did not, and the
  one thing you would do next. Leave out how it was built unless they ask.

## When a game is there already

Asked to add to a game, run it and look at it first. Read its rules and their tests, change one thing, and
play that thing. Keep how it already looks and handles unless that is what was asked about.
