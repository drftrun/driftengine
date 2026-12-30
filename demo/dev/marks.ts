/**
 * Marks in stores of their own (`Marks`): every kind side by side on a wall and a floor, two hundred holes and two hundred footprints beside them, under a lamp that goes past.
 *
 * `?lamp=-2..2` where it is, `?only=hole` one kind large, `?sun=1`, `?close=1`. How many draws it took is in `window.told`.
 */
import { mat4 } from 'gl-matrix';
import {
  Camera,
  Marks,
  createEnvironment,
  createRenderer,
  markMesh,
  solidBox,
  solidToMesh,
  transformSolid,
} from '@driftengine/core';
import { MARK_KINDS, markPictures, surfacePattern } from '@driftengine/assets';
import type { MarkKind } from '@driftengine/assets';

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

const picture = (
  data: Uint8ClampedArray<ArrayBuffer>,
  size: number,
  colorSpace: 'srgb' | 'linear',
  wrap: 'clamp' | 'repeat',
) => renderer.createSurfaceTexture(new ImageData(data, size, size), { colorSpace, wrap });
const plaster = surfacePattern('plaster', { size: 512, wear: 0.4 });
const wall = {
  albedo: picture(plaster.color, 512, 'srgb', 'repeat'),
  normal: picture(plaster.normal, 512, 'linear', 'repeat'),
  orm: picture(plaster.orm, 512, 'linear', 'repeat'),
};
const sheet = markPictures({ cell: 256 });
const marked = {
  albedo: picture(sheet.color, sheet.size, 'srgb', 'clamp'),
  normal: picture(sheet.normal, sheet.size, 'linear', 'clamp'),
  orm: picture(sheet.orm, sheet.size, 'linear', 'clamp'),
};

const moved = (x: number, y: number, z: number): mat4 =>
  mat4.fromTranslation(mat4.create(), [x, y, z]);
const room = [
  transformSolid(solidBox(8, 3, 0.2), moved(0, 1.5, -0.1)),
  transformSolid(solidBox(8, 0.2, 4), moved(0, -0.1, 2)),
].map((solid) => renderer.createMesh(solidToMesh(solid, [0.62, 0.58, 0.52]) as never));

const TINTS: Partial<Record<MarkKind, readonly [number, number, number]>> = {
  splash: [0.2, 0.03, 0.02],
  footprint: [0.11, 0.08, 0.05],
};
const [holes, steps] = [new Marks({ most: 256 }), new Marks({ most: 256 })];
const only = query.get('only') as MarkKind | null;
if (only !== null)
  holes.lay({
    at: [0, 1.4, 0],
    facing: [0, 0, 1],
    size: 1,
    cell: sheet.cells[only],
    ...(TINTS[only] === undefined ? {} : { tint: TINTS[only] }),
  });
else {
  MARK_KINDS.forEach((kind, i) => {
    const tint = TINTS[kind] ?? [1, 1, 1];
    holes.lay({
      at: [-2.4 + i * 0.9, 1.75, 0],
      facing: [0, 0, 1],
      size: 0.75,
      cell: sheet.cells[kind],
      tint,
    });
  });
  for (let i = 0; i < 200; i += 1)
    holes.lay({
      at: [-3.4 + ((i * 0.618) % 1) * 6.8, 0.2 + ((i * 0.381) % 1) * 1, 0],
      facing: [0, 0, 1],
      size: 0.06 + 0.09 * ((i * 0.77) % 1),
      turn: i * 97,
      cell: sheet.cells[i % 9 === 0 ? 'crack' : 'hole'],
    });
  for (let i = 0; i < 200; i += 1) {
    const [row, along] = [i % 5, Math.floor(i / 5)];
    steps.lay({
      at: [-3.8 + along * 0.19, 0, 0.5 + row * 0.62 + (along % 2) * 0.17],
      facing: [0, 1, 0],
      up: [1, 0, 0],
      size: 0.27,
      turn: along % 2 === 0 ? 6 : -6,
      cell: sheet.cells.footprint,
      tint: TINTS.footprint as never,
      opacity: 0.85,
    });
  }
}
const card = renderer.createMesh(markMesh());
const batches = [holes, steps].map((marks) => ({
  marks,
  batch: renderer.createInstanced(card, marks.data.capacity),
}));

const environment = createEnvironment();
environment.fogDensity = 0;
environment.ambient = [0.12, 0.13, 0.15];
environment.directionalDir = [-0.75, 0.45, 0.48];
environment.directionalColor = query.get('sun') === '1' ? [2.6, 2.4, 2.1] : [0.12, 0.13, 0.16];
environment.lightCount = 1;
environment.lightPositions.set([number('lamp', -1.4), 1.9, 0.8]);
environment.lightColors.set(query.get('sun') === '1' ? [0, 0, 0] : [3.4, 2.7, 1.9]);
environment.lightRadii.set([6]);
const camera = new Camera();
camera.fovYDeg = 50;
camera.near = 0.05;
const stands = query.get('close') === '1' || only !== null ? [0.35, 1.5, 1.25] : [0, 1.6, 3.6];
for (let i = 0; i < 3; i += 1) camera.position[i] = stands[i] as number;
camera.lookAt(0, only !== null || query.get('close') === '1' ? 1.4 : 0.9, 0);
const IDENTITY = mat4.create();

function frame(): void {
  camera.updateMatrices(renderer.aspect);
  renderer.beginFrame([0.05, 0.06, 0.08]);
  renderer.bindMeshPass(camera, environment);
  renderer.setMaterial({ ...wall, uScale: 3, vScale: 1.5 });
  for (const mesh of room) renderer.drawMesh(mesh, IDENTITY);
  renderer.setMaterial(marked);
  let count = 0;
  for (const { marks, batch } of batches) {
    if (marks.update(1 / 60)) renderer.uploadInstanced(batch, marks.data);
    if (marks.count > 0) renderer.drawTranslucentInstanced(batch, marks.data, 1);
    count += marks.count;
  }
  renderer.setMaterial(null);
  renderer.endFrame();
  Object.assign(window, { told: { marks: count } });
  requestAnimationFrame(frame);
}
frame();
