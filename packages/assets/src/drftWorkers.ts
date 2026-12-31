/** The worker of `DrftAside` behind its own specifier, for the reason `bcWorkers.ts` gives: a bundler emits a worker that a barrel names whether or not anybody starts it. */
import type { DrftThread } from './drftAside.ts';

/** A thread that reads `.drft` files, as a bundler understands one. Throws where the runtime has no `Worker`. */
export function spawnDrftWorker(): DrftThread {
  // platform: browser default — `new DrftAside(spawn)` is the seam a host supplies
  return new Worker(new URL('./drftWorker.ts', import.meta.url), {
    type: 'module',
  }) as unknown as DrftThread;
}
