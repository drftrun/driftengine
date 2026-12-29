/**
 * Lamps and signs of one mesh that each shine by themselves: one is out, one flickers, and the rest glow on.
 *
 * A snippet, typechecked with the examples and quoted by the manual's materials chapter.
 */
import { hashToUnit } from '@driftengine/core';
import type {
  MeshHandle,
  RendererApi,
  SurfaceMaterial,
  SurfaceTextureHandle,
} from '@driftengine/core';

// #region signs
/** One sign of a street: where it hangs, and what becomes of its light. */
interface Sign {
  readonly model: Float32Array;
  readonly light: 'on' | 'out' | 'failing';
}

/** Every sign is the same mesh and the same picture. Only how strongly it shines is its own. */
export function drawSigns(
  renderer: RendererApi,
  sign: MeshHandle,
  picture: SurfaceTextureHandle,
  signs: readonly Sign[],
  tick: number,
): void {
  const glass: SurfaceMaterial<SurfaceTextureHandle> = { emissive: picture };
  for (const { model, light } of signs) {
    /* A failing tube is off for a few ticks now and then, from the tick, so a replay sees the same. */
    const failing = hashToUnit(Math.floor(tick / 4)) < 0.3 ? 0.1 : 1;
    glass.emissiveGain = light === 'on' ? 1 : light === 'out' ? 0 : failing;
    renderer.setMaterial(glass);
    renderer.drawMesh(sign, model);
  }
  renderer.setMaterial(null);
}
// #endregion
