/**
 * A limb of two joints, bent and twisted at the middle: what each way of blending joints does to the skin there.
 *
 *     /skinBlend.html                    linear blending: the bend loses volume at its inside, the twist pinches
 *     /skinBlend.html?blend=dual         dual quaternions: the same bend and twist, the limb as thick as it was
 *     ...&bend=100&twist=150             the angles, in degrees
 *
 * Held at frame 10. Nothing under `src/` may import this.
 */
import { mat4 } from 'gl-matrix';
import { Camera, createEnvironment, createRenderer } from '../../packages/core/src/index';
import type { MeshData, RendererApi, SkinBlend, Vec3 } from '../../packages/core/src/index';
import { DEV_RENDERER, askedQuality } from './askedQuality';

const ASKED = new URLSearchParams(location.search);
const BLEND: SkinBlend = ASKED.get('blend') === 'dual' ? 'dualQuaternion' : 'linear';
const BEND = (Number(ASKED.get('bend') ?? 100) * Math.PI) / 180;
const TWIST = (Number(ASKED.get('twist') ?? 150) * Math.PI) / 180;
const CLEAR: Vec3 = [0.07, 0.08, 0.1];
const IDENTITY = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);

/** A tube from y 0 to 2, banded so a twist shows, its weights moving from the lower joint to the upper across the middle. */
function limb(): MeshData {
  const sides = 32;
  const rings = 48;
  const radius = 0.16;
  const positions: number[] = [];
  const normals: number[] = [];
  const colors: number[] = [];
  const joints: number[] = [];
  const weights: number[] = [];
  const vertex = (ring: number, side: number): void => {
    const y = (ring / rings) * 2;
    const angle = (side / sides) * Math.PI * 2;
    const nx = Math.cos(angle);
    const nz = Math.sin(angle);
    positions.push(nx * radius, y, nz * radius);
    normals.push(nx, 0, nz);
    const band = side % 8 < 4 ? 0.85 : 0.35;
    colors.push(band, 0.55, 0.4);
    const upper = Math.min(1, Math.max(0, (y - 0.8) / 0.4));
    const smooth = upper * upper * (3 - 2 * upper);
    joints.push(0, 1, 0, 0);
    weights.push(1 - smooth, smooth, 0, 0);
  };
  for (let ring = 0; ring < rings; ring++) {
    for (let side = 0; side < sides; side++) {
      vertex(ring, side);
      vertex(ring + 1, side);
      vertex(ring + 1, side + 1);
      vertex(ring, side);
      vertex(ring + 1, side + 1);
      vertex(ring, side + 1);
    }
  }
  const count = positions.length / 3;
  return {
    positions: new Float32Array(positions),
    normals: new Float32Array(normals),
    colors: new Float32Array(colors),
    emissive: new Float32Array(count),
    joints: new Float32Array(joints),
    weights: new Float32Array(weights),
    indices: Uint32Array.from({ length: count }, (_, index) => index),
  };
}

/** The lower joint where it was bound; the upper one bent about the elbow at y 1 and twisted along itself. */
function palette(): Float32Array {
  const upper = mat4.create();
  mat4.translate(upper, upper, [0, 1, 0]);
  mat4.rotateZ(upper, upper, BEND);
  mat4.rotateY(upper, upper, TWIST);
  mat4.translate(upper, upper, [0, -1, 0]);
  const out = new Float32Array(32);
  out.set(IDENTITY, 0);
  out.set(upper, 16);
  return out;
}

async function main(): Promise<void> {
  const canvas = document.getElementById('canvas') as HTMLCanvasElement;
  const stats = document.getElementById('stats') as HTMLElement;
  const created = await createRenderer(canvas, askedQuality(), DEV_RENDERER);
  await created.renderer.ready();
  const renderer: RendererApi = created.renderer;
  const mesh = renderer.createMesh(limb());
  const joints = palette();
  await renderer.ready();

  const env = createEnvironment();
  env.ambient = [0.25, 0.25, 0.28];
  env.ambientGround = [0.12, 0.12, 0.12];
  env.directionalDir = [0.4, 0.7, 0.6];
  env.directionalColor = [1.2, 1.15, 1.05];
  env.fogDensity = 0;

  const camera = new Camera();
  camera.fovYDeg = 40;
  camera.position[0] = 0.2;
  camera.position[1] = 1.1;
  camera.position[2] = 4.2;
  camera.lookAt(-0.3, 1.1, 0);

  let frame = 0;
  const draw = (): void => {
    renderer.resize();
    camera.updateMatrices(canvas.height > 0 ? canvas.width / canvas.height : 1);
    renderer.beginFrame(CLEAR);
    renderer.bindMeshPass(camera, env);
    renderer.setSkinPalette(joints, BLEND);
    renderer.drawMesh(mesh, IDENTITY);
    renderer.setSkinPalette(null);
    renderer.endFrame();
    frame += 1;
    stats.textContent = `${created.backend} · ${BLEND} · frame ${frame}`;
    if (frame >= 10) {
      (globalThis as unknown as { __drawn?: boolean }).__drawn = true;
      return;
    }
    requestAnimationFrame(draw);
  };
  requestAnimationFrame(draw);
}

main().catch((error: unknown) => {
  const box = document.getElementById('error');
  if (box !== null)
    box.textContent = error instanceof Error ? (error.stack ?? error.message) : String(error);
});
