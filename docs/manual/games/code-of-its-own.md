---
title: A game's own code
description: TypeScript inside a game made of files, with the whole engine. Components, drawing, screens of your own, libraries from npm, or the whole page.
packages: ['@driftengine/game']
areas: ['game']
---

# A game's own code

A [game made of files](games-as-files.md) says what it can with [components and
rules](components-and-rules.md), and DriftScript says some of the rest. What neither can say is
written in `code/`: another way to move, enemies that think, a fight that is nobody else's, a shader, a
menu, or a game that is like none of ours. It is TypeScript, and it can import every package of the
engine.

It stays a part of the project. The editor shows what it adds, rules and timelines can use it, `tryOut`
runs it with nothing drawn, and a web build and a downloaded project carry it along.

## How far to go

Nothing is out of reach because the editor has no field for it. Each of these goes farther than the one
before, and a game can stop at any of them:

| What you want                                         | Where it is                                                  |
| ----------------------------------------------------- | ------------------------------------------------------------ |
| A number, a colour, a sound, a word                   | A field in the inspector, or in the file                     |
| Something happens when something else does            | A [rule](components-and-rules.md)                            |
| A decision with more to it                            | A script, in DriftScript                                     |
| A thing that does what no component here does         | `components` and `scene`, in code                            |
| A surface, a screen or a sky nobody has               | A [shader](shaders.md)                                       |
| A picture nothing here draws, or words over it        | `view`                                                       |
| Your own first screen, pause, ending                  | `screen`                                                     |
| What somebody else has written already                | A library from npm                                           |
| A game that has nothing to do with scenes and players | `run`, which gives you the page and keeps nothing for itself |

In the studio, **Add, Code** asks which of them to begin with, and each first file runs as it is.

## Where it starts

The file is `code/main.ts`, and it exports what `defineCode` answers:

```ts sample=snippets/own-code.ts#component
const bob = component('bob', {
  help: 'Goes up and down where it stands.',
  fields: {
    height: field.number(0.5, 'How far, in metres.', { min: 0, max: 20, step: 0.1 }),
    seconds: field.number(2, 'How long each time takes.', { min: 0.1, max: 60, step: 0.1 }),
  },
});

export default defineCode({
  components: [bob],
  scene: (play) => ({
    step: (dt) => {
      for (const thing of play.having('bob')) {
        const turn = (play.tick * dt * Math.PI * 2) / thing.number('bob', 'seconds');
        const { position } = thing.node;
        thing.node.setPosition(
          Number(position[0]),
          Number(thing.home[1]) + Math.sin(turn) * thing.number('bob', 'height'),
          Number(position[2]),
        );
      }
    },
  }),
});
```

Put the component on a thing and it has two fields in the inspector, with their help, their limits and a
way back to the usual. In a file it is `"bob": { "height": 2 }` among the other components. A rule can
set `bob.height`, and a timeline can drive it.

Other files go beside it: `import { chase } from './enemies'`. A shader or any text is
`import sky from './sky.wgsl?raw'`, and data is `import levels from './levels.json'`.

## What it can do in a step

`scene` is called when a scene begins, with the run. What it answers is called when the time comes, and
each part can be left out:

| Part             | When it is called                                                               |
| ---------------- | ------------------------------------------------------------------------------- |
| `enter`, `leave` | A thing came into the scene after it began, or went                             |
| `hear`           | What rules hear as well: a touch, a message, a thing that is gone               |
| `before`         | Ahead of everything else in a step                                              |
| `step`           | With the rest of what moves things, and before the physics. Most code goes here |
| `after`          | Once everything has moved and bumped, and before the rules                      |
| `end`            | The scene is over                                                               |

A step is always a sixtieth of a second. **The same inputs have to give the same run**, or a game cannot
be tried out, replayed or played over a network, so time is `play.tick` and chance is `play.chance()`.
`Date.now()`, `performance.now()` and `Math.random()` do not belong there, and neither does anything read
from the page.

The run has the things of the scene and what can be done to them: `having`, `tagged`, `find`, `make`,
`destroy`, `teleport`, `read` and `write`. `play.input` is what the player does, by the names in
`game.json`, and `play.solids.world` is the [physics](../simulation/rigid-bodies.md).

## Drawing, and an interface

`view` is called once for each picture there is, with the renderer, the camera, the files of the game and
an element over the picture for HTML of your own:

```ts sample=snippets/own-code.ts#view
const crystal = component('crystal', { help: 'A stone of our own making.' });

export const crystals = defineCode({
  components: [crystal],
  view: ({ renderer, page, editing }) => {
    const shape = new MeshBuilder();
    shape.addBox([0, 0.8, 0], [0.25, 0.8, 0.25], srgbColor(0.3, 0.9, 0.8));
    const mesh = renderer.createMesh(shape.build());
    const place = new SceneNode();
    const words = document.createElement('p');
    if (!editing) page.append(words);
    let there = false;
    return {
      update: (play) => {
        const thing = play.having('crystal')[0];
        there = thing?.shown === true;
        if (thing === undefined) return;
        place.setPosition(thing.x, thing.y, thing.z);
        place.updateWorld();
        words.textContent = there ? 'It is here' : 'It is gone';
      },
      cast: (sink) => {
        if (there) sink.mesh(mesh, place.worldMatrix);
      },
      draw: () => {
        if (there) renderer.drawMesh(mesh, place.worldMatrix);
      },
      dispose: () => {
        renderer.disposeMesh(mesh);
        words.remove();
      },
    };
  },
});
```

`draw` is called with the mesh pass bound, so what is drawn there is lit and shadowed like everything
else. `blended` comes after the water, for what can be seen through, and `over` after the finished
picture. [A pass of your own](../rendering/custom-passes.md) is registered in `view` and drawn in one of
them. What `update` writes to `view.camera` is what the player sees.

In the editor `view` runs as well, with `editing` true: the scene stands still, and the interface is kept
out of the way.

## Screens of your own

The first screen, the choice of a stage, the pause, the end and the door to a room stand over the game as
ours. With `screen` any of them is yours:

```ts sample=snippets/own-code.ts#screen
export const pauses = defineCode({
  screen: ({ screen, title, choices }) => {
    if (screen !== 'pause') return null;
    const all = document.createElement('div');
    all.className = 'my-pause';
    all.append(title);
    for (const one of choices) {
      const button = document.createElement('button');
      button.textContent = one.label;
      button.onclick = one.act;
      all.append(button);
    }
    return all;
  },
});
```

It is called when a screen is about to be shown, with its name, its title and what can be chosen from it.
Answer an element, and it is shown in place of ours and taken away when it is over. Answer null, and ours
is shown. The choices are the ones ours would have, so a screen of your own cannot lose any of them by
accident. The names are `start`, `door`, `waiting`, `room`, `stages`, `pause`, `menu`, `won`, `lost` and
`trouble`.

A `door` where somebody can be found is given `counts` as well. Hand it a function, and that is told how many
are looking, playing and there, at once and whenever it changes, or null while it is not known.

## The whole page

With `run`, the game is a program. It is given a canvas nobody has asked for a context, an element over
it, the files as data and two places to keep things. Where `game.json` says that several can play, it
is given `online` too, which is what [rooms and matches](../systems/playing-online.md) begin from. The player, the renderer and the screens are all left to
you.

```ts sample=snippets/own-code.ts#page
export const aProgram = defineCode({
  run: async ({ canvas, saves, log }) => {
    const { renderer, backend } = await createRenderer(canvas);
    log(`drawn by ${backend}`);
    const best = Number(saves?.read('best') ?? 0);
    let held = false;
    let frame = requestAnimationFrame(function draw() {
      frame = requestAnimationFrame(draw);
      if (held) return;
      renderer.resize();
      renderer.beginFrame([0.05, 0.06, best > 0 ? 0.2 : 0.1]);
      renderer.endFrame();
    });
    return {
      pause: (paused) => {
        held = paused;
      },
      dispose: () => {
        cancelAnimationFrame(frame);
        renderer.dispose();
      },
    };
  },
});
```

It is still a game of the studio: Play runs it in the view, it is published and delivered like any other,
and the scenes can go on being its levels, read from `project`. What it begins it has to end in `dispose`,
since Stop and Play do that many times in one sitting.

### What it keeps

`saves` is for how far somebody came, and `store` for what belongs to the device they play on: how the game
is drawn, how loud it is, which keys they chose. Both are read and written at once, by a key of your own, and
either is null where nothing is kept.

On DriftEngine Studio, what a game writes to `saves` is on the account of whoever is signed in. It is there
on their next device before `run` is called, so a game reads its save as it starts and waits for nothing.
Without an account, and wherever else the game is hosted, it is on the device under the same keys. There is no
list to keep: a key follows the player because of where it was written.

- Every write is on the device first, so a lost connection or a closed tab loses nothing.
- Where two devices each went on without the other, the player is asked which one to go on with before the game
  begins. The other is kept for 30 days, on their own page.
- It is 64 KB for each game. More than that stays on the device.
- A later version of your game may have written what an earlier one reads. Put a number for its format in the
  save, and begin from the start where you do not know it.

A game made of files does the same with its **Save** action and the variables marked as saved, and has nothing
to set.

## Libraries

**Add, Library from npm** puts a package in the game: its code and everything that code needs is fetched
once, kept in `code/lib/`, and imported by its own name. Nobody who plays the game asks npm for anything,
and a version that disappears takes nothing from you. A part of one is asked for by its path, as in
`three/addons/controls/OrbitControls.js`, and shares the library that is there already. Each brings its
licence, which goes into the game's credits.

A library is a program somebody else wrote. It can do whatever your own code can.

## Servers

Code can `fetch` and open a `WebSocket` as on any page. Published on the studio, a game reaches its own
address and the servers it names in **Game settings**, under _Servers its code talks to_, and no others.
Whoever approves the game sees them, and its page tells players. For several people in one game no server
is needed: that is a setting of the game, under _Online_.

## In the studio

**Add, Code** makes the first file, with a component in it that works. Names complete as you type, with
the engine's own comments beside them and the import written for you. What is wrong is underlined, and
listed under Problems. `F12` goes to where a name is made, `F2` renames it everywhere, and `Shift+Alt+F`
tidies the file. While a word is half written, the last code that ran goes on running.

A part that throws is named in the console with its file and its line, and is not called again in that
scene. The rest of the game goes on.

An agent can write it too. It reads the same guide as `codeGuide()` answers, looks up any name of the
engine, and tries the game out with the code running.

**Code from somewhere else is a program.** Before the studio runs a game that came in a ZIP, from a
folder or from an account, it says so and lets you read it first. Published on the studio, a game with
code of its own runs on an address that no other game shares.

## What differs from a program of your own

In the studio and in a web build from it there is no `await` at the top of a file and no `import.meta`.

A downloaded project has neither limit: there `code/` is built by Vite with everything else. The
libraries that were added in the studio come along, and `npm install` brings in whatever else you like.
The folder still opens in the studio, which then runs what it can.

When the game is mostly code, start [from a program](../start/first-game.md) instead. The packages are the
same.
