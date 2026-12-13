/**
 * A sky and its clouds worked out away from the frame: `buildAirTable` and `buildCloudNoise`, each in a worker of
 * its own, which is where a game that is already drawing wants them.
 *
 * ```ts
 * import { Clouds } from '@driftengine/core';
 * import { airTableInWorker, cloudNoiseInWorker } from '@driftengine/core/skyWorkers';
 *
 * const clouds = new Clouds(renderer, { noise: cloudNoiseInWorker() });
 * const table = await airTableInWorker({ haze: 2 });
 * ```
 *
 * Behind a specifier of its own for the reason `@driftengine/physics/workers` gives: a bundler writes out a
 * worker for every one it finds named, so one named in the barrel would be in every game.
 */
import type { AirOptions } from './environment/airModel.ts';
import { buildAirTable, type AirTable } from './environment/airTable.ts';
import { buildCloudNoise, type CloudNoise } from './render/clouds/cloudNoise.ts';

/** What the worker is asked for. */
export type SkyRequest =
  { readonly what: 'air'; readonly options: AirOptions } | { readonly what: 'clouds' };

function ask<Answer>(request: SkyRequest, here: () => Answer): Promise<Answer> {
  // platform: browser default — a runtime with no workers works it out where it stands
  if (typeof Worker === 'undefined') return Promise.resolve().then(here);
  return new Promise((resolve, reject) => {
    // platform: browser default — the whole of what this module is for
    const worker = new Worker(new URL('./skyWorker.ts', import.meta.url), { type: 'module' });
    worker.onmessage = (event: MessageEvent<Answer>): void => {
      worker.terminate();
      resolve(event.data);
    };
    worker.onerror = (event): void => {
      worker.terminate();
      reject(new Error(`skyWorkers: ${event.message}`));
    };
    worker.postMessage(request);
  });
}

/** `buildAirTable` in a worker, or here where there are none. */
export function airTableInWorker(options: AirOptions = {}): Promise<AirTable> {
  return ask({ what: 'air', options }, () => buildAirTable(options));
}

/** `buildCloudNoise` in a worker, or here where there are none. */
export function cloudNoiseInWorker(): Promise<CloudNoise> {
  return ask({ what: 'clouds' }, buildCloudNoise);
}
