/**
 * Keep a picture moving by drawing fewer pixels, and take that back where it did not help.
 *
 * `ResolutionGovernor` decides from frame times and `applyResolutionScale` acts. This joins the two and adds what either
 * alone gets wrong in front of somebody: a drop that bought no time is undone, and a density the machine could not hold is
 * not climbed back to for ever.
 *
 * **Why density alone.** It moves in a frame and in small steps, so it can follow a machine closely. Everything else a game's
 * level means moves too, through `setQuality`, and `LevelGovernor` moves that, a level at a time: density inside a level,
 * the level over density.
 *
 * **The caller holds the clock**: it knows when nothing is drawn, when a tab was hidden and when a menu is up, and says so.
 */
import { withDefaults } from '../core/withDefaults.ts';
import { DEFAULT_GOVERNOR_LIMITS, ResolutionGovernor } from './resolutionGovernor.ts';
import type { GovernorLimits } from './resolutionGovernor.ts';

/** The share of its density something is drawn at, and how to move it. A renderer's `resolutionScale` and `applyResolutionScale`. */
export interface DensityControl {
  /** The share in force when this is handed over, one until something moved it: `Renderer.resolutionScale` on either backend. */
  readonly ceiling: number;
  /** Draw at a new density from the next frame. */
  apply(scale: number): void;
}

/**
 * What differs from `DEFAULT_GOVERNOR_LIMITS`, which is a floor against a slideshow: this is for a picture that should move
 * smoothly.
 *
 * **A long frame is one that misses fifty a second, and a quarter of a window is enough.** At 40 ms a scene at 40 fps is
 * left alone, because a frame of 25 ms is not long by it. At 60 Hz a machine drawing 48 frames a second shows a quarter of
 * them twice, which is where this starts; one at 55 shows a tenth and is left alone. What it costs is density on machines
 * the default would leave sharp, and what keeps that from being a blur on a machine the pixels were never the problem for
 * is the judgement in `observe`, which gives a drop back when the window after it was no faster.
 *
 * **The window is half as long**, since at the rates this fires on sixty frames twice over are seven seconds of stutter.
 * `badWindows` stays at two: a model arriving is a burst of long frames and then none, which is the shape of one.
 */
export const SMOOTH_LIMITS: Partial<GovernorLimits> = Object.freeze({
  windowFrames: 30,
  budgetMs: 20,
  badShare: 0.25,
});

/**
 * Frames left out after a move before the frames after it are read as its result: the resize
 * lands on the next frame, and the one after can carry the reallocation of every target sized
 * from the canvas.
 */
const SETTLE_FRAMES = 4;

/**
 * How much of the frame a drop has to buy back to be kept: a tenth.
 *
 * A frame bound by its pixels gets far more than that from a step, which takes 0.75 of the density
 * and so 0.56 of the pixels. A frame capped by something else gets nothing: a browser saving
 * power at 30 a second, a display at 50 Hz, a main thread busy with the page. What would make a
 * tenth wrong is a scene whose pixels are a small part of its frame, which this governor cannot
 * help and should not try to.
 */
const WORTHWHILE = 0.9;

/**
 * How long a raise is on trial: three windows. A raise the machine cannot hold drops again after
 * two bad ones, so a third that passes without a drop is a scale it holds, and a hitch after that
 * is about something else.
 */
const RAISE_TRIAL_WINDOWS = 3;

/** Told of every frame, it moves the density of whatever `control` draws so that the picture keeps moving. */
export class DensityGovernor {
  private readonly governor: ResolutionGovernor;
  private readonly minScale: number;
  /** The last window's frame times, so a drop can be judged against the frames that caused it. */
  private readonly recent: Float64Array;
  private recentAt = 0;
  /** The mean frame time before the drop being judged, or zero when none is. */
  private judgingFromMs = 0;
  /** The density to give back if the drop being judged bought nothing. */
  private judgingScale = 0;
  private settling = 0;
  private afterSumMs = 0;
  private afterFrames = 0;
  /**
   * The density the scale in force was raised from, while that raise is still on trial, or zero.
   * Cleared once the raised scale has held for `RAISE_TRIAL_WINDOWS`.
   */
  private raisedFrom = 0;
  private sinceRaise = 0;
  /** Set once a drop has bought nothing: the frame is not bound by pixels, so nothing here helps. */
  private stopped = false;

  /** @param limits Over `SMOOTH_LIMITS`, which are tuned against real false positives and should usually be left alone. */
  constructor(
    private readonly control: DensityControl,
    limits: Partial<GovernorLimits> = {},
  ) {
    const resolved = withDefaults({ ...DEFAULT_GOVERNOR_LIMITS, ...SMOOTH_LIMITS }, limits);
    this.minScale = resolved.minScale;
    this.recent = new Float64Array(resolved.windowFrames);
    this.governor = new ResolutionGovernor(control.ceiling, resolved);
  }

  /**
   * Whether there is nothing left to give. A caller with a last resort, such as stopping the picture, asks this first:
   * softening is what to do while there is room, and stopping is what to do when there is not.
   */
  get exhausted(): boolean {
    return this.stopped || this.governor.scale <= this.minScale;
  }

  /**
   * One frame, in seconds. Returns the new density when it moved and `null` on every ordinary frame.
   *
   * **`hidden` is not slowness.** A frame behind a menu, or the first after a tab comes back, says nothing about the
   * machine, and a governor that believed it would soften a picture that was drawn perfectly.
   *
   * `gpuMs` is the card's own time for a frame where `renderer.gpuTimer.poll()` answered this one: with it, a picture the
   * processor is late with stays as sharp as it is. See `ResolutionGovernor.sample`.
   */
  observe(dtSec: number, hidden = false, gpuMs: number | null = null): number | null {
    const { governor, control } = this;
    if (this.stopped || hidden) return null;
    const frameMs = dtSec * 1000;
    this.recent[this.recentAt] = frameMs;
    this.recentAt = (this.recentAt + 1) % this.recent.length;
    if (this.raisedFrom > 0 && ++this.sinceRaise > this.recent.length * RAISE_TRIAL_WINDOWS) {
      this.raisedFrom = 0;
    }

    if (this.judgingFromMs > 0 && this.judge(frameMs)) {
      /*
       * Given back, and this stops for good: the frame was no faster with fewer pixels, so a second
       * drop would buy as little as the first and leave a softer picture of the same stutter.
       */
      this.stopped = true;
      control.apply(this.judgingScale);
      return this.judgingScale;
    }

    const before = governor.scale;
    const next = governor.sample(frameMs, true, gpuMs);
    if (next === null) return null;
    if (next < before) {
      /*
       * A drop while a raise is on trial says the raise was wrong, and the scale it came from is
       * the highest this machine has been seen to hold. Without this the governor climbs and falls
       * every few seconds on a machine whose limit sits between two of its steps, which is the
       * density of the picture changing for as long as it is looked at.
       */
      if (this.raisedFrom > 0) governor.setCeiling(this.raisedFrom);
      this.raisedFrom = 0;
      this.judgingFromMs = this.meanRecentMs();
      this.judgingScale = before;
      this.settling = SETTLE_FRAMES;
      this.afterSumMs = 0;
      this.afterFrames = 0;
    } else {
      this.raisedFrom = before;
      this.sinceRaise = 0;
    }
    control.apply(next);
    return next;
  }

  /** One frame after a drop. True once a window of them shows the drop bought nothing. */
  private judge(frameMs: number): boolean {
    if (this.settling > 0) {
      this.settling--;
      return false;
    }
    this.afterSumMs += frameMs;
    this.afterFrames++;
    if (this.afterFrames < this.recent.length) return false;
    const afterMs = this.afterSumMs / this.afterFrames;
    const fromMs = this.judgingFromMs;
    this.judgingFromMs = 0;
    return afterMs > fromMs * WORTHWHILE;
  }

  private meanRecentMs(): number {
    let sum = 0;
    for (let i = 0; i < this.recent.length; i++) sum += this.recent[i] ?? 0;
    return sum / this.recent.length;
  }
}
