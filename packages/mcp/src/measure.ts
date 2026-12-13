import { inPage, timeFrames, type Frames } from './frameProbe.ts';
import type { Page } from './game.ts';

/**
 * What a frame of the game costs: the time between frames with the display's rate taken away, the time
 * the processor spends making one, the time the GPU spends drawing it, and what was drawn.
 */

/** What a page to be measured is given before its own scripts. */
export const MEASURE = inPage(timeFrames);

/** Without this a browser rounds the GPU's clock to a tenth of a millisecond. */
export const MEASURE_FLAGS = [
  '--disable-gpu-vsync',
  '--disable-frame-rate-limit',
  '--enable-webgpu-developer-features',
];

export function quantile(values: readonly number[], share: number): number {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.min(sorted.length - 1, Math.floor(share * sorted.length))] ?? NaN;
}

/* The average and not the median: frames queue, so half of them can come out at once and say nothing. */
const row = (what: string, values: readonly number[]): string => {
  const average = values.reduce((sum, each) => sum + each, 0) / values.length;
  return `${what}: ${average.toFixed(2)} ms on average, ${quantile(values, 0.95).toFixed(2)} at the 95th percentile`;
};

/** Let it run, count its frames, and say what they cost. */
export async function measure(page: Page, seconds: number): Promise<string[]> {
  await page.eval(
    'for (const each of Object.values(globalThis.__driftengineFrames)) each.length = 0',
  );
  await new Promise((resolve) => setTimeout(resolve, seconds * 1000));
  const taken = (await page.eval('globalThis.__driftengineFrames')) as Frames;
  if (taken.between.length < 5) {
    throw new Error(
      'no frames to measure: the game did not make its renderer with createRenderer, or its loop stopped',
    );
  }
  const drawn = (await page.eval(`(() => {
    const renderer = globalThis.__driftengineSeen;
    const canvas = document.querySelector('canvas');
    return {
      size: canvas === null ? '' : canvas.width + 'x' + canvas.height,
      lines: (renderer.frameBudget?.lines ?? []).filter(({ used, dropped }) => used > 0 || dropped > 0)
        .map(({ name, used, ceiling, dropped }) => ({ name, used, ceiling, dropped })),
    };
  })()`)) as Drawn;
  const out = [
    `${taken.between.length} frames in ${seconds} s at ${drawn.size}, as fast as it runs: no display to wait for`,
    row('between frames', taken.between),
    row('making one, on the processor', taken.making),
    taken.gpu.length === 0
      ? 'drawing one, on the GPU: this device does not say'
      : row('drawing one, on the GPU', taken.gpu),
  ];
  const heap = (await page.call('Runtime.getHeapUsage')) as {
    readonly usedSize?: number;
    readonly backingStorageSize?: number;
  };
  const held = ((heap.usedSize ?? 0) + (heap.backingStorageSize ?? 0)) / 1048576;
  out.push(`memory held by the page: ${held.toFixed(0)} MB`);
  for (const { name, used, ceiling, dropped } of drawn.lines) {
    const of = ceiling === null ? '' : ` of ${ceiling}`;
    out.push(`${name}: ${used}${of}${dropped > 0 ? `, and ${dropped} LEFT OUT` : ''}`);
  }
  return out;
}

interface Drawn {
  readonly size: string;
  readonly lines: readonly {
    readonly name: string;
    readonly used: number;
    readonly ceiling: number | null;
    readonly dropped: number;
  }[];
}
