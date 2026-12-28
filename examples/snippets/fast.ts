/**
 * Making a game fast: measure where a frame goes, then give up what costs the most and shows the least.
 *
 * A snippet, typechecked with the examples and quoted by the manual's chapter on it.
 */
import { DensityGovernor, createRenderer } from '@driftengine/core';
import type { RendererApi, SurfaceMaterial } from '@driftengine/core';

// #region measure
/**
 * The GPU's time for each pass by its name, on WebGPU; the three slots on WebGL2. Asked for when the renderer is made,
 * because WebGPU can only be asked then. A sample arrives a few frames late and not every frame.
 */
export async function timedPasses(canvas: HTMLCanvasElement) {
  const { renderer } = await createRenderer(canvas, { gpuTiming: true });
  return (): Readonly<Record<string, number>> | null => {
    const sample = renderer.gpuTimer.poll();
    if (sample === null) return null;
    return (
      sample.passes ?? { shadows: sample.shadows, reflection: sample.reflection, rest: sample.rest }
    );
  };
}
// #endregion

// #region density
/** Fewer pixels first: a share of the profile's density, moved in small steps by the frame's time. */
export function holdTheFrame(renderer: RendererApi): (dtSec: number, hidden: boolean) => void {
  const density = new DensityGovernor({
    ceiling: renderer.resolutionScale,
    apply: (share) => renderer.applyResolutionScale(share),
  });
  return (dtSec, hidden) => {
    /* The card's own time where it is measured (`gpuTiming: true`): late for another reason, the picture stays sharp. */
    const sample = renderer.gpuTimer.poll();
    const gpuMs = sample === null ? null : sample.shadows + sample.reflection + sample.rest;
    density.observe(dtSec, hidden, gpuMs);
  };
}
// #endregion

// #region lamps
/** What covers much of a small screen and is lit by many lamps takes the first four; the floor keeps them all. */
export const CLOSE_UP: SurfaceMaterial = { lampLimit: 4 };
// #endregion
