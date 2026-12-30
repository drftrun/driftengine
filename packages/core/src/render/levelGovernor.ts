/**
 * Keep a game at the highest of its detail levels this machine holds: a level down when its frames run long, a level up only
 * when the GPU says there is room, and never back up to a level it could not hold.
 *
 * `DensityGovernor` moves how many pixels are drawn; this moves everything else a level means, through `setQuality`, which
 * changes a renderer's quality while it draws. The two run together: density inside a level, the level over density.
 *
 * **Down on frame times, up on the GPU's.** A long frame is a fact whatever made it, so a window with a quarter of them long,
 * in two of the last three, is a level too many. But a frame held to the display's interval says nothing about the time spare inside
 * it: a game at sixty on a sixty-hertz screen looks the same whether its GPU was busy for 4 ms or for 16. So a climb waits for
 * the GPU timer (`renderer.gpuTimer.poll()`) to say the frame's work is well inside the budget, window after window, and a
 * device whose timer answers nothing is never climbed: its level is the one it started at or below. **What it gives up** is
 * the climb on such a device; **what would make it wrong** is a timer that answers wrongly, which the timer itself now
 * refuses to do (`GpuTimestamps`).
 *
 * **A level it fell from is a ceiling for good**, as a density that could not be held is: climbing back on a quiet moment and
 * falling again on the next busy one is the picture changing for as long as anybody looks at it.
 *
 * Game-agnostic: it knows levels by number, and what a level means is the caller's. The caller holds the clock.
 */
import { withDefaults } from '../core/withDefaults.ts';

/** The levels a caller has, where it starts, and how to move to one. */
export interface LevelControl {
  /** How many levels there are, from 0, the lightest. */
  readonly levels: number;
  /** The level in force when this is handed over. */
  readonly start: number;
  /** The highest that may be climbed to, where one above it was too much for this machine before: `highest` of the last time. */
  readonly highest?: number;
  /** Draw at a new level from the next frame. */
  apply(level: number): void;
}

/** When a level is too many, and when there is room for one more. */
export interface LevelLimits {
  /** Frames in a window. */
  readonly windowFrames: number;
  /** A frame longer than this, in milliseconds, is a long one: 20 is fifty a second. */
  readonly budgetMs: number;
  /** The share of a window's frames that may be long before the window is a bad one. */
  readonly badShare: number;
  /**
   * Bad windows among the last this many and one before a level is given up: two of the last three by default. Not two in a
   * row, because a phone's GPU stepping its clocks down and up makes frames flip between fast and slow every second or two,
   * and a fast window between every two slow ones would clear a run for ever. A lone hitch among fast windows stays one.
   */
  readonly badWindows: number;
  /** The GPU's mean frame time, as a share of the budget, under which a window has room. */
  readonly roomShare: number;
  /** Windows with room in a row before a level is taken. */
  readonly roomWindows: number;
  /** Frames left out after a move, while it lands: a level can compile pipelines and make targets. */
  readonly settleFrames: number;
}

/** Tuned against the same false positives as `SMOOTH_LIMITS`: a model arriving is a burst of long frames, then none. */
export const DEFAULT_LEVEL_LIMITS: LevelLimits = Object.freeze({
  windowFrames: 60,
  budgetMs: 20,
  badShare: 0.25,
  badWindows: 2,
  roomShare: 0.55,
  roomWindows: 4,
  settleFrames: 60,
});

/** How many of a few bits are set. */
function bitsOf(value: number): number {
  let count = 0;
  for (let rest = value; rest !== 0; rest &= rest - 1) count++;
  return count;
}

/** Told of every frame, it moves the level of whatever `control` draws to the highest this machine holds. */
export class LevelGovernor {
  private readonly limits: LevelLimits;
  private current: number;
  /** The highest level that may be climbed to: the top, until a level is fallen from. */
  private ceiling: number;
  private frames = 0;
  private longFrames = 0;
  private gpuSumMs = 0;
  private gpuSamples = 0;
  /** The last windows, a bit each, newest lowest: 1 where it was bad. */
  private badRecent = 0;
  private roomRun = 0;
  private settling = 0;

  constructor(
    private readonly control: LevelControl,
    limits: Partial<LevelLimits> = {},
  ) {
    this.limits = withDefaults(DEFAULT_LEVEL_LIMITS, limits);
    this.ceiling = Math.max(0, Math.min(control.levels - 1, control.highest ?? Infinity));
    this.current = Math.min(this.ceiling, Math.max(0, Math.round(control.start)));
  }

  /** The highest level that may still be climbed to: kept for the next time, one that was too much is not tried again. */
  get highest(): number {
    return this.ceiling;
  }

  /** The level in force. */
  get level(): number {
    return this.current;
  }

  /**
   * One frame: its length in seconds, the GPU's time for a frame in milliseconds where the timer answered this frame (it
   * answers some frames a few later), and whether the player could not see it. Returns the new level when it moved, and
   * `null` on every ordinary frame.
   */
  observe(dtSec: number, gpuMs: number | null, hidden = false): number | null {
    if (hidden) return null;
    if (this.settling > 0) {
      this.settling--;
      return null;
    }
    const limits = this.limits;
    this.frames++;
    if (dtSec * 1000 > limits.budgetMs) this.longFrames++;
    if (gpuMs !== null && Number.isFinite(gpuMs) && gpuMs > 0) {
      this.gpuSumMs += gpuMs;
      this.gpuSamples++;
    }
    if (this.frames < limits.windowFrames) return null;

    const bad = this.longFrames > this.frames * limits.badShare;
    const room =
      !bad &&
      this.gpuSamples > 0 &&
      this.gpuSumMs / this.gpuSamples < limits.budgetMs * limits.roomShare;
    this.frames = 0;
    this.longFrames = 0;
    this.gpuSumMs = 0;
    this.gpuSamples = 0;
    this.badRecent = ((this.badRecent << 1) | (bad ? 1 : 0)) & ((1 << (limits.badWindows + 1)) - 1);
    this.roomRun = room ? this.roomRun + 1 : 0;

    if (bitsOf(this.badRecent) >= limits.badWindows && this.current > 0) {
      /* The level fallen from is not climbed back to. */
      this.ceiling = Math.min(this.ceiling, this.current - 1);
      return this.move(this.current - 1);
    }
    if (this.roomRun >= limits.roomWindows && this.current < this.ceiling)
      return this.move(this.current + 1);
    return null;
  }

  private move(level: number): number {
    this.current = level;
    this.badRecent = 0;
    this.roomRun = 0;
    this.settling = this.limits.settleFrames;
    this.control.apply(level);
    return level;
  }
}
