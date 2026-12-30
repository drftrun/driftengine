/**
 * A thread that traces: it is given a level once and then stretches of it, and answers each.
 *
 * In a page it hears by `onmessage` and in Node by `parentPort`, attached without a top-level await for the reason
 * `physics/src/islandWorker.ts` gives.
 */
import { type Cells, clean } from './clean.ts';
import type { GuideData } from './guide.ts';
import { type Asked, type TexelWork, createWork } from './texelWork.ts';

type Told =
  | { readonly clean: { readonly cells: Cells; readonly light: Float32Array }; readonly id: number }
  | { readonly work: TexelWork; readonly thread: number }
  | { readonly guide: GuideData }
  | { readonly asked: Asked; readonly id: number };

let work: ((asked: Asked) => { light: Float32Array; marks: Uint8Array }) | null = null;

let given: TexelWork | null = null;
let thread = 0;

function hear(told: Told, answer: (value: unknown, moved: ArrayBuffer[]) => void): void {
  if ('work' in told) {
    given = told.work;
    thread = told.thread;
    work = createWork(given, thread);
    return;
  }
  if ('guide' in told) {
    if (given !== null)
      work = createWork({ ...given, scene: { ...given.scene, guide: told.guide } }, thread);
    return;
  }
  if ('clean' in told) {
    const light = clean(told.clean.cells, told.clean.light);
    answer({ id: told.id, light }, [light.buffer as ArrayBuffer]);
    return;
  }
  if (work === null) return;
  const { light, marks } = work(told.asked);
  answer({ id: told.id, light, marks }, [light.buffer as ArrayBuffer, marks.buffer as ArrayBuffer]);
}

const scope = globalThis as unknown as {
  postMessage?: (value: unknown, moved: ArrayBuffer[]) => void;
  onmessage?: ((event: { data: Told }) => void) | null;
};
if (typeof scope.postMessage === 'function') {
  scope.onmessage = ({ data }) => hear(data, (value, moved) => scope.postMessage?.(value, moved));
} else {
  const threads = 'node:worker_threads';
  void import(/* @vite-ignore */ threads).then((module) => {
    const { parentPort: port } = module as {
      parentPort: {
        on(event: 'message', listener: (value: Told) => void): void;
        postMessage(value: unknown, moved: ArrayBuffer[]): void;
      } | null;
    };
    port?.on('message', (told) => hear(told, (value, moved) => port.postMessage(value, moved)));
  });
}
