/**
 * What the GPU took, left on the page for whoever is measuring: `?gputiming=1` turns the timer on, and
 * `globalThis.__gpu` holds what each measured frame spent on its mirrors and on the rest, newest last.
 *
 * Nothing under `src/` may import this.
 */
import type { RendererApi } from '../../packages/core/src/index';

const samples: { mirror: number; rest: number }[] = [];

/** Once a frame. The renderer brackets its own frames; this only asks what came of them. */
export function noteGpu(renderer: RendererApi): void {
  (globalThis as unknown as { __gpu?: typeof samples }).__gpu = samples;
  const sample = renderer.gpuTimer.poll();
  if (sample === null) return;
  samples.push({ mirror: sample.reflection, rest: sample.rest });
  if (samples.length > 600) samples.shift();
}
