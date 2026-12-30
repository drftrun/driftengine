/** The threads a level is traced on: stretches of it handed to whichever is free, and the answers taken as they come. */
import { type Cells, clean } from './clean.ts';
import type { GuideData } from './guide.ts';
import { THREADS } from './wide.ts';
import { type Answered, type Asked, type TexelWork, createWork } from './texelWork.ts';

export interface Threads {
  /** Do all of it; `took` hears each answer as it is there, in any order. */
  run(
    jobs: readonly Asked[],
    took: (asked: Asked, answered: Answered) => void,
    signal?: AbortSignal,
  ): Promise<void>;
  /** Every part's light made whole, each on a thread of its own. */
  cleaned(cells: Cells, light: readonly Float32Array[]): Promise<Float32Array[]>;
  /** From here on rays go where light comes from. */
  learnt(guide: GuideData): void;
  close(): void;
}

interface Thread {
  tell(value: unknown): void;
  hear(answered: (value: Answered & { id: number }) => void, failed: (error: Error) => void): void;
  end(): void;
}

/** `count` of them, begun by `inPage` in a page and by Node itself elsewhere, or none: what is asked for is then done where it is asked, a stretch at a time. */
export async function startThreads(
  work: TexelWork,
  count: number,
  inPage?: () => Worker,
): Promise<Threads> {
  if (count < 1) return onThisOne(work);
  const shared = await threadStarter(inPage);
  if (shared === null) return onThisOne(work);
  const given = shared.isShared ? sharedWork(work) : work;
  const threads = Array.from({ length: Math.min(count, THREADS) }, () => shared.start());
  threads.forEach((thread, i) => thread.tell({ work: given, thread: i }));
  return {
    run: (jobs, took, signal) =>
      new Promise((resolve, reject) => {
        let next = 0;
        let done = 0;
        let isOver = false;
        const fail = (error: unknown): void => {
          isOver = true;
          reject(error instanceof Error ? error : new Error(String(error)));
        };
        if (jobs.length === 0) return resolve();
        signal?.addEventListener('abort', () => fail(signal.reason ?? new Error('stopped')), {
          once: true,
        });
        const give = (thread: Thread): void => {
          if (isOver || next >= jobs.length) return;
          thread.tell({ asked: jobs[next], id: next });
          next += 1;
        };
        for (const thread of threads) {
          thread.hear((answer) => {
            if (isOver) return;
            took(jobs[answer.id]!, answer);
            done += 1;
            if (done === jobs.length) {
              isOver = true;
              resolve();
            } else give(thread);
          }, fail);
          /* Two at a time, so that it has the next one while its answer is on the way. */
          give(thread);
          give(thread);
        }
      }),
    cleaned: async (cells, light) => {
      const held = shared.isShared ? sharedWork(cells) : cells;
      const out: Float32Array[] = [];
      /* A few at a time: each has a level's worth of numbers in its hands. */
      const free = threads.slice(0, 6);
      let next = 0;
      await Promise.all(
        free.map(async (thread) => {
          while (next < light.length) {
            const part = next++;
            const list = light[part]!;
            out[part] = await new Promise((resolve, reject) => {
              thread.hear((answer) => resolve(answer.light), reject);
              thread.tell({
                clean: { cells: held, light: shared.isShared ? sharedWork(list) : list },
                id: part,
              });
            });
          }
        }),
      );
      return out;
    },
    learnt: (guide) => {
      const value = shared.isShared ? sharedWork(guide) : guide;
      for (const thread of threads) thread.tell({ guide: value });
    },
    close: () => threads.forEach((thread) => thread.end()),
  };
}

function onThisOne(work: TexelWork): Threads {
  let answer = createWork(work);
  return {
    run: async (jobs, took, signal) => {
      let from = performance.now();
      for (const job of jobs) {
        signal?.throwIfAborted();
        took(job, answer(job));
        if (performance.now() - from < 30) continue;
        await new Promise((resolve) => setTimeout(resolve, 0));
        from = performance.now();
      }
    },
    cleaned: async (cells, light) => light.map((one) => clean(cells, one)),
    learnt: (guide) => {
      answer = createWork({ ...work, scene: { ...work.scene, guide } });
    },
    close: () => {},
  };
}

/** Whether threads can be begun here with nothing handed over, which is in Node. */
export const canThread = (): boolean =>
  typeof process !== 'undefined' && process.versions?.node !== undefined;

async function threadStarter(
  inPage?: () => Worker,
): Promise<{ isShared: boolean; start: () => Thread } | null> {
  const isShared =
    typeof SharedArrayBuffer !== 'undefined' &&
    (globalThis as { crossOriginIsolated?: boolean }).crossOriginIsolated !== false;
  if (inPage !== undefined)
    return {
      isShared,
      start: () => {
        const worker = inPage();
        return {
          tell: (value) => worker.postMessage(value),
          hear: (answered, failed) => {
            worker.onmessage = ({ data }) => answered(data);
            worker.onerror = (event) =>
              failed(new Error(`a thread that traces light stopped: ${event.message}`));
          },
          end: () => worker.terminate(),
        };
      },
    };
  /* A page that gave none traces where it is asked: a barrel that made one itself would put it in every build that takes anything from here. */
  if (!canThread()) return null;
  const name = 'node:worker_threads';
  const { Worker: NodeWorker } = (await import(
    /* @vite-ignore */ name
  )) as typeof import('node:worker_threads');
  return {
    isShared: true,
    start: () => {
      const worker = new NodeWorker(new URL('./lightWorker.ts', import.meta.url));
      worker.setMaxListeners(0);
      return {
        tell: (value) => worker.postMessage(value),
        hear: (answered, failed) => {
          worker.removeAllListeners();
          worker.on('message', answered);
          worker.on('error', failed);
        },
        end: () => void worker.terminate(),
      };
    },
  };
}

/** All of it in memory every thread sees, instead of a copy each. */
function sharedWork<T>(value: T): T {
  if (ArrayBuffer.isView(value) && !(value instanceof DataView)) {
    const list = value as unknown as Float32Array;
    if (list.buffer instanceof SharedArrayBuffer) return value;
    const Kind = list.constructor as new (buffer: SharedArrayBuffer) => Float32Array;
    const out = new Kind(new SharedArrayBuffer(list.byteLength));
    out.set(list);
    return out as unknown as T;
  }
  if (Array.isArray(value)) return value;
  if (typeof WebAssembly !== 'undefined' && value instanceof WebAssembly.Memory) return value;
  if (typeof value === 'object' && value !== null)
    return Object.fromEntries(
      Object.entries(value).map(([key, one]) => [key, sharedWork(one)]),
    ) as T;
  return value;
}
