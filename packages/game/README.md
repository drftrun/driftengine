# `@driftengine/game`

A game as files, and the player that runs them.

A folder holds the whole game: `game.json`, scenes, prefabs, timelines, DriftScript and assets. There is nothing to
build. An editor, a coding agent and a person in a text editor all work on the same files, and the player opens them.

**168,401 bytes gzipped** for reading, checking, editing and running a game with nothing drawn, measured by
`scripts/size-gate.test.mjs` against `scripts/fixtures/size/game-only.ts`. `@driftengine/game/player` is what draws,
and is apart because it brings the renderer with it. The compiler for scripts and the readers for model files load
only where a game has a script that is not compiled yet, or a model that was not baked.

```sh
npm install @driftengine/game
```

npm installs the engine packages it is built on with it.

## The files

| File                  | What it holds                                                       |
| --------------------- | ------------------------------------------------------------------- |
| `game.json`           | The name, the variables, the buttons, the settings, the first scene |
| `scenes/<id>.json`    | A world, its things, what is on the screen, and rules               |
| `prefabs/<id>.json`   | Things that can be copied into a scene, by hand or by a rule        |
| `timelines/<id>.json` | Values over time                                                    |
| `moves/<id>.json`     | What a fighter can do, by the buttons that do it                    |
| `screens/<id>.json`   | A menu, a shop, what lies over the game: drawn by the engine        |
| `scripts/*.drs`       | DriftScript, where a rule is not enough                             |
| `code/`               | TypeScript with the whole engine, for what none of those can say    |
| `assets/`             | Models, pictures and sounds, named by their path                    |

A thing is a name, a place and components: `shape`, `light`, `body`, `character`, `vehicle`, `pickup`, `terrain` and
the rest. `person` and `car` are made from numbers with no file, and a humanoid `model` from any tool does everything a
`person` does. `fighter` and `match` are a versus fight; `road`, `race` and `buildings` a street to race through. A rule is when, if and do. Every component, rule and field is a row in one table, and the editor, the
checks, the guide and the player all read it.

## Its menus and what lies over it

A score in a corner is the scene's own `hud`. A menu, a shop, a list, anything to press, is a screen: a tree of columns,
rows, panels, words, pictures, buttons, bars, switches, sliders and lists, with no coordinates in it, so one file is right
on a desk and on a phone.

```json
{
  "name": "Shop",
  "holds": true,
  "root": {
    "type": "panel",
    "width": 420,
    "children": [
      { "type": "text", "style": "title", "text": "Supplies" },
      {
        "type": "button",
        "text": "A potion, 5 coins",
        "if": [{ "type": "variable", "variable": "coins", "is": ">=", "value": 5 }],
        "do": [{ "type": "add", "variable": "coins", "amount": -5 }]
      }
    ]
  }
}
```

A press does what a rule does. `holds` makes it a menu the game waits behind. The rule step `screen` shows and hides it,
`game.showScreen` does from a script, and the component `display` stands it on a thing in the world. The engine draws it
with `@driftengine/ui2d/interface`, in the canvas of the game, so it is in a recording and under the game's own shaders.
What draws is a file of its own, some 30 KB on the wire, and a game with no screen never fetches it. `"hud": "engine"` in the
settings has the scene's `hud` drawn the same way.

## Play it on a page

```ts
import { fromFiles } from '@driftengine/game';
import { GamePlayer } from '@driftengine/game/player';

const { project } = fromFiles(
  files.keys(),
  (path) => files.get(path),
  (path) => sizeOf(path),
);
await GamePlayer.create({ canvas, project, assets: { read: async (path) => blobOf(path) } });
```

The player can show the last seconds again, from what was drawn, with a rule's `replay` step: forwards or backwards,
slowly, through another camera. The run waits for it and is not different afterwards. A game with no such step keeps
nothing.

## Run it with no page

```ts
import { tryOut } from '@driftengine/game';

const run = tryOut(project, { seconds: 20, inputs: [{ at: 0, for: 4, go_to: 'door' }] });
console.log(run.text); // WON after 3.8 s ...
```

60 steps a second of the same simulation the page runs. The same inputs give the same run, so a test can prove that a
game can be won.

## Change it

`GameDocument` takes a project and edits it: `addEntity`, `setField`, `makePrefab`, `reparent`. Every change can be
undone and is told to whoever listens. `shaped` says whether something that arrived from elsewhere is a project at
all, `validate` says what is wrong in one and where, and `formatGuide()` writes the whole format out for whoever, or
whatever, is about to write it.
