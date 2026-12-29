/**
 * A surface made by code (`customModel`), on either backend, beside one that is not.
 *
 *     /surfaceCode.html            rust that spreads over a ball, a box with holes, and a band that glows
 *     /surfaceCode.html?plain=1    the same shapes without it, the control
 *     /surfaceCode.html?text=one   the same rust from its GLSL alone (`surfaceFromGlsl`)
 *     /surfaceCode.html?text=words a surface with everything in it that the two languages say differently
 *     /surfaceCode.html?text=names one that calls its functions what the lit stage calls its own, and moves with the renderer's time (`&seconds=`)
 *
 * **What it shows is that the engine lights it**: the sun shades each shape and each casts its shadow on the floor, the
 * box's holes still cast the shadow of the whole box, as the engine says they do, the rust is dull and the steel under it is not, and the band gives off
 * light of its own. Both its texts are written here by hand, so `?text=one` has something to be held against: on WebGPU the
 * two have to be the same picture to the pixel. `scripts/surface-glsl-check.mjs` looks at all of it.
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
  surfaceFromGlsl,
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

/**
 * Scales in two colours over a plate that is green where the picture goes up and red where it would go down, which is what
 * `dFdy` says of itself on each backend before anybody evens it out. The words are the ones that differ: a `mod` and a step
 * over a vector, a choice, a turn, a loop, letters written to together, what a function is given written to, and two
 * functions of one name, one of which writes what it is handed.
 */
const WORDS = surfaceFromGlsl(/* glsl */ `
const vec3 SCALE = vec3(0.16, 0.45, 0.55);
float platesAt(vec2 p) { return fract(sin(dot(p, vec2(41.7, 289.3))) * 43.7585); }
float platesAt(vec3 p) { return platesAt(p.xy + p.z); }
void platesLean(inout vec3 n, vec2 by) {
  by *= 0.35;
  n.xz += by;
  n = normalize(n);
}
vec2 platesTurned(vec2 p, float angle) {
  float c = cos(angle), s = sin(angle);
  return mat2(c, s, -s, c) * p;
}
void surfaceCode(
  inout vec3 albedo, inout float roughness, inout float metal, inout vec3 normal, inout float alpha,
  inout vec3 glow, vec3 position, vec2 uv, vec3 toEye, vec4 values, vec4 more
) {
  vec2 p = platesTurned(position.xy + position.zy * 0.5, 0.4) * values.x;
  p.x += mod(floor(p.y), 2.0) * 0.5;
  vec2 cell = floor(p);
  vec2 inside = mod(p, 1.0) - 0.5;
  float edge = 0.0;
  for (int i = 0; i < 4; i++) {
    float at = float(i) * 0.12;
    if (length(inside) > 0.5 - at) edge += 0.25;
  }
  float own = platesAt(vec3(cell, 2.0));
  vec3 scale = own > 0.6 ? SCALE.zyx : max(SCALE - 0.1 * own, 0.0);
  float up = step(0.0, dFdy(position.y));
  vec3 plate = mix(vec3(0.7, 0.05, 0.05), vec3(0.05, 0.6, 0.1), up);
  albedo = mix(scale, plate, step(0.6, edge));
  albedo.rb *= clamp(1.2 - edge, 0.4, 1.0);
  platesLean(normal, inside * (1.0 - edge));
  roughness = edge == 0.0 || own < 0.2 ? 0.25 : 0.7;
  metal = 0.0;
  glow = vec3(0.0, 0.15, 0.2) * (atan(inside.y, inside.x) > 2.6 ? 1.0 : 0.0);
}`);

/** A band that has risen by a tenth of a metre a second. Its functions and its constant are named as the lit stage's are, and mean other things. */
const NAMES = surfaceFromGlsl(/* glsl */ `
const float MIN_LOBE_ALPHA = 0.1;
float specularLobe(float a, float b) { return a * MIN_LOBE_ALPHA + b; }
float lobeShare(float a, float b) { return smoothstep(b + 0.12, b, abs(a)); }
vec3 highlightTint(vec3 a, float b, float c) { return mix(a, vec3(0.9, 0.3, 0.05), b * c); }
void surfaceCode(
  inout vec3 albedo, inout float roughness, inout float metal, inout vec3 normal, inout float alpha,
  inout vec3 glow, vec3 position, vec2 uv, vec3 toEye, vec4 values, vec4 more
) {
  float height = specularLobe(more.z, values.x);
  albedo = highlightTint(vec3(0.2, 0.3, 0.4), lobeShare(position.y - height, 0.02), 1.0);
  roughness = 0.6;
}`);

const ASKED = new URLSearchParams(location.search);
const PLAIN = ASKED.get('plain') === '1';
const TEXT = ASKED.get('text');
const WORN =
  TEXT === 'words'
    ? WORDS
    : TEXT === 'names'
      ? NAMES
      : TEXT === 'one'
        ? surfaceFromGlsl(RUST.glsl)
        : RUST;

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
    PLAIN ? null : { model: customModel(WORN, values) };
  const worn =
    TEXT === 'words'
      ? ([wearing([7]), wearing([5])] as const)
      : ([wearing([0.5, 1]), wearing([0.4, 0, 1])] as const);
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
    renderer.setAnimationTime(Number(ASKED.get('seconds') ?? 0));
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
  if (stats !== null)
    stats.textContent = `${backend}${PLAIN ? ', plain' : ''}${TEXT === null ? '' : `, ${TEXT}`}`;
}

void main();
