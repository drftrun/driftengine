/**
 * Small things that are many: debris that lies where it fell, and a swarm on a floor, a table, walls. `?t=` is how many seconds have gone, `?flee=1` somebody stands in the middle of the swarm.
 */
import { mat4 } from 'gl-matrix';
import {
  Camera,
  Debris,
  Swarm,
  asksWorld,
  buildLevel,
  computeLightMatrixForBounds,
  createEnvironment,
  createRenderer,
  looseStone,
  mergeSolids,
  solidSphere,
  solidToMesh,
  transformSolid,
} from '@driftengine/core';
import { BODY_STATIC, PhysicsWorld, boxShape } from '@driftengine/core';

const query = new URLSearchParams(location.search);
const canvas = document.querySelector('#scene') as HTMLCanvasElement;
const { renderer } = await createRenderer(
  canvas,
  { sceneSamples: 4, outputTransform: 'aces', ambientOcclusion: 0.5 },
  { preferWebGpu: query.get('backend') !== 'webgl2', splash: false },
);
renderer.resize();
addEventListener('resize', () => renderer.resize());
const level = buildLevel(
  [
    { as: 'room', min: [-3, 0, -3], max: [3, 2.8, 3], isOpen: true },
    { as: 'block', min: [-0.8, 0, -1.4], max: [0.8, 0.8, -0.4] },
  ],
  {
    walls: { laid: 'blocks', size: [0.5, 0.25], worn: 0.4 },
    floors: { laid: 'boards', colour: [0.2, 0.13, 0.08] },
  },
);
const world = new PhysicsWorld();
for (const [x0, y0, z0, x1, y1, z1] of level.boxes)
  world.addBody({
    type: BODY_STATIC,
    shape: boxShape((x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2),
    x: (x0 + x1) / 2,
    y: (y0 + y1) / 2,
    z: (z0 + z1) / 2,
  });
const asks = asksWorld(world);
const debris = new Debris({ most: 300, asks });
const swarm = new Swarm({ count: 220, asks, seed: 2, speed: 0.9, size: 0.09 });
swarm.release([1.4, 1, 1], 1.1);
if (query.get('flee') === '1') swarm.from = [1.4, 0, 1];
debris.throw({
  at: [0, 1.5, -0.9],
  speed: 3.4,
  spread: 100,
  count: 240,
  size: [0.015, 0.06],
  seed: 4,
  tint: [0.5, 0.47, 0.42],
});
for (let t = 0; t < Number(query.get('t') ?? 4); t += 1 / 60) {
  debris.step(1 / 60);
  swarm.step(1 / 60);
}
const scaled = (x: number, y: number, z: number, sx: number, sy: number, sz: number): mat4 =>
  mat4.fromValues(sx, 0, 0, 0, 0, sy, 0, 0, 0, 0, sz, 0, x, y, z, 1);
const beetle = solidToMesh(
  mergeSolids([
    transformSolid(solidSphere(0.5, 12, true), scaled(0, 0.22, -0.08, 0.62, 0.42, 0.8)),
    transformSolid(solidSphere(0.5, 10, true), scaled(0, 0.18, 0.36, 0.36, 0.28, 0.3)),
  ]),
  [0.06, 0.035, 0.025],
);
const stones = renderer.createInstanced(
  renderer.createMesh(solidToMesh(looseStone(5), [1, 1, 1])),
  300,
);
const beetles = renderer.createInstanced(renderer.createMesh(beetle), 220);
renderer.uploadInstanced(stones, debris.data);
renderer.uploadInstanced(beetles, swarm.data);
const meshes = level.meshes.map(({ mesh }) => renderer.createMesh(mesh));
const casters = renderer.createMesh(solidToMesh(level.solid, [1, 1, 1]));
const environment = createEnvironment();
environment.fogDensity = 0;
environment.ambient = [0.3, 0.33, 0.38];
environment.directionalDir = [0.45, 0.75, 0.35];
environment.directionalColor = [2.4, 2.1, 1.7];
environment.shadowStrength = 1;
environment.shadowDepthSpan = computeLightMatrixForBounds(
  environment.directionalDir,
  [-3.3, -0.3, -3.3],
  [3.3, 2.8, 3.3],
  renderer.shadowMapSize,
  environment.lightViewProj as mat4,
);
const camera = new Camera();
camera.fovYDeg = 50;
camera.near = 0.05;
for (let i = 0; i < 3; i += 1) camera.position[i] = [-1.2, 2.2, 2.7][i]!;
camera.lookAt(0.6, 0.2, -0.6);
const IDENTITY = mat4.create();
Object.assign(window, { told: { moving: debris.moving, swarm: swarm.data.count } });
function frame(): void {
  camera.updateMatrices(renderer.aspect);
  renderer.beginShadowPass(environment.lightViewProj, 'static');
  renderer.drawShadowCasters((sink) => {
    sink.mesh(casters, IDENTITY);
    sink.instanced?.(stones, debris.data);
    sink.instanced?.(beetles, swarm.data);
  });
  renderer.endShadowPass();
  renderer.beginFrame([0.5, 0.6, 0.75]);
  renderer.bindMeshPass(camera, environment);
  for (const mesh of meshes) renderer.drawMesh(mesh, IDENTITY);
  renderer.drawInstanced(stones, debris.data);
  renderer.drawInstanced(beetles, swarm.data);
  renderer.endFrame();
  requestAnimationFrame(frame);
}
frame();
