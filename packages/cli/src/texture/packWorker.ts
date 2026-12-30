/** A thread that packs pictures, one after another. See `packed.ts`. */
import { parentPort } from 'node:worker_threads';
import { packOne } from './packed.ts';
import type { PackJob } from './packed.ts';

parentPort?.on('message', (job: PackJob) => {
  packOne(job).then(
    (done) => parentPort?.postMessage({ done }),
    (error: unknown) =>
      parentPort?.postMessage({ error: error instanceof Error ? error.message : String(error) }),
  );
});
