/**
 * Many casters of a few kinds, gathered and not, which have to throw the same shadows.
 *
 *     /casters.html              boxes and posts offered in turn, holed cards seen from both sides, cards
 *                                cut from another corner of their picture, reeds with a channel, and
 *                                panes of glass, all casting from the sun into both of its layers and
 *                                from a lamp into its cube
 *     &apart=1                   the same casters, each mesh uploaded again for every seven of them, so
 *                                no kind is worth gathering and each is drawn on its own
 *     &backend=webgl2
 *
 * `scripts/runs-check.mjs` compares the two on both backends, and reads how many shadow draws each came
 * to. Nothing under `src/` may import this.
 */
import { mat4 } from 'gl-matrix';

import {
  Camera,
  MeshBuilder,
  SceneNode,
  computeLightMatrix,
  createEnvironment,
  createPointLightBuffer,
  createRenderer,
  selectPointLights,
  srgbColor,
} from '../../packages/core/src/index';
import type { MeshData, MeshHandle, ShadowCasterSink, Vec3 } from '../../packages/core/src/index';
import { DEV_RENDERER, askedQuality } from './askedQuality';

const ASKED = new URLSearchParams(location.search);
const APART = ASKED.get('apart') === '1';
const canvas = document.getElementById('stage') as HTMLCanvasElement;
const stats = document.getElementById('stats') as HTMLDivElement;

async function start(): Promise<void> {
  const { renderer, backend } = await createRenderer(
    canvas,
    {
      ...askedQuality(),
      maxDevicePixelRatio: 1,
      sceneSamples: 1,
      glassShadows: 'full',
    },
    DEV_RENDERER,
  );
  renderer.resize();

  /** The mesh to draw the `i`th of its kind with: one for them all, or one for every seven. */
  const kind = (data: MeshData): ((i: number) => MeshHandle) => {
    const made: MeshHandle[] = [];
    return (i) => (made[APART ? Math.floor(i / 7) : 0] ??= renderer.createMesh(data));
  };
  const box = kind(
    new MeshBuilder().addBox([0, 0.35, 0], [0.22, 0.35, 0.22], srgbColor(0.8, 0.55, 0.35)).build(),
  );
  const post = kind(
    new MeshBuilder().addBox([0, 0.8, 0], [0.06, 0.8, 0.06], srgbColor(0.5, 0.6, 0.75)).build(),
  );
  const pane = kind(
    new MeshBuilder().addBox([0, 0.9, 0], [0.5, 0.9, 0.03], srgbColor(0.4, 0.8, 0.6)).build(),
  );
  const card = kind({
    positions: new Float32Array([-0.6, 0.1, 0, 0.6, 0.1, 0, 0.6, 1.5, 0, -0.6, 1.5, 0]),
    normals: new Float32Array([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1]),
    colors: new Float32Array(12).fill(0.7),
    emissive: new Float32Array(4),
    uvs: new Float32Array([0, 1, 1, 1, 1, 0, 0, 0]),
    indices: new Uint32Array([0, 1, 2, 0, 2, 3]),
  });
  const post2 = new MeshBuilder()
    .addBox([0, 0.6, 0], [0.03, 0.6, 0.03], srgbColor(0.5, 0.8, 0.4))
    .build();
  const reed = kind({
    ...post2,
    channel: Float32Array.from({ length: (post2.positions.length / 3) * 4 }, (_, i) =>
      i % 4 === 0 ? (post2.positions[Math.floor(i / 4) * 3 + 1] as number) : i % 4 === 3 ? 0 : 1,
    ),
  });
  const floor = renderer.createMesh(
    new MeshBuilder().addBox([0, -0.1, 0], [40, 0.1, 40], srgbColor(0.62, 0.62, 0.6)).build(),
  );

  const picture = document.createElement('canvas');
  picture.width = 64;
  picture.height = 64;
  const paint = picture.getContext('2d');
  if (paint === null) throw new Error('no 2D context to paint the holes with');
  paint.fillStyle = '#fff';
  for (let i = 0; i < 16; i += 1) {
    if ((i + (i >> 2)) % 2 === 0 || i === 1) paint.fillRect((i % 4) * 16, (i >> 2) * 16, 16, 16);
  }
  const holes = renderer.createSurfaceTexture(picture, { colorSpace: 'srgb' });
  const holed = { albedo: holes, cutout: 0.5, doubleSided: true };
  const corner = { ...holed, uScale: 0.5, vScale: 0.5, uOffset: 0.25 };
  const glass = { glass: { transmission: 0.8, frost: 0, tint: srgbColor(0.3, 1, 0.6) } };

  const nodes = Array.from({ length: 480 }, (_, i) => {
    const node = new SceneNode();
    node.setPosition((i % 30) * 0.8 - 11.6, 0, Math.floor(i / 30) * 1.3 - 9);
    node.setRotationAxisAngle(0, 1, 0, i * 0.37);
    node.setScale(1, 0.6 + ((i * 7) % 10) / 12, 1);
    node.updateWorld();
    return node;
  });
  const still = new SceneNode();
  still.updateWorld();

  const each = (
    from: number,
    count: number,
    step: number,
    draw: (model: mat4, i: number) => void,
  ): void => {
    for (let i = 0; i < count; i += 1) draw((nodes[from + i * step] as SceneNode).worldMatrix, i);
  };
  const world = (sink: ShadowCasterSink): void => {
    /* A box, a post, a box, a post: alike and never next to each other. One matrix for them all, as
       a caller placing things by hand has. */
    const model = mat4.create();
    for (let i = 0; i < 150; i += 1) {
      mat4.copy(model, (nodes[i * 2] as SceneNode).worldMatrix);
      sink.mesh(box(i), model);
      mat4.copy(model, (nodes[i * 2 + 1] as SceneNode).worldMatrix);
      sink.mesh(post(i), model);
    }
  };
  const movers = (sink: ShadowCasterSink): void => {
    each(300, 60, 1, (model, i) => sink.mesh(card(i), model, i % 2 === 0 ? holed : corner));
    each(360, 60, 1, (model, i) => sink.mesh(reed(i), model));
    each(420, 12, 5, (model, i) => sink.mesh(pane(i), model, glass));
  };

  const sun: Vec3 = [0.611, 0.689, 0.389];
  const env = createEnvironment({
    directionalDir: sun,
    directionalColor: srgbColor(0.6, 0.6, 0.58),
    ambient: srgbColor(0.2, 0.22, 0.28),
    ambientGround: srgbColor(0.1, 0.1, 0.1),
  });
  const light = mat4.create();
  env.lightViewProj = light;
  env.shadowStrength = 1;
  env.shadowDepthSpan = computeLightMatrix(sun, 0, 0, 0, 20, renderer.shadowMapSize, light);
  const lamps = [
    {
      x: 1,
      y: 3,
      z: 4,
      radius: 16,
      r: 5,
      g: 2.4,
      b: 1,
      flicker: 0,
      phase: 0,
      shadowNear: 0.1,
      sourceRadius: 0.05,
      castsShadow: true,
    },
  ];
  const shaded = createPointLightBuffer();
  renderer.prepareStaticPointShadows(lamps);

  const camera = new Camera();
  camera.position[0] = 4;
  camera.position[1] = 13;
  camera.position[2] = 15;
  camera.lookAt(0, 0, 0);

  let frames = 0;
  const frame = (): void => {
    camera.updateMatrices(canvas.width / canvas.height);
    selectPointLights(lamps, 4, 13, 15, shaded, frames / 60);
    env.lightCount = shaded.count;
    env.lightPositions = shaded.positions;
    env.lightColors = shaded.colors;
    env.lightRadii = shaded.radii;
    env.lightWeights = shaded.weights;
    env.lightSourceRadii = shaded.sourceRadii;
    env.activeLightWorldIndices = shaded.sourceIndex;
    renderer.beginShadowPass(light, 'static');
    renderer.drawShadowCasters(world);
    renderer.endShadowPass();
    renderer.beginShadowPass(light, 'dynamic');
    renderer.drawShadowCasters(movers);
    renderer.endShadowPass();
    renderer.updatePointShadows(
      lamps,
      shaded.sourceIndex,
      shaded.count,
      1,
      0,
      1,
      1 / 60,
      world,
      movers,
      shaded.shadowIndex,
      shaded.shadowCount,
    );
    const cast = renderer.frameBudget.lines.find((line) => line.name === 'shadow draws')?.used ?? 0;
    renderer.beginFrame(srgbColor(0.07, 0.08, 0.1));
    renderer.bindMeshPass(camera, env);
    renderer.drawMesh(floor, still.worldMatrix);
    /* The small things alone, so nothing hides the shadows this page is about. */
    each(300, 60, 1, (model, i) => {
      renderer.setMaterial(i % 2 === 0 ? holed : corner);
      renderer.drawMesh(card(i), model);
    });
    renderer.setMaterial(null);
    renderer.endFrame();
    frames += 1;
    stats.textContent = `${backend} · ${cast} draws · frame ${frames}`;
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

start().catch((error: unknown) => {
  stats.textContent = `failed: ${error instanceof Error ? error.message : String(error)}`;
  console.error(error);
});
