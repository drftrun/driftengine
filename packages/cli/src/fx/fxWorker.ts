/** A thread that films one effect after another. See `film.ts`. */
import { parentPort } from 'node:worker_threads';
import { film } from './film.ts';

parentPort?.on(
  'message',
  ({
    kind,
    options,
  }: {
    kind: Parameters<typeof film>[0];
    options: Parameters<typeof film>[1];
  }) => {
    const made = film(kind, options);
    parentPort?.postMessage(made, [made.rgba.buffer as ArrayBuffer]);
  },
);
