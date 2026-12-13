/**
 * The two halves of the engine that draw, each fetched by the page that draws with it.
 *
 * **A page pays for one renderer and not for both.** They were a quarter of a megabyte each, compressed,
 * and WebGL2's came with every page because it is what everything falls back to; a page that fell back to
 * nothing carried it all the same. So both are imported when the choice is made, and what is common to
 * them comes with the game.
 *
 * What that costs is order: on a page that loads its game late a half arrives after the game's own code
 * has come down and run, one after the other, where the two could have come down together.
 * `preloadBackend` is the way to say which page this is.
 *
 *     void preloadBackend();
 *     const { start } = await import('./game.ts');
 *
 * **In a module of its own and importing nothing but the choice**, so an entry script that calls it
 * carries none of the engine: `size-gate.test.mjs` bundles one and holds it to that.
 */
import type { RenderBackend } from './api.ts';
import { forcedBackend } from './select.ts';

/** The two modules a WebGPU renderer is made of. `createRenderer` takes them from here too. */
export async function loadWebGpuBackend(): Promise<{
  createGpuSurface: typeof import('./webgpu/device.ts').createGpuSurface;
  WebGPURenderer: typeof import('./webgpu/renderer.ts').WebGPURenderer;
}> {
  const [device, renderer] = await Promise.all([
    import('./webgpu/device.ts'),
    import('./webgpu/renderer.ts'),
  ]);
  return { createGpuSurface: device.createGpuSurface, WebGPURenderer: renderer.WebGPURenderer };
}

/** The WebGL2 renderer. `createRenderer` takes it from here too. */
export async function loadWebGl2Backend(): Promise<
  typeof import('./webgl2/renderer.ts').WebGL2Renderer
> {
  return (await import('./webgl2/renderer.ts')).WebGL2Renderer;
}

/**
 * The backend this page will most likely draw with, from what can be known without asking for a device:
 * the one the address names, or WebGPU where the browser has it and the caller wants it.
 *
 * It asks the browser whether it *has* WebGPU and not whether a device can be had, which only a device
 * answers. A browser that has it and refuses one has fetched a half it will not use, and fetches the
 * other after. That is the trade: the half is started while the device is still being asked for, which
 * is most of a tenth of a second sooner on every page that gets one.
 */
export function likelyBackend(search: string, preferWebGpu: boolean): RenderBackend {
  const forced = forcedBackend(search);
  if (forced === 'webgl2' || (forced === null && !preferWebGpu)) return 'webgl2';
  const gpu = (globalThis.navigator as Navigator | undefined)?.gpu;
  return gpu === undefined || gpu === null ? 'webgl2' : 'webgpu';
}

/**
 * Fetch the backend this page will most likely draw with, now.
 *
 * Resolves with which it was when it has arrived, or with null where the fetch failed. Never rejects: a
 * fetch that fails is `createRenderer`'s to make again and to fall back from. Asking twice is asking
 * once, since a module is fetched once.
 */
export async function preloadBackend(
  options: {
    /** As `createRenderer` takes it. True by default. */
    readonly preferWebGpu?: boolean;
    /** The query string `?backend=` is read from, as `createRenderer` takes it. */
    readonly search?: string;
  } = {},
): Promise<RenderBackend | null> {
  const search = options.search ?? globalThis.location?.search ?? '';
  const likely = likelyBackend(search, options.preferWebGpu ?? true);
  try {
    await (likely === 'webgpu' ? loadWebGpuBackend() : loadWebGl2Backend());
    return likely;
  } catch {
    return null;
  }
}
