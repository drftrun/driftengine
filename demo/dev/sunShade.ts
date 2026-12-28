/**
 * Whether the sun and a lamp stop at a wall for what is lit by them and is no mesh: water, what light off it draws on its
 * bed, grass and smoke.
 *
 * **This page exists because all four took the sun straight through a wall**, and no scene here has a wall between a low sun
 * and any of them. Reported of a tunnel: glitter on the water inside, with a hill between it and the sun, and the walls
 * beside it in shade as they should be.
 *
 *     /sunShade.html                    a low sun, a wall over the farther half of everything
 *     &shade=mesh                       the ground shaded and the four not, which is what they drew until 4.30.0
 *     &shade=0                          no shadow drawn at all
 *     &lamp=1                           night, a lamp over the water and a screen before it
 *     &only=water|caustics|grass|smoke  one of them at a time, over the same ground
 *     &edge=1                           the water's edge as well: the film and the foam on the wall's foot
 *     &wall=0                           no wall at all
 *
 * The wall ends in the middle, so each strip is lit at one end and shaded at the other and is its own control; and the
 * ground beside it is a mesh, whose shade is known to be right and which theirs has to meet.
 *
 * Deterministic: one light, one camera, one instant, and no clock read.
 *
 * Nothing here is engine API and nothing under `src/` may import it.
 */
import {
  Camera,
  DEFAULT_POINT_LIGHT_VIEW_RANGE,
  MeshBuilder,
  computeLightMatrix,
  createEnvironment,
  createInstanceData,
  createPointLightBuffer,
  createRenderer,
  selectPointLights,
} from '../../packages/core/src/index';
import type {
  ParticleInstances,
  PointLightSource,
  ShadowCasterSink,
  Vec3,
  WaterBody,
} from '../../packages/core/src/index';
import { DEV_RENDERER, askedQuality } from './askedQuality';

const IDENTITY = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
const asked = new URLSearchParams(location.search);
const off = (name: string): boolean => asked.get(name) === '0';
const NIGHT = asked.get('lamp') === '1';
const only = asked.get('only');
const draws = (name: string): boolean => only === null || only === name;

/** Toward the sun: over the wall and 24 degrees up, so the wall's six metres of height are thirteen of shade. */
const SUN: Vec3 = [0.912, 0.407, 0.05];
const CLEAR: Vec3 = NIGHT ? [0.004, 0.005, 0.008] : [0.36, 0.46, 0.56];
const TIME_SEC = 11.5;
const LEVEL = -0.12;

const body: WaterBody = {
  level: LEVEL,
  deepColor: [0.03, 0.07, 0.1],
  shallowColor: [0.12, 0.26, 0.3],
  density: 0.35,
  waveScale: 0.12,
  agitation: 0.3,
  bounds: { centreX: -4, centreZ: 0, halfX: 2, halfZ: 11.9 },
  ...(asked.get('edge') === '1' ? { edge: {} } : {}),
};

function puffs(): ParticleInstances {
  const count = 12;
  const data: ParticleInstances = {
    positions: new Float32Array(count * 3),
    sizes: new Float32Array(count).fill(0.75),
    spins: new Float32Array(count),
    colors: new Float32Array(count * 3).fill(0.7),
    alphas: new Float32Array(count).fill(0.95),
    ages: new Float32Array(count).fill(0.2),
    seeds: new Float32Array(count),
    velocities: new Float32Array(count * 3),
    count,
    capacity: count,
  };
  for (let i = 0; i < count; i++) {
    data.positions.set([-0.4, 0.8, -10 + i * 1.85], i * 3);
    data.seeds[i] = i * 0.37;
  }
  return data;
}

async function main(): Promise<void> {
  const canvas = document.getElementById('canvas') as HTMLCanvasElement;
  const { renderer, backend } = await createRenderer(canvas, askedQuality(), DEV_RENDERER);

  const stone: Vec3 = [0.44, 0.43, 0.4];
  const ground = renderer.createMesh(
    new MeshBuilder()
      .addBox([-9, -0.6, 0], [3, 0.6, 12], stone)
      .addBox([2, -0.6, 0], [4, 0.6, 12], stone)
      .addBox([-4, -1.3, 0], [2, 0.2, 12], [0.5, 0.52, 0.5])
      .build(),
  );
  const wall = renderer.createMesh(
    NIGHT
      ? new MeshBuilder().addBox([-4, 0.5, 2], [1.4, 0.9, 0.08], [0.5, 0.45, 0.4]).build()
      : new MeshBuilder().addBox([2.4, 3, -6], [0.3, 3, 6], [0.6, 0.55, 0.48]).build(),
  );
  const walled = !off('wall');

  const blade = new MeshBuilder()
    .addBox([0, 0.24, 0], [0.025, 0.24, 0.006], [0.24, 0.42, 0.12])
    .build();
  const COUNT = 5200;
  const field = createInstanceData(COUNT);
  /* Laid by a fixed rule and no random one: the same field for both backends and every run. */
  for (let i = 0; i < COUNT; i++) {
    const across = (i * 0.61803398875) % 1;
    const along = (i + 0.5) / COUNT;
    field.positions.set([-11.6 + across * 4.4, 0, -11.6 + along * 23.2], i * 3);
    field.scaleAndYaw.set([0.8 + ((i * 7) % 11) * 0.05, (i * 2.399963) % 6.2831853], i * 2);
    field.tints.set([1, 1, 1], i * 3);
    field.windResponse.set([1, 0.2, (i * 0.7) % 6.28], i * 3);
  }
  field.count = COUNT;
  const grass = renderer.createScatter(blade, field);
  const smoke = renderer.createParticles(16, { material: 'smoke', blend: 'alpha', erosion: 0.4 });
  const drift = puffs();
  const water = renderer.createWater(64, 200, 1000);
  const net = renderer.createCaustics([
    {
      waterY: LEVEL,
      spans: [-11.8, 11.8].map((z) => ({ x0: -5.98, z0: z, x1: -2.02, z1: z, y: -1.08 })),
    },
  ]);

  const env = createEnvironment();
  env.directionalDir = SUN;
  env.directionalColor = NIGHT ? [0, 0, 0] : [1.5, 1.35, 1.1];
  env.ambient = NIGHT ? [0.01, 0.012, 0.018] : [0.17, 0.2, 0.26];
  const lit = !NIGHT && !off('shade');
  env.shadowStrength = lit ? 1 : 0;

  const camera = new Camera();
  camera.fovYDeg = 46;
  camera.near = 0.3;
  camera.far = 200;
  const eye: Vec3 = NIGHT ? [-9.5, 5.5, 9] : [-15.5, 9.5, 8.5];
  for (let i = 0; i < 3; i++) camera.position[i] = eye[i] as number;
  camera.lookAt(-4, -0.4, NIGHT ? 0 : -0.6);
  renderer.resize();
  camera.updateMatrices(canvas.height > 0 ? canvas.width / canvas.height : 1);

  const light = new Float32Array(16);
  env.shadowDepthSpan = computeLightMatrix(SUN, -3, 0, 0, 18, renderer.shadowMapSize, light);
  env.lightViewProj = light;
  /* What the four are lit by: the ground's own sun, or in the control one that nothing stands before. */
  const theirs = asked.get('shade') === 'mesh' ? { ...env, shadowStrength: 0 } : env;
  const casters = (sink: ShadowCasterSink): void => {
    sink.mesh(ground, IDENTITY);
    if (walled) sink.mesh(wall, IDENTITY);
  };

  const lamp: PointLightSource = {
    x: -4,
    y: 2.4,
    z: 6,
    r: 7,
    g: 5,
    b: 2.8,
    radius: 18,
    flicker: 0,
    shadowNear: 0.1,
    sourceRadius: 0.05,
  };
  const lamps: PointLightSource[] = NIGHT ? [lamp] : [];
  const buffer = createPointLightBuffer();
  if (NIGHT) renderer.prepareStaticPointShadows(lamps);
  await renderer.ready();

  const frame = (): void => {
    if (NIGHT) {
      const [x, y, z] = camera.position as unknown as [number, number, number];
      selectPointLights(lamps, x, y, z, buffer, 0, DEFAULT_POINT_LIGHT_VIEW_RANGE, -4, 1, 2);
      env.lightCount = buffer.count;
      env.lightPositions = buffer.positions;
      env.lightColors = buffer.colors;
      env.lightRadii = buffer.radii;
      env.lightSourceRadii = buffer.sourceRadii;
      env.lightWeights = buffer.weights;
      env.lightDirections = buffer.directions;
      env.lightConeCos = buffer.coneCos;
      renderer.updatePointShadows(
        lamps,
        buffer.sourceIndex,
        buffer.count,
        -4,
        1,
        2,
        1 / 60,
        casters,
        () => {},
        buffer.shadowIndex,
        off('shade') ? 0 : buffer.shadowCount,
        [],
      );
    }
    if (lit && renderer.beginShadowPass(light, 'static')) {
      renderer.drawShadowCasters(casters);
      renderer.endShadowPass();
    }
    renderer.beginFrame(CLEAR);
    renderer.bindMeshPass(camera, env);
    renderer.drawMesh(ground, IDENTITY);
    if (walled) renderer.drawMesh(wall, IDENTITY);
    if (draws('grass')) renderer.drawScatter(grass, field, camera, theirs, 0.4, 0.1, 0, TIME_SEC);
    if (draws('caustics')) renderer.drawCaustics(net, camera, TIME_SEC, theirs, 3, 1, 0.8);
    if (draws('water')) renderer.drawWater(water, camera, TIME_SEC, body, theirs, 3, 1);
    if (draws('smoke')) renderer.drawParticles(smoke, drift, camera, theirs, TIME_SEC);
    renderer.endFrame();
    (globalThis as unknown as { __drawn?: boolean }).__drawn = true;
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
  (document.getElementById('stats') as HTMLElement).textContent = backend;
}

main().catch((error: unknown) => {
  const box = document.getElementById('error');
  if (box !== null)
    box.textContent = error instanceof Error ? (error.stack ?? error.message) : String(error);
});
