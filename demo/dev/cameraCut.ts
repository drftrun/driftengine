/**
 * The first picture after a camera has cut: is the light in it what it is a second later?
 *
 * Two places forty metres apart, each with two lamps and a rectangle that casts, a post that stands and somebody who stands beside it. The camera looks at one for a second
 * and is then at the other, and stops after `?frames=` pictures of it. The lamps' shadows are otherwise drawn a few faces a frame, faded in and handed over, all of which is for a
 * camera that moves.
 *
 *     /cameraCut.html?frames=1           the first picture, `cameraCut()` said
 *     /cameraCut.html?frames=60          a second later, which the first has to be
 *     /cameraCut.html?frames=1&cut=0     the first where nobody said it: the control, which it may not be
 *
 * `scripts/camera-cut-check.mjs` compares them on both backends. Deterministic: a fixed step and no clock. Nothing under `src/` may import this.
 */
import {
  Camera,
  MeshBuilder,
  createAreaLightBuffer,
  createEnvironment,
  createPointLightBuffer,
  createRenderer,
  selectAreaLights,
  selectPointLights,
} from '../../packages/core/src/index';
import type {
  AreaLightSource,
  PointLightSource,
  ShadowCasters,
} from '../../packages/core/src/index';
import { DEV_RENDERER, askedQuality } from './askedQuality';

const ASKED = new URLSearchParams(location.search);
const PICTURES = Number(ASKED.get('frames') ?? 1);
const SAYS_SO = ASKED.get('cut') !== '0';
const PLACES = [0, 40];
const state = globalThis as { drawnFor?: string };

async function main(): Promise<void> {
  const canvas = document.getElementById('canvas') as HTMLCanvasElement;
  const quality = { ...askedQuality(), directionalShadows: false };
  const { renderer, backend } = await createRenderer(canvas, quality, DEV_RENDERER);
  renderer.resize();
  const at = (x: number): Float32Array =>
    new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, 0, 0, 1]);
  const box = (middle: number[], half: number[], tone: number) =>
    renderer.createMesh(
      new MeshBuilder()
        .addBox(middle as [number, number, number], half as [number, number, number], [
          tone,
          tone,
          tone,
        ])
        .build(),
    );
  const floor = box([0, -0.1, 0], [9, 0.1, 9], 0.55);
  const post = box([0.7, 0.9, 0], [0.12, 0.9, 0.12], 0.7);
  const person = box([-0.6, 0.6, 0.4], [0.2, 0.6, 0.2], 0.8);
  const places = PLACES.map(at);

  const lights: PointLightSource[] = PLACES.flatMap((x) =>
    [-1.6, 1.8].map((side) => ({
      x: x + side,
      y: 2.2,
      z: 1.2,
      r: 1.4,
      g: side < 0 ? 1 : 0.7,
      b: side < 0 ? 0.8 : 0.35,
      radius: 9,
      flicker: 0,
      shadowNear: 0.1,
      sourceRadius: 0.05,
      castsShadow: true,
    })),
  );
  const panels: AreaLightSource[] = PLACES.map((x) => ({
    x,
    y: 3,
    z: -2,
    r: 1.5,
    g: 1.9,
    b: 2.4,
    rightX: 1,
    rightY: 0,
    rightZ: 0,
    upX: 0,
    upY: 0,
    upZ: 1,
    halfWidth: 0.4,
    halfHeight: 0.4,
    castsShadow: true,
    shadowRange: 9,
    shadowNear: 0.1,
  }));
  const stands: ShadowCasters = (sink) => {
    for (const place of places) {
      sink.mesh(floor, place);
      sink.mesh(post, place);
    }
  };
  const moves: ShadowCasters = (sink) => {
    for (const place of places) sink.mesh(person, place);
  };
  const env = createEnvironment({
    directionalColor: [0, 0, 0],
    ambient: [0.02, 0.02, 0.025],
    ambientGround: [0.01, 0.01, 0.01],
    fogDensity: 0,
    nightFactor: 1,
  });
  const lamps = createPointLightBuffer();
  const rectangles = createAreaLightBuffer();
  selectAreaLights(panels, rectangles);
  env.areaLights = rectangles;
  renderer.prepareStaticPointShadows(lights, panels);

  const camera = new Camera();
  camera.fovYDeg = 50;
  const draw = (x: number): void => {
    camera.position[0] = x;
    camera.position[1] = 2.6;
    camera.position[2] = 5.2;
    camera.lookAt(x, 0.6, 0);
    camera.updateMatrices(canvas.width / canvas.height);
    selectPointLights(lights, x, 2.6, 5.2, lamps, 0, 60, x - 0.6, 0.6, 0.4);
    env.lightCount = lamps.count;
    env.lightPositions = lamps.positions;
    env.lightColors = lamps.colors;
    env.lightRadii = lamps.radii;
    env.lightSourceRadii = lamps.sourceRadii;
    env.lightWeights = lamps.weights;
    env.lightDirections = lamps.directions;
    env.lightConeCos = lamps.coneCos;
    env.lightIesProfiles = lamps.iesProfiles;
    env.activeLightWorldIndices = lamps.sourceIndex;
    renderer.updatePointShadows(
      lights,
      lamps.sourceIndex,
      lamps.count,
      x - 0.6,
      0.6,
      0.4,
      1 / 60,
      stands,
      moves,
      lamps.shadowIndex,
      lamps.shadowCount,
      panels,
    );
    renderer.beginFrame([0.01, 0.012, 0.016]);
    renderer.bindMeshPass(camera, env);
    for (const place of places)
      for (const mesh of [floor, post, person]) renderer.drawMesh(mesh, place);
    renderer.endFrame();
  };
  const next = () => new Promise((resolve) => requestAnimationFrame(resolve));
  await renderer.ready();
  for (let k = 0; k < 60; k += 1) {
    draw(PLACES[0] as number);
    await next();
  }
  if (SAYS_SO) renderer.cameraCut();
  for (let k = 0; k < PICTURES; k += 1) {
    draw(PLACES[1] as number);
    await next();
  }
  state.drawnFor = backend;
}

void main();
