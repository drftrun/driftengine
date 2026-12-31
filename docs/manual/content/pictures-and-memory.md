---
title: Pictures and memory
description: Every picture packed for the card and kept within a budget, a level let go of in one call, and quality that finds its height and remembers it.
covers: ['Pictures within a budget']
packages: ['@driftengine/core', '@driftengine/assets', '@driftengine/cli']
areas: ['host']
---

# Pictures and memory

A phone does not say that it is out of memory. It closes the page, and the player sees the start of your
game again. What fills it is nearly always pictures: one of 2048 by 2048 takes 21 MB on a card as it comes,
and a room has forty of them.

## Packed, and within a budget

```ts sample=snippets/memory.ts#pictures
const care = new MemoryCare({ store });
const pictures = new SurfacePictures(renderer, {
  budget: care.budget,
  worker: spawnPictureWorker,
});

/** It has to hear how much is held, that the card had no more, and when the page is put away in order. */
care.watch(document);
renderer.onOutOfMemory(() => care.ranOut());
export const eachSecond = () => care.note(renderer.heldBytes().total);

const wall = await pictures.load('/surfaces/wall.png', { packed: true });
```

`loadSurfacePicture` loads a few at a time, packs each for the card in a worker, in the form that card reads,
and keeps all of them together within the budget. Three pictures of 1024 take 4.2 MB so, where they took 16.8.
Where the budget is not enough the largest are made smaller first, those already on the screen as well, and
they come back when there is room again. Pictures inside a `.drft` go the same way.

`MemoryCare` says what the budget is on this device. It also keeps note of how much is held while the game runs,
and where the last run was gone in the middle of play with a lot in its hands, the next one starts with half.
Five runs that end in order give the half back. `care.watch(document)` hears when a page is put away, closed or taken
out of the page it is a frame of. Without it every run looks like one that was gone in the middle.

Packing takes a moment for each picture. To have it done beforehand, for computers and for phones:

```sh
npx driftengine pictures public/surfaces
```

That puts a `.desktop.ktx2` and a `.phone.ktx2` beside every picture. Ask for `wall.png` with `packed: true` and
the right one of them is taken, or the picture itself where there is none.

## A level let go of

What is put on a card stays there until somebody takes it away. No garbage collection reaches it. So load a level
through a scope, and let go of the scope:

```ts sample=snippets/memory.ts#scope
/** Everything of one level, made with a renderer that remembers it. */
export async function openLevel(url: string) {
  const scope = openScope(renderer);
  const level = scope.keep(new DrftLoader(scope.renderer, {}));
  await level.load(url, { fit: 'none' });
  return { level, leave: () => scope.dispose() };
}
```

`scope.renderer` is the renderer itself with a memory for what was made with it, by your code or by a loader that
was handed it. `scope.keep` takes along something else that ends with the level, such as a loader or a sound.
`renderer.heldBytes()` says what is held, by kind, on both backends.

## Quality that finds its height

```ts sample=snippets/memory.ts#quality
const auto = new AutoLevel({
  levels: LEVELS.length,
  store,
  rendererName: renderer.rendererName,
  apply: (level) => renderer.setQuality(LEVELS[level]!),
});

/** Once a picture, with how long it was since the last one. */
export const paced = (dtSec: number) =>
  auto.observe(dtSec, renderer.gpuTimer.lastFrameMs(), document.hidden);
```

`AutoLevel` begins with a guess from the device, goes up as long as the pace holds and down when it does not. A
level that was too much once is not tried again on that card, so the first minute of the next evening is as even as
the last. What a player chooses by hand is believed.

`describeDevice` tells phones, tablets and computers apart, a phone with a pen among them and an iPad that calls
itself a Mac. `createRenderer(canvas, quality, { preferWebGpu: 'measured' })` takes WebGL2 on the few cards that
were measured to be faster with it, and WebGPU on all others.
