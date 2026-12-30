/**
 * Rain, snow and hail over a yard: a roof on posts to be dry under, steps, a table and a wall to land on, and lamps.
 *
 *     /weather.html                       rain by day
 *     /weather.html?kind=snow&night=1     snow, hail, or none; and at night, by three lamps
 *     /weather.html?amount=0.3            how hard, 0 to 1
 *     /weather.html?wind=6,2              metres a second along x and z
 *     /weather.html?size=2&speed=0.5      times the kind's own; and shutter, opacity, splashes, sway the same way
 *     /weather.html?shelter=0             the control: nothing keeps it off
 *     /weather.html?ground=1              kept off by a game's own ground surface instead of by the map
 *     /weather.html?field=1               the older `RainField`, drawn as lines, which draws the same
 *     /weather.html?wet=0.8&puddles=0.5&snow=0.7   what the ground keeps of it, by default what is falling leaves
 *     /weather.html?walk=2                the eye goes ahead, metres a second
 *     /weather.html?blow=0.8              a blast two metres before the eye, so far it pushes; twelve pictures before it is held
 *     /weather.html?frames=120            held after so many sixtieths of a second
 *
 * Deterministic: a sixtieth of a second a frame and no clock. Nothing under `src/` may import this.
 */
import {
  BoxSurface,
  Camera,
  MeshBuilder,
  Precipitation,
  PRECIPITATION,
  RainField,
  computeLightMatrix,
  createEnvironment,
  createPointLightBuffer,
  createRenderer,
  selectPointLights,
} from '../../packages/core/src/index';
import type {
  PointLightSource,
  PrecipitationKind,
  PrecipitationLook,
  RendererApi,
  ShadowCasters,
  SkyColors,
  Vec3,
} from '../../packages/core/src/index';
import { mat4 } from 'gl-matrix';
import { DEV_RENDERER, askedQuality } from './askedQuality';

const ASKED = new URLSearchParams(location.search);
const number = (name: string, otherwise: number): number => Number(ASKED.get(name) ?? otherwise);
const NIGHT = number('night', 0) === 1;
const KIND = (ASKED.get('kind') ?? 'rain') as PrecipitationKind | 'none';
const FRAMES = number('frames', 180);
const WIND = (ASKED.get('wind') ?? '1.5,0.6').split(',').map(Number);
const IDENTITY = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);

const STONE: Vec3 = [0.34, 0.33, 0.32];
const BRICK: Vec3 = [0.36, 0.2, 0.15];
const WOOD: Vec3 = [0.3, 0.2, 0.12];
const TILE: Vec3 = [0.22, 0.12, 0.1];
const HEDGE: Vec3 = [0.09, 0.16, 0.06];

/** What stands in the yard, each with where it is and how large: the mesh and the ground surface are both made of it. */
const THINGS: readonly { at: Vec3; half: Vec3; colour: Vec3; glow?: number }[] = [
  { at: [0, -0.1, 0], half: [30, 0.1, 30], colour: STONE },
  /* The roof on its posts, and a table under half of it. */
  { at: [-3.2, 2.7, -4], half: [2.4, 0.09, 1.9], colour: TILE },
  { at: [-5.4, 1.3, -5.7], half: [0.08, 1.3, 0.08], colour: WOOD },
  { at: [-1.0, 1.3, -5.7], half: [0.08, 1.3, 0.08], colour: WOOD },
  { at: [-5.4, 1.3, -2.3], half: [0.08, 1.3, 0.08], colour: WOOD },
  { at: [-1.0, 1.3, -2.3], half: [0.08, 1.3, 0.08], colour: WOOD },
  { at: [-1.0, 0.76, -3.6], half: [1.3, 0.04, 0.5], colour: WOOD },
  { at: [-2.0, 0.36, -3.6], half: [0.05, 0.36, 0.4], colour: WOOD },
  { at: [0.0, 0.36, -3.6], half: [0.05, 0.36, 0.4], colour: WOOD },
  /* Steps up to a wall with a coping, and a hedge. */
  { at: [3.8, 0.12, -5.2], half: [1.6, 0.12, 1.1], colour: STONE },
  { at: [3.8, 0.34, -5.5], half: [1.6, 0.12, 0.8], colour: STONE },
  { at: [3.8, 0.56, -5.8], half: [1.6, 0.12, 0.5], colour: STONE },
  { at: [2, 1.2, -8.6], half: [12, 1.2, 0.2], colour: BRICK },
  { at: [2, 2.45, -8.6], half: [12, 0.06, 0.28], colour: STONE },
  { at: [7.6, 0.5, -3.2], half: [0.45, 0.5, 2.4], colour: HEDGE },
  /* Lamp posts. */
  { at: [1.6, 1.5, -2.2], half: [0.05, 1.5, 0.05], colour: [0.05, 0.05, 0.06] },
  { at: [1.6, 3.06, -2.2], half: [0.13, 0.1, 0.13], colour: [1, 0.82, 0.55], glow: 3 },
  { at: [-6.6, 1.5, -6.6], half: [0.05, 1.5, 0.05], colour: [0.05, 0.05, 0.06] },
  { at: [-6.6, 3.06, -6.6], half: [0.13, 0.1, 0.13], colour: [1, 0.82, 0.55], glow: 3 },
  { at: [6.2, 1.5, -7.2], half: [0.05, 1.5, 0.05], colour: [0.05, 0.05, 0.06] },
  { at: [6.2, 3.06, -7.2], half: [0.13, 0.1, 0.13], colour: [0.7, 0.85, 1], glow: 3 },
];

const LAMPS: PointLightSource[] = [
  { x: 1.6, y: 2.85, z: -2.2, r: 4.2, g: 2.8, b: 1.5, radius: 15 },
  { x: -6.6, y: 2.85, z: -6.6, r: 4.2, g: 2.8, b: 1.5, radius: 15 },
  { x: 6.2, y: 2.85, z: -7.2, r: 2.0, g: 2.8, b: 4.2, radius: 15 },
].map((one) => ({ ...one, flicker: 0, castsShadow: false, shadowNear: 0.1, sourceRadius: 0.05 }));

async function main(): Promise<void> {
  const canvas = document.getElementById('canvas') as HTMLCanvasElement;
  const created = await createRenderer(
    canvas,
    { directionalShadows: true, shadowStrength: 1, ...askedQuality() } as never,
    DEV_RENDERER,
  );
  const renderer: RendererApi = created.renderer;
  (globalThis as unknown as { __renderer: RendererApi }).__renderer = renderer;

  const builder = new MeshBuilder();
  for (const { at, half, colour, glow } of THINGS) builder.addBox(at, half, colour, glow ?? 0, 0.3);
  const world = renderer.createMesh(builder.build());
  const casters: ShadowCasters = (sink) => sink.mesh(world, IDENTITY);

  const ground = new BoxSurface(
    THINGS.map(({ at, half }) => ({
      minX: at[0] - half[0],
      maxX: at[0] + half[0],
      minZ: at[2] - half[2],
      maxZ: at[2] + half[2],
      topY: at[1] + half[1],
      distanceM: 0,
      tangentX: 1,
      tangentZ: 0,
    })),
  );

  const isDay = !NIGHT;
  const env = createEnvironment({
    directionalDir: NIGHT ? [0.3, 0.8, 0.4] : [0.45, 0.62, 0.64],
    directionalColor: NIGHT ? [0.012, 0.016, 0.028] : [0.5, 0.52, 0.56],
    ambient: NIGHT ? [0.012, 0.016, 0.028] : [0.5, 0.55, 0.62],
    ambientGround: NIGHT ? [0.006, 0.007, 0.01] : [0.22, 0.22, 0.23],
    fogColor: NIGHT ? [0.012, 0.016, 0.026] : [0.5, 0.54, 0.6],
    fogDensity: 0.014,
    nightFactor: 1,
    shadowStrength: isDay ? 0.6 : 0,
  });
  const sky: SkyColors = {
    top: NIGHT ? [0.008, 0.011, 0.02] : [0.42, 0.46, 0.53],
    horizon: NIGHT ? [0.014, 0.018, 0.03] : [0.58, 0.62, 0.67],
    deep: NIGHT ? [0.01, 0.012, 0.018] : [0.4, 0.42, 0.45],
    sunDir: [0, 1, 0],
    sunColor: [0, 0, 0],
    sunAngularRadius: 0.001,
    moonDir: [0, -1, 0],
    moonColor: [0, 0, 0],
    moonAngularRadius: 0.001,
    moonPhase: 0,
    nightFactor: 0,
    cloudOffsetX: 0,
    cloudOffsetZ: 0,
    clouds: 0,
  } as SkyColors;

  const looks: Partial<PrecipitationLook> = {};
  if (KIND !== 'none') {
    const own = PRECIPITATION[KIND];
    looks.amount = number('amount', 1);
    looks.sizeM = own.sizeM * number('size', 1);
    looks.speedMps = own.speedMps * number('speed', 1);
    looks.shutterSec = own.shutterSec * number('shutter', 1);
    looks.opacity = Math.min(1, own.opacity * number('opacity', 1));
    looks.splashes = own.splashes * number('splashes', 1);
    looks.swayM = own.swayM * number('sway', 1);
    looks.count = own.count * number('count', 1);
  }
  const byGround = number('ground', 0) === 1;
  const falls =
    KIND === 'none'
      ? null
      : new Precipitation({ kind: KIND, ...looks, ...(byGround ? { ground } : {}) });
  const field =
    number('field', 0) === 1 ? new RainField({ count: 2400, radiusM: 20, heightM: 12 }) : null;
  const drops = field === null ? null : renderer.createLines(field.segments.capacity, 'rain');

  const camera = new Camera();
  camera.fovYDeg = 55;
  const chosen = createPointLightBuffer(Math.max(1, renderer.shadedLights));
  const matrix = mat4.create() as Float32Array;
  const stats = document.getElementById('stats') as HTMLElement;
  let frame = 0;
  let seconds = 0;

  const draw = (): void => {
    if (frame < FRAMES) seconds += 1 / 60;
    renderer.resize();
    const eyeZ = 4.6 - number('walk', 0) * seconds;
    camera.position[0] = number('x', 1.2);
    camera.position[1] = number('y', 1.65);
    camera.position[2] = number('z', eyeZ);
    camera.lookAt(number('atx', -0.4), number('aty', 1.35), camera.position[2] - 8);
    camera.updateMatrices(canvas.width / Math.max(1, canvas.height));
    const [x, y, z] = camera.position as unknown as Vec3;
    const step = frame < FRAMES ? 1 / 60 : 0;
    if (number('blow', 0) > 0 && frame === FRAMES - 12) {
      const blow = { radiusM: 2.4, pushM: number('blow', 0), seconds: 1 };
      falls?.blow([x - 0.3, y - 0.2, z - 3], blow);
      field?.blow([x - 0.3, y - 0.2, z - 3], blow);
    }
    falls?.update(step, x, y, z, WIND[0], WIND[1]);
    field?.update(step, x, y, z, WIND[0], WIND[1]);

    if (NIGHT) {
      selectPointLights(LAMPS, x, y, z, chosen, 0);
      env.lightCount = chosen.count;
      env.lightPositions = chosen.positions;
      env.lightColors = chosen.colors;
      env.lightRadii = chosen.radii;
      env.lightWeights = chosen.weights;
      env.lightDirections = chosen.directions;
      env.lightConeCos = chosen.coneCos;
    }
    env.surfaceTime = seconds;
    env.wetness = number('wet', KIND === 'rain' ? 1 : KIND === 'hail' ? 0.5 : 0);
    env.puddles = number('puddles', KIND === 'rain' ? 0.5 : 0);
    env.rain = number('rain', KIND === 'rain' ? number('amount', 1) : 0);
    env.snow = number('snow', KIND === 'snow' ? 0.85 : 0);
    env.lightViewProj = matrix;
    env.shadowDepthSpan = computeLightMatrix(
      env.directionalDir,
      0,
      0,
      -3,
      16,
      renderer.shadowMapSize,
      matrix,
    );
    renderer.beginShadowPass(matrix, 'static');
    renderer.drawShadowCasters(casters);
    renderer.endShadowPass();
    if (falls !== null && !byGround && number('shelter', 1) === 1) falls.shelter(renderer, casters);

    renderer.beginFrame(sky.horizon);
    renderer.bindMeshPass(camera, env);
    renderer.drawMesh(world, IDENTITY);
    renderer.drawSky(camera, sky, env);
    if (field !== null && drops !== null)
      renderer.drawLines(
        drops,
        field.segments,
        IDENTITY,
        camera,
        env,
        [0.55, 0.6, 0.68],
        0.006,
        0.7,
        0.4,
      );
    else if (falls !== null) renderer.drawPrecipitation(falls, camera, env);
    renderer.endFrame();
    frame += 1;
    stats.textContent = `${created.backend} · ${KIND} ${NIGHT ? 'at night' : 'by day'} · ${Math.min(frame, FRAMES)}`;
    if (frame === FRAMES + 8) (globalThis as unknown as { __drawn?: boolean }).__drawn = true;
    requestAnimationFrame(draw);
  };
  requestAnimationFrame(draw);
}

main().catch((error: unknown) => {
  const box = document.getElementById('error');
  if (box !== null)
    box.textContent = error instanceof Error ? (error.stack ?? error.message) : String(error);
});
