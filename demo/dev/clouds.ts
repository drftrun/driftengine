/**
 * Clouds with a body, under a sky of real air, over a plain they shade.
 *
 *     /clouds.html?sun=40                 a fair day: heaps at a thousand metres
 *     /clouds.html?sun=4&turn=20          the same at sunset
 *     /clouds.html?cover=0.7&up=2500      from above them
 *     /clouds.html?sheet=0.8              a broken sheet
 *     /clouds.html?storm=1                a thunderhead put by hand
 *     /clouds.html?posts=1&cover=0.6      posts two and a half kilometres tall standing up into them
 *     /clouds.html?none=1                 the sky and the plain without them, the control
 *
 * `upscale=1.5` draws the frame smaller and reconstructs it (WebGPU).
 * `res` and `fine` are `CloudOptions.resolution` and `fineness`; `t` is how many seconds have passed.
 * Deterministic: a fixed camera and no clock unless `fly=1`. Nothing under `src/` may import this.
 */
import {
  Camera,
  Clouds,
  MeshBuilder,
  buildAirTable,
  buildCloudNoise,
  createEnvironment,
  createRenderer,
  createSkylight,
  resolveSkylight,
} from '../../packages/core/src/index';
import type { SkyAir, SkyColors, Vec3 } from '../../packages/core/src/index';
import { DEV_RENDERER, askedQuality } from './askedQuality';

const ASKED = new URLSearchParams(location.search);
const asked = (name: string, otherwise: number): number => Number(ASKED.get(name) ?? otherwise);
const DEGREE = Math.PI / 180;
const towards = (up: number, round: number): Vec3 => [
  Math.cos(up * DEGREE) * Math.sin(round * DEGREE),
  Math.sin(up * DEGREE),
  -Math.cos(up * DEGREE) * Math.cos(round * DEGREE),
];

const sunDir = towards(asked('sun', 40), asked('bearing', 35));
const moonDir = towards(asked('moon', -30), -25);
const byDay = sunDir[1] > -0.05;
const air: SkyAir = {
  table: buildAirTable({ haze: asked('haze', 1), altitude: Math.max(asked('up', 30), 100) }),
  sunlight: [4, 4, 4],
  moonlight: [0.04, 0.045, 0.055],
  starlight: [0.0006, 0.0008, 0.0014],
};
const light = resolveSkylight(air, sunDir, moonDir, createSkylight());
const exposure = asked('scale', Math.min(0.5 / Math.max(light.level, 1e-4) ** 0.8, 60));

const canvas = document.getElementById('canvas') as HTMLCanvasElement;
const stats = document.getElementById('stats') as HTMLElement;
const { renderer, backend } = await createRenderer(
  canvas,
  {
    outputTransform: 'agx',
    sceneSamples: ASKED.has('upscale') ? 1 : 4,
    reconstruction: asked('upscale', 0),
    ...askedQuality(),
  },
  DEV_RENDERER,
);
renderer.resize();

const ground = new MeshBuilder();
ground.addBox([0, -1, 0], [60000, 1, 60000], [0.14, 0.17, 0.08]);
for (let i = 0; i < 9; i++) {
  const x = ((i * 53) % 17) * 260 - 2200;
  const far = 900 + i * 520;
  ground.addBox([x, 40 + i * 6, -far], [60, 40 + i * 6, 60], [0.5, 0.48, 0.45]);
}
/* Posts among the clouds, for what stands in front of one, in one, and behind it: `posts=1`. */
if (ASKED.has('posts')) {
  for (let i = 0; i < 14; i++) {
    ground.addBox([i * 330 - 2200, 1300, -1200 - i * 420], [18, 1300, 18], [0.75, 0.2, 0.12]);
  }
}
const world = renderer.createMesh(ground.build());
const still = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);

const started = performance.now();
const clouds = ASKED.has('none')
  ? null
  : new Clouds(renderer, {
      noise: buildCloudNoise(),
      resolution: asked('res', 0.5),
      fineness: asked('fine', 1),
      shadows: asked('shade', 1) === 1,
    });
const built = performance.now() - started;
const sheet = asked('sheet', 0);
clouds?.set({
  layers: [
    ...(sheet > 0 ? [{ base: 1400, top: 2100, cover: sheet, kind: 'sheet' as const }] : []),
    ...(sheet === 0 || ASKED.has('cover')
      ? [{ base: 1000, top: asked('top', 2600), cover: asked('cover', 0.35) }]
      : []),
  ],
  masses: ASKED.has('storm')
    ? [{ x: 4000, z: -26000, radius: 6000, base: 900, top: 11500, spread: 13000 }]
    : [],
  lean: [0.8, 0.6],
  visibility: asked('visibility', 60000),
});

const camera = new Camera();
camera.fovYDeg = asked('fov', 60);
camera.near = 1;
camera.far = 60000;
const env = createEnvironment({
  directionalDir: byDay ? sunDir : moonDir,
  directionalColor: byDay ? light.sunColor : light.moonColor,
  ambient: light.ambient,
  ambientGround: light.ambientGround,
  fogColor: light.fogColor,
  fogDensity: 0.00003,
  fogSunGlow: { color: light.fogGlow, exponent: 8, direction: sunDir },
});
const sky: SkyColors = {
  top: light.skyTop,
  horizon: light.skyHorizon,
  deep: light.skyDeep,
  sunDir,
  sunColor: light.sunColor,
  sunAngularRadius: 0.0075,
  moonDir,
  moonColor: [0.9, 0.92, 1],
  moonAngularRadius: 0.012,
  moonPhase: 0.4,
  nightFactor: Math.min(Math.max(-asked('sun', 40) / 12, 0), 1) / Math.max(exposure, 1),
  cloudOffsetX: 0,
  cloudOffsetZ: 0,
  clouds: 0,
  air,
};
const frameOf = {
  sunDir: byDay ? sunDir : moonDir,
  sun: byDay ? light.cloudSun : light.cloudMoon,
  sky: light.ambient,
  ground: light.ambientGround,
  driftX: 0,
  driftZ: 0,
  time: 0,
};
const flying = ASKED.has('fly');
let passed = asked('t', 0);

function frame(): void {
  if (flying) passed += 1 / 60;
  camera.position[0] = asked('x', 0) + (flying ? passed * 60 : 0);
  camera.position[1] = asked('up', 30);
  camera.position[2] = asked('z', 0);
  const ahead = towards(asked('look', 14), asked('turn', 0));
  camera.lookAt(
    (camera.position[0] as number) + ahead[0] * 100,
    (camera.position[1] as number) + ahead[1] * 100,
    (camera.position[2] as number) + ahead[2] * 100,
  );
  frameOf.driftX = passed * 8;
  frameOf.driftZ = passed * 3;
  frameOf.time = passed;
  camera.updateMatrices(canvas.width / canvas.height);
  renderer.setOutputExposure(exposure);
  clouds?.update(camera, frameOf);
  renderer.beginFrame(sky.horizon);
  renderer.bindMeshPass(camera, env);
  renderer.drawMesh(world, still);
  renderer.drawSky(camera, sky, env);
  clouds?.draw();
  renderer.endFrame();
  requestAnimationFrame(frame);
}
/* As behind a loading screen: a picture taken of the first frame has everything in it. */
await renderer.ready();
frame();
stats.textContent = `${backend} · clouds · noise ${built.toFixed(0)} ms · ${location.search}`;
Object.assign(globalThis, { __drawn: true });
