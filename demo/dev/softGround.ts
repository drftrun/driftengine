/**
 * Ground that remembers (`SoftGround`): somebody walked across it, something was dragged and two wheels went by. `?of=snow|mud`, `?age=60` is so many seconds later, `?walk=1` goes on walking.
 */
import { mat4 } from 'gl-matrix';
import {
  Camera,
  SoftGround,
  computeLightMatrixForBounds,
  createEnvironment,
  createRenderer,
} from '@driftengine/core';

const query = new URLSearchParams(location.search);
const number = (name: string, usual: number): number => Number(query.get(name) ?? usual);
const canvas = document.querySelector('#scene') as HTMLCanvasElement;
const { renderer } = await createRenderer(
  canvas,
  { sceneSamples: 4, outputTransform: 'aces', ambientOcclusion: 0.5 },
  { preferWebGpu: query.get('backend') !== 'webgl2', splash: false },
);
renderer.resize();
addEventListener('resize', () => renderer.resize());

const isMud = query.get('of') === 'mud';
const ground = new SoftGround({
  min: [-6, -5],
  max: [6, 5],
  heightAt: (x, z) => 0.12 * Math.sin(x * 0.7) * Math.cos(z * 0.6),
  deep: isMud ? 0.12 : 0.22,
  step: 0.045,
  rim: isMud ? 0.95 : 0.35,
  fillSec: 40,
  colour: isMud ? [0.16, 0.1, 0.06] : [0.82, 0.86, 0.93],
});
const began = performance.now();
const step = (i: number): void => {
  const along = i * 0.36;
  ground.press(
    -5 + along,
    1.2 + 0.5 * Math.sin(along * 0.5) + (i % 2 === 0 ? 0.11 : -0.11),
    0.09,
    0.12,
  );
  ground.press(
    -5.13 + along,
    1.2 + 0.5 * Math.sin(along * 0.5) + (i % 2 === 0 ? 0.11 : -0.11),
    0.075,
    0.12,
  );
};
for (let i = 0; i < 28; i += 1) step(i);
for (let i = 0; i < 40; i += 1)
  for (const side of [-0.55, 0.55])
    ground.drag(
      -6 + i * 0.3,
      -2.4 + side + i * 0.02,
      -5.7 + i * 0.3,
      -2.38 + side + i * 0.02,
      0.13,
      0.09,
    );
ground.drag(2.6, -0.4, 3.6, 0.5, 0.4, 0.15);
const ms = (performance.now() - began) / 109;
for (let t = 0; t < number('age', 0); t += 1 / 30) ground.update(1 / 30);
const meshes = ground.tiles.map(({ mesh }) => renderer.createMesh(mesh, { dynamic: true }));
ground.tiles.forEach((tile) => tile.take());

const environment = createEnvironment();
environment.fogDensity = 0;
environment.ambient = [0.24, 0.29, 0.38];
environment.directionalDir = [-0.72, 0.36, 0.5];
environment.directionalColor = [2.3, 1.9, 1.5];
environment.shadowStrength = 1;
environment.shadowDepthSpan = computeLightMatrixForBounds(
  environment.directionalDir,
  [-6, -0.5, -5],
  [6, 0.5, 5],
  renderer.shadowMapSize,
  environment.lightViewProj as mat4,
);
const camera = new Camera();
camera.fovYDeg = 48;
camera.near = 0.05;
const stands = query.get('close') === '1' ? [-2.4, 1.1, 3] : [-1.5, 3.2, 6];
for (let i = 0; i < 3; i += 1) camera.position[i] = stands[i] as number;
camera.lookAt(query.get('close') === '1' ? -1.6 : 0, 0, query.get('close') === '1' ? 1.2 : 0);
const IDENTITY = mat4.create();
let [walked, ticks, sent] = [0, 0, 0];
function frame(): void {
  if (query.get('walk') === '1' && (ticks += 1) % 20 === 0) step((walked += 1));
  ground.update(1 / 60);
  ground.tiles.forEach((tile, i) => {
    if (!tile.take()) return;
    sent += 1;
    renderer.updateMesh(meshes[i] as never, tile.mesh.positions, tile.mesh.normals);
  });
  camera.updateMatrices(renderer.aspect);
  renderer.beginShadowPass(environment.lightViewProj, 'static');
  renderer.drawShadowCasters((sink) => meshes.forEach((mesh) => sink.mesh(mesh, IDENTITY)));
  renderer.endShadowPass();
  renderer.beginFrame([0.55, 0.65, 0.8]);
  renderer.bindMeshPass(camera, environment);
  for (const mesh of meshes) renderer.drawMesh(mesh, IDENTITY);
  renderer.endFrame();
  Object.assign(window, { told: { msAPress: ms, squares: meshes.length, sent } });
  requestAnimationFrame(frame);
}
frame();
