/**
 * Is a wall lit from its page as bright as the same wall lit live, and is nothing counted twice?
 *
 * A floor and a wall, once lit by a lamp, the sun or the sky as the frame lights anything, and once from a page that holds what that light gives there, worked out by the engine's own fall-off. A crate stands in front
 * that has no page and is lit live in both, which is what the mark on the lamp is for.
 *
 *     /bakedOnce.html?of=lamp            lit live; `of` is lamp, area, sun or sky
 *     /bakedOnce.html?of=lamp&baked=1    from the page, with the page saying what it holds
 *     /bakedOnce.html?of=lamp&baked=2    from the page, which says nothing: twice the light, which is the control
 *
 * `scripts/baked-once-check.mjs` compares them on both backends. A fixed camera and no clock. Nothing under `src/` may import this.
 */
import {
  Camera,
  MeshBuilder,
  createAreaLightBuffer,
  createEnvironment,
  createPointLightBuffer,
  createRenderer,
  lightmapModel,
  pointLightShape,
  selectAreaLights,
  selectPointLights,
} from '../../packages/core/src/index';
import type {
  AreaLightSource,
  LightKind,
  MeshData,
  PointLightSource,
} from '../../packages/core/src/index';
import { DEV_RENDERER, askedQuality } from './askedQuality';

const ASKED = new URLSearchParams(location.search);
const OF = ASKED.get('of') ?? 'lamp';
const BAKED = Number(ASKED.get('baked') ?? '0');
const AT = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
const state = globalThis as { drawnFor?: string };
const SIDE = 96;
const LAMP: PointLightSource = {
  x: 1.4,
  y: 2.1,
  z: -1.2,
  r: 5,
  g: 4.2,
  b: 3,
  radius: 9,
  flicker: 0,
  shadowNear: 0.1,
  sourceRadius: 0.02,
};
const PANE: AreaLightSource = {
  x: -1,
  y: 3.4,
  z: -0.6,
  r: 3,
  g: 3.4,
  b: 4,
  rightX: 1,
  rightY: 0,
  rightZ: 0,
  upX: 0,
  upY: 0,
  upZ: 1,
  halfWidth: 0.8,
  halfHeight: 0.5,
  range: 30,
};
const SUN = { dir: [0.35, 0.8, 0.49], color: [1.1, 1, 0.8] };
const SKY = { above: [0.6, 0.75, 0.9], below: [0.2, 0.25, 0.3] };

type Triple = [number, number, number];
/** What arrives at a point facing `n`, of the light asked for: the arithmetic the lit stage has for it. */
function arrives(p: Triple, n: Triple): { light: Triple; from: Triple; even: number } {
  if (OF === 'sun') return { light: SUN.color as Triple, from: SUN.dir as Triple, even: 0 };
  if (OF === 'sky') {
    /* Half of both from everywhere, and what the upper half has more: the same share of each colour here. */
    const [a, b] = [SKY.above[0] as number, SKY.below[0] as number];
    return {
      light: SKY.above.map((x, c) => (x + (SKY.below[c] as number)) / 2) as Triple,
      from: [0, (a - b) / (a + b), 0],
      even: 1,
    };
  }
  if (OF === 'area') {
    /* The rectangle in small lamps of its own: a cosine at either end over the square of the way, and over pi. */
    const light: Triple = [0, 0, 0];
    const steps = 24;
    const area = (PANE.halfWidth * 2 * PANE.halfHeight * 2) / (steps * steps);
    for (let i = 0; i < steps; i += 1)
      for (let j = 0; j < steps; j += 1) {
        const d: Triple = [
          PANE.x + ((i + 0.5) / steps - 0.5) * 2 * PANE.halfWidth - p[0],
          PANE.y - p[1],
          PANE.z + ((j + 0.5) / steps - 0.5) * 2 * PANE.halfHeight - p[2],
        ];
        const far = Math.hypot(...d);
        const at = Math.max(0, (d[0] * n[0] + d[1] * n[1] + d[2] * n[2]) / far);
        const share = (at * Math.max(0, d[1] / far) * area) / (far * far * Math.PI);
        light[0] += PANE.r * share;
        light[1] += PANE.g * share;
        light[2] += PANE.b * share;
      }
    return { light, from: [0, 0, 0], even: 1 };
  }
  const d: Triple = [LAMP.x - p[0], LAMP.y - p[1], LAMP.z - p[2]];
  const far = Math.hypot(...d);
  const share = pointLightShape(far, LAMP.radius, 'smooth', undefined);
  return {
    light: [LAMP.r * share, LAMP.g * share, LAMP.b * share],
    from: d.map((x) => x / far) as Triple,
    even: 0,
  };
}

/** A square of `u` and `v` from 0 to 1, in many pieces, that knows where on the page it is: the upper half or the lower. */
function sheet(place: (u: number, v: number) => Triple, n: Triple, half: number): MeshData {
  const cells = 24;
  const across = cells + 1;
  const of = (width: number, one: (u: number, v: number) => number[]): Float32Array =>
    Float32Array.from(
      Array.from({ length: across * across }, (_, i) =>
        one((i % across) / cells, Math.floor(i / across) / cells).slice(0, width),
      ).flat(),
    );
  const indices: number[] = [];
  for (let r = 0; r < cells; r += 1)
    for (let c = 0; c < cells; c += 1) {
      const a = r * across + c;
      indices.push(a, a + across, a + 1, a + 1, a + across, a + across + 1);
    }
  /* A coordinate at the middle of the page's texels, so that no edge is read past. */
  const inside = (x: number): number => (0.5 + x * (SIDE - 1)) / SIDE;
  return {
    positions: of(3, place),
    normals: of(3, () => n),
    colors: of(3, () => [0.6, 0.55, 0.5]),
    emissive: new Float32Array(across * across),
    lightmapUvs: of(2, (u, v) => [inside(u), (inside(v) + half) / 2]),
    indices: Uint32Array.from(indices),
  };
}

async function main(): Promise<void> {
  const canvas = document.getElementById('canvas') as HTMLCanvasElement;
  const { renderer, backend } = await createRenderer(
    canvas,
    { ...askedQuality(), sceneSamples: 1 },
    DEV_RENDERER,
  );
  renderer.resize();
  const floorAt = (u: number, v: number): Triple => [-4 + 8 * u, 0, -4 + 8 * v];
  const wallAt = (u: number, v: number): Triple => [-4 + 8 * u, 4 - 4 * v, -4];
  const floor = renderer.createMesh(sheet(floorAt, [0, 1, 0], 0));
  const wall = renderer.createMesh(sheet(wallAt, [0, 0, 1], 1));
  const crate = renderer.createMesh(
    new MeshBuilder().addBox([1.9, 0.5, 1.2], [0.5, 0.5, 0.5], [0.5, 0.6, 0.7]).build(),
  );
  const irradiance = new Float32Array(SIDE * SIDE * 2 * 3);
  const direction = new Uint8Array(SIDE * SIDE * 2 * 4);
  for (const [half, at, n] of [
    [0, floorAt, [0, 1, 0]],
    [1, wallAt, [0, 0, 1]],
  ] as const)
    for (let y = 0; y < SIDE; y += 1)
      for (let x = 0; x < SIDE; x += 1) {
        const texel = (half * SIDE + y) * SIDE + x;
        const { light, from, even } = arrives(at(x / (SIDE - 1), y / (SIDE - 1)), [...n]);
        irradiance.set(light, texel * 3);
        direction.set(
          [...from, even].map((v) => Math.round((v * 0.5 + 0.5) * 255)),
          texel * 4,
        );
      }
  const holds: readonly LightKind[] =
    BAKED === 1 ? [OF === 'sun' ? 'sun' : OF === 'sky' ? 'sky' : 'lamps'] : [];
  const page = renderer.createLightmap({ width: SIDE, height: SIDE * 2, irradiance, direction });
  const surface = BAKED > 0 ? { model: lightmapModel({ holds }), modelMap: page } : {};

  const env = createEnvironment({
    directionalDir: SUN.dir as Triple,
    directionalColor: OF === 'sun' ? (SUN.color as Triple) : [0, 0, 0],
    ambient: OF === 'sky' ? (SKY.above as Triple) : [0, 0, 0],
    ambientGround: OF === 'sky' ? (SKY.below as Triple) : [0, 0, 0],
    fogDensity: 0,
    shadowStrength: 0,
  });
  const chosen = createPointLightBuffer(renderer.shadedLights);
  const camera = new Camera();
  camera.fovYDeg = 55;
  camera.near = 0.1;
  camera.far = 60;
  camera.position[0] = 0;
  camera.position[1] = 2.4;
  camera.position[2] = 6.4;
  camera.lookAt(0, 1, -2);
  if (OF === 'lamp') {
    selectPointLights([{ ...LAMP, inLightmap: BAKED > 0 }], 0, 2.4, 6.4, chosen, 0);
    env.lightCount = chosen.count;
    env.lightPositions = chosen.positions;
    env.lightColors = chosen.colors;
    env.lightRadii = chosen.radii;
    env.lightSourceRadii = chosen.sourceRadii;
    env.lightWeights = chosen.weights;
    env.lightChannels = chosen.channels;
  }
  if (OF === 'area')
    env.areaLights = selectAreaLights(
      [{ ...PANE, inLightmap: BAKED > 0 }],
      createAreaLightBuffer(),
    );
  let drawn = 0;
  const frame = (): void => {
    requestAnimationFrame(frame);
    camera.updateMatrices(canvas.width / canvas.height);
    renderer.beginFrame([0, 0, 0]);
    renderer.bindMeshPass(camera, env);
    renderer.setMaterial(surface);
    renderer.drawMesh(floor, AT);
    renderer.drawMesh(wall, AT);
    renderer.setMaterial(null);
    renderer.drawMesh(crate, AT);
    renderer.endFrame();
    drawn += 1;
    if (drawn === 20) state.drawnFor = backend;
  };
  requestAnimationFrame(frame);
}

void main();
