/**
 * The picture worker behind its own specifier, for the reason `bcWorkers.ts` gives: a bundler emits a worker that a barrel names whether or not anybody starts it.
 *
 * ```ts
 * import { SurfacePictures } from '@driftengine/assets';
 * import { spawnPictureWorker } from '@driftengine/assets/pictureWorkers';
 *
 * const pictures = new SurfacePictures(renderer, { budget, worker: spawnPictureWorker });
 * ```
 */
import type { BcWorker } from './bcLoad.ts';

/** A picture worker, as a bundler understands one. Throws where the runtime has no `Worker`. */
export function spawnPictureWorker(): BcWorker {
  // platform: browser default — `SurfacePicturesOptions.worker` is the seam a host supplies
  return new Worker(new URL('./pictureWorker.ts', import.meta.url), {
    type: 'module',
  }) as unknown as BcWorker;
}
