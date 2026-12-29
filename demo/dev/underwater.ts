/**
 * The eye under water: a sea with a pier over it, posts and coloured blocks going away under it, and a lamp's beam.
 *
 *     /underwater.html                    three metres down, looking level, with everything a water can say
 *     /underwater.html?was=1              the same water saying only a colour and a density, as every one did before 4.30.1
 *     /underwater.html?pitch=60           looking up, for the window overhead; -40 looks into the deep
 *     /underwater.html?depth=0.02         the surface across the lens; depth is under it, and less than none is over
 *     /underwater.html?w={"darkening":0}  any field of the water, over what the page sets
 *     /underwater.html?pool=20           a pool of so many metres from its middle to its side, and no sea
 *     /underwater.html?beam=0&pier=0&water=0&sky=air   without the beam, the pier, the sheet of water; under a sky of real air
 *
 * It reads no clock: `?t=` is the instant, so two runs are the same pixels.
 */
import {
  Camera,
  MeshBuilder,
  buildLightVolume,
  createEnvironment,
  createRenderer,
} from '../../packages/core/src/index';
import type { SkyColors, UnderwaterAtmosphere, Vec3 } from '../../packages/core/src/index';
import { DEV_RENDERER, askedQuality } from './askedQuality';

const ASKED = new URLSearchParams(location.search);
const asked = (name: string, otherwise: number): number => {
  const said = ASKED.get(name);
  const value = said === null || said === '' ? Number.NaN : Number(said);
  return Number.isFinite(value) ? value : otherwise;
};

const IDENTITY = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
const SUN: Vec3 = [0.35, 0.8, -0.49];
const DEEP: Vec3 = [0.02, 0.12, 0.16];

const plain: UnderwaterAtmosphere = {
  surfaceY: 0,
  color: [0.03, 0.2, 0.24],
  fogDensity: 0.045,
  transitionDepth: 0.03,
};
const whole: UnderwaterAtmosphere = {
  ...plain,
  fogMode: 'exponential',
  fogDensity: 0.07,
  surfaceColor: [0.12, 0.5, 0.52],
  darkening: 0.05,
  absorption: [0.3, 0.06, 0.04],
  sunGlow: { color: [0.5, 0.7, 0.6], exponent: 10 },
  window: true,
  lens: 0.12,
};
const underwater: UnderwaterAtmosphere = {
  ...(ASKED.has('was') ? plain : whole),
  ...(JSON.parse(ASKED.get('w') ?? '{}') as Partial<UnderwaterAtmosphere>),
};

/** The bed, posts from two metres off to forty, and by them a block of each colour to see go. */
function buildBed(): MeshBuilder {
  const b = new MeshBuilder();
  b.addBox([0, -13, 0], [160, 1, 160], [0.62, 0.56, 0.44]);
  const colours: readonly Vec3[] = [
    [0.8, 0.08, 0.06],
    [0.85, 0.7, 0.1],
    [0.8, 0.8, 0.8],
  ];
  for (let i = 0; i < 8; i++) {
    const far = 2.5 + i * i * 0.75 + i * 1.5;
    const side = 1.6 + i * 0.7;
    b.addBox([-side, -6, -far], [0.22, 6.6, 0.22], [0.42, 0.36, 0.3]);
    b.addBox([side, -6, -far], [0.22, 6.6, 0.22], [0.42, 0.36, 0.3]);
    colours.forEach((colour, c) =>
      b.addBox([side - 0.55 - c * 0.42, -3.2, -far], [0.18, 0.18, 0.18], colour),
    );
  }
  for (let i = 0; i < 14; i++) {
    const a = i * 2.4;
    b.addSphere(
      [Math.sin(a) * (4 + i * 1.6), -12, Math.cos(a) * (4 + i * 1.6) - 10],
      0.8 + (i % 3) * 0.5,
      [0.4, 0.38, 0.33],
    );
  }
  return b;
}

/** Boards over the posts, a gap between every two, and a hull beside them. */
function buildPier(): MeshBuilder {
  const b = new MeshBuilder();
  for (let i = 0; i < 26; i++)
    b.addBox([0, 1.1, -1.5 - i * 0.9], [2.6, 0.06, 0.32], [0.5, 0.38, 0.26]);
  b.addBox([5.5, 0.1, -5], [1.1, 0.5, 2.6], [0.7, 0.16, 0.12]);
  return b;
}

async function main(): Promise<void> {
  const canvas = document.getElementById('canvas') as HTMLCanvasElement;
  const { renderer, backend } = await createRenderer(
    canvas,
    { outputTransform: 'agx', sceneSamples: 4, hdrScene: true, ...askedQuality() },
    DEV_RENDERER,
  );
  await renderer.ready();
  renderer.resize();
  const bed = renderer.createMesh(buildBed().build());
  const pier = renderer.createMesh(buildPier().build());
  const shaft = renderer.createMesh(
    buildLightVolume({ nearM: 0.2, lengthM: 11, spread: 0.16, color: [1, 0.95, 0.8] }),
  );
  const water = renderer.createWater();
  const env = createEnvironment({
    directionalDir: SUN,
    directionalColor: [2.2, 2.1, 1.9],
    ambient: [0.5, 0.58, 0.66],
    ambientGround: [0.2, 0.22, 0.2],
    fogColor: [0.62, 0.74, 0.86],
    fogDensity: 0.002,
    underwater,
  });
  const sky: SkyColors = {
    top: [0.16, 0.34, 0.68],
    horizon: [0.62, 0.74, 0.86],
    deep: [0.3, 0.36, 0.42],
    sunDir: SUN,
    sunColor: [6, 5.6, 4.8],
    sunAngularRadius: 0.0075,
    moonDir: [0, -1, 0],
    moonColor: [0, 0, 0],
    moonAngularRadius: 0.01,
    moonPhase: 0,
    nightFactor: 0,
    cloudOffsetX: 3,
    cloudOffsetZ: 1,
    clouds: 1,
  };

  const camera = new Camera();
  camera.fovYDeg = asked('fov', 62);
  camera.near = 0.05;
  camera.far = 900;
  const depth = asked('depth', 3);
  const pitch = (asked('pitch', 0) * Math.PI) / 180;
  const turn = (asked('turn', 0) * Math.PI) / 180;
  camera.position[1] = -depth;
  const ahead = Math.cos(pitch);
  camera.lookAt(Math.sin(turn) * ahead, -depth + Math.sin(pitch), -Math.cos(turn) * ahead);
  camera.updateMatrices(canvas.width / Math.max(1, canvas.height));

  /* From a lamp on a post, down and across the way ahead. */
  const beam = new Float32Array(16);
  const placed = asked('beamfar', 9);
  const down: Vec3 = [0.75, -0.6, -0.28];
  const right: Vec3 = [0.66, 0, 0.75];
  const up: Vec3 = [
    down[1] * right[2] - down[2] * right[1],
    down[2] * right[0] - down[0] * right[2],
    down[0] * right[1] - down[1] * right[0],
  ];
  beam.set([...right, 0, ...up, 0, ...down, 0, -4, -0.8, -placed, 1]);

  const stats = document.getElementById('stats') as HTMLElement;
  stats.textContent = `${backend} · ${depth} m under · ${ASKED.has('was') ? 'a colour and a density' : 'everything'}`;
  const pool = asked('pool', 0);
  const time = asked('t', 11.5);
  let frames = 0;
  const frame = (): void => {
    renderer.beginFrame([0.3, 0.4, 0.5]);
    renderer.bindMeshPass(camera, env);
    renderer.drawMesh(bed, IDENTITY);
    if (ASKED.get('pier') !== '0') renderer.drawMesh(pier, IDENTITY);
    renderer.drawSky(camera, sky, env);
    if (ASKED.get('water') !== '0') {
      renderer.drawWater(
        water,
        camera,
        time,
        {
          level: 0,
          deepColor: DEEP,
          shallowColor: [0.1, 0.32, 0.36],
          density: 0.7,
          agitation: asked('agitation', 0.5),
          ...(pool > 0 && { bounds: { centreX: 0, centreZ: -pool * 0.6, halfM: pool } }),
        },
        env,
        4,
        1.5,
      );
    }
    if (ASKED.get('beam') !== '0') {
      renderer.drawLightVolume(shaft, beam, camera, 0.8, 11, 0.16, { dust: 0.2, env });
    }
    renderer.endFrame();
    frames += 1;
    if (frames === 6) Object.assign(globalThis, { held: true });
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

main().catch((error: unknown) => {
  const box = document.getElementById('error');
  if (box !== null)
    box.textContent = error instanceof Error ? (error.stack ?? error.message) : String(error);
});
