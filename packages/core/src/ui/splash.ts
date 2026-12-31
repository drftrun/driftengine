/**
 * The engine badge a web-delivered game shows while it builds its first frame.
 *
 * **The packaged shell already does this, and a browser has nowhere to put it.** `drift-package`
 * opens a small frameless window with `assets/splash.html` in it and holds the game's own window
 * hidden until it paints. A game served from a URL has one document and no shell, so the same
 * badge has to be drawn *inside* the page, over whatever is already there, and taken down again
 * without leaving a trace in a DOM the engine does not own.
 *
 * **On by default, which is the only reason it exists.** A splash a consumer has to remember to
 * mount is one that every consumer mounts a different way and one forgets. `createRenderer` mounts
 * this one before it probes for a device, so a game inherits it by calling the function it was
 * already calling. `{ splash: false }` turns it off, and `?splash=0` turns it off without a code
 * change — the two-way form of the same flag `forcedBackend` reads.
 *
 * **It covers a real wait rather than manufacturing one.** Between `createRenderer` and the first
 * `endFrame` a browser probes for a GPU, compiles shaders and uploads whatever the game builds at
 * startup, and the alternative to a badge is a white page followed by an empty canvas. What it
 * cannot cover is the wait before this module exists at all: the bundle still has to arrive and
 * parse, and nothing inside the bundle can paint sooner than that.
 *
 * The mark is inlined rather than fetched. A badge that can fail to load is worse than none, and
 * the file it would fetch lives in `@driftengine/package`, which a web consumer never installs.
 *
 * **What it cannot do by itself, stated because it looks like a bug.** A consumer's own loading screen
 * that is markup in `index.html` is on screen before this module exists — measured on a real game at
 * about a second in development — and no code inside the bundle can paint sooner than the bundle
 * parses. From the moment it mounts the plate is uncoverable, because it is in the top layer; the
 * window before that belongs to the page. **A page closes it by drawing the badge itself**: with
 * `splashPlate()` in its HTML the plate is there from the first paint, and it is that one, and not a
 * second over it, which is taken over here.
 */
import { holdFrames } from '../core/bootGate.ts';
import { FAILED, PLATE, SPLASH_FADE_MS, plateInside, writeSplash } from './splashPlate.ts';
import type { SplashBar, SplashSays } from './splashPlate.ts';

/**
 * What decides whether a badge is shown at all. Taken as data so the rule is testable in Node,
 * which is where the engine's tests run — the mount below is verified by looking at it.
 */
export interface SplashConditions {
  /** What the consumer asked for. `true` unless it opted out. */
  readonly enabled: boolean;
  /** Running inside `drift-package`, whose shell shows the same badge in its own window. */
  readonly packagedShell: boolean;
  /** The query string, so the flag can be flipped on a deployed build. */
  readonly search: string;
  /** Whether there is a document to mount on at all. False in a test, a bake or a worker. */
  readonly document: boolean;
}

/**
 * `?splash=1` or `?splash=0`, or null for anything else.
 *
 * Only the two values count, exactly as `forcedBackend` reads `?backend`. A flag that treats
 * every unrecognised string as one of its states is a typo that silently changes behaviour.
 */
export function forcedSplash(search: string): boolean | null {
  const value = new URLSearchParams(search).get('splash');
  if (value === '1') return true;
  if (value === '0') return false;
  return null;
}

export function splashWanted(conditions: SplashConditions): boolean {
  /* Not a preference and not overridable: there is nothing to mount on. */
  if (!conditions.document) return false;

  const forced = forcedSplash(conditions.search);
  if (forced !== null) return forced;

  return conditions.enabled && !conditions.packagedShell;
}

export type SplashDecision = 'hold' | 'swap';

/**
 * The ceiling on the whole badge, whatever the caller asked for.
 *
 * Twenty seconds is long enough for a large world to stream in over a slow connection — which is
 * exactly the boot a badge should cover — and short enough that a failure is seen in the same
 * sitting. The same number `@driftengine/package` uses, for the same reason.
 */
export const SPLASH_HARD_CAP_MS = 20_000;

/**
 * How long the badge stays even on a machine that paints instantly.
 *
 * **Three seconds, which is a deliberate hold rather than a covered wait.** The mark's entrance
 * takes 640ms and the hairline sweeps on a 1500ms cycle, so anything under about two seconds
 * shows a logo arriving and then leaving before it has finished arriving — which reads as a
 * rendering fault rather than as a brand. A game boots once and this is the only place its engine
 * is named, so the seconds are spent on purpose.
 *
 * **What would make it wrong** is a consumer that is not a game booting: a page whose canvas is
 * one section among several, or a tool that opens into an interface. Three seconds of black is an
 * interruption there, which is why `enabled: false` exists and why the sites and the editing tool
 * in this repository pass it.
 */
export const SPLASH_MIN_MS = 3_000;

/**
 * When the badge gives the screen to the game. Two conditions and a cap, each for a named failure.
 *
 *   - **The game has painted**, and every promise it asked the badge to wait for has settled
 *     (`holdSplash`). Swapping before that shows the empty canvas, or the half-loaded first screen,
 *     the badge exists to cover.
 *   - **The minimum has passed.** A badge that vanishes the instant a fast machine paints is a
 *     flicker, and the machines that boot fastest are the ones a developer tests on.
 *   - **The cap overrides both**, and is checked first so that a minimum longer than the cap
 *     cannot pin the screen. Past it the game is shown in whatever state it is in, because a
 *     broken game that can be seen is better than a brand that cannot be dismissed.
 *
 * Pure, so all three are testable without a browser: the caller owns the clock. This is the
 * second copy of the rule — `@driftengine/package`'s runs in Electron's main process, which
 * cannot import this engine — and `splash.test.ts` says why that duplication is deliberate.
 */
export function splashDecision(
  elapsedMs: number,
  minMs: number,
  contentReady: boolean,
  capMs: number = SPLASH_HARD_CAP_MS,
): SplashDecision {
  if (elapsedMs >= capMs) return 'swap';
  if (!contentReady) return 'hold';
  return elapsedMs >= minMs ? 'swap' : 'hold';
}

/**
 * How long a badge stays at the least. **What a game asks for lengthens it and never shortens it**: the seconds are the one
 * place its engine is named, and one that leaves as it arrives reads as a fault. A page that wants none says so
 * (`enabled: false`), which is another thing than a badge that flashes.
 */
export function splashMinimum(asked: number | undefined): number {
  const wanted = asked !== undefined && asked > SPLASH_MIN_MS ? asked : SPLASH_MIN_MS;
  return Math.min(SPLASH_HARD_CAP_MS, wanted);
}

/** When the page first had anything on it, for a plate that was there from then. Null where the browser does not say. */
function firstPaint(): number | null {
  return performance.getEntriesByName('first-contentful-paint')[0]?.startTime ?? null;
}

export interface SplashOptions {
  /** Off with `false`. Default on, which is the point of the module. */
  readonly enabled?: boolean;
  /** How long the badge stays even on a machine that paints immediately: longer than its three seconds, never shorter. */
  readonly minMs?: number;
  /** How its bar looks. How much of it is filled is `saySplash`'s, and `SplashProgress`'s for several waits in one. */
  readonly bar?: SplashBar;
  /** The query string to read `?splash` from. Defaults to the page's own. */
  readonly search?: string;
}

export interface MountedSplash {
  /** Tell the badge a frame reached the screen. Cheap, and ignored after the first one. */
  present(): void;
  /** Take it down now, whatever the clock says. Idempotent. */
  release(): void;
  /** Keep it up until `until` settles as well, under `capMs`. False once it has left. */
  holdUntil(until: PromiseLike<unknown>, capMs?: number): boolean;
}

/**
 * What a badge waits for besides the clock: the game's first frame, and every promise the game asked
 * it to wait for (`holdSplash`), under the cap the game named, the longest of several, or the engine's.
 *
 * **A hold settles whichever way its promise does.** A load that failed must not pin the logo: the
 * game is shown, broken and visible, which is the cap's own argument. Pure apart from the promises,
 * so the rule is testable in Node.
 */
export class SplashState {
  /** Whether a frame of the game has reached the screen. */
  painted = false;
  /** Whether it was said that the game will not start, which nothing lifts. */
  failed = false;
  private pending = 0;
  /** The longest cap a hold has named, or 0 for none. */
  private asked = 0;

  /** The longest the badge may stay: the cap a hold named, the longest of several, or the engine's. */
  get capMs(): number {
    return this.asked > 0 ? this.asked : SPLASH_HARD_CAP_MS;
  }

  /** Wait for `until` too, under `capMs` where it names one; `settled` once it has. */
  hold(until: PromiseLike<unknown>, capMs: number | undefined, settled: () => void): void {
    this.pending += 1;
    if (capMs !== undefined && Number.isFinite(capMs) && capMs > this.asked) this.asked = capMs;
    const done = (): void => {
      this.pending -= 1;
      settled();
    };
    Promise.resolve(until).then(done, done);
  }

  /** Painted, with every hold settled: what `splashDecision` calls the content being ready. */
  get ready(): boolean {
    return this.painted && this.pending === 0;
  }
}

/** The badge on the page, which `holdSplash` holds. One screen, so one badge: see `bootGate.ts`. */
let mounted: (MountedSplash & { say(says: SplashSays): void }) | null = null;

/** What was said with no badge up yet, for the one that comes. */
let said: SplashSays = {};

/** The plate the page drew itself, whoever has it now. */
const platePage = (): HTMLElement | null =>
  typeof document === 'undefined' ? null : document.querySelector<HTMLElement>(`[${PLATE}]`);

/**
 * Say on the engine's badge what is being waited for: `words` under the bar, and how much of it is done where that is known.
 * What is left out stays as it was, so a count goes on with `saySplash({ done })`.
 *
 * It may be said before there is a badge, as while the game's files come: a plate the page drew itself (`splashPlate`) says it
 * at once, and otherwise the badge says it when it comes up. **`failed` is for a game that will not start**: the plate stays,
 * or comes back, with the reason on it, where the badge would have left twenty seconds later over nothing at all. Returns
 * whether anybody can read it now.
 */
export function saySplash(says: SplashSays): boolean {
  if (mounted !== null) {
    mounted.say(says);
    return true;
  }
  said = { ...said, ...says };
  const plate = platePage();
  if (plate === null || (plate.hidden && says.failed !== true)) return false;
  if (says.failed === true) {
    plate.hidden = false;
    plate.removeAttribute('data-drift-splash-leaving');
  }
  writeSplash(plate, says);
  return true;
}

/** Whether the game has said that it draws from here on: no badge comes up over what it shows. */
let ended = false;

/**
 * The game draws its own screen from here on: the badge leaves now, and none comes up with the renderer.
 *
 * For a program with a loading screen of its own, which knows what it waits for: the badge covered that until the first frame
 * of the game, which on a slow machine is most of the wait. A game that has none has more of `saySplash`, whose words and bar
 * are on the screen that is there already.
 */
export function endSplash(): void {
  ended = true;
  if (mounted !== null) {
    mounted.release();
    return;
  }
  const plate = platePage();
  if (plate === null || plate.hidden || plate.hasAttribute(FAILED)) return;
  plate.setAttribute('data-drift-splash-leaving', '');
  setTimeout(() => {
    plate.removeAttribute('data-drift-splash-leaving');
    if (!plate.hasAttribute(FAILED)) plate.hidden = true;
  }, SPLASH_FADE_MS);
}

/**
 * Keep the engine's badge up until `until` settles, as well as until the game's first frame: a game
 * whose first screen loads for longer than that frame — a stage, figures and their pictures on a
 * first visit — is seen whole rather than loading. **`capMs` is the game's own ceiling** on the
 * badge in place of the engine's twenty seconds, longer for a slow first visit or shorter, so a load
 * that never settles is still shown in the end; the longest of several holds' wins, and the minimum
 * hold is unchanged.
 *
 * **Frames run while the game loads behind the plate**, since a load may need them, and are held
 * once it has settled, for whatever is left of the minimum, as they are after a first frame with no
 * hold. Returns whether there was a badge to hold: none in a packaged build, whose shell shows its
 * own until the first frame, nor where `splash: false` or `?splash=0` turned it off.
 */
export function holdSplash(until: PromiseLike<unknown>, options: { capMs?: number } = {}): boolean {
  return mounted?.holdUntil(until, options.capMs) ?? false;
}

/** True when `drift-package`'s preload bridge is on the page. One name, feature-detected. */
function inPackagedShell(): boolean {
  return (globalThis as Record<string, unknown>)['__driftHost'] !== undefined;
}

/**
 * Put the badge up, and hand back the two verbs that take it down.
 *
 * Returns null when the conditions say no, so a caller can `?.present()` without asking twice.
 * Nothing here runs per frame: `present` is called once by the renderer's first `endFrame` and
 * the clock is a single `setTimeout`, not a `requestAnimationFrame` watch.
 */
export function mountSplash(options: SplashOptions = {}): MountedSplash | null {
  const hasDocument = typeof document !== 'undefined' && document !== null;
  const wanted = splashWanted({
    enabled: options.enabled ?? true,
    packagedShell: inPackagedShell(),
    search: options.search ?? globalThis.location?.search ?? '',
    document: hasDocument,
  });
  if (!wanted || ended) return null;

  const minMs = splashMinimum(options.minMs);
  const started = performance.now();

  /*
   * The page's own plate where it drew one, taken over as it stands, and otherwise one of ours. It has been there since the
   * page was first painted, which was the badge being seen, and the minimum counts it.
   */
  const page = platePage();
  const adopted = page !== null && !page.hidden;
  const host = adopted ? page : document.createElement('div');
  const seenMs = adopted ? started - (firstPaint() ?? started) : 0;
  host.setAttribute('data-drift-splash', '');
  /*
   * **Manual popover, so the plate is in the top layer and cannot be covered.**
   *
   * `z-index` alone is not enough and the reason is not hypothetical: a consumer's own loading
   * screen is frequently already in the document before the engine's bundle has even parsed, and
   * whatever it sets, a later sibling with an equal z-index wins on document order. The top layer
   * is outside that argument entirely — nothing painted by ordinary content reaches it, including
   * an element that asks for the same maximum.
   *
   * `manual` rather than `auto`: an auto popover is light-dismissed by a click or the escape key,
   * and a badge somebody can dismiss by pressing a key while a game boots is a badge that
   * sometimes is not there. The z-index above stays as the fallback for a browser with no popover
   * support, where the plate is an ordinary fixed layer and the old argument applies again.
   */
  host.setAttribute('popover', 'manual');
  if (!adopted) {
    host.className = 'drift-splash';
    /* A constant with nothing interpolated into it. The alternative is forty `createElementNS`
       calls for a picture that never changes. */
    host.innerHTML = plateInside();
    /* `body` is missing for a script in `<head>` without `defer`, and a badge that throws during
       boot is the failure this whole module is trying to prevent. */
    (document.body ?? document.documentElement).append(host);
  }
  if (options.bar !== undefined) writeSplash(host, { bar: options.bar });
  writeSplash(host, said);
  said = {};

  /* Guarded rather than assumed: `showPopover` is absent on older Safari and on any engine
     without the top layer, where the element stays an ordinary fixed layer and still draws. */
  if (typeof host.showPopover === 'function') {
    try {
      host.showPopover();
    } catch {
      /* An implementation that has the method and refuses the element. The plate is already in
         the document and already styled; nothing here needs to be undone. */
    }
  }

  const state = new SplashState();
  let leaving = false;
  let timer: ReturnType<typeof setTimeout> | null = null;

  /*
   * **Freeze the game the moment it has proved it can draw and has loaded.**
   *
   * Ready is the first `endFrame` with every hold settled (`SplashState`), and everything after it
   * until the plate leaves is time the game would otherwise spend running behind an opaque screen.
   * Before it, frames run: a load the game is holding the badge for may need them. `bootGate` is read by `startLoop`
   * and named by neither of them; see its own comment for why the state is shared that way.
   */
  const openGate = holdFrames(() => state.ready && !leaving);

  const remove = (): void => {
    /* Leaving the top layer is what `hidePopover` is for. `remove()` alone takes the element out
       of the document, and an element removed while shown is not a state worth relying on. */
    if (host.isConnected && typeof host.hidePopover === 'function') {
      try {
        host.hidePopover();
      } catch {
        /* Not shown, or shown by nobody. What is below is the part that matters. */
      }
    }
    if (!adopted) {
      host.remove();
      return;
    }
    /* The page's own stays in the page, for what may yet have to be said on it. */
    host.hidden = !host.hasAttribute(FAILED);
    for (const name of ['popover', 'data-drift-splash', 'data-drift-splash-leaving'])
      host.removeAttribute(name);
  };

  const release = (): void => {
    if (leaving || state.failed) return;
    leaving = true;
    if (mounted === badge) mounted = null;
    /* Before the fade, not after it: the game resumes as the plate becomes transparent, so what
       shows through is a running frame rather than the still one it was frozen on. */
    openGate();
    if (timer !== null) clearTimeout(timer);
    timer = null;
    host.setAttribute('data-drift-splash-leaving', '');
    /* A timeout rather than `transitionend`, which never fires for an element in a background
       tab — where a boot is exactly as likely to finish. */
    setTimeout(remove, SPLASH_FADE_MS);
  };

  /**
   * Ask the rule, and either go or come back when it could have changed.
   *
   * Two things move `splashDecision`: a frame arriving and the clock passing a threshold. The
   * first calls this directly; for the second it schedules itself for whichever threshold is
   * next, so an idle badge costs one pending timer rather than a frame callback.
   */
  const settle = (): void => {
    if (leaving) return;
    if (state.failed) {
      if (timer !== null) clearTimeout(timer);
      timer = null;
      return;
    }
    const elapsed = performance.now() - started;
    const least = minMs - seenMs;
    if (splashDecision(elapsed, least, state.ready, state.capMs) === 'swap') {
      release();
      return;
    }
    if (timer !== null) clearTimeout(timer);
    const next = state.ready ? least - elapsed : state.capMs - elapsed;
    timer = setTimeout(settle, Math.max(0, next));
  };

  const badge = {
    say(says: SplashSays): void {
      if (says.failed === true) state.failed = true;
      writeSplash(host, says);
      settle();
    },
    present(): void {
      if (state.painted || leaving) return;
      state.painted = true;
      settle();
    },
    release,
    holdUntil(until: PromiseLike<unknown>, capMs?: number): boolean {
      if (leaving) return false;
      state.hold(until, capMs, settle);
      settle();
      return true;
    },
  };
  mounted = badge;
  settle();
  return badge;
}
