/**
 * Ground that is looked into: a picture of heights, how deep it goes, and water lying in the low
 * parts after rain.
 *
 * A snippet, typechecked with the examples and quoted by the manual's chapter on materials.
 * `demo/dev/heights.html` draws ones like it on both backends.
 */
import type { RendererApi, SurfaceMaterial, SurfaceTextureHandle } from '@driftengine/core';

// #region relief
/** A gravel yard, its stones four centimetres deep. The heights are linear: they are no colour. */
export function gravel(
  albedo: SurfaceTextureHandle,
  heights: SurfaceTextureHandle,
  flooded: number,
): SurfaceMaterial<SurfaceTextureHandle> {
  return {
    albedo,
    roughnessScale: 0.9,
    relief: {
      heights,
      depth: 0.04,
      shadow: 'sun',
      /* 0 is the deepest place there is and 1 the top of the highest stone. */
      water: flooded > 0 ? { level: flooded, clarity: 0.06 } : null,
    },
  };
}

/** As the yard dries its water goes down. Only numbers change, so nothing is compiled again. */
export function drawYard(
  renderer: RendererApi,
  yard: SurfaceMaterial<SurfaceTextureHandle>,
  drawGround: () => void,
): void {
  renderer.setMaterial(yard);
  drawGround();
  renderer.setMaterial(null);
}
// #endregion
