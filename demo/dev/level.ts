/**
 * A level said in boxes and dressed (`buildLevel`): two rooms and a door, a window, pillars and a step, in brick, stone and board.
 *
 * `?at=x,y,z&to=x,y,z` is where from and at what, `?worn=0..1`, `?plain=1` the boxes alone, `?ground=sand|snow|rubble|0` what lies on the floor, `?seed=`. What it came to is in `window.told`.
 */
import { mat4 } from 'gl-matrix';
import {
  Camera,
  buildLevel,
  computeLightMatrixForBounds,
  createEnvironment,
  createRenderer,
  looseGround,
  looseStone,
  solidToMesh,
} from '@driftengine/core';
import type { LevelStyle, LevelVolume, MeshData } from '@driftengine/core';

const query = new URLSearchParams(location.search);
const number = (name: string, usual: number): number => Number(query.get(name) ?? usual);
const three = (name: string, usual: readonly number[]): readonly number[] =>
  query.get(name)?.split(',').map(Number) ?? usual;
const canvas = document.querySelector('#scene') as HTMLCanvasElement;
const { renderer } = await createRenderer(
  canvas,
  {
    sceneSamples: 4,
    directionalShadowMapSize: 2048,
    ambientOcclusion: 0.6,
    outputTransform: 'aces',
  },
  { preferWebGpu: query.get('backend') !== 'webgl2', splash: false },
);
renderer.resize();
addEventListener('resize', () => renderer.resize());

const volumes: readonly LevelVolume[] = [
  { as: 'room', min: [0, 0, 0], max: [7, 3.2, 6], isOpen: query.get('open') === '1' },
  { as: 'room', min: [7.4, 0, 1], max: [12, 2.8, 5.5], style: 'cellar' },
  { as: 'opening', min: [6.9, 0, 2.4], max: [7.5, 2.2, 3.6] },
  { as: 'opening', min: [1.6, 1, -0.4], max: [3, 2.4, 0.1] },
  { as: 'opening', min: [4.2, 1, -0.4], max: [5.6, 2.4, 0.1] },
  { as: 'block', min: [3.3, 0, 2.4], max: [3.9, 3.2, 3] },
  { as: 'block', min: [0, 0, 4.4], max: [2.4, 0.4, 6] },
];
const worn = number('worn', 0.5);
const style: LevelStyle = {
  walls: {
    laid: 'blocks',
    size: [0.6, 0.3],
    worn,
    uneven: 0.01 * worn + 0.002,
    colour: [0.36, 0.3, 0.24],
  },
  floors: {
    laid: 'tiles',
    size: [0.6, 0.6],
    worn: worn * 0.7,
    uneven: 0.003,
    colour: [0.2, 0.19, 0.18],
  },
  ceilings: { laid: 'boards', size: [2.2, 0.22], colour: [0.2, 0.12, 0.07], vary: 0.25 },
};
const styles = {
  cellar: {
    walls: { laid: 'blocks', size: [0.24, 0.08], worn, colour: [0.32, 0.12, 0.07], vary: 0.3 },
    floors: { laid: 'boards', size: [1.8, 0.16], colour: [0.22, 0.13, 0.07], vary: 0.25 },
  },
} as const satisfies Record<string, LevelStyle>;
const began = performance.now();
const level = buildLevel(volumes, query.get('plain') === '1' ? {} : style, {
  styles: query.get('plain') === '1' ? { cellar: {} } : styles,
  seed: number('seed', 1),
});
const ms = Math.round(performance.now() - began);

const meshes = level.meshes.map(({ mesh }) => renderer.createMesh(mesh));
/* What lies on the floor of the first room, and of the second through the door. */
const kinds = {
  sand: { colour: [0.46, 0.36, 0.22], depth: 0.07 },
  snow: { colour: [0.86, 0.88, 0.92], depth: 0.12, edge: 0.25 },
  rubble: {
    colour: [0.27, 0.24, 0.21],
    depth: 0.09,
    uneven: 0.9,
    stones: { each: 45, size: [0.03, 0.26] },
  },
} as const;
const kind = kinds[(query.get('ground') ?? 'sand') as keyof typeof kinds];
const ground =
  kind === undefined
    ? null
    : looseGround({
        min: [0, 0],
        max: [12, 6],
        floorAt: (x, z) => level.floorAt(x, z, 1),
        ...kind,
      });
if (ground !== null) meshes.push(renderer.createMesh(ground.mesh));
const [stones, stoneCount] = [
  ground?.stones ?? new Float32Array(0),
  (ground?.stones.length ?? 0) / 16,
];
const rubble =
  stoneCount === 0
    ? null
    : renderer.createInstanced(
        renderer.createMesh(solidToMesh(looseStone(3), [0.3, 0.27, 0.24])),
        stoneCount,
      );
const lying = {
  models: stones,
  tints: new Float32Array(stoneCount * 4).fill(1),
  capacity: stoneCount,
  count: stoneCount,
};
if (rubble !== null) renderer.uploadInstanced(rubble, lying);
const casters = renderer.createMesh(solidToMesh(level.solid, [1, 1, 1]));
const triangles = (one: MeshData): number => one.indices.length / 3;
Object.assign(window, {
  told: {
    ms,
    triangles: level.meshes.reduce((sum, { mesh }) => sum + triangles(mesh), 0),
    boxes: level.boxes.length,
    shadow: level.solid.indices.length / 3,
  },
});

const IDENTITY = mat4.create();
const environment = createEnvironment();
environment.ambient = [0.2, 0.22, 0.26];
environment.directionalDir = [0.35, 0.62, -0.7];
environment.directionalColor = [3.2, 2.8, 2.2];
environment.fogDensity = 0;
environment.lightCount = 2;
environment.lightPositions.set([5.2, 2.5, 4.4, 9.6, 2.2, 3.2]);
environment.lightColors.set([2.4, 1.5, 0.8, 2.2, 1.3, 0.6]);
environment.lightRadii.set([7, 7]);
environment.shadowStrength = 1;
environment.shadowDepthSpan = computeLightMatrixForBounds(
  environment.directionalDir,
  [-0.4, -0.4, -0.4],
  [12.4, 3.6, 6.4],
  renderer.shadowMapSize,
  environment.lightViewProj as mat4,
);
const camera = new Camera();
camera.fovYDeg = number('fov', 62);
camera.near = 0.05;
const [at, to] = [three('at', [0.6, 1.6, 5.4]), three('to', [6.6, 1.1, 1.6])];
for (let i = 0; i < 3; i += 1) camera.position[i] = at[i] as number;
camera.lookAt(to[0] as number, to[1] as number, to[2] as number);

function frame(): void {
  camera.updateMatrices(renderer.aspect);
  renderer.beginShadowPass(environment.lightViewProj, 'static');
  renderer.drawShadowCasters((sink) => {
    sink.mesh(casters, IDENTITY);
    if (rubble !== null) sink.instanced?.(rubble, lying);
  });
  renderer.endShadowPass();
  renderer.beginFrame([0.5, 0.62, 0.78]);
  renderer.bindMeshPass(camera, environment);
  for (const mesh of meshes) renderer.drawMesh(mesh, IDENTITY);
  if (rubble !== null) renderer.drawInstanced(rubble, lying);
  renderer.endFrame();
  requestAnimationFrame(frame);
}
frame();
