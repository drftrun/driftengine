/**
 * How far away what is drawn is, as a pass of a game's own reads it: the manual's own sample, `distancePass`, over six walls at known distances.
 *
 *     /sceneDistance.html?transform=none            1, 2, 3, 5, 7 and 9 metres of 10, left to right: 26 51 77 128 179 230, and white all round
 *     /sceneDistance.html?transform=none&plain=1    without `screenEffects`, so that there is no depth to read: white all over, which is "not known"
 *
 * `scripts/pass-reads-check.mjs` reads it on both backends, and on WebGL2 with `EXT_clip_control` taken away. Nothing under `src/` may import this.
 */
import { Camera, createEnvironment, createRenderer } from '../../packages/core/src/index';
import type { MeshData } from '../../packages/core/src/index';
import { distancePass } from '../../examples/snippets/passes';
import { DEV_RENDERER, askedQuality } from './askedQuality';

const ASKED = new URLSearchParams(location.search);
const FOV = 50;
const FAR = [1, 2, 3, 5, 7, 9];

/** Six walls side by side in the picture, each at its own distance. */
function walls(aspect: number): MeshData {
  const positions: number[] = [];
  const indices: number[] = [];
  FAR.forEach((far, column) => {
    const h = Math.tan((FOV * Math.PI) / 360) * far;
    const x0 = h * aspect * (-0.8 + (1.6 * column) / FAR.length);
    const x1 = h * aspect * (-0.8 + (1.6 * (column + 1)) / FAR.length);
    const base = positions.length / 3;
    positions.push(x0, -0.6 * h, -far, x1, -0.6 * h, -far, x1, 0.6 * h, -far, x0, 0.6 * h, -far);
    indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
  });
  const count = positions.length / 3;
  return {
    positions: new Float32Array(positions),
    normals: new Float32Array(count * 3).map((_, i) => (i % 3 === 2 ? 1 : 0)),
    colors: new Float32Array(count * 3).fill(0.5),
    emissive: new Float32Array(count),
    indices: new Uint32Array(indices),
  };
}

async function main(): Promise<void> {
  const canvas = document.getElementById('canvas') as HTMLCanvasElement;
  const stats = document.getElementById('stats') as HTMLElement;
  const quality = { ...askedQuality(), screenEffects: !ASKED.has('plain') };
  const { renderer, backend } = await createRenderer(canvas, quality, DEV_RENDERER);
  renderer.resize();
  const aspect = canvas.width / canvas.height;
  const camera = new Camera();
  camera.fovYDeg = FOV;
  camera.near = 0.1;
  camera.far = 40;
  camera.updateMatrices(aspect);
  const mesh = renderer.createMesh(walls(aspect));
  const identity = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
  const env = createEnvironment({ fogDensity: 0 });
  const pass = renderer.registerPass(distancePass(renderer, camera, 10));
  let drawn = 0;
  const frame = (): void => {
    renderer.beginFrame([0, 0, 0]);
    renderer.bindMeshPass(camera, env);
    renderer.drawMesh(mesh, identity);
    renderer.drawPass(pass);
    renderer.endFrame();
    if (++drawn === 30) Object.assign(globalThis, { drawnFor: backend });
    requestAnimationFrame(frame);
  };
  frame();
  stats.textContent = `${backend} · how far · ${location.search}`;
}

void main();
