import type { GpuSample, GpuSlot } from '../gpuTimer.ts';

/**
 * What a frame timer has to answer, with no backend in the question.
 *
 * `GpuTimer` is built on `WebGLQuery` and the `EXT_disjoint_timer_query_webgl2` extension,
 * which most mobile browsers do not have. WebGPU answers the same question through timestamp
 * queries, with a different shape and a different availability story again. So the shared
 * surface takes the *question* rather than either answer.
 *
 * **`null` from `lastFrameMs` means unmeasured, not free.** Reporting a confident 0.0 is the
 * worst number available to invent: a frame meter that reads zero where it cannot measure
 * makes the GPU look idle exactly when somebody is trying to find out why it is not, which
 * is the failure that cost thirteen milliseconds a frame for six weeks (`AGENTS.md`,
 * 2026-08-07). An honest absence is what lets a reader distinguish "fast" from "unknown".
 */
export interface FrameTimer {
  /** Whether this timer can measure at all on the device in front of it. */
  readonly available: boolean;

  /** Whether the frame being drawn is one of the sampled ones. */
  readonly sampling: boolean;

  /**
   * Whether this frame is measured. Called once per frame, before any `begin`.
   *
   * **The brackets are on this interface rather than under it, because their names are the
   * engine's own passes and not WebGL's.** `shadows`, `reflection` and `rest` describe what
   * this renderer draws, so a second backend measuring the same frame owes the same three
   * numbers; what differs between the APIs is only how the measurement is taken.
   *
   * **Nobody has to call it.** With `gpuTiming` the renderer times the frames it draws by itself, all of it that is neither
   * shadow nor mirror as `rest`, until somebody does. Call it, and `begin`, `end` and `endFrame`, to say what a frame is
   * where that is more or less than the renderer's own: a game's passes before it, say.
   */
  beginFrame(): boolean;

  /** Close the frame and queue it for reading. */
  endFrame(): void;

  /** Open a bracket. Never two at once. */
  begin(slot: GpuSlot): void;

  /** Close the open bracket. */
  end(): void;

  /**
   * The oldest finished sample, or null. **Never blocks**: a diagnostic that stalls the
   * pipeline in order to measure it is measuring itself.
   */
  poll(): GpuSample | null;

  /**
   * Milliseconds the GPU spent on the most recently *resolved* frame, or null.
   *
   * Resolved rather than current: results arrive some frames after the work, because reading
   * them back any sooner would stall the pipeline the timer exists to observe.
   */
  lastFrameMs(): number | null;

  /** Release whatever the timer holds. */
  dispose(): void;
}

/**
 * Who says where a timed frame begins and ends: the renderer that draws it, until somebody else does.
 *
 * Both timers had it from their caller alone, and a caller that only polled was answered null for ever with nothing said
 * about it. The renderer knows as well as anybody. Whoever brackets a frame of their own is left to it from then on, since
 * two who say it would cut one frame in two.
 */
export class FrameBrackets {
  private theirs: boolean;
  private open = false;
  private calling = false;

  /** `asked` is whether timings were: a frame nobody asked to time is not timed by itself. */
  constructor(asked: boolean) {
    this.theirs = !asked;
  }

  /**
   * The renderer draws something. Begins the frame where that is its to do, and answers whether it is. **Through the timer's
   * own `beginFrame`**, so that who puts another in its place, to silence a timer that one of theirs cannot share the device
   * with, silences this as well.
   */
  drawing(timer: Pick<FrameTimer, 'beginFrame'>): boolean {
    if (this.theirs) return false;
    if (!this.open) {
      this.open = true;
      this.calling = true;
      timer.beginFrame();
      this.calling = false;
    }
    return true;
  }

  /**
   * `beginFrame` was called. False for the first that somebody else calls over a frame of the renderer's that has begun: half
   * of it would be theirs and half not, so it is dropped and they have the next.
   */
  takes(): boolean {
    if (this.calling || this.theirs) return true;
    this.theirs = true;
    return !this.open;
  }

  /** The renderer is done with the frame. Whether it was its own to end. */
  drawn(): boolean {
    this.open = false;
    return !this.theirs;
  }
}

/** Says once for a timer that was asked for why it will have nothing to say. */
export function warnNoTimings(lacks: string): void {
  console.warn(
    `[driftengine] gpuTiming was asked for, and there will be no timings: this browser does not offer ${lacks} on this ` +
      'graphics card. gpuTimer.available is false and poll() answers null, which is unmeasured and not nothing.',
  );
}
