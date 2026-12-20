/**
 * A surface written by the caller and lit by the engine: rust that creeps over steel.
 *
 * A snippet, typechecked with the examples and quoted by the manual's chapter on materials. `demo/dev/surfaceCode.html`
 * draws ones like it on both backends.
 */
import { customModel, surfaceFromGlsl } from '@driftengine/core';
import type { RendererApi, SurfaceMaterial, SurfaceTextureHandle } from '@driftengine/core';

// #region rust
const RUST = surfaceFromGlsl(`
void surfaceCode(
  inout vec3 albedo, inout float roughness, inout float metal, inout vec3 normal, inout float alpha,
  inout vec3 glow, vec3 position, vec2 uv, vec3 toEye, vec4 values, vec4 more
) {
  float bands = 0.5 + 0.5 * sin(position.x * 9.0) * sin(position.y * 7.0) * sin(position.z * 8.0);
  float rust = smoothstep(1.0 - values.x, 1.1 - values.x, bands);
  albedo = mix(albedo, vec3(0.35, 0.11, 0.03), rust);
  roughness = mix(roughness, 0.95, rust);
  metal *= 1.0 - rust;
}`);

export function rusting(renderer: RendererApi): (howFar: number) => void {
  const model = customModel(RUST, [0.2]);
  const steel = { roughnessScale: 0.3, metallicScale: 1, model };
  return (howFar) => {
    model.values[0] = howFar;
    renderer.setMaterial(steel);
  };
}
// #endregion

// #region pictures
const MOSS = surfaceFromGlsl(`
void surfaceCode(
  inout vec3 albedo, inout float roughness, inout float metal, inout vec3 normal, inout float alpha,
  inout vec3 glow, vec3 position, vec2 uv, vec3 toEye, vec4 values, vec4 more
) {
  vec4 stone = customPictureOf(0, uv, 0.0);
  vec4 moss = customPictureOf(1, uv * 3.0, 0.0);
  float where = customPictureOf(2, uv, 0.0).r;
  float grown = smoothstep(1.0 - values.x, 1.2 - values.x, where + 0.3 * normal.y);
  albedo = mix(stone.rgb, moss.rgb, grown);
  roughness = mix(stone.a, 0.95, grown);
}`);

/** Stone with its roughness in its alpha, moss laid three times finer, and a picture of where it grows. */
export function mossy(
  stone: SurfaceTextureHandle,
  moss: SurfaceTextureHandle,
  where: SurfaceTextureHandle,
): SurfaceMaterial<SurfaceTextureHandle> {
  return { model: customModel(MOSS, [0.5]), pictures: [stone, moss, where] };
}
// #endregion
