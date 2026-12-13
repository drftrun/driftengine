/**
 * The worker `skyWorkers.ts` starts: works out a sky's table or the clouds' noise, hands the answer back
 * without a copy, and is done. No top-level await, since a consumer's bundler may compile it as a script that
 * cannot carry one.
 */
import { buildAirTable } from './environment/airTable.ts';
import { buildCloudNoise } from './render/clouds/cloudNoise.ts';
import type { SkyRequest } from './skyWorkers.ts';

const scope = globalThis as unknown as {
  onmessage: ((event: { data: SkyRequest }) => void) | null;
  postMessage(reply: unknown, transfer: Transferable[]): void;
};

scope.onmessage = ({ data }): void => {
  if (data.what === 'clouds') {
    const noise = buildCloudNoise();
    const levels = [...noise.shape, ...noise.detail, ...noise.ground];
    scope.postMessage(
      noise,
      levels.map((level) => level.buffer),
    );
    return;
  }
  const table = buildAirTable(data.options);
  const arrays = [table.clean, table.haze, table.fallen, table.light.through, table.light.again];
  scope.postMessage(
    table,
    arrays.map((array) => array.buffer as ArrayBuffer),
  );
};
