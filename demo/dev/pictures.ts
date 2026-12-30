/**
 * Pictures as a game loads them (`SurfacePictures`): the left half of each as it is, the right half packed for this card, so a difference is a line down its middle.
 *
 * `?as=phone` takes only a phone's format where the card has it, `?packed=/tmp/wall.png` shows one that `driftengine pictures` packed, with the PNG it is of on the left. `?budget=4` is megabytes for all of them, `?quick=1` shows small ones first, `?pack=0` packs none, `?close=1` stands nearer. What they take and how long it took is in `window.told`.
 */
import { Camera, createEnvironment, createRenderer } from '@driftengine/core';
import type { MeshData } from '@driftengine/core';
import { mat4 } from 'gl-matrix';
import { SurfacePictures, surfacePattern } from '@driftengine/assets';
import { spawnPictureWorker } from '@driftengine/assets/pictureWorkers';

const query = new URLSearchParams(location.search);
const canvas = document.querySelector('#scene') as HTMLCanvasElement;
const { renderer } = await createRenderer(
  canvas,
  { sceneSamples: 4 },
  { preferWebGpu: query.get('backend') !== 'webgl2', splash: false },
);
renderer.resize();
addEventListener('resize', () => renderer.resize());

/** A picture as a file, as a server would give it. */
async function file(
  size: number,
  draw: (into: OffscreenCanvasRenderingContext2D) => void,
  type = 'image/png',
): Promise<Blob> {
  const on = new OffscreenCanvas(size, size);
  draw(on.getContext('2d') as OffscreenCanvasRenderingContext2D);
  return await on.convertToBlob({ type, quality: 0.9 });
}
const bricks = surfacePattern('bricks', { size: 1024, wear: 0.5 });
const files = [
  await file(1024, (on) => {
    on.putImageData(new ImageData(bricks.color, 1024, 1024), 0, 0);
    on.globalCompositeOperation = 'multiply';
    on.fillStyle = '#b5684a';
    on.fillRect(0, 0, 1024, 1024);
  }),
  await file(1024, (on) => {
    const sky = on.createLinearGradient(0, 0, 0, 1024);
    for (const [at, colour] of [
      [0, '#17386b'],
      [0.6, '#d9a171'],
      [1, '#6d2f3c'],
    ] as const)
      sky.addColorStop(at, colour);
    on.fillStyle = sky;
    on.fillRect(0, 0, 1024, 1024);
    on.font = 'bold 150px sans-serif';
    on.fillStyle = '#c3121f';
    on.fillText('OPEN', 270, 420);
    on.font = '40px sans-serif';
    on.fillStyle = '#ffffff';
    on.fillText('daily from nine until late', 270, 520);
  }),
  await file(1024, (on) => {
    for (let i = 0; i < 240; i += 1) {
      on.fillStyle = `hsl(${80 + ((i * 37) % 60)} 60% ${25 + ((i * 13) % 30)}%)`;
      on.beginPath();
      on.ellipse((i * 397) % 1024, (i * 241) % 1024, 60, 18, i, 0, Math.PI * 2);
      on.fill();
    }
  }),
];

const asked = Number(query.get('budget') ?? 512) * 1024 * 1024;
/** The same card, asked as a phone would be. */
const card =
  query.get('as') !== 'phone'
    ? renderer
    : new Proxy(renderer, {
        get(on, name) {
          const value = on[name as keyof typeof on] as unknown;
          if (name === 'compressedFormats')
            return renderer.compressedFormats.filter((one) => !one.startsWith('bc'));
          return typeof value === 'function' ? value.bind(on) : value;
        },
      });
const packed = new SurfacePictures(card, { budget: asked, worker: spawnPictureWorker });
const plain = new SurfacePictures(renderer, {});
const began = performance.now();
const pack = query.get('pack') !== '0';
const ready = query.get('packed');
const shown = await Promise.all(
  (ready === null ? files : [ready]).map(async (one) => ({
    left: await plain.load(one, { colorSpace: 'srgb', wrap: 'clamp', pack: false }),
    right: await packed.load(one, {
      packed: ready !== null,
      colorSpace: 'srgb',
      wrap: 'clamp',
      pack,
      quick: query.get('quick') === '1',
    }),
  })),
);
if (query.get('quick') !== '1') await packed.settled();
const told = (): object => ({
  ms: Math.round(performance.now() - began),
  packed: packed.bytes,
  plain: plain.bytes,
  sides: shown.map(({ right }) => right.width),
  asked: performance
    .getEntriesByType('resource')
    .map(({ name }) => name)
    .filter((name) => name.includes('.ktx2')),
});
const first = told();

/** Half of an upright square, two metres high, its `side` of the picture. */
function half(x: number, side: 0 | 1): MeshData {
  const [from, to] = [x - 1 + side, x + side];
  return {
    positions: new Float32Array([from, 0, 0, to, 0, 0, to, 2, 0, from, 2, 0]),
    normals: new Float32Array([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1]),
    colors: new Float32Array(12).fill(1),
    uvs: new Float32Array([side / 2, 1, (side + 1) / 2, 1, (side + 1) / 2, 0, side / 2, 0]),
    emissive: new Float32Array(4),
    indices: new Uint32Array([0, 1, 2, 0, 2, 3]),
  } as MeshData;
}
const halves = shown.map((_, i) =>
  [half((i - 1) * 2.1, 0), half((i - 1) * 2.1, 1)].map((data) => renderer.createMesh(data)),
);
const IDENTITY = mat4.create();
const environment = createEnvironment();
environment.ambient = [1, 1, 1];
environment.directionalColor = [0, 0, 0];
environment.fogDensity = 0;
const camera = new Camera();
camera.fovYDeg = 40;
const stands =
  query.get('close') === '1' ? [2.1, 1.15, 0.9] : [0, 1, query.get('far') === '1' ? 30 : 4.4];
for (let i = 0; i < 3; i += 1) camera.position[i] = stands[i] as number;
camera.lookAt(camera.position[0] as number, camera.position[1] as number, 0);

function frame(): void {
  camera.updateMatrices(renderer.aspect);
  renderer.beginFrame([0.02, 0.02, 0.03]);
  renderer.bindMeshPass(camera, environment);
  shown.forEach(({ left, right }, i) => {
    renderer.setMaterial({ albedo: left.texture, cutout: 0.5 } as never);
    renderer.drawMesh((halves[i] as never[])[0] as never, IDENTITY);
    renderer.setMaterial({ albedo: right.texture, cutout: 0.5 } as never);
    renderer.drawMesh((halves[i] as never[])[1] as never, IDENTITY);
  });
  renderer.endFrame();
  Object.assign(window, { told: { first, now: told(), held: renderer.heldBytes() } });
  requestAnimationFrame(frame);
}
frame();
