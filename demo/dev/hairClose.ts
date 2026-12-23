/**
 * A head of hair at portrait distance, to judge the edges of its cards by.
 *
 *     /hairClose.html?samples=4                 as a game's people are drawn
 *     /hairClose.html?samples=4&hair=long&color=%23d8b070&turn=40&near=0.5
 *     ...&backend=webgl2
 *
 * One of the engine's own realistic people, made here from numbers and lit as they are in a game: a key from the front, a
 * rim from behind, and a wall that is bright on one side and dark on the other, so that an edge is seen against both.
 * `near` is how far the camera is from the head, in metres. `window.__hairCloseReady` is set once it is drawn. With
 * `gputiming=1` it goes on drawing and `window.__hairCloseMs` is the median time of its last hundred frames on the device.
 *
 * `as=strands` draws the same cut hair by hair and not as cards (`@driftengine/hair`), 60,000 of them or `count=`. WebGPU alone.
 * `full=8` combs it into eight times as many locks, a few millimetres beside one another, and `guides=400` works out so many of them and has the rest go
 * after these. `sway=1` turns the head, by frames and not by the clock, so two pictures at one `frames=` are of one moment. `window.__hairMoveMs` is the
 * median time the locks took on the processor.
 *
 * Nothing under `src/` may import this.
 */
import {
  Camera,
  MeshBuilder,
  createEnvironment,
  createPointLightBuffer,
  createRenderer,
  hairModel,
  selectPointLights,
  skinModel,
} from '../../packages/core/src/index';
import type {
  MeshData,
  SurfaceMaterial,
  SurfaceTextureHandle,
} from '../../packages/core/src/index';
import { personLook } from '../../packages/game/src/people/look.ts';
import { personBytes } from '../../packages/game/src/people/real/bytes.ts';
import { hairLight } from '../../packages/game/src/people/real/light.ts';
import { madeReal } from '../../packages/game/src/people/real/made.ts';
import { pores, strands } from '../../packages/game/src/people/real/pictures.ts';
import { DEV_RENDERER, askedQuality } from './askedQuality';
import { Hair } from '../../packages/hair/src/index.ts';
import type { HairLocks } from '../../packages/hair/src/index.ts';

const asked = new URLSearchParams(location.search);
const number = (name: string, or: number): number => Number(asked.get(name) ?? or);

/** As they were made, standing: nothing here moves a joint. */
const still = ({ joints: _joints, weights: _weights, ...mesh }: MeshData): MeshData => mesh;

/** A head turned so far about the way up. */
function turnTo(m: Float32Array, turn: number): Float32Array {
  const [c, s] = [Math.cos(turn), Math.sin(turn)];
  m.set([c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]);
  return m;
}
/** A cut combed into so many times as many locks, each a few millimetres beside the one it was made of and as much narrower. */
function fuller(cut: HairLocks, times: number): HairLocks {
  if (times <= 1) return cut;
  const each = cut.steps * 3;
  const count = cut.wide.length / 2;
  const again = (from: Float32Array): Float32Array => {
    const all = new Float32Array(from.length * times);
    for (let t = 0; t < times; t += 1) all.set(from, t * from.length);
    return all;
  };
  const line = again(cut.line);
  for (let k = count; k < count * times; k += 1) {
    const round = k * 2.4;
    const far = 0.002 + 0.004 * ((k * 0.618) % 1);
    for (let i = 0; i < each; i += 3) {
      line[k * each + i] = (line[k * each + i] as number) + Math.cos(round) * far;
      line[k * each + i + 2] = (line[k * each + i + 2] as number) + Math.sin(round) * far;
    }
  }
  return {
    steps: cut.steps,
    line,
    out: again(cut.out),
    wide: again(cut.wide).map((w) => w / Math.sqrt(times)),
    ...(cut.free === undefined ? {} : { free: again(cut.free) }),
    ...(cut.share === undefined ? {} : { share: again(cut.share) }),
  };
}
/** What hair is kept out of, told in the world. */
function placed(solids: readonly number[], m: Float32Array): number[] {
  const out = [...solids];
  for (let k = 0; k < out.length; k += 7)
    for (const o of [k, k + 3]) {
      const [x, y, z] = [solids[o], solids[o + 1], solids[o + 2]] as [number, number, number];
      for (let c = 0; c < 3; c += 1)
        out[o + c] = (m[c] as number) * x + (m[4 + c] as number) * y + (m[8 + c] as number) * z;
    }
  return out;
}

/** With `gputiming=1`, how long the steps a pass makes before the frame take: those are in no figure of the renderer's own. */
function timeSteps(label: string, said: (ms: number) => void): void {
  const begin = GPUCommandEncoder.prototype.beginComputePass;
  const kept = new WeakMap<GPUCommandEncoder, GPUDevice>();
  const create = GPUDevice.prototype.createCommandEncoder;
  GPUDevice.prototype.createCommandEncoder = function (this: GPUDevice, ...all) {
    const encoder = create.apply(this, all);
    kept.set(encoder, this);
    return encoder;
  };
  let isBusy = false;
  GPUCommandEncoder.prototype.beginComputePass = function (this: GPUCommandEncoder, how) {
    const device = kept.get(this);
    if (how?.label !== label || isBusy || device?.features.has('timestamp-query') !== true)
      return begin.call(this, how);
    isBusy = true;
    const querySet = device.createQuerySet({ type: 'timestamp', count: 2 });
    const [stamps, read] = [
      device.createBuffer({ size: 16, usage: 512 | 4 }),
      device.createBuffer({ size: 16, usage: 8 | 1 }),
    ];
    const pass = begin.call(this, {
      ...how,
      timestampWrites: { querySet, beginningOfPassWriteIndex: 0, endOfPassWriteIndex: 1 },
    });
    const end = pass.end.bind(pass);
    pass.end = () => {
      end();
      this.resolveQuerySet(querySet, 0, 2, stamps, 0);
      this.copyBufferToBuffer(stamps, 0, read, 0, 16);
      setTimeout(async () => {
        await read.mapAsync(1);
        const [a = 0n, b = 0n] = new BigUint64Array(read.getMappedRange().slice(0));
        for (const one of [stamps, read]) one.destroy();
        querySet.destroy();
        if (b > a) said(Number(b - a) / 1e6);
        isBusy = false;
      }, 60);
    };
    return pass;
  };
}

async function main(): Promise<void> {
  const canvas = document.getElementById('canvas') as HTMLCanvasElement;
  const { renderer } = await createRenderer(canvas, askedQuality(), DEV_RENDERER);
  await renderer.ready();

  const color = asked.get('color') ?? '#3a2618';
  const look = personLook({
    body: 'real',
    face: number('face', 1),
    hair: (asked.get('hair') ?? 'long') as 'long',
    hairColor: color,
  });
  const made = madeReal(look, 0, await personBytes());
  const hairMesh = made.real?.hair ?? null;
  if (hairMesh === null) throw new Error('hairClose: nobody asked for has hair');
  const picture = (one: ReturnType<typeof pores>): ImageData =>
    new ImageData(one.data, one.width, one.height);
  const drawn = strands();
  const skin: SurfaceMaterial<SurfaceTextureHandle> = {
    model: skinModel({ radius: 0.007, transmission: 0.22 }),
    normal: renderer.createSurfaceTexture(picture(pores())),
    normalStrength: 0.3,
  };
  const hair: SurfaceMaterial<SurfaceTextureHandle> = {
    albedo: renderer.createSurfaceTexture(picture(drawn.color), {
      colorSpace: 'srgb',
      wrap: 'clamp',
    }),
    cutout: 0.35,
    cutoutMode: asked.get('edge') === 'hard' ? 'hard' : 'dithered',
    doubleSided: true,
    roughnessScale: 1,
    environmentGain: 0.6,
    modelMap: renderer.createSurfaceTexture(picture(drawn.way), { wrap: 'clamp' }),
    model: hairModel({ shift: 0.07, ...hairLight(color) }),
  };
  let solidsHere: number[] = [];
  const steps: number[] = [];
  const sways = asked.get('sway') === '1';
  let hairInfo = `${hairMesh.indices.length / 3} triangles of hair`;
  const body = renderer.createMesh(still(made.mesh));
  /* With strands the brows and the lashes are still what they were: hair of its own, a card or a sliver each. */
  const bare = madeReal({ ...look, hair: 'none' }, 0, await personBytes()).real?.hair ?? hairMesh;
  const head = renderer.createMesh(still(asked.get('as') === 'strands' ? bare : hairMesh));
  const bright = renderer.createMesh(
    new MeshBuilder().addBox([-2, 1.5, -1.6], [2, 2.5, 0.1], [0.86, 0.87, 0.9]).build(),
  );
  const dark = renderer.createMesh(
    new MeshBuilder().addBox([2, 1.5, -1.6], [2, 2.5, 0.1], [0.05, 0.055, 0.07]).build(),
  );

  const env = createEnvironment();
  env.directionalDir = [-0.45, 0.6, 0.66];
  env.directionalColor = [1.9, 1.8, 1.65];
  env.ambient = [0.32, 0.34, 0.4];
  env.shadowStrength = 0;
  env.fogDensity = 0;

  const up = number('up', 1.62);
  /* `lamps=12`: as many small ones round the head, for what a game lights somebody by. */
  const lamps = createPointLightBuffer(16);
  const round = Array.from({ length: number('lamps', 0) }, (_, i) => ({
    x: Math.sin(i * 2.4) * 1.4,
    y: 1.2 + (i % 4) * 0.35,
    z: Math.cos(i * 2.4) * 1.4,
    r: 0.25,
    g: 0.22 + (i % 3) * 0.03,
    b: 0.2,
    radius: 4,
    sourceRadius: 0.05,
    phase: 0,
    flicker: 0,
    shadowNear: 0.1,
  }));
  selectPointLights(round, 0, up, 0, lamps, 0);
  env.lightCount = lamps.count;
  env.lightPositions = lamps.positions;
  env.lightColors = lamps.colors;
  env.lightRadii = lamps.radii;
  env.lightWeights = lamps.weights;
  env.lightSourceRadii = lamps.sourceRadii;

  const camera = new Camera();
  camera.fovYDeg = 28;
  camera.near = 0.05;
  camera.far = 20;
  renderer.resize();
  const turn = (number('turn', 25) * Math.PI) / 180;
  const model = turnTo(new Float32Array(16), turn);
  const still16 = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
  camera.position[1] = up;
  camera.position[2] = number('near', 0.85);
  camera.lookAt(0, up, 0);
  camera.updateMatrices(canvas.height > 0 ? canvas.width / canvas.height : 1);

  /* `times=40`: the hair as often, each a little nearer, to have enough of it to time. */
  const times = number('times', 1);
  /* The same cut, out of the same file and the same head, hair by hair. */
  const asStrands = asked.get('as') === 'strands';
  let hairs: Hair | null = null;
  let handle = 0;
  if (asStrands) {
    const comb = madeReal(look, 0, await personBytes(), true).real?.comb;
    if (comb === undefined) throw new Error(`hairClose: there is no cut called ${look.hair}`);
    const guides = number('guides', 0);
    hairs = new Hair(fuller(comb.locks, number('full', 1)), {
      ...(guides > 0 ? { motion: { guides } } : {}),
      hairs: number('count', 60000),
      look: {
        color: comb.color as [number, number, number],
        roughness: number('rough', 0.36),
        ...hairLight(color),
      },
    });
    hairs.most = number('most', 1);
    handle = renderer.registerPass(hairs.pass);
    await hairs.ready;
    if (asked.get('gputiming') === '1')
      timeSteps('hair', (ms) => {
        steps.push(ms);
        (window as unknown as { __hairBeforeMs: number }).__hairBeforeMs =
          [...steps.slice(-15)].sort((a, b) => a - b)[7] ?? 0;
      });
    /* Where the skull is, and the neck and the shoulders under it. */
    const [x, y, z, reach] = comb.skull;
    solidsHere = [
      ...[x, y, z, x, y, z, reach],
      ...[x, y - 0.07, z - 0.01, x, y - 0.21, z - 0.02, 0.052],
      ...[x - 0.17, y - 0.25, z - 0.02, x + 0.17, y - 0.25, z - 0.02, 0.055],
    ];
    hairInfo = `${hairs.count} hairs`;
  }

  let frames = 0;
  const moved: number[] = [];
  const last = number('frames', 60);
  const isTimed = asked.get('gputiming') === '1';
  const took = new Array<number>(101).fill(0);
  const frame = (): void => {
    /* `sway=1`: the head turning from side to side, there and back in two seconds, for how it swings. */
    if (sways) turnTo(model, turn + 0.6 * Math.sin((frames / 60) * Math.PI));
    const began = performance.now();
    hairs?.move(model, 1 / 60, placed(solidsHere, model));
    moved.push(performance.now() - began);
    hairs?.see(camera, env, canvas.height);
    renderer.beginFrame([0.2, 0.2, 0.24]);
    renderer.bindMeshPass(camera, env);
    renderer.drawMesh(bright, still16);
    renderer.drawMesh(dark, still16);
    renderer.setMaterial(skin);
    renderer.drawMesh(body, model);
    if (hairs !== null) renderer.drawPass(handle);
    renderer.setMaterial(hair);
    renderer.setSurfaceReflectivity(0.04);
    for (let i = 0; i < (asStrands ? 1 : times); i += 1) {
      model[14] = i * 0.002;
      renderer.drawMesh(head, model);
    }
    model[14] = 0;
    renderer.setSurfaceReflectivity(0);
    renderer.setMaterial(null);
    renderer.endFrame();
    frames += 1;
    if (frames === last) {
      (document.getElementById('stats') as HTMLElement).textContent =
        `${renderer.backend}, ${hairInfo}`;
      (window as unknown as { __hairMoveMs: number }).__hairMoveMs =
        [...moved].sort((a, b) => a - b)[moved.length >> 1] ?? 0;
      (window as unknown as { __hairCloseReady: boolean }).__hairCloseReady = true;
    }
    const spent = renderer.gpuTimer.lastFrameMs();
    if (isTimed && spent !== null) {
      took[frames % took.length] = spent;
      const sorted = [...took].sort((a, b) => a - b);
      (window as unknown as { __hairCloseMs: number }).__hairCloseMs = sorted[50] ?? 0;
    }
    if (frames < last || isTimed) requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

main().catch((error: unknown) => {
  const box = document.getElementById('error');
  if (box !== null) {
    box.textContent = error instanceof Error ? (error.stack ?? error.message) : String(error);
  }
});
