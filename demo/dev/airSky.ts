/**
 * The sky of real air, over a plain with ridges, lit by what that air lets through and scatters.
 *
 *     /airSky.html?sun=10             the sun ten degrees up, ahead of the camera and to the right
 *     /airSky.html?sun=10&turn=180    looking away from it
 *     /airSky.html?sun=-20&moon=35    a moonlit night
 *     /airSky.html?sun=30&haze=6      a hazy day
 *     /airSky.html?authored=1         the same light under the authored sky, the control
 *     /airSky.html?view=check         the sky alone and flat, every pixel beside `skyRadiance`'s answer:
 *                                     `scripts/air-sky-check.mjs` reads the canvas against it
 *
 * The exposure is worked out from how much light there is unless `scale` says it, so a dusk can be seen at all.
 * Deterministic: a fixed camera and no clock. Nothing under `src/` may import this.
 */
import {
  Camera,
  MeshBuilder,
  buildAirTable,
  computeLightMatrix,
  createEnvironment,
  createRenderer,
  createSkylight,
  resolveSkylight,
  skyRadiance,
} from '../../packages/core/src/index';
import type { SkyAir, SkyColors, Vec3 } from '../../packages/core/src/index';
import { DEV_RENDERER, askedQuality } from './askedQuality';

const ASKED = new URLSearchParams(location.search);
const asked = (name: string, otherwise: number): number => Number(ASKED.get(name) ?? otherwise);
const CHECK = ASKED.get('view') === 'check';
const DEGREE = Math.PI / 180;

const towards = (up: number, round: number): Vec3 => [
  Math.cos(up * DEGREE) * Math.sin(round * DEGREE),
  Math.sin(up * DEGREE),
  -Math.cos(up * DEGREE) * Math.cos(round * DEGREE),
];
const sunDir = towards(asked('sun', 10), 25);
const moonDir = towards(asked('moon', -30), -25);

const started = performance.now();
const table = buildAirTable({ haze: asked('haze', 1), altitude: asked('altitude', 200) });
const built = performance.now() - started;
/* Nothing grades the check, so there the lights themselves are scaled. */
const scale = CHECK ? asked('scale', 1) : 1;
const air: SkyAir = {
  table,
  sunlight: [4 * scale, 4 * scale, 4 * scale],
  moonlight: [0.04 * scale, 0.045 * scale, 0.055 * scale],
  starlight: [0.0006 * scale, 0.0008 * scale, 0.0014 * scale],
};
const light = resolveSkylight(air, sunDir, moonDir, createSkylight());

const luma = (c: Vec3): number => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
const exposure = asked('scale', Math.min(0.55 / Math.max(light.level, 1e-4) ** 0.8, 60));

const canvas = document.getElementById('canvas') as HTMLCanvasElement;
const stats = document.getElementById('stats') as HTMLElement;
const { renderer, backend } = await createRenderer(
  canvas,
  {
    outputTransform: 'agx',
    sceneSamples: 4,
    directionalShadowMaxDistance: 400,
    ...askedQuality(),
    ...(CHECK ? { outputTransform: 'none' as const } : {}),
  },
  DEV_RENDERER,
);
renderer.resize();

const ground = new MeshBuilder();
ground.addBox([0, -1, 0], [4000, 1, 4000], [0.16, 0.18, 0.1]);
for (let i = 0; i < 7; i++) {
  const far = 120 + i * i * 70;
  const side = ((i * 37) % 11) - 5;
  const wide = far * 0.34;
  const peak: Vec3 = [side * far * 0.16, far * 0.15, -far];
  const ring = Array.from({ length: 13 }, (_, k): Vec3 => {
    const turn = (k / 12) * Math.PI * 2;
    return [peak[0] + Math.sin(turn) * wide, 0, peak[2] + Math.cos(turn) * wide * 0.6];
  });
  for (let k = 0; k < 12; k++) {
    const [a, b] = [ring[k] as Vec3, ring[k + 1] as Vec3];
    ground.addQuad(a, b, peak, peak, [0.2, 0.2, 0.18]);
  }
}
for (const x of [-7, -2.5, 2, 8])
  ground.addBox([x, 2, -22 - Math.abs(x)], [0.7, 2, 0.7], [0.7, 0.68, 0.64]);
ground.addSphere([-4.8, 1.6, -19], 1.6, [0.75, 0.75, 0.75]);
const world = renderer.createMesh(ground.build());
const still = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);

const camera = new Camera();
camera.fovYDeg = CHECK ? 100 : 55;
camera.near = 0.3;
camera.far = 8000;
camera.position[1] = 2.2;
const ahead = towards(CHECK ? asked('look', 20) : 11, asked('turn', 0));
camera.lookAt(ahead[0] * 10, 2.2 + ahead[1] * 10, ahead[2] * 10);
camera.updateMatrices(canvas.width / canvas.height);

const byDay = luma(light.sunColor) > luma(light.moonColor);
const env = createEnvironment({
  directionalDir: byDay ? sunDir : moonDir,
  directionalColor: byDay ? light.sunColor : light.moonColor,
  ambient: light.ambient,
  ambientGround: light.ambientGround,
  fogColor: light.fogColor,
  fogDensity: asked('fog', 0.0004),
  fogHeightFalloff: 0.004,
  /* Toward the sun whichever body lights the ground, since at dusk that is where the glow still is. */
  fogSunGlow: { color: light.fogGlow, exponent: 8, direction: sunDir },
  shadowStrength: 1,
});
const lightMatrix = new Float32Array(16);
env.lightViewProj = lightMatrix;

const sky: SkyColors = {
  top: light.skyTop,
  horizon: light.skyHorizon,
  deep: light.skyDeep,
  sunDir,
  sunColor: CHECK ? [0, 0, 0] : light.sunColor,
  sunAngularRadius: CHECK ? 0.001 : 0.0075,
  moonDir,
  moonColor: CHECK ? [0, 0, 0] : [0.9, 0.92, 1],
  moonAngularRadius: 0.012,
  moonPhase: 0.4,
  /* Stars and the moon's disc by what the exposure makes of them, or a night's blows them out. */
  nightFactor: Math.min(Math.max(-asked('sun', 10) / 12, 0), 1) / Math.max(exposure, 1),
  cloudOffsetX: 0,
  cloudOffsetZ: 0,
  clouds: CHECK ? 0 : asked('clouds', 1),
  air: ASKED.has('authored') ? null : air,
};

/** What the canvas should say at a few places, for the check: direction in, the sky's own arithmetic out. */
function expected(): { x: number; y: number; rgb: Vec3 }[] {
  const places = [];
  const [w, h] = [canvas.width, canvas.height];
  const inverse = camera.invViewProjection;
  for (let j = 1; j < 12; j++) {
    for (let i = 1; i < 16; i++) {
      const [x, y] = [Math.round((i / 16) * w), Math.round((j / 12) * h)];
      const [nx, ny] = [((x + 0.5) / w) * 2 - 1, 1 - ((y + 0.5) / h) * 2];
      const at = [0, 1, 2, 3].map(
        (r) =>
          (inverse[r] as number) * nx +
          (inverse[4 + r] as number) * ny +
          (inverse[8 + r] as number) +
          (inverse[12 + r] as number),
      ) as [number, number, number, number];
      const dir = [0, 1, 2].map((r) => (at[r] as number) / at[3] - (camera.position[r] as number));
      const rgb = skyRadiance(air, dir, sunDir, moonDir, [0, 0, 0]);
      const away = Math.acos(
        Math.min(
          1,
          (dir[0]! * sunDir[0] + dir[1]! * sunDir[1] + dir[2]! * sunDir[2]) / Math.hypot(...dir),
        ),
      );
      if (away > 2 * DEGREE) places.push({ x, y, rgb });
    }
  }
  return places;
}

function frame(): void {
  renderer.setOutputExposure(exposure);
  if (!CHECK) {
    env.shadowDepthSpan = computeLightMatrix(
      env.directionalDir,
      0,
      1,
      -22,
      24,
      renderer.shadowMapSize,
      lightMatrix,
    );
    renderer.beginShadowPass(lightMatrix, 'static');
    renderer.drawShadowCasters((sink) => sink.mesh(world, still));
    renderer.endShadowPass();
  }
  renderer.beginFrame(sky.horizon);
  renderer.bindMeshPass(camera, env);
  if (!CHECK) renderer.drawMesh(world, still);
  renderer.drawSky(camera, sky, env);
  renderer.endFrame();
}
const again = (): void => {
  frame();
  requestAnimationFrame(again);
};
again();
if (CHECK) Object.assign(globalThis, { places: expected(), by: backend });
stats.textContent = CHECK
  ? ''
  : `${backend} · table ${built.toFixed(0)} ms · exposure ${exposure.toFixed(2)}`;
Object.assign(globalThis, { __drawn: true });
