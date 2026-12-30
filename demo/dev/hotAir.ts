/**
 * Hot air (`hotAirMesh`) before a wall of straight lines, which show the least bend and any edge. `?air=0` without it, `?phone=1` as a phone draws: one sample, no light past white, no effects of the screen beyond the copy; `?t=`, `?strong=`.
 */
import { mat4 } from 'gl-matrix';
import {
  Camera,
  HOT_AIR,
  createEnvironment,
  createRenderer,
  hotAirMesh,
  hotAirMoves,
  hotAirPicture,
  mergeSolids,
  solidBox,
  solidToMesh,
  transformSolid,
} from '@driftengine/core';

const query = new URLSearchParams(location.search);
const number = (name: string, usual: number): number => Number(query.get(name) ?? usual);
const canvas = document.querySelector('#scene') as HTMLCanvasElement;
const isPhone = query.get('phone') === '1';
const { renderer } = await createRenderer(
  canvas,
  {
    sceneSamples: isPhone ? 1 : 4,
    hdrScene: !isPhone,
    screenEffects: true,
    outputTransform: isPhone ? 'srgb' : 'aces',
  },
  { preferWebGpu: query.get('backend') !== 'webgl2', splash: false },
);
renderer.resize();
addEventListener('resize', () => renderer.resize());
const moved = (x: number, y: number, z: number): mat4 =>
  mat4.fromTranslation(mat4.create(), [x, y, z]);
const lines = Array.from({ length: 41 }, (_, i) => i - 20).flatMap((i) => [
  transformSolid(solidBox(0.03, 8, 0.02), moved(i * 0.2, 1.5, -2)),
  transformSolid(solidBox(8.2, 0.03, 0.02), moved(0, 1.5 + i * 0.2, -2)),
]);
const grid = renderer.createMesh(solidToMesh(mergeSolids(lines), [0.9, 0.86, 0.75]) as never);
const wall = renderer.createMesh(
  solidToMesh(
    transformSolid(solidBox(14, 9, 0.2), moved(0, 1.5, -2.2)),
    [0.12, 0.2, 0.32],
  ) as never,
);
const card = renderer.createMesh(hotAirMesh(2, 2.6));
const waves = hotAirPicture();
const normal = renderer.createSurfaceTexture(new ImageData(waves.normal, waves.size, waves.size), {
  wrap: 'repeat',
});
const environment = createEnvironment();
environment.fogDensity = 0;
environment.ambient = [0.8, 0.8, 0.8];
environment.directionalColor = [0, 0, 0];
const camera = new Camera();
camera.fovYDeg = 48;
for (let i = 0; i < 3; i += 1) camera.position[i] = [0, 1.4, 3.2][i]!;
camera.lookAt(0, 1.4, 0);
const IDENTITY = mat4.create();
const t = number('t', 1.3);
function frame(): void {
  camera.updateMatrices(renderer.aspect);
  renderer.beginFrame([0.1, 0.1, 0.12]);
  renderer.bindMeshPass(camera, environment);
  renderer.drawMesh(wall, IDENTITY);
  renderer.drawMesh(grid, IDENTITY);
  if (query.get('air') !== '0') {
    renderer.setMaterial({ normal, ...hotAirMoves(t) });
    renderer.drawTranslucentMesh(card, IDENTITY, 1, {
      ...HOT_AIR,
      refraction: number('strong', HOT_AIR.refraction),
    });
    renderer.setMaterial(null);
  }
  renderer.endFrame();
  requestAnimationFrame(frame);
}
frame();
