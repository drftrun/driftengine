---
title: Games as files
description: A folder of JSON, DriftScript and assets that is a whole game, the player that runs it on a page, and the run with no page that proves it can be won.
packages: ['@driftengine/game']
areas: ['game']
covers: ['Games as files']
---

# Games as files

Most of this manual is about writing a game as a program. `@driftengine/game` is the other way: a
game is a folder, and one player runs every such folder. A scene is a JSON file of things, each thing
has components such as a shape, a light or a character, and what happens is written as rules: when
this, if that, do those. DriftScript is there for what a rule cannot say. There is nothing to build,
so an editor, a coding agent and a person in a text editor can all work on the same game at once.

It suits a game whose parts are known kinds of thing. Where a game needs a system, a shader or an
interface of its own, [it can hold its own shaders](shaders.md) and [its own code](code-of-its-own.md) in TypeScript, with the whole
engine to import.

<!-- run: game-files -->

The example is three files: what the game is, its one scene, and a script that turns a wheel faster
with each lamp lit. Walk up to a lamp and press the use button. Change a number in
`game/scenes/main.json` and reload to see it.

## The folder

| File                  | What it holds                                                                  |
| --------------------- | ------------------------------------------------------------------------------ |
| `game.json`           | The name, the variables, the buttons, the settings, and the scene it starts in |
| `scenes/<id>.json`    | A world, its things, what is on the screen, and rules about the scene          |
| `prefabs/<id>.json`   | Things that can be copied into a scene, by hand or by a rule                   |
| `timelines/<id>.json` | Values over time, played by a rule or from the start                           |
| `screens/<id>.json`   | A menu, a shop, what lies over the game: an interface the engine draws         |
| `scripts/*.drs`       | DriftScript                                                                    |
| `code/`               | TypeScript of the game's own, which starts in `code/main.ts`                   |
| `assets/`             | Models, pictures and sounds, named by their path                               |

Anything left out has its usual value, so a file says only what is different about this game. The
shortest scene with something in it is one thing with a `shape`.

## Read it and play it

`fromFiles` takes the paths there are and a way to read one, and answers the project and whatever
could not be read:

```ts sample=game-files/main.ts#read
/* Each is named in full, so that a bundler carries it along when the page is built. */
const addresses = {
  'game.json': new URL('./game/game.json', import.meta.url),
  'scenes/main.json': new URL('./game/scenes/main.json', import.meta.url),
  'scripts/turning.drs': new URL('./game/scripts/turning.drs', import.meta.url),
};
const files = new Map<string, string>();
for (const [path, address] of Object.entries(addresses))
  files.set(path, await (await fetch(address)).text());

const { project, problems } = fromFiles(
  files.keys(),
  (path) => files.get(path),
  (path) => files.get(path)?.length ?? 0,
);
```

A project that came from somewhere else is worth a look first. `shaped` says whether it is a project
at all, and `validate` lists what is wrong with one and where, such as a rule that names a thing that
is not there:

```ts sample=game-files/main.ts#check
const made = shaped(project);
if ('why' in made) throw new Error(made.why);
for (const one of problems) console.error(`${one.path}: ${one.message}`);
for (const one of validate(made.project, new Set(['Turning'])))
  console.warn(`${one.path.join('/')}: ${one.message}`);
```

`GamePlayer` is in `@driftengine/game/player`, apart because it brings the renderer with it. It makes
the rest: the first screen, the picture, the sound, the keys, gamepad and touch buttons, and the
screen at the end. `assets.read` answers a file of the game by its path, from wherever you keep them:

```ts sample=game-files/main.ts#play
const canvas = document.querySelector('canvas');
if (canvas === null) throw new Error('The page has no canvas.');
const player = await GamePlayer.create({
  canvas,
  project: made.project,
  assets: { read: () => Promise.resolve(null) },
  log: (line) => console[line.level === 'error' ? 'error' : 'log'](line.text),
});
```

Scripts are compiled in the page the first time, by a compiler that loads only then. Give `scripts`
the result of `compileScripts` to ship them compiled.

## Rules

A rule waits for one thing, can ask questions, and then does its steps in order, each once the one
before it is done. Every thing can have its own, and so can the scene. In the example a lamp has:

- **when** the use button is pressed within 2.6 metres of it,
- **do**: change its light's strength, change its glow, play a sound, and add 1 to `lit`.

The scene has one more: when `lit` reaches 3, the game is won. `once` makes a rule fire a single
time. `sayRule` writes any rule as a sentence, which is how the editor shows them.
[Components and rules](components-and-rules.md) lists every one.

## Show it again

The rule step `replay` shows the last seconds again, as they were drawn: a goal, a knockout, a near miss.

```json
{
  "when": { "type": "fight", "what": "match" },
  "do": [
    { "type": "replay", "seconds": 3, "speed": 0.4, "camera": "ringside" },
    { "type": "win", "text": "Knockout" }
  ]
}
```

`way` is `forwards`, `backwards`, or `both`, which runs back from what is there and then forwards to it
again. `camera` is a thing with a camera to see it from, and left out it is seen as it was. The game waits
while it is shown and goes on from the very step it was on, since nothing is played again and nothing in it
changes: so a replay costs a run nothing it could differ by, and `tryOut` gives the same answer with one or
without. What comes after it in the rule is seen after it, and any button skips it.

Everything that was there is there: what has gone since is back, what came later is not there yet, people
move as they moved, wheels turn, and what was heard is heard again as slow as it is seen. Hair, cloth and
smoke go on being simulated on people who move so. What is written on the screen stays as it is now. Where
several play nobody is made to wait for a picture, so there it is not shown. A script asks with
`replay(seconds, speed)`, and code with a `replay` cue. A game that never asks keeps nothing.

## Prove it can be won

`tryOut` plays a scene as fast as it goes with nothing drawn, on the same 60 steps a second. It takes
what the player does and when, and answers what came of it, as words and as values. The same inputs
give the same run, so it works as a test and it is how a coding agent checks its own work:

| Input       | What it does                                                           |
| ----------- | ---------------------------------------------------------------------- |
| `at`, `for` | From this second, for so many seconds                                  |
| `hold`      | Buttons held down, by the names in `game.json`                         |
| `stick`     | Sticks by name, right and up from -1 to 1                              |
| `go_to`     | Walk toward a thing by its id, or to `[x, y, z]`, by the straight line |
| `click`     | Click a thing by its id                                                |
| `press`     | Press what says this on a screen that is up, such as "Buy"             |

Its `text` for the example, going to each lamp and pressing use, begins `WON after 11 s`.

## Change it from code

`GameDocument` holds a project and takes changes: `addEntity`, `setField`, `addComponent`,
`makePrefab`, `reparent` and the others answer the edits, and `apply` makes them one step to undo.
A project is never changed in place, so an older one stays what it was.

With [`@driftengine/mcp`](../start/with-an-agent.md) in a project that has a `game.json`, a coding
agent gets two more tools, `check_game` and `try_game`, which are `validate` and `tryOut` over the
files as they are.
