/**
 * The thread a page bakes light on, behind its own specifier, as `@driftengine/physics/workers` is and for its reason: a bundler writes a worker to disk as soon as it sees one named, whether or not anything starts it.
 *
 * ```ts
 * import { bakeLight } from '@driftengine/light';
 * import { spawnLightWorker } from '@driftengine/light/workers';
 *
 * const light = await bakeLight(scene, { threads: 8, worker: spawnLightWorker });
 * ```
 */

/** Begin a thread that traces light, in a page. `BakeOptions.worker` takes it. */
export const spawnLightWorker = (): Worker =>
  // platform: browser default — a page that has threads of its own hands over another function
  new Worker(new URL('./lightWorker.ts', import.meta.url), { type: 'module' });
