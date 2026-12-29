/**
 * The sun's shadow of something thinner on the screen than a pixel: one even faint line, or a row of dots?
 *
 * A rail five centimetres thick lies along a sunlit plain, twenty metres away and seen at a flat angle, so a pixel covers a third of a metre of ground and the shadow a seventh of the pixel. A wall stands beside it, whose
 * shadow is as wide as it should be near and far, and nothing else is dark: a filter that is spread too far would have the plain shadow itself.
 *
 *     /thinShadow.html            the rail in the sun's map of the world, five centimetres to a texel
 *     /thinShadow.html?near=1     and in the finer one round the camera, seven millimetres to a texel
 *     /thinShadow.html?wide=1     the shade of something large over all of it, with `&near=1` across the place where the finer map hands over to the coarser: no lighter there than anywhere
 *     /thinShadow.html?bare=1     nothing that casts, which is what the ground is measured against
 *
 * `scripts/thin-shadow-check.mjs` measures both on both backends. Deterministic: a fixed camera and no clock. Nothing under `src/` may import this.
 */
import {
  Camera,
  MeshBuilder,
  computeLightMatrix,
  createEnvironment,
  createRenderer,
} from '../../packages/core/src/index';
import type { ShadowCasters } from '../../packages/core/src/index';
import { DEV_RENDERER, askedQuality } from './askedQuality';

const ASKED = new URLSearchParams(location.search);
const AT = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
const state = globalThis as { drawnFor?: string };

async function main(): Promise<void> {
  const canvas = document.getElementById('canvas') as HTMLCanvasElement;
  const isNear = ASKED.get('near') === '1';
  const quality = {
    ...askedQuality(),
    directionalShadowMapSize: 4096,
    sceneSamples: 1,
    movingSun: isNear,
  };
  const { renderer, backend } = await createRenderer(canvas, quality, DEV_RENDERER);
  renderer.resize();
  const box = (middle: number[], half: number[]) =>
    renderer.createMesh(
      new MeshBuilder()
        .addBox(
          middle as [number, number, number],
          half as [number, number, number],
          [0.75, 0.68, 0.55],
        )
        .build(),
    );
  const ground = box([0, -0.1, 0], [90, 0.1, 90]);
  /* Turned a little against the picture's rows, as anything is that nobody laid along them. */
  const rail = renderer.createMesh(
    new MeshBuilder()
      .addOrientedBox([-2, 1.2, -22.4], [5, 0.025, 0.025], [0.04, 0, 1], [0.4, 0.4, 0.4])
      .build(),
  );
  const wall = box([6.5, 1, -22], [1, 1, 0.1]);
  const roof = box([0, 6, -30], [60, 0.2, 26]);
  const casts: ShadowCasters = (sink) => {
    sink.mesh(ground, AT);
    if (ASKED.get('bare') === '1') return;
    if (ASKED.get('wide') === '1') {
      sink.mesh(roof, AT);
      return;
    }
    sink.mesh(rail, AT);
    sink.mesh(wall, AT);
  };
  const up = (23 * Math.PI) / 180;
  const env = createEnvironment({
    directionalDir: [0.12, Math.sin(up), -Math.cos(up)],
    directionalColor: [1.5, 1.4, 1.2],
    ambient: [0.35, 0.38, 0.42],
    ambientGround: [0.2, 0.2, 0.2],
    fogDensity: 0,
    shadowStrength: 1,
  });
  const light = new Float32Array(16);
  const size = renderer.shadowMapSize;
  env.shadowDepthSpan = computeLightMatrix(env.directionalDir, 0, 0, -18, 111, size, light);
  env.lightViewProj = light;
  const round = new Float32Array(16);
  if (isNear) computeLightMatrix(env.directionalDir, 0, 0, -14, 15, size, round);

  const camera = new Camera();
  camera.fovYDeg = 55;
  camera.near = 0.1;
  camera.far = 300;
  camera.position[0] = 0;
  camera.position[1] = 1.7;
  camera.position[2] = 0;
  camera.lookAt(0, 0.4, -20);
  let drawn = 0;
  const frame = (): void => {
    requestAnimationFrame(frame);
    camera.updateMatrices(canvas.width / canvas.height);
    renderer.beginShadowPass(light, 'static');
    renderer.drawShadowCasters(casts);
    renderer.endShadowPass();
    if (isNear) {
      renderer.beginShadowPass(round, 'near');
      renderer.drawShadowCasters(casts);
      renderer.endShadowPass();
    }
    renderer.beginFrame([0.5, 0.6, 0.75]);
    renderer.bindMeshPass(camera, env);
    renderer.drawMesh(ground, AT);
    renderer.endFrame();
    drawn += 1;
    if (drawn === 20) state.drawnFor = backend;
  };
  await renderer.ready();
  frame();
}

void main();
