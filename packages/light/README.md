# `@driftengine/light`

The light of a level, traced beforehand and made into the pages a lightmap is drawn from, in Node or in a page, with no other
program.

**34,146 bytes gzipped**, measured by `scripts/size-gate.test.mjs` against `scripts/fixtures/size/light-only.ts`. No game has it
in it: it is for whoever makes one, in a build step, a tool or an editor.

Most of the time it is a command, of `@driftengine/cli`:

```sh
npx driftengine light level.drft --lights lights.json -o public/level.drft
```

[Baked light](../../docs/manual/content/baked-light.md) in the manual is the whole of that: what a `lights.json` says, how to try
a bake in a few seconds, and how to change the brightness of one group of lamps without tracing anything again. What follows is for
a tool of your own.

```ts
import { bakeLight, levelOf, litLevel } from '@driftengine/light';
import { readDrft, writeDrft } from '@driftengine/drft';

const asset = readDrft(bytes);
const { scene, notes } = levelOf(
  asset,
  { sky: { above: [0.4, 0.5, 0.7], below: [0.2, 0.2, 0.2] } },
  pictureOf,
);
const light = await bakeLight(scene, { density: 12, rays: 64 });
const lit = writeDrft(litLevel(asset, light));
```

`pictureOf` answers a texture of the file by its number, decoded, or null where it has none.

## What it does

- **`levelOf`** makes a scene out of a `.drft` and a plan of what shines. `notes` says what gets no light, and why.
- **`layOut`** gives every surface a place on a page, a texel at a time and never over another.
- **`bakeLight`** traces light from the sun, the sky, lamps, panels and whatever glows, as often as it is given on. Its answer has
  the pages, who wears which, and the light of places in the air for whoever walks there.
- **`grade`** makes new pages out of what was traced, with other strengths and tints for each part of it, in about a second.
- **`litLevel`** puts all of it in the file.
- **`weathered`** is something else that rays tell: which edges of a part are worn, and where dirt stays.

The same scene, seed and options give the same light on every machine and on any number of threads. Hand `light.before` to the next
bake as `before`, and only what changed since is traced, with what is round it.

## Threads

In Node it takes all of the machine's threads but one. A page begins its own, which it hands over, so that no build has a worker it
did not ask for:

```ts
import { spawnLightWorker } from '@driftengine/light/workers';

await bakeLight(scene, { threads: 8, worker: spawnLightWorker });
```

A page that gives none bakes on its own thread, a stretch at a time. Where the page is isolated (`crossOriginIsolated`) the threads
share one copy of the level, and elsewhere each has its own.
