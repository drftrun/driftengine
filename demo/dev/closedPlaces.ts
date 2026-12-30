/**
 * A lamp with no shadow map, on places a material says are closed: does it get into a fold it could not?
 *
 * A white board, whose material has eight upright bands of occlusion, 0.3 to 1 from left to right, and one lamp far away at a slant.
 *
 *     /closedPlaces.html              the lamp has no map: a band is its occlusion times how open it is to that lamp
 *     /closedPlaces.html?shadow=1     it has one, and nothing stands in its way: a band is its occlusion alone
 *     /closedPlaces.html?slant=0.9    the cosine it comes in at, 0.5 where left out
 *
 * **What it has to be can be worked out**: against the last band, in linear light, a band of occlusion `o` is `o` times
 * `min(1, o² + slant / 2)`. At 0.5: 0.10, 0.16, 0.25, 0.37, 0.52, 0.71, 0.9 and 1. `scripts/closed-check.mjs` reads it off the picture, on both.
 *
 * Deterministic: a fixed camera and no clock. Nothing under `src/` may import this.
 */
import {
  Camera,
  MeshBuilder,
  createEnvironment,
  createPointLightBuffer,
  createRenderer,
  selectPointLights,
} from '../../packages/core/src/index';
import type { MeshData, PointLightSource } from '../../packages/core/src/index';
import { DEV_RENDERER, askedQuality } from './askedQuality';

const ASKED = new URLSearchParams(location.search);
const AT = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
const BANDS = 8;

/** Four metres by two and facing the eye, its pictures laid over it once. */
function board(): MeshData {
  return {
    positions: new Float32Array([-2, -1, 0, 2, -1, 0, 2, 1, 0, -2, 1, 0]),
    normals: new Float32Array([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1]),
    colors: new Float32Array(12).fill(0.8),
    emissive: new Float32Array(4),
    uvs: new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]),
    indices: new Uint32Array([0, 1, 2, 0, 2, 3]),
  };
}
/** Occlusion in red; wholly rough and no metal. */
function bands(): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 8;
  const pen = canvas.getContext('2d');
  for (let i = 0; i < BANDS; i += 1) {
    if (pen === null) break;
    pen.fillStyle = `rgb(${Math.round((0.3 + i * 0.1) * 255)}, 255, 0)`;
    pen.fillRect(i * 64, 0, 64, 8);
  }
  return canvas;
}

async function main(): Promise<void> {
  const canvas = document.getElementById('canvas') as HTMLCanvasElement;
  const { renderer } = await createRenderer(canvas, askedQuality(), DEV_RENDERER);
  renderer.resize();
  const mesh = renderer.createMesh(board());
  /* Off to one side, and far from the lamp: something its map has in it. */
  const post = renderer.createMesh(
    new MeshBuilder().addBox([-6, 0, 1], [0.2, 0.2, 0.2], [0.5, 0.5, 0.5]).build(),
  );
  const orm = renderer.createSurfaceTexture(bands(), { colorSpace: 'linear' });
  const slant = Number(ASKED.get('slant') ?? 0.5);
  const far = 20;
  const hasMap = ASKED.get('shadow') === '1';
  const lamps: readonly PointLightSource[] = [
    {
      x: 0,
      y: Math.sqrt(1 - slant * slant) * far,
      z: slant * far,
      r: 0.9,
      g: 0.9,
      b: 0.9,
      radius: 80,
      flicker: 0,
      shadowNear: 0.5,
      sourceRadius: 0.05,
    },
  ];
  const env = createEnvironment({
    directionalColor: [0, 0, 0],
    ambient: [0, 0, 0],
    ambientGround: [0, 0, 0],
    fogDensity: 0,
  });
  const camera = new Camera();
  camera.fovYDeg = 25;
  camera.near = 0.1;
  camera.far = 100;
  camera.position[2] = 5;
  camera.lookAt(0, 0, 0);
  const lights = createPointLightBuffer();
  if (hasMap) renderer.prepareStaticPointShadows(lamps);
  let drawn = 0;
  const frame = (): void => {
    requestAnimationFrame(frame);
    camera.updateMatrices(canvas.width / canvas.height);
    selectPointLights(lamps, 0, 0, 5, lights, 0);
    env.lightCount = lights.count;
    env.lightPositions = lights.positions;
    env.lightColors = lights.colors;
    env.lightRadii = lights.radii;
    env.lightSourceRadii = lights.sourceRadii;
    env.lightWeights = lights.weights;
    env.activeLightWorldIndices = lights.sourceIndex;
    if (hasMap)
      renderer.updatePointShadows(
        lamps,
        lights.sourceIndex,
        lights.count,
        0,
        0,
        0,
        1 / 60,
        (sink) => {
          sink.mesh(mesh, AT);
          sink.mesh(post, AT);
        },
        () => {},
      );
    renderer.beginFrame([0, 0, 0]);
    renderer.bindMeshPass(camera, env);
    renderer.setMaterial({ orm });
    renderer.drawMesh(mesh, AT);
    renderer.setMaterial(null);
    renderer.drawMesh(post, AT);
    renderer.endFrame();
    drawn += 1;
    if (drawn === 90)
      (globalThis as { drawnFor?: string }).drawnFor = ASKED.get('backend') ?? renderer.backend;
  };
  await renderer.ready();
  frame();
}

void main().catch((error: unknown) => {
  (document.getElementById('error') as HTMLElement).textContent = String(error);
});
