/**
 * A surface written by the caller and lit by the engine: rust that creeps over steel.
 *
 * A snippet, typechecked with the examples and quoted by the manual's chapter on materials. `demo/dev/surfaceCode.html`
 * draws one like it on both backends.
 */
import { customModel, surfaceCode } from '@driftengine/core';
import type { RendererApi } from '@driftengine/core';

// #region rust
const RUST = surfaceCode({
  glsl: `
void surfaceCode(
  inout vec3 albedo, inout float roughness, inout float metal, inout vec3 normal, inout float alpha,
  inout vec3 glow, vec3 position, vec2 uv, vec3 toEye, vec4 values, vec4 more
) {
  float bands = 0.5 + 0.5 * sin(position.x * 9.0) * sin(position.y * 7.0) * sin(position.z * 8.0);
  float rust = smoothstep(1.0 - values.x, 1.1 - values.x, bands);
  albedo = mix(albedo, vec3(0.35, 0.11, 0.03), rust);
  roughness = mix(roughness, 0.95, rust);
  metal *= 1.0 - rust;
}`,
  wgsl: `
fn surfaceCode(
  albedo: ptr<function, vec3f>, roughness: ptr<function, f32>, metal: ptr<function, f32>,
  normal: ptr<function, vec3f>, alpha: ptr<function, f32>, glow: ptr<function, vec3f>,
  position: vec3f, uv: vec2f, toEye: vec3f, values: vec4f, more: vec4f
) {
  let bands = 0.5 + 0.5 * sin(position.x * 9.0) * sin(position.y * 7.0) * sin(position.z * 8.0);
  let rust = smoothstep(1.0 - values.x, 1.1 - values.x, bands);
  *albedo = mix(*albedo, vec3f(0.35, 0.11, 0.03), rust);
  *roughness = mix(*roughness, 0.95, rust);
  *metal *= 1.0 - rust;
}`,
});

export function rusting(renderer: RendererApi): (howFar: number) => void {
  const model = customModel(RUST, [0.2]);
  const steel = { roughnessScale: 0.3, metallicScale: 1, model };
  return (howFar) => {
    model.values[0] = howFar;
    renderer.setMaterial(steel);
  };
}
// #endregion
