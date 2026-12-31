/** A few picture workers and what waits for them: whoever is free takes the next. One that fails gives its work back, and the reason is said once by whoever asked. */
import type { BcWorker, SpawnsWorker } from './bcLoad.ts';
import type { PictureReply, PictureRequest } from './pictureAnswer.ts';

export type PictureJob = Omit<PictureRequest, 'id'>;
interface Waiting {
  readonly job: PictureJob;
  resolve(reply: PictureReply): void;
}

export class PictureWorkerPool {
  private readonly idle: BcWorker[] = [];
  private readonly busy = new Map<BcWorker, Waiting>();
  private readonly waiting: Waiting[] = [];
  private next = 0;
  /** Why nothing can be packed here, or empty. */
  reason = '';

  constructor(spawn: SpawnsWorker | undefined, count: number) {
    if (spawn === undefined) {
      this.reason =
        'no worker was named: pass `worker: spawnPictureWorker`, exported by @driftengine/assets/pictureWorkers';
      return;
    }
    try {
      for (let i = 0; i < count; i += 1) this.idle.push(this.listenTo(spawn() as BcWorker));
    } catch (error) {
      if (this.idle.length === 0)
        this.reason = `no worker would start: ${error instanceof Error ? error.message : String(error)}`;
    }
  }

  private listenTo(worker: BcWorker): BcWorker {
    worker.onmessage = ({ data }): void => {
      const done = this.busy.get(worker);
      this.busy.delete(worker);
      this.idle.push(worker);
      this.pump();
      done?.resolve(data as PictureReply);
    };
    worker.onerror = (event): void => {
      const said = (event as { message?: unknown } | null)?.message;
      const why = `a worker failed (${typeof said === 'string' ? said : 'no message'})`;
      const lost = this.busy.get(worker);
      this.busy.delete(worker);
      const at = this.idle.indexOf(worker);
      if (at >= 0) this.idle.splice(at, 1);
      worker.terminate();
      lost?.resolve({ id: -1, error: why });
      if (this.idle.length + this.busy.size > 0) return;
      this.reason = why;
      for (const one of this.waiting.splice(0)) one.resolve({ id: -1, error: why });
    };
    return worker;
  }

  pack(job: PictureJob): Promise<PictureReply> {
    if (this.reason !== '') return Promise.resolve({ id: -1, error: this.reason });
    return new Promise((resolve) => {
      this.waiting.push({ job, resolve });
      this.pump();
    });
  }

  private pump(): void {
    while (this.waiting.length > 0) {
      const worker = this.idle.pop();
      if (worker === undefined) return;
      const next = this.waiting.shift() as Waiting;
      this.busy.set(worker, next);
      const request: PictureRequest = { ...next.job, id: (this.next += 1) };
      worker.postMessage(request as never, [request.bytes]);
    }
  }

  dispose(): void {
    this.reason = 'disposed';
    for (const worker of [...this.idle, ...this.busy.keys()]) worker.terminate();
    for (const one of [...this.busy.values(), ...this.waiting])
      one.resolve({ id: -1, error: this.reason });
    this.idle.length = this.waiting.length = 0;
    this.busy.clear();
  }
}
