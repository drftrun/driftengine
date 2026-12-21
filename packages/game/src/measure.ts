/**
 * How long a game's frames take and where the graphics card spends them: what `measure` on a player keeps.
 *
 * Fed once a frame with the frame's time and the graphics card's sample, when there is one: a sample arrives a few frames
 * late and not every frame, so frames and samples are counted apart. A pass is averaged over the samples that timed it,
 * which is the cost of that pass where it runs; whether it runs every frame is for whoever reads the names to know.
 * **What it gives up** is any picture of the spread: one average and the worst frame. A game that stutters every few
 * seconds shows it in the worst frame and not in the average, which is why the worst is kept at all.
 */
import type { GpuSample } from '@driftengine/core';

/** What was measured since the last `reset`, in milliseconds. */
export interface Measured {
  readonly frames: number;
  readonly frameMs: number;
  readonly worstMs: number;
  /** Frames the graphics card's time arrived for. Zero where the renderer cannot time it. */
  readonly samples: number;
  readonly gpu: {
    readonly shadows: number;
    readonly reflection: number;
    readonly rest: number;
  } | null;
  /** By the name each pass is drawn under. WebGPU only: WebGL2 times the three above and nothing inside them. */
  readonly passes: Readonly<Record<string, number>>;
}

interface PassSum {
  total: number;
  times: number;
}

export class FrameMeasure {
  private frames = 0;
  private frameSec = 0;
  private worstSec = 0;
  private samples = 0;
  private shadows = 0;
  private reflection = 0;
  private rest = 0;
  /** Kept across resets, so a pass seen once is not a new object every second. */
  private readonly passes = new Map<string, PassSum>();

  observe(dtSec: number, sample: GpuSample | null): void {
    this.frames += 1;
    this.frameSec += dtSec;
    if (dtSec > this.worstSec) this.worstSec = dtSec;
    if (sample === null) return;
    this.samples += 1;
    this.shadows += sample.shadows;
    this.reflection += sample.reflection;
    this.rest += sample.rest;
    const named = sample.passes;
    if (named === undefined) return;
    for (const name in named) {
      const ms = named[name] ?? 0;
      let sum = this.passes.get(name);
      if (sum === undefined) {
        sum = { total: 0, times: 0 };
        this.passes.set(name, sum);
      }
      sum.total += ms;
      sum.times += 1;
    }
  }

  report(): Measured {
    const passes: Record<string, number> = {};
    for (const [name, sum] of this.passes) if (sum.times > 0) passes[name] = sum.total / sum.times;
    const n = this.samples;
    return {
      frames: this.frames,
      frameMs: this.frames === 0 ? 0 : (this.frameSec / this.frames) * 1000,
      worstMs: this.worstSec * 1000,
      samples: n,
      gpu:
        n === 0
          ? null
          : { shadows: this.shadows / n, reflection: this.reflection / n, rest: this.rest / n },
      passes,
    };
  }

  reset(): void {
    this.frames = 0;
    this.frameSec = 0;
    this.worstSec = 0;
    this.samples = 0;
    this.shadows = 0;
    this.reflection = 0;
    this.rest = 0;
    for (const sum of this.passes.values()) {
      sum.total = 0;
      sum.times = 0;
    }
  }
}
