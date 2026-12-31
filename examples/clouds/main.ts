/**
 * Clouds with a body over a country of low hills: stand under them, fly among them, or look down on them.
 *
 * Four skies, each a line of data: heaps on a fair day, a broken sheet over them, a closed sky, and a
 * storm put by hand. Their light is the air's own, so evening reaches them after it has left the
 * hills, and their shadows cross the ground on the same wind that carries them.
 */
import {
  CLOUD_LEVELS,
  Clouds,
  LevelGovernor,
  MeshBuilder,
  SceneNode,
  createEnvironment,
  createSkylight,
  resolveSkylight,
} from '@driftengine/core';
import { airTableInWorker, cloudNoiseInWorker } from '@driftengine/core/skyWorkers';
import type { CloudCover, SkyAir, SkyColors, Vec3 } from '@driftengine/core';
import { controls, flag, openStage } from '../common/stage';

const stage = await openStage({ outputTransform: 'agx', sceneSamples: 4 });
const { renderer, camera } = stage;

// #region skies
/** What each sky holds: layers by their heights in metres and how much they cover, and one storm. */
const SKIES: Record<string, CloudCover> = {
  fair: { layers: [{ base: 1100, top: 2500, cover: 0.3 }] },
  broken: {
    layers: [
      { base: 900, top: 2000, cover: 0.35, size: 0.75 },
      { base: 3200, top: 3800, cover: 0.55, kind: 'sheet' },
    ],
  },
  closed: { layers: [{ base: 700, top: 1900, cover: 1, kind: 'sheet' }], visibility: 25_000 },
  storm: {
    layers: [{ base: 1000, top: 2400, cover: 0.25 }],
    masses: [{ x: 6000, z: -24_000, radius: 5000, base: 1000, top: 11_000, spread: 11_000 }],
    lean: [0.9, 0.4],
  },
};
// #endregion

// #region make
/* Both are a few hundred milliseconds of arithmetic, so both are worked out while the page draws. */
const start = matchMedia('(pointer: coarse)').matches ? 1 : CLOUD_LEVELS.length - 1;
const clouds = new Clouds(renderer, { noise: cloudNoiseInWorker(), ...CLOUD_LEVELS[start] });
/* They cost more than all else in a sky, so they are what is given up where a machine does not hold them. */
const levels = new LevelGovernor({
  levels: CLOUD_LEVELS.length,
  start,
  apply: (level) => clouds.tune(CLOUD_LEVELS[level] ?? {}),
});
const air: SkyAir = {
  table: await airTableInWorker({ altitude: 400 }),
  sunlight: [4, 4, 4],
  starlight: [0.006, 0.008, 0.014],
};
// #endregion

/** Hills as a grid of quads, higher and barer away from the valley the camera follows. */
const CELL = 250;
const SIDE = 128;
const heightAt = (x: number, z: number): number =>
  (Math.sin(x / 1900) * Math.cos(z / 2300) + Math.sin((x + z) / 900) * 0.4 + 1.1) *
  Math.min(60 + Math.abs(x + Math.sin(z / 3000) * 900) / 14, 420);
const ground = new MeshBuilder();
for (let j = 0; j < SIDE; j += 1) {
  for (let i = 0; i < SIDE; i += 1) {
    const [x, z] = [(i - SIDE / 2) * CELL, (j - SIDE / 2) * CELL];
    const corner = (dx: number, dz: number): Vec3 => [
      x + dx * CELL,
      heightAt(x + dx * CELL, z + dz * CELL),
      z + dz * CELL,
    ];
    const bare = Math.min(heightAt(x, z) / 700, 1);
    const field = ((i * 7 + j * 13) % 5) / 40;
    ground.addQuad(corner(0, 0), corner(0, 1), corner(1, 1), corner(1, 0), [
      0.13 + bare * 0.12 + field,
      0.2 - bare * 0.04 + field * 0.6,
      0.07 + bare * 0.08,
    ]);
  }
}
const hills = renderer.createMesh(ground.build());
const still = new SceneNode();
still.updateWorld();

const HOURS: Record<string, number> = { day: 48, evening: 6, dusk: -1.5 };
/** Where each view is, in metres over the valley, and how far down it looks. */
const VIEWS: Record<string, readonly [number, number]> = {
  under: [360, 0.16],
  among: [1500, -0.02],
  above: [4600, -0.24],
};
let view = flag('view', 'under');
let sun = HOURS[flag('hour', 'day')] ?? 48;
const asked = flag('sky', 'fair');
clouds.set(SKIES[asked] ?? {});

controls([
  {
    key: 'sky',
    label: 'sky',
    value: asked,
    options: Object.keys(SKIES).map((name) => ({ text: name, value: name })),
    change: (name) => clouds.set(SKIES[name] ?? {}),
  },
  {
    key: 'hour',
    label: 'hour',
    value: flag('hour', 'day'),
    options: Object.keys(HOURS).map((name) => ({ text: name, value: name })),
    change: (name) => {
      sun = HOURS[name] ?? 48;
    },
  },
  {
    key: 'view',
    label: 'from',
    value: view,
    options: Object.keys(VIEWS).map((name) => ({ text: name, value: name })),
    change: (name) => {
      view = name;
    },
  },
]);

const light = createSkylight();
const sunDir: Vec3 = [0, 1, 0];
const env = createEnvironment({ fogHeightFalloff: 0.0006 });
const sky: SkyColors = {
  top: light.skyTop,
  horizon: light.skyHorizon,
  deep: light.skyDeep,
  sunDir,
  sunColor: light.sunColor,
  sunAngularRadius: 0.0075,
  moonDir: [0, -1, 0],
  moonColor: [0, 0, 0],
  moonAngularRadius: 0.01,
  moonPhase: 0,
  nightFactor: 0,
  cloudOffsetX: 0,
  cloudOffsetZ: 0,
  /* The sky's own thin layer, which would lie over these. */
  clouds: 0,
  air,
};
/** The clouds' light and how far the wind has carried them, rewritten in place each frame. */
const weather = {
  sunDir,
  sun: light.cloudSun,
  sky: light.ambient,
  ground: light.ambientGround,
  driftX: 0,
  driftZ: 0,
  time: 0,
};
const WIND: Vec3 = [9, 0, 4];
let height = 48;
let up = VIEWS['under']?.[0] ?? 360;
let drawnAt = performance.now();

stage.run({
  simulate(dt) {
    weather.time += dt;
    weather.driftX += WIND[0] * dt;
    weather.driftZ += WIND[2] * dt;
    const ease = 1 - Math.exp(-dt * 1.5);
    height += (sun - height) * ease;
    up += ((VIEWS[view]?.[0] ?? 360) - up) * ease;
  },
  render() {
    const now = performance.now();
    levels.observe((now - drawnAt) / 1000, null, document.hidden);
    drawnAt = now;
    const angle = (height * Math.PI) / 180;
    sunDir[0] = Math.cos(angle) * 0.6;
    sunDir[1] = Math.sin(angle);
    sunDir[2] = -Math.cos(angle) * 0.8;
    resolveSkylight(air, sunDir, null, light);
    env.directionalDir = sunDir;
    env.directionalColor = light.sunColor;
    env.ambient = light.ambient;
    env.ambientGround = light.ambientGround;
    env.fogColor = light.fogColor;
    env.fogDensity = 0.00006;
    env.fogSunGlow = { color: light.fogGlow, exponent: 8 };
    renderer.setOutputExposure(Math.min(0.5 / light.level ** 0.8, 12));

    camera.fovYDeg = 58;
    camera.near = 2;
    camera.far = 30_000;
    const along = weather.time * 45;
    const down = VIEWS[view]?.[1] ?? 0;
    camera.position[0] = Math.sin(along / 4000) * 1200;
    camera.position[1] = up;
    camera.position[2] = 9000 - (along % 14_000);
    const ahead = camera.position[2] - 1000;
    camera.lookAt(camera.position[0] + 150, up + down * 1000, ahead);
    camera.updateMatrices(stage.canvas.width / stage.canvas.height);

    // #region frame
    clouds.update(camera, weather);
    renderer.beginFrame(sky.horizon);
    renderer.bindMeshPass(camera, env);
    renderer.drawMesh(hills, still.worldMatrix);
    renderer.drawSky(camera, sky, env);
    /* After the sky, and before particles, water and glass. */
    clouds.draw();
    renderer.endFrame();
    // #endregion
  },
});
