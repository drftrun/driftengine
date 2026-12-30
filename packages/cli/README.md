# `@driftengine/cli`

The `driftengine` command: models, light, sound and movement made, checked and packed, and a running game photographed, measured and
compared. It needs no modelling program and no service, and works on your own machine.

```sh
npm install --save-dev @driftengine/cli
npx driftengine
```

The second line lists every task under what it is for. `npx driftengine <task> --help` says what one takes, with examples.

A few to begin with:

```sh
npx driftengine bake crate.glb -o public/crate.drft     # a model file as the engine loads it
npx driftengine view public/crate.drft                  # what is in it, what looks wrong with it, pictures of it
npx driftengine shoot --at hall                         # the game photographed at a place it names
npx driftengine check-level public/level.drft           # holes, ground that is not solid, things that float
npx driftengine adopt                                   # what of your own code the engine does by now
```

[The driftengine command](../../docs/manual/content/cli.md) in the manual has a table of all of them, which is written from this
package and is never behind it, and says what each group is for.

## For a program and for an agent

Every task takes `--json` and answers with one object on standard output, however it ended: `ok`, what it said, its numbers, and
where it could not, `error` with what is wrong, where, and what to do about it. The exit code is 0 where it went well, 1 where it did
not, 2 where it was asked wrongly and 70 where the tool itself failed.

The same tasks are functions, for a script of your own:

```ts
import { TASKS, runTask } from '@driftengine/cli';

const task = await TASKS.find(({ name }) => name === 'bake')!.load();
const { ok, answer, error } = await runTask(task, {
  given: ['crate.glb'],
  options: { out: 'public/crate.drft' },
  root: process.cwd(),
});
```

`@driftengine/cli/model` has the steps the `model` task is made of, for an editor in a page. `@driftengine/cli/vite` is a plugin for a
game's build, which ships every model that is imported as a `.drft`, whatever it was made in.

## What it needs

Node 22.12 or later. What looks at a running game needs Chrome or Edge and a graphics card, and says so where there is none. Reading
a `.blend` file by way of Blender is an option and never a need.
