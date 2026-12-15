/**
 * A surface made by code (`customModel`), on either backend, beside one that is not.
 *
 *     /surfaceCode.html            rust that spreads over a ball, a box with holes, and a band that glows
 *     /surfaceCode.html?plain=1    the same shapes without it, the control
 *
 * **What it shows is that the engine lights it**: the sun shades each shape and each casts its shadow on the floor, the
 * box's holes still cast the shadow of the whole box, as the engine says they do, the rust is dull and the steel under it is not, and the band gives off
 * light of its own. Both texts are written here by hand, which is what the engine asks of a caller with no translator.
 *
 * Deterministic: a fixed camera and no clock. Nothing under `src/` may import this.
 */
import {
  Camera,
  MeshBuilder,
  computeLightMatrix,
  createEnvironment,
  createRenderer,
  customModel,
  srgbColor,
  surfaceCode,
} from '../../packages/core/src/index';
import type { SurfaceMaterial, SurfaceTextureHandle } from '../../packages/core/src/index';
import { DEV_RENDERER, askedQuality } from './askedQuality';

const RUST = surfaceCode({
  glsl: /* glsl */ `
float rustHash(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
float rustNoise(vec3 p) {
  vec3 i = floor(p);
  vec3 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float near = mix(mix(rustHash(i), rustHash(i + vec3(1, 0, 0)), f.x), mix(rustHash(i + vec3(0, 1, 0)), rustHash(i + vec3(1, 1, 0)), f.x), f.y);
  float far = mix(mix(rustHash(i + vec3(0, 0, 1)), rustHash(i + vec3(1, 0, 1)), f.x), mix(rustHash(i + vec3(0, 1, 1)), rustHash(i + vec3(1, 1, 1)), f.x), f.y);
  return mix(near, far, f.z);
}
void surfaceCode(
  inout vec3 albedo, inout float roughness, inout float metal, inout vec3 normal, inout float alpha,
  inout vec3 glow, vec3 position, vec2 uv, vec3 toEye, vec4 values, vec4 more
) {
  float rust = smoothstep(values.x - 0.1, values.x + 0.1, rustNoise(position * 6.0));
  albedo = mix(vec3(0.75), vec3(0.35, 0.11, 0.03), rust);
  roughness = mix(0.2, 0.95, rust);
  metal = 1.0 - rust;
  if (values.z > 0.5 && rustNoise(position * 4.0 + 9.0) > 0.62) discard;
  glow = vec3(0.1, 1.6, 1.1) * values.y * smoothstep(0.03, 0.0, abs(position.y - 0.9));
}`,
  wgsl: /* wgsl */ `
fn rustHash(p: vec3<f32>) -> f32 { return fract(sin(dot(p, vec3<f32>(12.9898, 78.233, 37.719))) * 43758.5453); }
fn rustNoise(p: vec3<f32>) -> f32 {
  let i = floor(p);
  var f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  let near = mix(mix(rustHash(i), rustHash(i + vec3<f32>(1.0, 0.0, 0.0)), f.x), mix(rustHash(i + vec3<f32>(0.0, 1.0, 0.0)), rustHash(i + vec3<f32>(1.0, 1.0, 0.0)), f.x), f.y);
  let far = mix(mix(rustHash(i + vec3<f32>(0.0, 0.0, 1.0)), rustHash(i + vec3<f32>(1.0, 0.0, 1.0)), f.x), mix(rustHash(i + vec3<f32>(0.0, 1.0, 1.0)), rustHash(i + vec3<f32>(1.0, 1.0, 1.0)), f.x), f.y);
  return mix(near, far, f.z);
}
fn surfaceCode(
  albedo: ptr<function, vec3<f32>>, roughness: ptr<function, f32>, metal: ptr<function, f32>,
  normal: ptr<function, vec3<f32>>, alpha: ptr<function, f32>, glow: ptr<function, vec3<f32>>,
  position: vec3<f32>, uv: vec2<f32>, toEye: vec3<f32>, values: vec4<f32>, more: vec4<f32>
) {
  let rust = smoothstep(values.x - 0.1, values.x + 0.1, rustNoise(position * 6.0));
  *albedo = mix(vec3<f32>(0.75), vec3<f32>(0.35, 0.11, 0.03), rust);
  *roughness = mix(0.2, 0.95, rust);
  *metal = 1.0 - rust;
  if (values.z > 0.5 && rustNoise(position * 4.0 + 9.0) > 0.62) { discard; }
  *glow = vec3<f32>(0.1, 1.6, 1.1) * values.y * smoothstep(0.03, 0.0, abs(position.y - 0.9));
}`,
});

const PLAIN = new URLSearchParams(location.search).get('plain') === '1';

async function main(): Promise<void> {
  const canvas = document.querySelector<HTMLCanvasElement>('#canvas');
  if (canvas === null) throw new Error('no canvas');
  const { renderer, backend } = await createRenderer(canvas, askedQuality(), DEV_RENDERER);
  renderer.resize();
  const steel = srgbColor(0.7, 0.72, 0.75);
  const shape = (build: (into: MeshBuilder) => void): MeshBuilder => {
    const made = new MeshBuilder();
    build(made);
    return made;
  };
  const ball = renderer.createMesh(shape((m) => m.addSphere([-0.9, 0.7, 0], 0.7, steel)).build());
  const box = renderer.createMesh(
    shape((m) => m.addBox([0.9, 0.7, 0], [0.55, 0.7, 0.55], steel)).build(),
  );
  const floor = renderer.createMesh(
    shape((m) => m.addBox([0, -0.1, 0], [6, 0.1, 6], srgbColor(0.45, 0.45, 0.48))).build(),
  );
  const camera = new Camera();
  camera.fovYDeg = 38;
  camera.position[0] = 0.6;
  camera.position[1] = 2.1;
  camera.position[2] = 5.2;
  camera.lookAt(0, 0.6, 0);
  const env = createEnvironment({
    directionalDir: [-0.55, 0.75, 0.45],
    directionalColor: [2.1, 1.95, 1.7],
    ambient: [0.22, 0.26, 0.34],
    ambientGround: [0.12, 0.1, 0.09],
    fogDensity: 0,
  });
  const at = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
  const wearing = (values: readonly number[]): SurfaceMaterial<SurfaceTextureHandle> | null =>
    PLAIN ? null : { model: customModel(RUST, values) };
  const worn = [wearing([0.5, 1]), wearing([0.4, 0, 1])] as const;
  const light = new Float32Array(16);
  env.shadowDepthSpan = computeLightMatrix(
    env.directionalDir,
    0,
    0.5,
    0,
    4,
    renderer.shadowMapSize,
    light,
  );
  env.lightViewProj = light;
  let shadowed = false;
  const frame = (): void => {
    requestAnimationFrame(frame);
    camera.updateMatrices(canvas.clientWidth / canvas.clientHeight);
    if (!shadowed) {
      shadowed = true;
      renderer.beginShadowPass(light, 'static');
      renderer.drawShadowCasters((sink) => {
        for (const mesh of [ball, box, floor]) sink.mesh(mesh, at);
      });
      renderer.endShadowPass();
    }
    renderer.beginFrame(srgbColor(0.2, 0.25, 0.32));
    renderer.bindMeshPass(camera, env);
    renderer.setMaterial(null);
    renderer.drawMesh(floor, at);
    renderer.setMaterial(worn[0]);
    renderer.drawMesh(ball, at);
    renderer.setMaterial(worn[1]);
    renderer.drawMesh(box, at);
    renderer.setMaterial(null);
    renderer.endFrame();
  };
  frame();
  const stats = document.querySelector('#stats');
  if (stats !== null) stats.textContent = `${backend}${PLAIN ? ', plain' : ''}`;
}

void main();
