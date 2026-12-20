/**
 * Work done a few at a time in workers, and where it was asked for where there are none.
 *
 * The newest ask goes first: while somebody drags a slider each step asks again, and the ones already passed are worth
 * nothing. A worker that has had nothing to do for a while is let go, since most games ask for all of theirs at once.
 */
const IDLE = 20_000;

interface Ask<In, Out> {
  readonly what: In;
  readonly done: (made: Out) => void;
}

export class WorkPool<In, Out> {
  private readonly asks: Ask<In, Out>[] = [];
  private readonly idle: Worker[] = [];
  private working = 0;
  private without = false;
  private timer: ReturnType<typeof setTimeout> | undefined;
  private readonly most: number;

  constructor(
    /** Start one. Written out by whoever asks, since a bundler finds a worker by the words that start it. */
    private readonly start: () => Worker,
    private readonly here: (what: In) => Out | Promise<Out>,
  ) {
    // platform: feature probe — how many may work at once, or two where nobody says
    const cores = typeof navigator === 'undefined' ? 2 : (navigator.hardwareConcurrency ?? 4);
    this.most = Math.max(1, Math.min(4, cores - 1));
  }

  make(what: In): Promise<Out> {
    return new Promise((done) => {
      this.asks.push({ what, done });
      this.next();
    });
  }

  private next(): void {
    while (this.asks.length > 0 && (this.idle.length > 0 || this.working < this.most)) {
      const ask = this.asks.pop() as Ask<In, Out>;
      const worker = this.without ? null : (this.idle.pop() ?? this.begin());
      if (worker === null) {
        void Promise.resolve(this.here(ask.what)).then(ask.done);
        continue;
      }
      this.working += 1;
      const free = (): void => {
        this.working -= 1;
      };
      worker.onmessage = (event: MessageEvent<Out>) => {
        free();
        this.idle.push(worker);
        ask.done(event.data);
        this.rest();
        this.next();
      };
      worker.onerror = () => {
        /* One that cannot start never will: from here on the work is done where it is asked for. */
        free();
        worker.terminate();
        this.without = true;
        void Promise.resolve(this.here(ask.what)).then(ask.done);
        this.next();
      };
      worker.postMessage(ask.what);
    }
  }

  private begin(): Worker | null {
    try {
      return this.start();
    } catch {
      this.without = true;
      return null;
    }
  }

  private rest(): void {
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.dispose(), IDLE);
  }

  dispose(): void {
    clearTimeout(this.timer);
    for (const worker of this.idle) worker.terminate();
    this.idle.length = 0;
  }
}
