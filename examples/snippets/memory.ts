/**
 * Pictures within a budget, a level let go of in one call and quality that remembers.
 *
 * A snippet, typechecked with the examples and quoted by the manual's page about pictures and memory.
 */
import { AutoLevel, MemoryCare, openScope } from '@driftengine/core';
import type { KeyValueStore, RendererApi } from '@driftengine/core';
import { DrftLoader, SurfacePictures } from '@driftengine/assets';
import { spawnPictureWorker } from '@driftengine/assets/pictureWorkers';

declare const renderer: RendererApi;
declare const store: KeyValueStore;
declare const LEVELS: readonly Parameters<RendererApi['setQuality']>[0][];

// #region pictures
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
// #endregion
export { wall };

// #region scope
/** Everything of one level, made with a renderer that remembers it. */
export async function openLevel(url: string) {
  const scope = openScope(renderer);
  const level = scope.keep(new DrftLoader(scope.renderer, {}));
  await level.load(url, { fit: 'none' });
  return { level, leave: () => scope.dispose() };
}
// #endregion

// #region quality
const auto = new AutoLevel({
  levels: LEVELS.length,
  store,
  rendererName: renderer.rendererName,
  apply: (level) => renderer.setQuality(LEVELS[level]!),
});

/** Once a picture, with how long it was since the last one. */
export const paced = (dtSec: number) =>
  auto.observe(dtSec, renderer.gpuTimer.lastFrameMs(), document.hidden);
// #endregion
