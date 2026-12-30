/**
 * The one wind by place (`WindPlaces`): a field of tall grass with a wall across it. Behind the wall it stands still, and over the rest gusts go by. `?places=0` is the same wind everywhere, `?t=` a moment, `?dir=` degrees.
 */
import { mat4 } from 'gl-matrix';
import {
  Camera,
  WindPlaces,
  createEnvironment,
  createRenderer,
  createInstanceData,
  solidBox,
  solidToMesh,
  transformSolid,
} from '@driftengine/core';
import type { MeshData } from '@driftengine/core';

const query = new URLSearchParams(location.search);
const number = (name: string, usual: number): number => Number(query.get(name) ?? usual);
const canvas = document.querySelector('#scene') as HTMLCanvasElement;
const { renderer } = await createRenderer(
  canvas,
  { sceneSamples: 4, outputTransform: 'aces' },
  { preferWebGpu: query.get('backend') !== 'webgl2', splash: false },
);
renderer.resize();
addEventListener('resize', () => renderer.resize());

/** A blade bent nowhere, in four pieces up, lighter at its tip. */
function blade(): MeshData {
  const [positions, normals, colors, indices]: number[][] = [[], [], [], []];
  for (let k = 0; k <= 4; k += 1) {
    const [y, half, tone] = [k / 4, 0.03 * (1 - k / 4.6), 0.25 + 0.75 * (k / 4)];
    for (const side of [-1, 1]) {
      positions.push(side * half, y, 0);
      normals.push(0, 0.6, 0.8);
      colors.push(0.2 * tone, 0.34 * tone, 0.07 * tone);
    }
    if (k > 0) indices.push(k * 2 - 2, k * 2 - 1, k * 2 + 1, k * 2 - 2, k * 2 + 1, k * 2);
  }
  return {
    positions: Float32Array.from(positions),
    normals: Float32Array.from(normals),
    colors: Float32Array.from(colors),
    emissive: new Float32Array(positions.length / 3),
    indices: Uint32Array.from(indices),
  } as MeshData;
}
const across = 260;
const field = createInstanceData(across * across);
for (let i = 0; i < across * across; i += 1) {
  const [a, b] = [((i * 0.618034) % 1) - 0.5, ((i * 0.754878) % 1) - 0.5];
  const [x, z] = [a * 26, b * 26];
  field.positions.set([x, 0, z], i * 3);
  field.scaleAndYaw.set([0.55 + 0.35 * ((i * 0.31) % 1), i * 2.4], i * 2);
  field.tints.set([1, 1, 1], i * 3);
  field.windResponse.set([1, 1, 0], i * 3);
  field.count = i + 1;
}
const grass = renderer.createScatter(blade(), field);
renderer.uploadScatter(grass, field);
const at = mat4.fromTranslation(mat4.create(), [0, 1, 0]);
const wall = renderer.createMesh(
  solidToMesh(transformSolid(solidBox(0.4, 2, 9), at), [0.5, 0.46, 0.4]),
);
const floor = renderer.createMesh(
  solidToMesh(
    transformSolid(solidBox(28, 0.2, 28), mat4.fromTranslation(mat4.create(), [0, -0.1, 0])),
    [0.12, 0.13, 0.05],
  ),
);

const turn = (number('dir', 0) * Math.PI) / 180;
const speed = number('speed', 12);
const t = number('t', 3);
const wind = {
  velocityX: Math.cos(turn) * speed,
  velocityZ: Math.sin(turn) * speed,
  speed,
  gust: 0,
  driftX: Math.cos(turn) * speed * t,
  driftZ: Math.sin(turn) * speed * t,
};
const places = new WindPlaces({
  gusts: number('gusts', 0.6),
  shelters: [{ box: [-0.2, 0, -4.5, 0.2, 2, 4.5], takes: 1 }],
});
places.follow(wind);
if (query.get('places') !== '0') renderer.setWindPlaces(places);
const environment = createEnvironment();
environment.fogDensity = 0;
environment.ambient = [0.5, 0.55, 0.62];
environment.directionalDir = [-0.4, 0.8, 0.45];
environment.directionalColor = [1.9, 1.8, 1.5];
const camera = new Camera();
camera.fovYDeg = 45;
const stands = [2, 9, 15];
for (let i = 0; i < 3; i += 1) camera.position[i] = stands[i] as number;
camera.lookAt(2, 0, 0);
const IDENTITY = mat4.create();
Object.assign(window, {
  told: {
    behind: places.shareAt(2, 0.5, 0),
    before: places.shareAt(-3, 0.5, 0),
    beside: places.shareAt(2, 0.5, 9),
  },
});
function frame(): void {
  camera.updateMatrices(renderer.aspect);
  renderer.setWind(wind.velocityX, wind.velocityZ, wind.gust, t);
  renderer.beginFrame([0.6, 0.7, 0.85]);
  renderer.bindMeshPass(camera, environment);
  renderer.drawMesh(wall, IDENTITY);
  renderer.drawMesh(floor, IDENTITY);
  renderer.drawScatter(
    grass,
    field,
    camera,
    environment,
    wind.velocityX,
    wind.velocityZ,
    wind.gust,
    t,
  );
  renderer.endFrame();
  requestAnimationFrame(frame);
}
frame();
