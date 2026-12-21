/**
 * A surface made by code with several pictures of its own (`SurfaceMaterial.pictures`).
 *
 *     /pictures.html             four panels, each showing one of four pictures by its number: a letter
 *                                A on red, B on green, C on blue, D on yellow, of four sizes; under them
 *                                a fifth panel that mixes the second and the third by the fourth's alpha,
 *                                and a sixth that counts through the layers of an array
 *     /pictures.html?one=1       the same code with one picture and no list: A, then white three times,
 *                                which is what a number nobody filled reads as
 *     /pictures.html?maps=1      the panels made of a material that names a normal, an ORM and an
 *                                emissive map as well: the pictures stand in their places
 *     /pictures.html?read=grad   every numbered read along the screen's own gradients (customPictureGrad):
 *                                the same picture to the pixel as the plain reads
 *     /pictures.html?read=lod&level=3   every numbered read at a level of its chain (customPictureLod)
 *
 * **What it proves.** Every number shows its own picture and no other on both backends, whatever
 * its size; a material's own maps in the same places neither show through nor light the surface;
 * and one picture is read as it was before there could be more. Held at frame 30. Nothing under
 * `src/` may import this.
 */
import {
  Camera,
  createEnvironment,
  createRenderer,
  customModel,
  surfaceCode,
} from '../../packages/core/src/index';
import type {
  MeshData,
  RendererApi,
  SurfaceMaterial,
  SurfaceTextureHandle,
  Vec3,
} from '../../packages/core/src/index';
import { DEV_RENDERER, askedQuality } from './askedQuality';

const ASKED = new URLSearchParams(location.search);
const CLEAR: Vec3 = [0.04, 0.05, 0.06];
const FRAMES = 30;

/** How the numbered pictures are read: as the surface works it out, along given gradients, or at a level. */
const READ = ASKED.get('read') ?? 'plain';
const LEVEL = Number(ASKED.get('level') ?? 0).toFixed(1);
const reads = (text: string, wgsl: boolean): string => {
  if (READ === 'grad') {
    const [across, down] = wgsl ? ['dpdx(uv)', 'dpdy(uv)'] : ['dFdx(uv)', 'dFdy(uv)'];
    return text.replace(
      /customPictureOf\((\d), uv, 0\.0\)/g,
      `customPictureGrad($1, uv, 0.0, ${across}, ${down})`,
    );
  }
  if (READ === 'lod')
    return text.replace(
      /customPictureOf\((\d), uv, 0\.0\)/g,
      `customPictureLod($1, uv, 0.0, ${LEVEL})`,
    );
  return text;
};

/* `values.x` says what to show: 0 to 3 a picture by number, 4 the mix, 5 the layers of the first. */
const CODE = surfaceCode({
  glsl: reads(
    /* glsl */ `
void surfaceCode(
  inout vec3 albedo, inout float roughness, inout float metal, inout vec3 normal, inout float alpha,
  inout vec3 glow, vec3 position, vec2 uv, vec3 toEye, vec4 values, vec4 more
) {
  vec4 a = customPicture(uv);
  vec4 b = customPictureOf(1, uv, 0.0);
  vec4 c = customPictureOf(2, uv, 0.0);
  vec4 d = customPictureOf(3, uv, 0.0);
  vec4 layered = customPictureOf(0, vec2(uv.x * 3.0, uv.y), floor(uv.x * 3.0));
  vec3 shown = a.rgb;
  if (values.x > 0.5) shown = b.rgb;
  if (values.x > 1.5) shown = c.rgb;
  if (values.x > 2.5) shown = d.rgb;
  if (values.x > 3.5) shown = mix(b.rgb, c.rgb, d.a);
  if (values.x > 4.5) shown = layered.rgb;
  albedo = vec3(0.0);
  roughness = 1.0;
  metal = 0.0;
  glow = shown;
}`,
    false,
  ),
  wgsl: reads(
    /* wgsl */ `
fn surfaceCode(
  albedo: ptr<function, vec3<f32>>, roughness: ptr<function, f32>, metal: ptr<function, f32>,
  normal: ptr<function, vec3<f32>>, alpha: ptr<function, f32>, glow: ptr<function, vec3<f32>>,
  position: vec3<f32>, uv: vec2<f32>, toEye: vec3<f32>, values: vec4<f32>, more: vec4<f32>
) {
  let a = customPicture(uv);
  let b = customPictureOf(1, uv, 0.0);
  let c = customPictureOf(2, uv, 0.0);
  let d = customPictureOf(3, uv, 0.0);
  let layered = customPictureOf(0, vec2<f32>(uv.x * 3.0, uv.y), floor(uv.x * 3.0));
  var shown = a.rgb;
  if (values.x > 0.5) { shown = b.rgb; }
  if (values.x > 1.5) { shown = c.rgb; }
  if (values.x > 2.5) { shown = d.rgb; }
  if (values.x > 3.5) { shown = mix(b.rgb, c.rgb, d.a); }
  if (values.x > 4.5) { shown = layered.rgb; }
  (*albedo) = vec3<f32>(0.0);
  (*roughness) = 1.0;
  (*metal) = 0.0;
  (*glow) = shown;
}`,
    true,
  ),
});

function letter(text: string, back: string, size: number, fade = false): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const g = canvas.getContext('2d');
  if (g === null) throw new Error('pictures: no 2D context');
  if (fade) {
    /* Alpha from clear to solid across, for the mix. */
    const ramp = g.createLinearGradient(0, 0, size, 0);
    ramp.addColorStop(0, `${back}01`);
    ramp.addColorStop(1, `${back}ff`);
    g.fillStyle = ramp;
  } else g.fillStyle = back;
  g.fillRect(0, 0, size, size);
  g.fillStyle = '#ffffff';
  g.font = `bold ${size * 0.7}px sans-serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(text, size / 2, size * 0.54);
  return canvas;
}

async function main(): Promise<void> {
  const canvas = document.getElementById('canvas') as HTMLCanvasElement;
  const stats = document.getElementById('stats') as HTMLElement;
  const created = await createRenderer(canvas, askedQuality(), DEV_RENDERER);
  await created.renderer.ready();
  const renderer: RendererApi = created.renderer;
  const srgb = { colorSpace: 'srgb' } as const;
  /* An array, whose first layer is the A every other panel shows. */
  const a = renderer.createSurfaceTextureArray(
    [letter('A', '#c03030', 256), letter('2', '#804080', 256), letter('3', '#308080', 256)],
    srgb,
  );
  const b = renderer.createSurfaceTexture(letter('B', '#2f9a3c', 128), srgb);
  const c = renderer.createSurfaceTexture(letter('C', '#2c50c0', 512), srgb);
  const d = renderer.createSurfaceTexture(letter('D', '#b8a020', 64, true), srgb);
  const wrong = renderer.createSurfaceTexture(letter('X', '#ff00ff', 64), { colorSpace: 'linear' });

  const quad = (x: number, y: number): MeshData => ({
    positions: new Float32Array([x, y, 0, x + 1, y, 0, x + 1, y + 1, 0, x, y + 1, 0]),
    normals: new Float32Array([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1]),
    colors: new Float32Array(12).fill(1),
    emissive: new Float32Array(4).fill(1),
    uvs: new Float32Array([0, 1, 1, 1, 1, 0, 0, 0]),
    indices: new Uint32Array([0, 1, 2, 0, 2, 3]),
  });
  const own: SurfaceMaterial<SurfaceTextureHandle> =
    ASKED.get('one') === '1' ? { modelMap: a } : { pictures: [a, b, c, d] };
  const beside: SurfaceMaterial<SurfaceTextureHandle> =
    ASKED.get('maps') === '1' ? { normal: wrong, orm: wrong, emissive: wrong } : {};
  const panels = [0, 1, 2, 3, 4, 5].map((which) => ({
    mesh: renderer.createMesh(
      quad(-2.2 + (which < 4 ? which : 0.9 + (which - 4) * 1.2) * 1.1, which < 4 ? 0.06 : -1.06),
    ),
    material: { ...beside, ...own, model: customModel(CODE, [which]) },
  }));
  await renderer.ready();

  const env = createEnvironment();
  env.directionalColor = [2, 2, 2];
  env.ambient = [1, 1, 1];
  env.fogDensity = 0;
  env.shadowStrength = 0;
  const camera = new Camera();
  camera.fovYDeg = 40;
  camera.position[2] = 3.4;
  const identity = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);

  let frame = 0;
  const draw = (): void => {
    renderer.resize();
    camera.updateMatrices(canvas.height > 0 ? canvas.width / canvas.height : 1);
    renderer.beginFrame(CLEAR);
    renderer.bindMeshPass(camera, env);
    renderer.setSurfaceGrain(0);
    for (const panel of panels) {
      renderer.setMaterial(panel.material);
      renderer.drawMesh(panel.mesh, identity);
    }
    renderer.setMaterial(null);
    renderer.endFrame();
    frame += 1;
    stats.textContent = `${created.backend} · ${location.search}`;
    if (frame >= FRAMES) (globalThis as unknown as { __drawn?: boolean }).__drawn = true;
    requestAnimationFrame(draw);
  };
  requestAnimationFrame(draw);
}

main().catch((error: unknown) => {
  const box = document.getElementById('error');
  if (box !== null)
    box.textContent = error instanceof Error ? (error.stack ?? error.message) : String(error);
});
