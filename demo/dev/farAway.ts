/**
 * Far-away versions of things (`FarAway`): the row in front is the thing itself, the one behind it cards with pictures of its sides, each turned a little further, under one sun; and a wood of three thousand cards behind them.
 *
 * `?sun=x,y,z` the way to the sun, `?near=1` closer, `?up=` how high the eye is. What a card costs against a tree is in `window.told`.
 */
import { mat4 } from 'gl-matrix';
import {
  Camera,
  FarAway,
  createEnvironment,
  createRenderer,
  markMesh,
  mergeSolids,
  solidBox,
  solidCone,
  solidCylinder,
  solidIcosphere,
  solidToMesh,
  transformSolid,
} from '@driftengine/core';
import type { MeshData } from '@driftengine/core';
import { sidesOf } from '@driftengine/assets';

const query = new URLSearchParams(location.search);
const canvas = document.querySelector('#scene') as HTMLCanvasElement;
const { renderer } = await createRenderer(
  canvas,
  { sceneSamples: 4, outputTransform: 'aces' },
  { preferWebGpu: query.get('backend') !== 'webgl2', splash: false },
);
renderer.resize();
addEventListener('resize', () => renderer.resize());
const at = (x: number, y: number, z: number, s = 1): mat4 =>
  mat4.fromValues(s, 0, 0, 0, 0, s, 0, 0, 0, 0, s, 0, x, y, z, 1);
/** A tree with a side of its own: more boughs to its right, and a red box at its foot in front. */
const parts: MeshData[] = [
  solidToMesh(transformSolid(solidCylinder(0.13, 1.4, 12, true), at(0, 0.7, 0)), [0.2, 0.12, 0.07]),
  solidToMesh(transformSolid(solidBox(0.4, 0.4, 0.4), at(0, 0.2, 0.45)), [0.55, 0.06, 0.04]),
  solidToMesh(
    mergeSolids(
      [
        [0, 1.9, 0, 0.85],
        [0.6, 1.6, 0.1, 0.55],
        [-0.35, 2.4, 0.1, 0.55],
        [0.1, 2.7, -0.2, 0.45],
        [0.75, 2.05, -0.2, 0.4],
      ].map(([x, y, z, s]) => transformSolid(solidIcosphere(1, 2, true), at(x!, y!, z!, s!))),
    ),
    [0.1, 0.24, 0.06],
  ),
  solidToMesh(transformSolid(solidCone(0.25, 0.5, 10), at(-0.7, 0.25, 0)), [0.5, 0.42, 0.1]),
];
const began = performance.now();
const sheet = sidesOf(
  parts.map((mesh) => ({ mesh })),
  { round: 12, heights: [6, 32], cell: 128 },
);
const ms = Math.round(performance.now() - began);
const picture = (data: Uint8Array, colorSpace: 'srgb' | 'linear') =>
  renderer.createSurfaceTexture(
    new ImageData(new Uint8ClampedArray(data), sheet.width, sheet.height),
    { colorSpace, wrap: 'clamp' },
  );
const [albedo, normal] = [picture(sheet.color, 'srgb'), picture(sheet.normal, 'linear')];
const meshes = parts.map((mesh) => renderer.createMesh(mesh));
const far = new FarAway({ most: 3100, sheet });
const turns = [0, 1, 2, 3, 4, 5, 6].map((i) => i * 0.55);
turns.forEach((turn, i) => far.put(-6 + i * 2, 0, -2.6, turn));
for (let i = 0; i < 3000; i += 1)
  far.put(
    ((i * 0.618034) % 1) * 90 - 45,
    0,
    -9 - ((i * 0.7548777) % 1) * 60,
    i * 2.4,
    0.8 + 0.5 * ((i * 0.31) % 1),
  );
const batch = renderer.createInstanced(renderer.createMesh(markMesh()), far.data.capacity);
const ground = renderer.createMesh(
  solidToMesh(transformSolid(solidBox(140, 0.2, 140), at(0, -0.1, 0)), [0.2, 0.24, 0.1]),
);
const environment = createEnvironment();
environment.fogDensity = 0.006;
environment.ambient = [0.3, 0.34, 0.4];
environment.directionalDir = (query.get('sun')?.split(',').map(Number) as
  [number, number, number] | undefined) ?? [-0.7, 0.6, 0.4];
environment.directionalColor = [2.4, 2.1, 1.6];
const camera = new Camera();
camera.fovYDeg = 42;
const isNear = query.get('near') === '1';
for (let i = 0; i < 3; i += 1)
  camera.position[i] = (isNear ? [0, 2, 6] : [0, Number(query.get('up') ?? 3), 13])[i]!;
camera.lookAt(0, 1.4, -2);
Object.assign(window, {
  told: { ms, card: 2, tree: parts.reduce((sum, { indices }) => sum + indices.length / 3, 0) },
});
const IDENTITY = mat4.create();
function frame(): void {
  camera.updateMatrices(renderer.aspect);
  far.look(camera.position);
  renderer.uploadInstanced(batch, far.data);
  renderer.beginFrame([0.62, 0.7, 0.8]);
  renderer.bindMeshPass(camera, environment);
  renderer.drawMesh(ground, IDENTITY);
  turns.forEach((turn, i) => {
    const model = mat4.fromYRotation(mat4.create(), turn);
    model[12] = -6 + i * 2;
    for (const mesh of meshes) renderer.drawMesh(mesh, model);
  });
  renderer.setMaterial({ albedo, normal, cutout: 0.5 });
  renderer.drawInstanced(batch, far.data);
  renderer.setMaterial(null);
  renderer.endFrame();
  requestAnimationFrame(frame);
}
frame();
