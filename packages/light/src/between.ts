/**
 * Whether anything stands on the surface between one texel and another. One responsibility: that one question, which is asked of texels
 * beside each other on a chart by the threads that trace, and of those that meet at an edge once all is traced.
 *
 * It is looked at a little over the surface, by a third of how far the two are apart, so that a pebble keeps no light from going on. What it gives up is a
 * wall lower than that.
 */
import type { createRays } from './wide.ts';
import { PLACE } from './traceData.ts';

export function betweenOf(
  rays: Pick<ReturnType<typeof createRays>, 'any'>,
  { first, places }: { readonly first: Uint32Array; readonly places: Float32Array },
  skin: number,
): (i: number, j: number) => boolean {
  return (i, j) => {
    const a = first[i]! * PLACE;
    const b = first[j]! * PLACE;
    const far = Math.hypot(
      places[b]! - places[a]!,
      places[b + 1]! - places[a + 1]!,
      places[b + 2]! - places[a + 2]!,
    );
    if (far === 0) return false;
    const over = Math.max(skin * 2, far * 0.3);
    const [ox, oy, oz] = [0, 1, 2].map((c) => places[a + c]! + places[a + 6 + c]! * over) as [
      number,
      number,
      number,
    ];
    const [dx, dy, dz] = [0, 1, 2].map((c) => places[b + c]! + places[b + 6 + c]! * over) as [
      number,
      number,
      number,
    ];
    const long = Math.hypot(dx - ox, dy - oy, dz - oz);
    return (
      long > 0 && rays.any(ox, oy, oz, (dx - ox) / long, (dy - oy) / long, (dz - oz) / long, long)
    );
  };
}
