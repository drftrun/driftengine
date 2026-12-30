/**
 * A room lit by `@driftengine/light` in the page itself, beside the same room lit live.
 *
 *     /litLevel.html                 one lamp, live
 *     /litLevel.html?baked=1         the lamp baked, and nothing of what surfaces give back: has to look the same
 *     /litLevel.html?baked=2         all of it: the lamp, a sky through a door, a wall that glows and what they all give back
 *     &rays=64 &density=20           how fine
 *     &threads=0                     on this many threads; `begun` in the console says how many there were
 *
 * `scripts/lit-level-check.mjs` compares the first two on both backends. A fixed camera and no clock. Nothing under `src/` may import this.
 */
import { type BakeScene, bakeLight } from '../../packages/light/src/index';
import { spawnLightWorker } from '../../packages/light/src/workers';
import {
  Camera,
  MeshBuilder,
  createEnvironment,
  createPointLightBuffer,
  createRenderer,
  lightmapModel,
  selectPointLights,
} from '../../packages/core/src/index';
import type { MeshData, PointLightSource } from '../../packages/core/src/index';
import { DEV_RENDERER, askedQuality } from './askedQuality';

const ASKED = new URLSearchParams(location.search);
const BAKED = Number(ASKED.get('baked') ?? '0');
const AT = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
const state = globalThis as { drawnFor?: string; took?: number; begun?: number };
const LAMP: PointLightSource = {
  x: -1.6,
  y: 2.2,
  z: 0.4,
  r: 1.1,
  g: 0.85,
  b: 0.55,
  radius: 10,
  flicker: 0,
  shadowNear: 0.05,
  sourceRadius: 0.02,
};

type Triple = [number, number, number];
/** A sheet in many pieces from a corner along two ways, facing where they turn from the one to the other. */
function sheet(corner: Triple, u: Triple, v: Triple, color: Triple, cells = 12): MeshData {
  const n: Triple = [
    u[1] * v[2] - u[2] * v[1],
    u[2] * v[0] - u[0] * v[2],
    u[0] * v[1] - u[1] * v[0],
  ];
  const long = Math.hypot(...n);
  const across = cells + 1;
  const each = (one: (s: number, t: number) => number[]): Float32Array =>
    Float32Array.from(
      Array.from({ length: across * across }, (_, i) =>
        one((i % across) / cells, Math.floor(i / across) / cells),
      ).flat(),
    );
  const indices: number[] = [];
  for (let r = 0; r < cells; r += 1)
    for (let c = 0; c < cells; c += 1) {
      const a = r * across + c;
      indices.push(a, a + 1, a + across, a + 1, a + across + 1, a + across);
    }
  return {
    positions: each((s, t) =>
      corner.map((x, c) => x + (u[c] as number) * s + (v[c] as number) * t),
    ),
    normals: each(() => n.map((x) => x / long)),
    colors: each(() => color),
    emissive: new Float32Array(across * across),
    indices: Uint32Array.from(indices),
  };
}

const STONE: Triple = [0.62, 0.58, 0.52];
const ROOM: { mesh: MeshData; glow?: Triple }[] = [
  { mesh: sheet([-4, 0, -4], [0, 0, 8], [8, 0, 0], STONE) },
  { mesh: sheet([-4, 3.2, -4], [8, 0, 0], [0, 0, 8], STONE) },
  { mesh: sheet([-4, 0, -4], [8, 0, 0], [0, 3.2, 0], STONE) },
  { mesh: sheet([-4, 0, 4], [0, 0, -8], [0, 3.2, 0], [0.7, 0.16, 0.12]) },
  /* The wall on the right has a door in it, and the sky beyond. */
  { mesh: sheet([4, 0, -4], [0, 0, 2.6], [0, 3.2, 0], [0.16, 0.5, 0.2]) },
  { mesh: sheet([4, 0, 0], [0, 0, 4], [0, 3.2, 0], [0.16, 0.5, 0.2]) },
  { mesh: sheet([4, 2.4, -1.4], [0, 0, 1.4], [0, 0.8, 0], [0.16, 0.5, 0.2], 4) },
  { mesh: new MeshBuilder().addBox([1.2, 0.6, -1.4], [0.6, 0.6, 0.6], STONE).build() },
  { mesh: new MeshBuilder().addBox([-0.6, 1, -2.6], [0.3, 1, 0.3], STONE).build() },
  {
    mesh: new MeshBuilder().addBox([2.6, 2.2, -3.95], [0.7, 0.25, 0.04], [0.9, 0.9, 0.9]).build(),
    glow: [1.2, 1.6, 2.4],
  },
];

async function main(): Promise<void> {
  const canvas = document.getElementById('canvas') as HTMLCanvasElement;
  const { renderer, backend } = await createRenderer(
    canvas,
    { ...askedQuality(), sceneSamples: 1 },
    DEV_RENDERER,
  );
  renderer.resize();
  const { flicker: _flicker, shadowNear: _near, ...lamp } = LAMP;
  const level: BakeScene = {
    meshes: ROOM.map(({ mesh, glow }) => ({
      mesh,
      ...(BAKED === 2 && glow !== undefined ? { material: { glow } } : {}),
    })),
    lamps: [lamp],
    ...(BAKED === 2 ? { sky: { above: [0.55, 0.8, 1.25], below: [0.4, 0.4, 0.36] } } : {}),
  };
  const from = performance.now();
  const lit =
    BAKED === 0
      ? null
      : await bakeLight(level, {
          ...(ASKED.has('threads') ? { threads: Number(ASKED.get('threads')) } : {}),
          worker: () => {
            state.begun = (state.begun ?? 0) + 1;
            return spawnLightWorker();
          },
          density: Number(ASKED.get('density') ?? '20'),
          rays: Number(ASKED.get('rays') ?? '64'),
          bounces: BAKED === 1 ? 0 : 6,
        });
  state.took = Math.round(performance.now() - from);
  const pages = lit?.pages.map(({ width, height, irradiance, direction }) =>
    renderer.createLightmap({ width, height, irradiance, direction: direction as Uint8Array }),
  );
  const parts = ROOM.map((_, i) =>
    renderer.createMesh(
      lit === null ? (ROOM[i] as { mesh: MeshData }).mesh : (lit.meshes[i] as MeshData),
    ),
  );
  const env = createEnvironment({
    directionalColor: [0, 0, 0],
    ambient: [0, 0, 0],
    ambientGround: [0, 0, 0],
    fogDensity: 0,
    shadowStrength: 0,
    nightFactor: 1,
  });
  const chosen = createPointLightBuffer(renderer.shadedLights);
  const camera = new Camera();
  camera.fovYDeg = 62;
  camera.near = 0.1;
  camera.far = 60;
  camera.position[0] = 0.4;
  camera.position[1] = 1.7;
  camera.position[2] = 3.9;
  camera.lookAt(0.2, 1.2, -2);
  selectPointLights([{ ...LAMP, inLightmap: BAKED > 0 }], 0.4, 1.7, 3.9, chosen, 0);
  env.lightCount = chosen.count;
  env.lightPositions = chosen.positions;
  env.lightColors = chosen.colors;
  env.lightRadii = chosen.radii;
  env.lightSourceRadii = chosen.sourceRadii;
  env.lightWeights = chosen.weights;
  env.lightChannels = chosen.channels;
  let drawn = 0;
  const frame = (): void => {
    requestAnimationFrame(frame);
    camera.updateMatrices(canvas.width / canvas.height);
    renderer.beginFrame([0, 0, 0]);
    renderer.bindMeshPass(camera, env);
    parts.forEach((mesh, i) => {
      const bind = lit?.binds.find((one) => one.mesh === i);
      if (bind === undefined || pages === undefined || lit === null) renderer.setMaterial(null);
      else
        renderer.setMaterial({
          model: lightmapModel({ region: bind.region, holds: lit.pages[bind.page]?.holds ?? [] }),
          modelMap: pages[bind.page] as never,
        });
      renderer.drawMesh(mesh, AT);
    });
    renderer.endFrame();
    drawn += 1;
    if (drawn === 20) state.drawnFor = backend;
  };
  requestAnimationFrame(frame);
}
void main();
