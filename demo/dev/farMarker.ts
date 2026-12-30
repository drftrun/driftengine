/**
 * A marker 400 metres away drawn over the world as a view model: a red plate half a metre before a larger green one, with a hill in
 * front of both. Red has to be seen on green, and neither may go behind the hill.
 *
 *     /farMarker.html?nearest=0      as a hand is drawn: the two plates have one depth
 *     /farMarker.html?nearest=300    told how near it begins
 *
 * `scripts/far-marker-check.mjs` reads the middle of the picture on both backends. Nothing under `src/` may import this.
 */
import {
  Camera,
  MeshBuilder,
  createEnvironment,
  createRenderer,
} from '../../packages/core/src/index';
import { DEV_RENDERER, askedQuality } from './askedQuality';

const NEAREST = Number(new URLSearchParams(location.search).get('nearest') ?? '0');
const AT = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
const canvas = document.getElementById('canvas') as HTMLCanvasElement;
const { renderer, backend } = await createRenderer(
  canvas,
  { ...askedQuality(), sceneSamples: 1 },
  DEV_RENDERER,
);
renderer.resize();
const plate = (z: number, size: number, color: [number, number, number]) =>
  renderer.createMesh(new MeshBuilder().addBox([0, 0, z], [size, size, 0.05], color).build());
const [red, green, hill] = [
  plate(-400, 40, [1, 0, 0]),
  plate(-400.5, 80, [0, 1, 0]),
  plate(-60, 6, [0.3, 0.3, 1]),
];
const env = createEnvironment({
  ambient: [1, 1, 1],
  ambientGround: [1, 1, 1],
  directionalColor: [0, 0, 0],
  fogDensity: 0,
  shadowStrength: 0,
});
const camera = new Camera();
camera.near = 0.5;
camera.far = 2000;
camera.fovYDeg = 40;
camera.lookAt(0, 0, -1);
let drawn = 0;
const frame = (): void => {
  requestAnimationFrame(frame);
  camera.updateMatrices(canvas.width / canvas.height);
  renderer.beginFrame([0, 0, 0]);
  renderer.bindMeshPass(camera, env);
  renderer.drawMesh(hill, AT);
  renderer.beginViewModel(undefined, NEAREST);
  /* The farther one first: at one depth it is the first that stays. */
  renderer.drawMesh(green, AT);
  renderer.drawMesh(red, AT);
  renderer.endViewModel();
  renderer.endFrame();
  drawn += 1;
  if (drawn === 12) (globalThis as { drawnFor?: string }).drawnFor = backend;
};
requestAnimationFrame(frame);
