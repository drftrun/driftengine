/**
 * Many draws of one mesh, gathered into one and not, which have to be the same picture.
 *
 *     /runs.html                 a field of boxes and posts in runs: tinted and not, two-sided, on a
 *                                depth layer, cut out, one lit by a spot and shadowed, standing on a
 *                                floor drawn between two runs
 *     &apart=1                   the same draws with another of nothing between each two, so no run forms
 *     &samples=4 &backend=webgl2
 *
 * `scripts/runs-check.mjs` compares the two on both backends, and reads how many draws each came to,
 * since two pictures that agree because neither gathered anything would prove nothing.
 * Nothing under `src/` may import this.
 */
import {
  Camera,
  MeshBuilder,
  SceneNode,
  createEnvironment,
  createPointLightBuffer,
  createRenderer,
  selectPointLights,
  srgbColor,
} from '../../packages/core/src/index';
import type { Vec3 } from '../../packages/core/src/index';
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
      sceneSamples: Number(ASKED.get('samples') ?? 1),
    },
    DEV_RENDERER,
  );
  renderer.resize();
  const box = renderer.createMesh(
    new MeshBuilder()
      .addBox([0, 0.5, 0], [0.35, 0.5, 0.35], srgbColor(0.8, 0.55, 0.35))
      .build({ planarUvs: true }),
  );
  const post = renderer.createMesh(
    new MeshBuilder().addBox([0, 1, 0], [0.12, 1, 0.12], srgbColor(0.5, 0.6, 0.75)).build(),
  );
  const floor = renderer.createMesh(
    new MeshBuilder().addBox([0, -0.1, 0], [40, 0.1, 40], srgbColor(0.35, 0.38, 0.42)).build(),
  );
  /* Nothing at all to look at, and a draw all the same: what keeps two boxes apart. */
  const nothing = renderer.createMesh(
    new MeshBuilder()
      .addBox([0, -500, 0], [0.01, 0.01, 0.01], [0, 0, 0])
      .build({ planarUvs: true }),
  );
  /* Every other square is a hole, so a cutout shows where it was read from. */
  const checks = document.createElement('canvas');
  checks.width = 64;
  checks.height = 64;
  const paint = checks.getContext('2d');
  if (paint === null) throw new Error('no 2D context to paint the checks with');
  paint.fillStyle = '#fff';
  for (let i = 0; i < 16; i += 1) {
    if ((i + (i >> 2)) % 2 === 0) paint.fillRect((i % 4) * 16, (i >> 2) * 16, 16, 16);
  }

  const env = createEnvironment({
    directionalDir: [0.45, 0.8, 0.3],
    directionalColor: srgbColor(1, 0.96, 0.88),
    ambient: srgbColor(0.3, 0.33, 0.4),
    ambientGround: srgbColor(0.14, 0.13, 0.12),
  });
  const lamp = createPointLightBuffer();
  selectPointLights(
    [
      {
        x: 0,
        y: 4,
        z: 2,
        radius: 14,
        r: 6,
        g: 3,
        b: 1,
        flicker: 0,
        shadowNear: 0.1,
        sourceRadius: 0.05,
      },
    ],
    0,
    0,
    0,
    lamp,
  );
  env.lightCount = lamp.count;
  env.lightPositions = lamp.positions;
  env.lightColors = lamp.colors;
  env.lightRadii = lamp.radii;
  env.lightWeights = lamp.weights;
  env.lightSourceRadii = lamp.sourceRadii;

  const camera = new Camera();
  camera.position[0] = 9;
  camera.position[1] = 9;
  camera.position[2] = 14;
  camera.lookAt(0, 0, 0);
  const still = new SceneNode();
  still.updateWorld();
  const far = new SceneNode();
  far.updateWorld();

  const nodes = Array.from({ length: 400 }, (_, i) => {
    const node = new SceneNode();
    node.setPosition((i % 20) - 9.5, 0, Math.floor(i / 20) - 9.5);
    node.setRotationAxisAngle(0, 1, 0, i * 0.37);
    node.setScale(1, 0.6 + ((i * 7) % 10) / 12, 1);
    node.updateWorld();
    return node;
  });
  const tints: Vec3[] = [srgbColor(1, 0.5, 0.5), srgbColor(0.5, 1, 0.6), srgbColor(0.6, 0.7, 1)];
  const image = renderer.createSurfaceTexture(checks, { colorSpace: 'srgb' });
  const twoSided = { doubleSided: true, roughnessScale: 0.4 };
  const cut = { albedo: image, cutout: 0.5, uScale: 2, vScale: 2 };

  let frames = 0;
  const frame = (): void => {
    camera.updateMatrices(canvas.width / canvas.height);
    renderer.beginFrame(srgbColor(0.07, 0.08, 0.1));
    renderer.bindMeshPass(camera, env);
    const draw = (i: number, mesh: typeof box, layer = 0, tint: Vec3 | null = null): void => {
      const node = nodes[i];
      if (node === undefined) return;
      renderer.drawMesh(mesh, node.worldMatrix, layer, tint);
      if (APART) renderer.drawMesh(nothing, far.worldMatrix);
    };
    for (let i = 0; i < 120; i += 1) draw(i, box);
    renderer.drawMesh(floor, still.worldMatrix);
    for (let i = 120; i < 200; i += 1) draw(i, box, 0, tints[i % 3] ?? null);
    for (let i = 200; i < 260; i += 1) draw(i, post);
    renderer.setMaterial(twoSided);
    for (let i = 260; i < 320; i += 1) draw(i, box);
    renderer.setMaterial(cut);
    for (let i = 320; i < 370; i += 1) draw(i, box, 1);
    renderer.setMaterial(null);
    for (let i = 370; i < 375; i += 1) draw(i, box);
    const drawn = renderer.frameBudget.lines.find((line) => line.name === 'draws')?.used ?? 0;
    renderer.endFrame();
    frames += 1;
    stats.textContent = `${backend} · ${drawn} draws · frame ${frames}`;
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

start().catch((error: unknown) => {
  stats.textContent = `failed: ${error instanceof Error ? error.message : String(error)}`;
  console.error(error);
});
