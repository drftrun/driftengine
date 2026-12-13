/**
 * A canvas with the page showing through it: `transparentCanvas`.
 *
 *     /transparent.html                 four columns over four bands of page: a solid box, a pane at
 *                                       half opacity, light added over nothing, and an empty column
 *     /transparent.html?opaque=1        the same frame on the canvas every other page has
 *     &samples=1                        one sample, for the stepped edge beside the smooth one
 *     &taa=1 &hdr=0 &bloom=0.5          the passes that carry the frame's alpha through
 *     &backend=webgl2
 *
 * What is right, and what `scripts/transparent-check.mjs` measures: the empty column is the page to
 * the bit; the box is the same colour over every band; the pane is halfway between its own colour and
 * the band's; the light is brighter than the band and darker nowhere; and no pixel of the box's edge
 * is darker than both the box and the page, which is what a black fringe is. The caption is drawn
 * after `endFrame`, onto the canvas, and is solid. Nothing under `src/` may import this.
 */
import {
  Camera,
  MeshBuilder,
  createEnvironment,
  createRenderer,
} from '../../packages/core/src/index';
import { DEV_RENDERER, askedQuality } from './askedQuality';

const ASKED = new URLSearchParams(location.search);
const canvas = document.getElementById('canvas') as HTMLCanvasElement;
const stats = document.getElementById('stats') as HTMLElement;

/** The four columns' centres in metres at the plane they stand in. */
const COLUMNS = [-1.5, -0.5, 0.5, 1.5] as const;

async function main(): Promise<void> {
  const { renderer, backend } = await createRenderer(
    canvas,
    {
      transparentCanvas: ASKED.get('opaque') !== '1',
      sceneSamples: 4,
      hdrScene: true,
      outputTransform: 'srgb',
      ...askedQuality(),
    },
    DEV_RENDERER,
  );
  renderer.resize();
  const camera = new Camera();
  camera.fovYDeg = 40;
  camera.position[2] = 4;
  camera.lookAt(0, 0, 0);
  /* Flat light, so a surface is one colour and what differs across it is the page. */
  const env = createEnvironment({
    directionalColor: [0, 0, 0],
    ambient: [1, 1, 1],
    ambientGround: [1, 1, 1],
    fogDensity: 0,
  });
  const box = new MeshBuilder();
  box.addBox([COLUMNS[0], 0, 0], [0.35, 1.25, 0.02], [0.6, 0.12, 0.1]);
  /* Turned a little, so its long edges cross pixels rather than lying along them. */
  const turned = new Float32Array([
    0.9986, 0.0523, 0, 0, -0.0523, 0.9986, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1,
  ]);
  const pane = new MeshBuilder();
  pane.addBox([COLUMNS[1], 0, 0], [0.35, 1.25, 0.02], [0.1, 0.5, 0.2]);
  const boxMesh = renderer.createMesh(box.build());
  const paneMesh = renderer.createMesh(pane.build());
  const identity = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
  const lights = renderer.createParticles(8, { material: 'spark', blend: 'additive', fog: false });
  const sparks = {
    positions: new Float32Array(24),
    sizes: new Float32Array(8).fill(0.3),
    spins: new Float32Array(8),
    colors: new Float32Array(24).map((_, i) => (i % 3 === 2 ? 0.1 : 0.5)),
    alphas: new Float32Array(8).fill(1),
    ages: new Float32Array(8),
    seeds: new Float32Array(8),
    velocities: new Float32Array(24),
    frames: new Float32Array(8),
    heights: new Float32Array(8),
    count: 4,
    capacity: 8,
  };
  for (let i = 0; i < 4; i++) sparks.positions.set([COLUMNS[2], 1.05 - i * 0.7, 0], i * 3);

  let frames = 0;
  const frame = (): void => {
    camera.updateMatrices(canvas.width / Math.max(canvas.height, 1));
    /* A colour the page must not show: over a page the clear is the page. */
    renderer.beginFrame([0.9, 0, 0.9]);
    renderer.bindMeshPass(camera, env);
    renderer.drawMesh(boxMesh, turned);
    renderer.drawTranslucentMesh(paneMesh, identity, 0.5, {
      depthWrite: ASKED.get('write') !== '0',
    });
    renderer.drawParticles(lights, sparks, camera, env, 0);
    renderer.endFrame();
    renderer.fillPanel(
      { left: canvas.clientWidth * 0.8, top: 10, width: 80, height: 24 },
      [0.05, 0.05, 0.05],
      0.9,
    );
    frames += 1;
    stats.textContent = `${backend} · frame ${frames}`;
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

main().catch((error: unknown) => {
  stats.textContent = `failed: ${String(error)}`;
  throw error;
});
