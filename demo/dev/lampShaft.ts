/**
 * A ten-metre shaft lit by sixteen shadowed lamps, each reaching most of it: the case where no lamp can be culled per pixel.
 *
 * **The page that says what a lamp costs where every lamp reaches.** Lamps of 4.5 to 11 metres in a shaft ten across touch
 * nearly every pixel, so the loop's own skip at a lamp's reach never fires, and the frame pays each lamp's lighting and each
 * lamp's shadow filter everywhere. Measured with `?gputiming=1`, which leaves each frame's passes on `globalThis.__gpu`.
 *
 *     /lampShaft.html?gputiming=1               sixteen lamps, each with its shadow
 *     /lampShaft.html?gputiming=1&lamps=8       eight of them
 *     /lampShaft.html?gputiming=1&taps=4        the shadow filter at four taps rather than twelve
 *     /lampShaft.html?gputiming=1&shadows=0     the lamps with no shadows: what the filter costs, by difference
 *     /lampShaft.html?gputiming=1&live=1        the two figures cast as movers, so a lamp reads two maps
 *     /lampShaft.html?hold=1                    one held frame, for a picture: a comparison is taken from this
 *
 * Nothing under `src/` may import this.
 */
import {
  Camera,
  MeshBuilder,
  createEnvironment,
  createPointLightBuffer,
  createRenderer,
  selectPointLights,
} from '../../packages/core/src/index';
import type {
  PointLightSource,
  RendererApi,
  ShadowCasters,
  ShadowFilterTaps,
  Vec3,
} from '../../packages/core/src/index';
import { DEV_RENDERER, askedQuality } from './askedQuality';
import { noteGpu } from './noteGpu';

const ASKED = new URLSearchParams(location.search);
const CLEAR: Vec3 = [0.02, 0.02, 0.03];
const STONE: Vec3 = [0.42, 0.4, 0.37];
const CRATE: Vec3 = [0.36, 0.27, 0.18];
const FIGURE: Vec3 = [0.55, 0.5, 0.48];
const IDENTITY = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);

/** Sixteen lamps round the walls, from 4.5 to 11 metres of reach, warm and cool by turns. */
function lampsOf(count: number): PointLightSource[] {
  const lamps: PointLightSource[] = [];
  for (let i = 0; i < count; i++) {
    const turn = (i / 16) * Math.PI * 2;
    const warm = i % 2 === 0;
    lamps.push({
      x: Math.cos(turn) * 4.6,
      y: 1.4 + ((i * 5) % 16) * 0.35,
      z: Math.sin(turn) * 4.6,
      r: warm ? 1.6 : 0.8,
      g: warm ? 1.1 : 1.0,
      b: warm ? 0.6 : 1.5,
      radius: 4.5 + ((i * 7) % 16) * (6.5 / 15),
      flicker: 0,
      shadowNear: 0.1,
      sourceRadius: 0.05,
    });
  }
  return lamps;
}

async function main(): Promise<void> {
  const canvas = document.getElementById('canvas') as HTMLCanvasElement;
  const stats = document.getElementById('stats') as HTMLElement;
  const taps = Number(ASKED.get('taps') ?? 0);
  const shadows = ASKED.get('shadows') !== '0';
  const live = ASKED.get('live') === '1';
  const hold = ASKED.get('hold') === '1';
  const created = await createRenderer(
    canvas,
    {
      ...askedQuality(),
      ...(taps === 4 || taps === 8 || taps === 12
        ? { shadowFilterTaps: taps as ShadowFilterTaps }
        : {}),
    },
    DEV_RENDERER,
  );
  await created.renderer.ready();
  const renderer: RendererApi = created.renderer;

  const walls = new MeshBuilder()
    .addBox([0, -0.1, 0], [5, 0.1, 5], STONE, 0, 0.3)
    .addBox([0, 6, -5.1], [5, 6, 0.1], STONE)
    .addBox([0, 6, 5.1], [5, 6, 0.1], STONE)
    .addBox([-5.1, 6, 0], [0.1, 6, 5], STONE)
    .addBox([5.1, 6, 0], [0.1, 6, 5], STONE);
  for (const [x, z, size] of [
    [-3, -3, 0.6],
    [3.2, -2.5, 0.5],
    [-3.4, 2.6, 0.45],
    [2.8, 3, 0.7],
    [0, -3.8, 0.4],
    [-1.8, -1.2, 0.35],
  ] as const) {
    walls.addBox([x, size, z], [size, size, size], CRATE);
  }
  const world = renderer.createMesh(walls.build());
  const figures = renderer.createMesh(
    new MeshBuilder()
      .addBox([-0.8, 0.9, 0], [0.25, 0.9, 0.18], FIGURE)
      .addBox([0.8, 0.9, 0], [0.25, 0.9, 0.18], FIGURE)
      .build(),
  );
  await renderer.ready();

  const env = createEnvironment();
  env.ambient = [0.03, 0.03, 0.035];
  env.ambientGround = [0.02, 0.02, 0.02];
  env.fogDensity = 0;
  env.directionalColor = [0, 0, 0];
  env.shadowStrength = 0;
  const lamps = lampsOf(Math.max(1, Math.min(16, Number(ASKED.get('lamps') ?? 16))));
  const chosen = createPointLightBuffer(renderer.shadedLights);
  if (shadows) renderer.prepareStaticPointShadows(lamps, []);
  const still: ShadowCasters = (sink) => {
    sink.mesh(world, IDENTITY);
    if (!live) sink.mesh(figures, IDENTITY);
  };
  const moving: ShadowCasters = (sink) => {
    if (live) sink.mesh(figures, IDENTITY);
  };

  const camera = new Camera();
  camera.fovYDeg = 50;
  camera.position[0] = 0.4;
  camera.position[1] = 1.7;
  camera.position[2] = 4.2;
  camera.lookAt(0, 1.1, -1);

  let frame = 0;
  const draw = (): void => {
    renderer.resize();
    camera.updateMatrices(canvas.height > 0 ? canvas.width / canvas.height : 1);
    selectPointLights(lamps, camera.position[0], camera.position[1], camera.position[2], chosen, 0);
    env.lightCount = chosen.count;
    env.lightPositions = chosen.positions;
    env.lightColors = chosen.colors;
    env.lightRadii = chosen.radii;
    env.lightSourceRadii = chosen.sourceRadii;
    env.lightWeights = chosen.weights;
    env.lightDirections = chosen.directions;
    env.lightConeCos = chosen.coneCos;
    env.lightIesProfiles = chosen.iesProfiles;
    env.lightFalloffExponents = chosen.falloffExponents;
    env.activeLightWorldIndices = chosen.sourceIndex;
    if (shadows) {
      renderer.updatePointShadows(
        lamps,
        chosen.sourceIndex,
        chosen.count,
        camera.position[0],
        camera.position[1],
        camera.position[2],
        1 / 60,
        still,
        moving,
        chosen.shadowIndex,
        chosen.shadowCount,
        [],
      );
    }
    renderer.beginFrame(CLEAR);
    renderer.bindMeshPass(camera, env);
    renderer.drawMesh(world, IDENTITY);
    renderer.drawMesh(figures, IDENTITY);
    renderer.endFrame();
    noteGpu(renderer);
    frame += 1;
    stats.textContent = `${created.backend} · ${lamps.length} lamps · ${shadows ? `shadows${live ? ', figures live' : ''}` : 'no shadows'} · taps ${taps || 'default'} · frame ${frame}`;
    /* Sixty frames is every map baked within the default faces a frame, with room to spare. */
    if (hold && frame >= 60) {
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
