/**
 * An effect that `driftengine fx` baked, read for `createParticles`: its three sheets as the layers of one picture, its cells, and how long it takes.
 *
 * ```ts
 * const blast = await loadPuff(renderer, 'effects/blast.fx.json');
 * const batch = renderer.createParticles(200, { ...blast.particles, blend: 'alpha', coreGain: 6 });
 * ```
 */
import type { RendererApi, SurfaceTextureHandle } from '@driftengine/core';
import type { FetchLike } from './drftLoader.ts';

/** A baked effect ready to be drawn: its picture, and what `createParticles` is told of it. */
export interface Puff {
  readonly texture: SurfaceTextureHandle;
  /** For `createParticles`, beside a blend and whatever else is wanted of it. */
  readonly particles: {
    readonly material: 'puff';
    readonly texture: SurfaceTextureHandle;
    readonly cells: readonly [number, number];
    readonly blendCells: true;
  };
  readonly frames: number;
  readonly seconds: number;
  /** Whether its last picture goes on into its first. */
  readonly loops: boolean;
}
interface Said {
  readonly picture: string;
  readonly cells: readonly [number, number];
  readonly frames: number;
  readonly seconds: number;
  readonly loops: boolean;
}

/** Load what `driftengine fx` baked, by the address of its JSON. */
export async function loadPuff(
  renderer: Pick<RendererApi, 'createSurfaceTextureArray'>,
  address: string,
  fetcher?: FetchLike,
): Promise<Puff> {
  // platform: browser default — the third argument is the seam
  const get: FetchLike = fetcher ?? ((url, init) => globalThis.fetch(url, init));
  const answered = async (url: string): Promise<Response> => {
    const answer = await get(url);
    if (!answer.ok) throw new Error(`${url}: the server answered ${answer.status}`);
    return answer;
  };
  const { picture, cells, frames, seconds, loops } = (await (
    await answered(address)
  ).json()) as Said;
  /* Numbers and not colours, some of them in the alpha: nothing of them may be multiplied or matched to a screen. */
  const how: ImageBitmapOptions = { premultiplyAlpha: 'none', colorSpaceConversion: 'none' };
  const read = async (): Promise<ImageBitmap[]> => {
    const file = await (await answered(address.replace(/[^/]*$/, '') + picture)).blob();
    // platform: browser default — a page's own decoder
    const whole = await createImageBitmap(file, how);
    const side = whole.height / 3;
    const layers = await Promise.all(
      [0, 1, 2].map((layer) => createImageBitmap(whole, 0, layer * side, whole.width, side, how)),
    );
    whole.close();
    return layers;
  };
  const layers = await read();
  const texture = renderer.createSurfaceTextureArray(layers, {
    colorSpace: 'linear',
    wrap: 'clamp',
    again: read,
  });
  for (const one of layers) one.close();
  return {
    texture,
    particles: { material: 'puff', texture, cells, blendCells: true },
    frames,
    seconds,
    loops,
  };
}
