/**
 * A page's clock, taken out of its hands: it stands still until it is told to go on, and then it goes on by as much as it is told.
 *
 * `heldClock.mjs` in `@driftengine/core` stops a page after so many frames, for a photograph. This goes on from there a picture at a time, for a film, so
 * everything a page tells the time by has to go with it: animation frames, `performance.now`, `Date`, timers, the page's own CSS animations, and what its
 * audio hears (`filmSound.mjs`). A page that is drawn eight times a second goes by the same clock as one that is drawn sixty.
 *
 * What it gives up is whatever has a clock of its own that no page can reach: a worker that asks the time, an `<audio>` or a `<video>` element, a server.
 * What would make it wrong is a page that waits in a loop for the time to pass, which it never does between two pictures.
 */

/**
 * What a picture is longer than its share of a second by, in milliseconds.
 *
 * A game takes its steps when enough time has come together for one. Pictures of exactly a sixtieth put a loop of sixty steps a second on the very edge
 * of that, and there rounding decides: no step for one picture and two for the next, over and over, which a game that does not draw between its steps
 * shows as a judder. A hair more and it is one step each. What it gives up is two milliseconds in an hour.
 */
const OVER = 1e-5;

/** When picture `count` from the start is, in milliseconds. */
export const momentOf = (count, fps) => count * (1000 / fps + OVER);

/**
 * Put the clock into `page`, a window. It is the page's own until `ready()` is true, and stands still from that frame on.
 *
 * **This goes into the page as text, so it may name nothing that is not its own.** Returned, and left on the page as `film`, is what steps it.
 */
export function installFilmClock(page, { ready }) {
  /** A wait shorter than this, in milliseconds, is somebody giving way to other work and not measuring time. It passes as it always did. */
  const GIVING_WAY = 4;
  const real = {
    now: page.performance.now.bind(page.performance),
    frame: page.requestAnimationFrame.bind(page),
    cancelFrame: page.cancelAnimationFrame.bind(page),
    wait: page.setTimeout.bind(page),
    stopWaiting: page.clearTimeout.bind(page),
    Date: page.Date,
  };
  let isOurs = false;
  let now = 0;
  let takenAt = 0;
  let takenOn = 0;
  let last = 0;
  let isRunning = false;

  /* Frames: asked for and not given yet, those being given now, and those the browser still has from before the clock was taken. */
  let frames = new Map();
  let giving = new Map();
  const before = new Map();
  page.requestAnimationFrame = (callback) => {
    last += 1;
    const id = last;
    if (isOurs) frames.set(id, callback);
    else
      before.set(
        id,
        real.frame((at) => {
          before.delete(id);
          isRunning = true;
          if (isOurs) frames.set(id, callback);
          else callback(at);
        }),
      );
    return id;
  };
  page.cancelAnimationFrame = (id) => {
    frames.delete(id);
    giving.delete(id);
    if (before.has(id)) real.cancelFrame(before.get(id));
    before.delete(id);
  };

  /* Timers, each with when it is due. Those from before are the browser's until the clock is taken, and are put here then. */
  const timers = new Map();
  const start = (id, timer) => {
    if (isOurs && !timer.isShort) return;
    timer.handle = real.wait(
      () => {
        if (timer.every === null) timers.delete(id);
        else {
          timer.due += timer.every;
          start(id, timer);
        }
        timer.run();
      },
      Math.max(0, timer.due - real.now()),
    );
  };
  const timerOf =
    (repeats) =>
    (what, delay, ...rest) => {
      const ms = Math.max(0, Number(delay) || 0);
      const run = typeof what === 'function' ? () => what(...rest) : () => page.eval(String(what));
      last += 1;
      const isShort = !repeats && ms < GIVING_WAY;
      const wait = repeats ? Math.max(ms, GIVING_WAY) : ms;
      const timer = {
        due: (isOurs && !isShort ? now : real.now()) + wait,
        every: repeats ? wait : null,
        isShort,
        run,
        handle: 0,
      };
      timers.set(last, timer);
      start(last, timer);
      return last;
    };
  const stopTimer = (id) => {
    const timer = timers.get(id);
    if (timer !== undefined) real.stopWaiting(timer.handle);
    timers.delete(id);
  };
  page.setTimeout = timerOf(false);
  page.setInterval = timerOf(true);
  page.clearTimeout = stopTimer;
  page.clearInterval = stopTimer;

  const date = () => (isOurs ? takenOn + (now - takenAt) : real.Date.now());
  page.performance.now = () => (isOurs ? now : real.now());
  page.Date = new Proxy(real.Date, {
    construct: (of, args, asked) => Reflect.construct(of, args.length > 0 ? args : [date()], asked),
    apply: () => new real.Date(date()).toString(),
    get: (of, name) => (name === 'now' ? date : Reflect.get(of, name)),
  });
  if (page.Event !== undefined)
    Object.defineProperty(page.Event.prototype, 'timeStamp', {
      configurable: true,
      get: () => (isOurs ? now : real.now()),
    });

  /* What throws in a frame or a timer is said on the console, as it is where nobody films, and the rest go on. */
  const run = (what, ...args) => {
    try {
      what(...args);
    } catch (error) {
      if (page.reportError === undefined) page.console.error(error);
      else page.reportError(error);
    }
  };

  /** The page's own animations, held and put on by hand. */
  const held = new WeakSet();
  const animate = (ms) => {
    for (const one of page.document?.getAnimations?.() ?? []) {
      if (one.playState === 'running') {
        one.pause();
        held.add(one);
      }
      if (!held.has(one)) continue;
      const at = Number(one.currentTime ?? 0) + ms * one.playbackRate;
      const end = Number(one.effect?.getComputedTiming().endTime ?? Infinity);
      if (at >= end || at < 0) {
        held.delete(one);
        one.finish();
      } else one.currentTime = at;
    }
  };

  const film = {
    /** The browser's own clock and frames, for whoever films. */
    real,
    get isTaken() {
      return isOurs;
    },
    /** Whether the page has been given a frame it asked for. */
    get isRunning() {
      return isRunning;
    },
    now: () => (isOurs ? now : real.now()),
    /** What has to be done to be at another moment before anything of the page is: the sound, which is told in seconds. */
    follow: null,
    /**
     * Go on by `ms`: every timer that comes due at its own moment, then the frame. `seen` is called while what the frame drew is still there to be
     * looked at, which it is not any more once the browser has had a moment to itself.
     */
    async step(ms, seen) {
      const until = now + ms;
      await film.follow?.(until / 1000);
      for (;;) {
        let next = null;
        for (const [id, timer] of timers)
          if (!timer.isShort && timer.due <= until && (next === null || timer.due < next[1].due))
            next = [id, timer];
        if (next === null) break;
        const [id, timer] = next;
        now = Math.max(now, timer.due);
        if (timer.every === null) timers.delete(id);
        else timer.due += timer.every;
        run(timer.run);
      }
      now = until;
      animate(ms);
      giving = frames;
      frames = new Map();
      for (const callback of giving.values()) run(callback, now);
      /* A page that draws in the promise its frame resolved is still in the same turn after these. */
      for (let i = 0; i < 4; i += 1) await Promise.resolve();
      const looked = seen?.();
      await new Promise((go) => real.frame(go));
      return await looked;
    },
  };

  const isReady = () => {
    try {
      return Boolean(ready());
    } catch {
      return false;
    }
  };
  const watch = () => {
    void film.follow?.(real.now() / 1000);
    if (!isReady()) return void real.frame(watch);
    isOurs = true;
    now = takenAt = real.now();
    takenOn = real.Date.now();
    for (const timer of timers.values()) if (!timer.isShort) real.stopWaiting(timer.handle);
  };
  real.frame(watch);
  page.film = film;
  return film;
}
