/**
 * What the GPU took, left on the page for whoever is measuring: `?gputiming=1` turns the timer on, and
 * `globalThis.__gpu` holds what each measured frame spent on its mirrors, on the rest and, on WebGPU, on each pass by its
 * name, newest last.
 *
 * Nothing under `src/` may import this.
 */
import type { GpuSample, RendererApi } from '../../packages/core/src/index';

const samples: { mirror: number; rest: number; passes?: Readonly<Record<string, number>> }[] = [];

/** Once a frame. The renderer brackets its own frames; this only asks what came of them. */
export function noteGpu(renderer: RendererApi): void {
  keepGpu(renderer.gpuTimer.poll());
}

/** A sample a scene polled for itself, kept the same way: a scene that reads its own timer cannot leave it to `noteGpu`. */
export function keepGpu(sample: GpuSample | null): void {
  (globalThis as unknown as { __gpu?: typeof samples }).__gpu = samples;
  if (sample === null) return;
  samples.push({
    mirror: sample.reflection,
    rest: sample.rest,
    ...(sample.passes === undefined ? {} : { passes: sample.passes }),
  });
  if (samples.length > 600) samples.shift();
}
