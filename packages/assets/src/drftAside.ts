/**
 * `.drft` files read beside the page's own thread. One responsibility: to hand a file over and what was read of it back, without copying either.
 *
 * A packed file is unpacked as it is read, and two people with their movements are a third of a second of that in which no picture is drawn. A stream (`DrftLoader`) spreads it over the
 * pictures; this is for a game that wants a whole model at once and dresses it itself.
 *
 * ```ts
 * import { DrftAside, drftAsModel } from '@driftengine/assets';
 * import { spawnDrftWorker } from '@driftengine/assets/drftWorkers';
 *
 * const aside = new DrftAside(spawnDrftWorker);
 * const [hero, crowd] = await Promise.all([hero, crowd].map((file) => aside.read(file).then(drftAsModel)));
 * aside.close();
 * ```
 *
 * What it gives up is the start of a thread, some thirty milliseconds, so a file of a few hundred kilobytes is sooner read where it is. Without a `Worker` it is read here, later and all the same.
 */
import { DrftError, readDrft } from '@driftengine/drft';
import type { DrftAsset } from '@driftengine/drft';

export interface AsideRequest {
  readonly id: number;
  readonly bytes: ArrayBuffer;
}
export type AsideReply =
  | { readonly id: number; readonly asset: DrftAsset }
  | { readonly id: number; readonly error: string };

/** What the worker does with one file: the answer, and whose memory goes along with it. */
export function answerDrft({ id, bytes }: AsideRequest): {
  readonly reply: AsideReply;
  readonly gives: ArrayBuffer[];
} {
  try {
    const asset = readDrft(bytes);
    return { reply: { id, asset }, gives: memoryOf(asset) };
  } catch (error) {
    const says = error instanceof Error ? error.message : String(error);
    /* `DrftError` puts its own word before it, and it is thrown again on the other side. */
    return { reply: { id, error: says.replace(/^drft: /, '') }, gives: [] };
  }
}

/** Every piece of memory the arrays of an answer lie in, each once: many of them are views into one. */
function memoryOf(value: unknown, found = new Set<ArrayBuffer>()): ArrayBuffer[] {
  if (value instanceof ArrayBuffer) found.add(value);
  else if (ArrayBuffer.isView(value)) {
    if (value.buffer instanceof ArrayBuffer) found.add(value.buffer);
  } else if (value !== null && typeof value === 'object')
    for (const one of Object.values(value)) memoryOf(one, found);
  return [...found];
}

/** The part of a `Worker` this uses. */
export interface DrftThread {
  postMessage(request: AsideRequest, transfer: Transferable[]): void;
  terminate(): void;
  onmessage: ((event: { data: unknown }) => void) | null;
  onerror?: ((event: unknown) => void) | null;
}

interface Waits {
  readonly done: (asset: DrftAsset) => void;
  readonly fails: (error: Error) => void;
}

/** Reads `.drft` files in a worker, and here where a page may start none. */
export class DrftAside {
  private readonly worker: DrftThread | null;
  private readonly waits = new Map<number, Waits>();
  private next = 0;
  private isClosed = false;

  /** `spawn` is `spawnDrftWorker`, a host's own, or starts the worker itself where a bundler put it inside the script. */
  constructor(spawn: () => DrftThread | Worker) {
    let worker: DrftThread | null = null;
    try {
      worker = spawn() as DrftThread;
    } catch {
      /* A runtime without workers, or a page that may start none: files are read here. */
    }
    this.worker = worker;
    if (worker === null) return;
    worker.onmessage = ({ data }): void => {
      const reply = data as AsideReply;
      const one = this.waits.get(reply.id);
      this.waits.delete(reply.id);
      if ('error' in reply) one?.fails(new DrftError(reply.error));
      else one?.done(reply.asset);
    };
    worker.onerror = (): void => this.fail('the thread that reads .drft files stopped');
  }

  /** Read a file. **Its bytes are given away**: they are the reader's from here on, and empty where they were. */
  read(bytes: ArrayBuffer): Promise<DrftAsset> {
    if (this.isClosed) return Promise.reject(new DrftError('this DrftAside was closed'));
    const { worker } = this;
    if (worker === null)
      return new Promise((done) => {
        done(readDrft(bytes));
      });
    const id = this.next++;
    return new Promise((done, fails) => {
      this.waits.set(id, { done, fails });
      worker.postMessage({ id, bytes }, [bytes]);
    });
  }

  /** Let the thread go. What is still being read is refused. */
  close(): void {
    this.isClosed = true;
    this.worker?.terminate();
    this.fail('this DrftAside was closed while a file was read');
  }

  private fail(why: string): void {
    for (const { fails } of this.waits.values()) fails(new DrftError(why));
    this.waits.clear();
  }
}
