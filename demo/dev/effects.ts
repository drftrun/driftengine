/**
 * Effects that `driftengine fx` baked, lit by what there is: a fire, steam, dust and a blast side by side over a floor, told by the clock (`Bursts`), so `?t=0.4` is that moment of them whenever it is asked for.
 *
 * `?lamp=x,y,z`, `?sun=1`, `?dark=1` a hall with no light but the lamp and what the place itself has, `?own=0..1` as much of baked light there, `?old=1` with the plain `'smoke'` in place of the baked dust. Bake them first:
 * `driftengine fx -o demo/dev/public/effects`.
 */
import { mat4 } from 'gl-matrix';
import {
  BURSTS,
  Bursts,
  Camera,
  createEnvironment,
  createRenderer,
  solidBox,
  solidToMesh,
  transformSolid,
} from '@driftengine/core';
import { loadPuff } from '@driftengine/assets';

const query = new URLSearchParams(location.search);
const number = (name: string, usual: number): number => Number(query.get(name) ?? usual);
const canvas = document.querySelector('#scene') as HTMLCanvasElement;
const { renderer } = await createRenderer(
  canvas,
  { sceneSamples: 4, outputTransform: 'aces', screenEffects: true, hdrScene: true, bloom: 0.25 },
  { preferWebGpu: query.get('backend') !== 'webgl2', splash: false },
);
renderer.resize();
addEventListener('resize', () => renderer.resize());

const [fire, puff, jet, blast] = await Promise.all(
  ['fire', 'puff', 'jet', 'blast'].map((kind) => loadPuff(renderer, `/effects/${kind}.fx.json`)),
);
const common = { blend: 'alpha', sort: true, softDepth: 0.4 } as const;
const dust = renderer.createParticles(
  200,
  query.get('old') === '1'
    ? { material: 'smoke', erosion: 0.7, ...common }
    : { ...puff!.particles, ...common },
);
const smoke = renderer.createParticles(200, { ...puff!.particles, ...common });
const fires = renderer.createParticles(8, { ...fire!.particles, ...common, coreGain: 9 });
const steam = renderer.createParticles(8, { ...jet!.particles, ...common });
const blasts = renderer.createParticles(60, { ...blast!.particles, ...common, coreGain: 14 });
const sparks = renderer.createParticles(120, {
  material: 'spark',
  blend: 'additive',
  stretchSec: 0.03,
  coreGain: 3,
  facing: 'velocity',
});
const [dusts, smokes, fired, steamed, blasted, sparked] = [
  new Bursts(200),
  new Bursts(200),
  new Bursts(8),
  new Bursts(8),
  new Bursts(60),
  new Bursts(120),
];
/** One card that stands there and burns: a burst of one piece that does not move. */
const stands = (seconds: number, half: number, colour: readonly [number, number, number]) =>
  ({
    count: 1,
    lives: [seconds, seconds],
    speed: [0, 0],
    spread: 0,
    size: [half, half],
    colour,
    comes: 0,
    isUpright: true,
    goes: 0,
    frames: 36,
  }) as const;
const t = number('t', 0.45);
for (let k = 0; k < 4; k += 1)
  dusts.begin(BURSTS.dust, {
    at: [-0.1 + k * 0.12, 0.05, 0.4],
    when: k * 0.05,
    seed: 3 + k,
    scale: 1.3,
  });
smokes.begin(BURSTS.smoke, { at: [2.9, 0.9, -0.4], when: -1, seed: 8 });
blasted.begin(BURSTS.blast, { at: [2.9, 0.8, 0], when: 0, seed: 21, scale: 0.8 });
sparked.begin(BURSTS.sparks, { at: [2.9, 0.8, 0], when: 0, seed: 4, floor: 0, scale: 1.3 });
sparked.begin(BURSTS.sparks, { at: [0.9, 0.05, 0.6], when: 0.2, seed: 9, floor: 0 });

const moved = (x: number, y: number, z: number): mat4 =>
  mat4.fromTranslation(mat4.create(), [x, y, z]);
const room = [
  transformSolid(solidBox(12, 0.2, 8), moved(0, -0.1, 0)),
  transformSolid(solidBox(12, 5, 0.2), moved(0, 2.5, -2.6)),
].map((solid) => renderer.createMesh(solidToMesh(solid, [0.3, 0.29, 0.28]) as never));
const environment = createEnvironment();
environment.fogDensity = 0;
const isDark = query.get('dark') === '1';
const isSunny = query.get('sun') === '1';
environment.ambient = isDark ? [0.35, 0.37, 0.4] : isSunny ? [0.4, 0.46, 0.55] : [0.07, 0.08, 0.1];
environment.directionalDir = [-0.7, 0.6, 0.38];
environment.directionalColor = isSunny ? [2.6, 2.3, 1.9] : [0, 0, 0];
environment.lightCount = isSunny ? 0 : 1;
environment.lightPositions.set(query.get('lamp')?.split(',').map(Number) ?? [-1.6, 1.8, 1.4]);
environment.lightColors.set([4.2, 3, 1.8]);
environment.lightRadii.set([7]);
/** The light of the place itself, as a sampler answers it: next to none, and a little from above. */
const place = new Float32Array(27);
for (let c = 0; c < 3; c += 1) {
  place[c] = (number('own', 0.02) * [0.8, 0.9, 1.1][c]!) / 0.282095;
  place[3 + c] = place[c]! * 0.5;
}
const camera = new Camera();
camera.fovYDeg = 42;
camera.near = 0.05;
for (let i = 0; i < 3; i += 1) camera.position[i] = [0.2, 1.7, 6][i]!;
camera.lookAt(0.2, 1, 0);
const IDENTITY = mat4.create();
let shown = 0;
function frame(): void {
  camera.updateMatrices(renderer.aspect);
  renderer.beginFrame(isSunny ? [0.5, 0.6, 0.75] : [0.01, 0.012, 0.016]);
  renderer.bindMeshPass(camera, environment);
  if (isDark) renderer.setAmbientSH(place);
  for (const mesh of room) renderer.drawMesh(mesh, IDENTITY);
  fired.clear();
  fired.begin(stands(fire!.seconds, 1.05, [1, 1, 1]), { at: [-2.9, 0.85, 0], when: 0, seed: 1 });
  steamed.clear();
  steamed.begin(stands(jet!.seconds, 0.95, [0.9, 0.92, 0.95]), {
    at: [-1.35, 0.85, 0],
    when: 0,
    seed: 2,
  });
  const each = [
    [smoke, smokes.at(t)],
    [fires, fired.at(t % fire!.seconds)],
    [steam, steamed.at(t % jet!.seconds)],
    [dust, dusts.at(t)],
    [blasts, blasted.at(t)],
    [sparks, sparked.at(t)],
  ] as const;
  shown = 0;
  for (const [batch, data] of each) {
    renderer.drawParticles(batch, data, camera, environment, t);
    shown += data.count;
  }
  renderer.endFrame();
  Object.assign(window, { told: { t, shown } });
  requestAnimationFrame(frame);
}
frame();
