import { framesHeld } from './bootGate.ts';

/**
 * Fixed-timestep game loop with render interpolation.
 *
 * Simulation always advances in `fixedDt` increments (determinism requirement,
 * see AGENTS.md); rendering runs once per animation frame and receives the
 * interpolation factor `alpha` in [0, 1) between the two most recent sim states.
 * Time can go slower than the clock: `LoopHooks.timeScale`.
 */
export interface LoopHooks {
  /**
   * Advance the simulation by exactly `dt` seconds.
   *
   * `tick` counts fixed steps from `LoopOptions.startTick`, and it is the identity every
   * networked and recorded thing indexes by: an input belongs to a tick, a snapshot is of a tick,
   * a desync begins at a tick. `AGENTS.md` already states the contract it makes concrete — "time
   * is a tick count the caller supplies" — and the loop was the one place that knew the count and
   * did not hand it over, so a caller wanting one kept a second counter beside this callback and
   * hoped the two agreed.
   *
   * A caller with no use for it takes one argument and is unaffected.
   */
  simulate(dt: number, tick: number): void;
  /**
   * Draw one frame. `alpha` interpolates prev→current sim state.
   *
   * `frameDt` is clamped by `maxFrameTime` and is the one to animate against:
   * a stall must not advance the wind by a minute when the page comes back.
   *
   * `wallDt` is the same gap with nothing done to it, and it exists for the
   * diagnostics. A clamped delta cannot tell a device that took a quarter second
   * from a browser that waited a second before asking — both arrive as 0.25 —
   * and three bug reports were filed on that ambiguity before anyone could see it.
   * Nothing that animates should read it.
   */
  /**
   * @param frame What the frame source delivered, when it delivers anything.
   *
   * `undefined` under the window, which is every frame outside a session. An immersive session
   * hands over the object every pose in that frame is read from, and it is valid only for the
   * duration of this call. Typed `unknown` because core does not name an `XRFrame`; the package
   * that does narrows it. An implementation written before this parameter existed still satisfies
   * the interface, which is why it was added at the end rather than anywhere more readable.
   */
  render(alpha: number, frameDt: number, wallDt: number, frame?: unknown): void;
  /**
   * Whether the simulation should advance this frame. Absent means always.
   *
   * Pause is expressed here rather than by stopping the loop, so a paused game
   * keeps rendering — the world stays on screen behind the menu instead of
   * freezing on whatever the last frame happened to be.
   */
  shouldSimulate?: () => boolean;
  /**
   * How fast time goes, against the clock: 1 as it is, 0.3 for a moment worth seeing, 0 stopped, and above 1 for
   * going through something quickly. Absent means 1.
   *
   * **It decides when a step is taken and nothing else.** Every step is still `fixedDt` long and numbered in order,
   * so a run that was slowed and one that was not are the same run, and a recording of either plays as the other.
   * What slows is how quickly `alpha` gets from one step to the next, so a display of any rate draws every frame a
   * little further on. A game that runs fewer steps by itself draws the same picture several times over, and leaps by
   * what it lost count of when time comes back.
   *
   * **A function that is asked, and not a setter**, because the speed is the game's: usually a number in its state
   * that a step changes, that a save keeps and that a rollback puts back. A copy here would be a second one to keep
   * right. It is asked once a frame and again after every step, so a step that stops time is the last one taken at 15
   * frames a second as at 144. What that costs is one call a step.
   *
   * What it leaves to the caller:
   *
   * - `frameDt` stays the clock's. Multiply it by the same number for what should slow with the game, such as
   *   particles, and leave it for what should not, such as a menu.
   * - At 0 no step is taken, so a step cannot count its way out of a stop. Count in `render`, or use a small number.
   * - The picture stops where it was, at the step before the one that said so. To stop on that one, say so a step later.
   *
   * Anything but a positive finite number is a stop, since one NaN kept in the count would stop the loop for good.
   */
  timeScale?: () => number;
  /**
   * The most pictures a second the game draws, asked every frame: 0, or nothing, for every frame the display offers.
   *
   * **For a phone whose GPU steps its clocks**: a frame that fits with time to spare lets the GPU clock down, the next
   * then takes several times as long, and the clocks step up again, so the game flips between sixty and twenty every
   * second or two. Thirty that always fits is steadier than sixty that does not. A frame not drawn is not lost: the
   * simulation steps as before, and its time is handed to the next picture drawn as `frameDt`.
   *
   * Kept to a schedule rather than measured from the last picture, so a display whose rate is no multiple of the cap
   * still averages it: thirty on a 144 Hz display is a picture every fourth or fifth frame. A picture is drawn a few
   * milliseconds early rather than a whole frame late, which is the display's own jitter.
   */
  maxFrameRate?: () => number;
  /**
   * Whether this frame is worth drawing at all. Absent means always.
   *
   * For the clip export, and it is not an optimisation. A clip is a fixed 60
   * frames a second; a display running at 144 offers 2.4 animation frames per
   * clip frame, and the recorder can only take one of them — so the other 1.4
   * are a full render of a 1080x1920 frame that is thrown away, competing for the
   * GPU with the one that is kept. Worse, on a 100 Hz display no frame lands
   * near enough to every slot and the capture rate falls to 50: the file then
   * claims 60 fps while holding 50, which is precisely the stutter this exists to
   * remove.
   *
   * Skipped time is not lost — it is added to the `frameDt` the next drawn frame
   * receives, so anything smoothing against it sees real elapsed time.
   *
   * **The 60 above is the example and not a limit**, which is worth saying because every sentence
   * of it names one. This hook is a predicate the caller supplies, so the rate is whatever the
   * caller returns true at, and `FramePacer` takes the rate it paces to as a constructor argument:
   * `new FramePacer(30)` is a thirty-a-second export and needs nothing here. A consumer capturing
   * at 60 and dropping every other frame is paying a full render per discarded frame for a rate the
   * pacer would have given them.
   */
  shouldRender?: () => boolean;
}

export interface LoopOptions {
  fixedDt?: number;
  /** Clamp for pathological frames (tab switch, debugger) to avoid a sim spiral. */
  maxFrameTime?: number;
  /**
   * The tick number the first fixed step reports. Zero unless a caller says otherwise.
   *
   * A participant joining a session in progress is told the host's tick and has to agree with it,
   * because every input and every snapshot is addressed by that number. Starting at zero and
   * adding an offset at each use is the same arithmetic done in more places, and one of them
   * eventually forgets.
   */
  startTick?: number;
  /**
   * Who asks for the next frame, and what that frame carries.
   *
   * **The window, unless a session is driving.** An immersive session produces frames on the
   * headset's clock through `session.requestAnimationFrame`, at whatever rate its display runs, and
   * the callback carries the frame object every pose in that frame is read from. A loop calling the
   * window's `requestAnimationFrame` inside a session draws at the page's rate into a display that
   * wanted something else, which is the difference between presence and motion sickness.
   *
   * Optional and defaulting to the window, so no existing caller changes.
   *
   * `frame` is `unknown` deliberately. This file is `@driftengine/core`'s clock and has no business
   * naming an `XRFrame`, which lives in a package core does not depend on; `@driftengine/xr`
   * narrows it at the one place that reads it. What core owns is that *something* arrived with the
   * frame and is handed to `render` unread.
   */
  frameSource?: FrameSource;
}

/**
 * A source of animation frames. `window` satisfies it, and so does an `XRSession`.
 *
 * Structural rather than a class, because both of the things that satisfy it are somebody else's:
 * one is the browser's and one is a runtime's.
 */
export interface FrameSource {
  requestAnimationFrame(callback: (timeMs: number, frame?: unknown) => void): number;
  cancelAnimationFrame(handle: number): void;
}

/** How fast time goes now. See `LoopHooks.timeScale` for what is not a speed. */
/** How early a capped picture may be drawn: a display's frames come a little early or late. */
const CAP_EARLY_MS = 4;

/** The cap asked for, in pictures a second: 0 where there is none or what was asked is not a positive number. */
function capOf(hooks: LoopHooks): number {
  if (hooks.maxFrameRate === undefined) return 0;
  const asked = hooks.maxFrameRate();
  return asked > 0 && asked < Infinity ? asked : 0;
}

function speedOf(hooks: LoopHooks): number {
  if (hooks.timeScale === undefined) return 1;
  const asked = hooks.timeScale();
  return asked > 0 && asked < Infinity ? asked : 0;
}

/** Starts the loop immediately. Returns a stop function. */
export function startLoop(hooks: LoopHooks, options: LoopOptions = {}): () => void {
  const fixedDt = options.fixedDt ?? 1 / 60;
  const maxFrameTime = options.maxFrameTime ?? 0.25;

  /**
   * When the last frame arrived, on the timebase the frames themselves use.
   *
   * **Null until the first frame whenever a source was supplied, because that source owns the
   * timebase and this loop has no way to ask what it is.** Seeding from `performance.now()`
   * regardless is what this did, and for the window it is right — a `DOMHighResTimeStamp` and
   * `performance.now()` share an origin. For anything else it mixes two clocks: the synthetic
   * session in `@driftengine/xr` counts from its own zero, so the first delta became sixteen
   * milliseconds minus a process uptime, the accumulator went as negative as that, and the
   * simulation stopped ticking until it climbed back — one dead frame per sixteen milliseconds the
   * process had been alive. A caller that supplies the frames supplies the timebase.
   */
  let last: number | null = options.frameSource === undefined ? performance.now() : null;
  let accumulator = 0;
  /**
   * Fixed steps taken, offset by `startTick`.
   *
   * **It counts steps and not frames, and it never moves while paused.** A tick is a unit of
   * simulation, so a paused game that keeps rendering is at the same tick for as long as the menu
   * is open — which is what makes the number usable as an index into a recording.
   */
  let tick = Math.trunc(options.startTick ?? 0);
  let rafId = 0;
  /** Frame time banked by animation frames that were not drawn. */
  let undrawnDt = 0;
  /** The same bank, unclamped. See `LoopHooks.render`. */
  let undrawnWallDt = 0;
  /** When the next capped picture is due, on the frames' timebase; null with no cap. See `LoopHooks.maxFrameRate`. */
  let dueAt: number | null = null;

  /*
   * Read once and held. A session that ends mid-loop is a consumer stopping this loop and starting
   * another, because the two run at different rates and share no accumulator worth carrying across.
   */
  const source: FrameSource = options.frameSource ?? {
    // platform: browser default — `LoopOptions.frameSource` is the seam
    requestAnimationFrame: (callback) => requestAnimationFrame(callback),
    cancelAnimationFrame: (handle) => {
      // platform: browser default — as above
      cancelAnimationFrame(handle);
    },
  };

  const frame = (now: number, xrFrame?: unknown): void => {
    rafId = source.requestAnimationFrame(frame);

    /* The first frame of a supplied source establishes the origin, so it advances nothing. */
    const previous = last ?? now;

    /*
     * **Held: draw nothing, advance nothing, and bank nothing.**
     *
     * The engine badge holds the screen for a few seconds after the first frame reaches it, and
     * a game left running behind an opaque plate is a game whose opening seconds nobody sees —
     * an intro that plays to a black rectangle, a cue that is already three seconds in when the
     * plate lifts. Freezing on the drawn frame is what makes the badge a hold rather than a
     * theft.
     *
     * `last` moves with the clock so the wait is not banked. Without that line every held frame
     * accumulates, and the resume replays the whole hold in one step: the same failure the pause
     * above drops its accumulator for, arrived at from a different direction.
     */
    if (framesHeld()) {
      last = now;
      accumulator = 0;
      return;
    }

    /*
     * Never less than nothing. A frame's time is when the display's frame began, so a loop started late in one, after a
     * long load in the same task, is started after its own first frame.
     */
    let frameDt = Math.max(0, now - previous) / 1000;
    last = now;
    const wallDt = frameDt;
    if (frameDt > maxFrameTime) frameDt = maxFrameTime;

    let speed = speedOf(hooks);
    accumulator += frameDt * speed;

    // Paused: drop the banked time rather than keeping it. Holding it would
    // replay the whole pause in one resume frame, and every one of those ticks
    // would land in a run timer that M4 turns into a leaderboard entry.
    if (hooks.shouldSimulate !== undefined && !hooks.shouldSimulate()) {
      accumulator = 0;
    } else {
      while (accumulator >= fixedDt) {
        hooks.simulate(fixedDt, tick);
        tick += 1;
        accumulator -= fixedDt;
        /* What is left is this frame's own time, since less than a step was left of the one before: it goes by at the new speed. */
        const next = speedOf(hooks);
        if (next !== speed) accumulator *= next / speed;
        speed = next;
      }
    }

    const cap = capOf(hooks);
    let early = false;
    if (cap === 0) dueAt = null;
    else if (dueAt !== null && now < dueAt - CAP_EARLY_MS) early = true;
    if (early || (hooks.shouldRender !== undefined && !hooks.shouldRender())) {
      undrawnDt += frameDt;
      undrawnWallDt += wallDt;
      return;
    }
    if (cap > 0) {
      const interval = 1000 / cap;
      /* On the schedule, unless a stall put it more than a picture behind: then from now. */
      dueAt = dueAt === null || now - dueAt > interval ? now + interval : dueAt + interval;
    }
    /* Handed on unread. See `LoopOptions.frameSource` for why core does not look inside it. */
    hooks.render(accumulator / fixedDt, frameDt + undrawnDt, wallDt + undrawnWallDt, xrFrame);
    undrawnDt = 0;
    undrawnWallDt = 0;
  };

  rafId = source.requestAnimationFrame(frame);
  return () => {
    source.cancelAnimationFrame(rafId);
  };
}
