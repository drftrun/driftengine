/**
 * An opaque surface a little in front of screen-space skin hides the skin, at every gap and in either
 * order, on either backend.
 *
 *     /skinCover.html?skinscatter=screen              the covers drawn after the skin
 *     /skinCover.html?skinscatter=screen&order=before   and before it
 *     /skinCover.html?skinscatter=screen&skin=0       the covers alone, which is the control
 *     ...&cutout=1&rig=1                              the covers alpha tested, and both skinned
 *
 * **What it shows.** A lit plate of skin fills the middle of the frame, and four grey squares stand
 * in front of it: 2 mm, 1 cm, 10 cm and half a metre nearer. A square is opaque, so its pixels are
 * the same whether the plate behind it was drawn or not — which is what `scripts/skin-cover-check.mjs`
 * asks, against the page with no plate. Cloth on a body and hair on a scalp are the first two gaps.
 *
 * `rig=1` gives the plate and the squares one joint and draws both by one palette, as a body and its
 * clothes are: the skin's halves are then the skinned program's, and have to land on the depth the
 * frame's half wrote.
 *
 * Deterministic: a fixed camera, no clock.
 */
import { mat4 } from 'gl-matrix';

import {
  Camera,
  createEnvironment,
  createRenderer,
  skinModel,
} from '../../packages/core/src/index';
import type { MeshData, RendererApi, Vec3 } from '../../packages/core/src/index';
import { DEV_RENDERER, askedQuality } from './askedQuality';

const ASKED = new URLSearchParams(location.search);
const BACKGROUND: Vec3 = [0, 0, 0];
/** How far in front of the skin each square stands, in metres: left to right. */
export const GAPS = [0.002, 0.01, 0.1, 0.5];
const NEAR = 1.5;
const RIG = ASKED.get('rig') === '1';

/** A square facing the eye, `half` across from its middle, rigged to one joint where asked. */
function square(cx: number, cy: number, z: number, half: [number, number], grey: number): MeshData {
  const [w, h] = half;
  const positions = new Float32Array([
    ...[cx - w, cy - h, z, cx + w, cy - h, z],
    ...[cx + w, cy + h, z, cx - w, cy + h, z],
  ]);
  const data: MeshData = {
    positions,
    normals: new Float32Array([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1]),
    colors: new Float32Array(12).fill(grey),
    emissive: new Float32Array(4),
    indices: new Uint32Array([0, 1, 2, 0, 2, 3]),
    uvs: new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]),
  };
  if (!RIG) return data;
  const weights = new Float32Array(16);
  for (let v = 0; v < 4; v++) weights[v * 4] = 1;
  return { ...data, joints: new Float32Array(16), weights };
}

async function main(): Promise<void> {
  const canvas = document.getElementById('canvas') as HTMLCanvasElement;
  const stats = document.getElementById('stats') as HTMLElement;
  const created = await createRenderer(canvas, askedQuality(), DEV_RENDERER);
  const renderer: RendererApi = created.renderer;

  const env = createEnvironment({
    directionalDir: [0.3, 0.2, 1],
    directionalColor: [0.4, 0.4, 0.4],
    ambient: [0.04, 0.04, 0.04],
    ambientGround: [0.04, 0.04, 0.04],
    fogDensity: 0,
  });
  const camera = new Camera();
  camera.fovYDeg = 50;
  camera.near = 0.05;
  camera.far = 20;
  camera.lookAt(0, 0, -1);
  renderer.resize();
  camera.updateMatrices(canvas.height > 0 ? canvas.width / canvas.height : 1);

  const plate = renderer.createMesh(square(0, 0, -NEAR, [1, 0.5], 0.8));
  /* Placed and sized by their own distance, so all four are the same squares of the picture. */
  const covers = GAPS.map((gap, i) => {
    const z = NEAR - gap;
    return renderer.createMesh(square((i - 1.5) * 0.32 * z, 0, -z, [0.1 * z, 0.1 * z], 0.25));
  });
  const identity = mat4.create() as Float32Array;
  /* A quarter turn about the view axis and back is the identity; this moves the rig for real. */
  const palette = mat4.create() as Float32Array;
  mat4.rotateZ(palette, palette, 0.05);

  const skin = {
    model: skinModel({ scatterColor: [0.9, 0.3, 0.2], radius: 0.012, transmission: 0 }),
  };
  const cloth = ASKED.get('cutout') === '1' ? { cutout: 0.5 } : null;
  const before = ASKED.get('order') === 'before';
  const withSkin = ASKED.get('skin') !== '0';

  const drawCovers = (): void => {
    renderer.setMaterial(cloth);
    for (const cover of covers) renderer.drawMesh(cover, identity);
    renderer.setMaterial(null);
  };
  let frames = 0;
  const frame = (): void => {
    renderer.beginFrame(BACKGROUND);
    renderer.bindMeshPass(camera, env);
    if (RIG) renderer.setSkinPalette(palette);
    if (before) drawCovers();
    if (withSkin) {
      renderer.setMaterial(skin);
      renderer.drawMesh(plate, identity);
      renderer.setMaterial(null);
    }
    if (!before) drawCovers();
    if (RIG) renderer.setSkinPalette(null);
    renderer.endFrame();
    frames += 1;
    if (frames === 30) (globalThis as { __skinCover?: string }).__skinCover = created.backend;
    requestAnimationFrame(frame);
  };
  frame();
  stats.textContent = `${created.backend} · skin under cover · ${location.search}`;
}

void main();
