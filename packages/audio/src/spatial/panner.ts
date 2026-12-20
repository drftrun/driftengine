/**
 * Where a panner thinks it is, through whichever surface the browser has.
 *
 * For a placed source and for the speakers of a soundfield. Stepped once a frame and not ramped, because the interpolation
 * that matters is the panner's own, between render blocks. The deprecated setter cannot be scheduled, so on a browser with
 * only that a mix rendered offline has everything where it was last.
 */
import type { MixConsole } from '../mix/console.ts';

export function writePanner(
  mix: MixConsole,
  panner: PannerNode,
  x: number,
  y: number,
  z: number,
): void {
  const modern = panner as unknown as Record<string, AudioParam | undefined>;
  if (modern.positionX !== undefined) {
    mix.put(modern.positionX, x);
    if (modern.positionY !== undefined) mix.put(modern.positionY, y);
    if (modern.positionZ !== undefined) mix.put(modern.positionZ, z);
    return;
  }
  (panner as unknown as { setPosition?: (x: number, y: number, z: number) => void }).setPosition?.(
    x,
    y,
    z,
  );
}
