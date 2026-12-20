/**
 * A model file read by `readModel`, uploaded and drawn at its bind pose, and what each of the three cost.
 *
 *     /packedModel.html?src=/person.glb              as an artist's tool wrote it
 *     /packedModel.html?src=/person.packed.glb       through `npm run pack:model`
 *     &worker=1                                      read in a worker rather than on the page
 *     &shape=0.7                                     every shape key part of the way on
 *     &near=0.5&high=1.6                             the camera this far off and this high, for a face
 *     &see=normals                                   normals as colours, where a rounded one would band
 *
 * **Why it exists.** Packing rounds every number a mesh has and puts its triangles in another order, and
 * whether that can be seen is a question about pictures: the two files are captured at one hold and
 * diffed, on both backends. The times are for the same question asked of a load. Each mesh is given a
 * plain colour of its own, so that nothing but the geometry is under test.
 *
 * `__packed` holds the figures once the first frame is drawn. Nothing under `src/` may import this.
 */
import { readModel } from '../../packages/assets/src/index';
import { Camera, createEnvironment, createRenderer } from '../../packages/core/src/index';
import type { MeshData, MeshHandle, Vec3 } from '../../packages/core/src/index';
import { DEV_RENDERER, askedQuality } from './askedQuality';
import { askedHeldFrames, holdFrames, releaseHeldClock } from './heldFrame';

const ASKED = new URLSearchParams(location.search);
const number = (name: string, otherwise: number): number => {
  const asked = Number(ASKED.get(name) ?? Number.NaN);
  return Number.isFinite(asked) ? asked : otherwise;
};
const BACKGROUND: Vec3 = [0.16, 0.17, 0.19];
const STILL = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);

/** Real time, whatever the hold does to the page's own: the figures are about this machine. */
const now = performance.now.bind(performance);

async function read(bytes: ArrayBuffer): Promise<{ meshes: MeshData[]; ms: number }> {
  if (ASKED.get('worker') !== '1') {
    const started = now();
    const { meshes } = await readModel({ name: 'model.glb', bytes: new Uint8Array(bytes) });
    return { meshes, ms: now() - started };
  }
  const worker = new Worker(new URL('./packedModelWorker.ts', import.meta.url), { type: 'module' });
  return new Promise((resolve, reject) => {
    const started = now();
    worker.onerror = (event) => reject(new Error(event.message));
    worker.onmessage = (event: MessageEvent<{ meshes: MeshData[] }>) => {
      resolve({ meshes: event.data.meshes, ms: now() - started });
      worker.terminate();
    };
    worker.postMessage(bytes, [bytes]);
  });
}

async function main(): Promise<void> {
  const hold = askedHeldFrames();
  if (hold !== undefined) holdFrames(hold);
  const canvas = document.getElementById('canvas') as HTMLCanvasElement;
  const stats = document.getElementById('stats') as HTMLElement;
  const { renderer, backend } = await createRenderer(canvas, askedQuality(), DEV_RENDERER);
  renderer.resize();

  const asked = now();
  const bytes = await (await fetch(ASKED.get('src') ?? '/person.glb')).arrayBuffer();
  const fetched = now() - asked;
  const size = bytes.byteLength;
  const { meshes, ms: parsed } = await read(bytes);

  const box = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
  const handles: { mesh: MeshHandle; shapes: Float32Array | null }[] = [];
  let uploading = 0;
  meshes.forEach((mesh, m) => {
    for (let i = 0; i < mesh.positions.length; i += 1) {
      const k = i % 3;
      box[k] = Math.min(box[k] as number, mesh.positions[i] as number);
      box[k + 3] = Math.max(box[k + 3] as number, mesh.positions[i] as number);
    }
    const colour = [0.5 + 0.3 * Math.sin(m), 0.5 + 0.3 * Math.sin(m * 2 + 1), 0.55] as const;
    for (let v = 0; v < mesh.colors.length; v += 3) {
      if (ASKED.get('see') === 'normals') {
        for (let k = 0; k < 3; k += 1) {
          mesh.colors[v + k] = (mesh.normals[v + k] as number) * 0.5 + 0.5;
        }
      } else mesh.colors.set(colour, v);
    }
    const shapes = mesh.morphTargetCount ?? 0;
    const started = now();
    /* At its bind pose, so the skin is left off and the shape keys stay. */
    const { joints: _joints, weights: _weights, ...still } = mesh;
    const handle = renderer.createMesh(still);
    uploading += now() - started;
    handles.push({
      mesh: handle,
      shapes: shapes === 0 ? null : new Float32Array(shapes).fill(number('shape', 0)),
    });
  });

  const middle = [0, 1, 2].map((k) => ((box[k] as number) + (box[k + 3] as number)) / 2);
  const high = number('high', middle[1] as number);
  const far = number('near', ((box[4] as number) - (box[1] as number)) * 1.35);
  const camera = new Camera();
  camera.fovYDeg = 46;
  camera.near = 0.02;
  camera.far = 100;
  camera.position[0] = (middle[0] as number) + far * 0.42;
  camera.position[1] = high;
  camera.position[2] = (middle[2] as number) + far * 0.9;
  camera.lookAt(middle[0] as number, high, middle[2] as number);
  const env = createEnvironment({
    directionalDir: [0.5, 0.7, 0.5],
    directionalColor: [1.5, 1.45, 1.4],
    ambient: [0.25, 0.27, 0.3],
    fogDensity: 0,
    nightFactor: 0,
  });

  let first: number | null = null;
  const frame = (): void => {
    camera.updateMatrices(canvas.height > 0 ? canvas.width / canvas.height : 1);
    const started = now();
    renderer.beginFrame(BACKGROUND);
    renderer.bindMeshPass(camera, env);
    for (const { mesh, shapes } of handles) {
      renderer.setMorphWeights(shapes);
      renderer.drawMesh(mesh, STILL);
    }
    renderer.setMorphWeights(null);
    renderer.endFrame();
    if (first === null) {
      first = now() - started;
      const figures = { backend, size, fetched, parsed, uploading, first };
      (globalThis as unknown as { __packed?: object }).__packed = figures;
      console.info(JSON.stringify(figures));
    }
    stats.textContent = `${backend} · ${handles.length} draws`;
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
  releaseHeldClock();
}

main().catch((error: unknown) => {
  const box = document.getElementById('error');
  if (box !== null)
    box.textContent = `failed to mount: ${error instanceof Error ? (error.stack ?? error.message) : String(error)}`;
});
