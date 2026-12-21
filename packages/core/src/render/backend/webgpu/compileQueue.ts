/**
 * The pipelines a device compiles off the main thread, given to it a few at a time.
 *
 * **Started together, they hold the page**: thirty-two lit pipelines asked for in one frame under `pipelineCompile: 'skip'`
 * held it still for 3.15 to 3.28 s on a desktop GPU (`demo/dev/pipelineCompile.html?compile=skip&layers=1`, the shader cache
 * off), where eight held it for 0.17 s, and a consumer measured 3.5 s the same way. The browser starts each on its GPU
 * process before handing it to the driver's threads, and the frames queue behind that. So each device has one of these,
 * shared by every cache on it, and a compile asked for past the limit starts when one before it lands.
 *
 * **What it gives up** is the parallelism of a driver that could have taken them all at once, which on that GPU landed
 * them later rather than sooner: see `COMPILES_AT_ONCE`. **What would make it wrong** is a browser that stops doing that work in one place, where the limit
 * only delays what would not have held anything.
 */

/**
 * How many compiles a device is given at once. Measured on the page above, thirty-two variants under `'skip'`, on a desktop
 * GPU, as the longest frame and the time until all had landed: all at once 3.4 to 3.6 s and about 5.1 s; eight, 67 ms and
 * 4.2 s; four, 33 to 50 ms and 4.0 s; two, 17 ms and 5.3 s. Four holds nothing a player would see and lands soonest.
 */
export const COMPILES_AT_ONCE = 4;

class CompileQueue {
  private running = 0;
  private readonly waiting: (() => void)[] = [];

  /** `start` once a place is free, and the place given back when what it started settles. */
  run<T>(start: () => Promise<T>): Promise<T> {
    return new Promise<T>((resolve, reject) => {
      const go = (): void => {
        this.running += 1;
        start()
          .then(resolve, reject)
          .finally(() => {
            this.running -= 1;
            this.waiting.shift()?.();
          });
      };
      if (this.running < COMPILES_AT_ONCE) go();
      else this.waiting.push(go);
    });
  }
}

const QUEUES = new WeakMap<GPUDevice, CompileQueue>();

/** Compile what `start` starts when the device has room for it. See the header. */
export function compileInTurn<T>(device: GPUDevice, start: () => Promise<T>): Promise<T> {
  let queue = QUEUES.get(device);
  if (queue === undefined) {
    queue = new CompileQueue();
    QUEUES.set(device, queue);
  }
  return queue.run(start);
}
