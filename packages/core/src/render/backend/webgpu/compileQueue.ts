/**
 * The pipelines a device compiles off the main thread, given to it a few at a time.
 *
 * **Started together, they hold the page**: thirty-two lit pipelines asked for in one frame under `pipelineCompile: 'skip'`
 * held it still for 3.15 to 3.28 s on a desktop GPU (`demo/dev/pipelineCompile.html?compile=skip&layers=1`, the shader cache
 * off), where eight held it for 0.17 s, and a consumer measured 3.5 s the same way. The browser starts each on its GPU
 * process before handing it to the driver's threads, and the frames queue behind that. So each device has one of these,
 * shared by every cache on it, and a compile asked for past the limit starts when one before it lands.
 *
 * **The most wanted first, and not the first asked for** (`WANTED`): a loading screen that waits for every lean pipeline puts dozens
 * in line at once, and a mesh first drawn meanwhile is not in the picture until its own has landed. What that gives up is a lean one's
 * turn for as long as a game goes on bringing new things on screen, and the whole one draws the same picture until then.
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

/** How soon a compile is wanted, the soonest first. */
export const WANTED = {
  /** A draw is left out of the picture until it lands. */
  drawn: 0,
  /** Something will be drawn with it, or already is with what it takes the place of. */
  prepared: 1,
  /** The first lean one of a surface, which a loading screen waits for. */
  first: 2,
  /** Another draws the same picture without it. */
  lean: 3,
} as const;

/** A compile's place in line, which whoever asked for it may move up while it waits, or give up. */
export interface CompilePlace {
  wanted: number;
  /** Nobody wants it any more: it is refused when its turn is given, and takes none. */
  dropped?: boolean;
}

interface Waiting {
  readonly place: CompilePlace;
  readonly go: () => void;
  readonly refuse: (why: Error) => void;
}

class CompileQueue {
  private running = 0;
  private readonly waiting: Waiting[] = [];

  /** `start` once it is its turn, and the turn given on when what it started settles. */
  run<T>(start: () => Promise<T>, place: CompilePlace): Promise<T> {
    return new Promise<T>((resolve, reject) => {
      const go = (): void => {
        this.running += 1;
        start()
          .then(resolve, reject)
          .finally(() => {
            this.running -= 1;
            this.next()?.go();
          });
      };
      if (this.running < COMPILES_AT_ONCE) go();
      else this.waiting.push({ place, go, refuse: reject });
    });
  }

  /** The most wanted that waits, the longest waiting of those: looked for now, since a place moves up while it waits. */
  private next(): Waiting | undefined {
    for (let k = this.waiting.length - 1; k >= 0; k--)
      if (this.waiting[k]?.place.dropped === true)
        this.waiting.splice(k, 1)[0]?.refuse(new Error('dropped while it waited'));
    let first = 0;
    this.waiting.forEach(({ place }, k) => {
      if (place.wanted < (this.waiting[first] as Waiting).place.wanted) first = k;
    });
    return this.waiting.splice(first, 1)[0];
  }
}

const QUEUES = new WeakMap<GPUDevice, CompileQueue>();

/** Compile what `start` starts when the device has room for it and nothing is more wanted. See the header. */
export function compileInTurn<T>(
  device: GPUDevice,
  start: () => Promise<T>,
  place: CompilePlace,
): Promise<T> {
  let queue = QUEUES.get(device);
  if (queue === undefined) {
    queue = new CompileQueue();
    QUEUES.set(device, queue);
  }
  return queue.run(start, place);
}
