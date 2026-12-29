/**
 * What a thing gives off by itself, turned by its material: panels of one mesh in a room with no light, so that every pixel is a
 * glow and can be worked out by hand.
 *
 *     /emissiveGain.html?transform=none                         every way a thing is drawn: by itself, in a batch, see-through, with a
 *                                                               map, with a shading model, from a static list, and one that flickers
 *     /emissiveGain.html?transform=none&lean=0                  the same with every surface in the whole lit program
 *     /emissiveGain.html?transform=none&oit=1                   the see-through ones drawn without an order
 *     /emissiveGain.html?transform=none&nightem=1               and what shines on the side away from the sun, on top
 *     /emissiveGain.html?transform=none&pipeline=gpu-driven     WebGPU: five panels of the pipeline that draws from the device
 *
 * `scripts/emissive-gain-check.mjs` reads them all. Nothing under `src/` may import this.
 */
import { buildClusters } from '@driftengine/assets';

import {
  Camera,
  GpuDrivenPass,
  MeshBuilder,
  anisotropicModel,
  createEnvironment,
  createMeshInstances,
  createRenderer,
  streamingScene,
} from '../../packages/core/src/index';
import type {
  Environment,
  GpuDrivenMesh,
  MeshData,
  RenderBackend,
  RendererApi,
  SurfaceMaterial,
  SurfaceTextureHandle,
  Vec3,
} from '../../packages/core/src/index';
import { DEV_RENDERER, askedPipeline, askedQuality } from './askedQuality';

const COLUMNS = 6;
const CELL = 1.1;
const COLOUR: Vec3 = [0.5, 0.25, 1];
const FRAMES = 120;

/** A panel that gives off `glow` times its colour, two triangles facing the eye. */
function panel(glow: number): MeshData {
  return new MeshBuilder()
    .addQuad([-0.4, -0.4, 0], [0.4, -0.4, 0], [0.4, 0.4, 0], [-0.4, 0.4, 0], COLOUR, glow)
    .build({ planarUvs: true });
}

function placeOf(index: number): [number, number] {
  const row = Math.floor(index / COLUMNS);
  return [((index % COLUMNS) - (COLUMNS - 1) / 2) * CELL, (1 - row) * CELL];
}

function at(index: number): Float32Array {
  const [x, y] = placeOf(index);
  return new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, 0, 1]);
}

type Panel = (index: number, frame: number) => void;

/** Every way the forward path draws a panel, by name. */
function panels(renderer: RendererApi, gain: number): Record<string, Panel> {
  type Material = SurfaceMaterial<SurfaceTextureHandle>;
  const mesh = renderer.createMesh(panel(1));
  const pixels = new Uint8ClampedArray(4 * 4 * 4);
  for (let i = 0; i < pixels.length; i += 1) pixels[i] = [128, 64, 255, 255][i % 4] as number;
  const map = renderer.createSurfaceTexture(new ImageData(pixels, 4, 4));
  const by = (material: Material | null): Panel => {
    return (index) => {
      renderer.setMaterial(material);
      renderer.drawMesh(mesh, at(index));
      renderer.setMaterial(null);
    };
  };
  const batchOf = (index: number, material: Material): Panel => {
    const batch = renderer.createInstanced(renderer.createMesh(panel(1)), 1);
    const data = createMeshInstances(1);
    data.models.set(at(index));
    data.tints.fill(1);
    data.count = 1;
    renderer.uploadInstanced(batch, data);
    return () => {
      renderer.setMaterial(material);
      renderer.drawInstanced(batch, data);
      renderer.setMaterial(null);
    };
  };
  const listed = renderer.createStaticDraws((sink) => {
    sink.mesh(mesh, at(12), { emissiveGain: 0.25 });
    sink.mesh(mesh, at(13), { emissiveGain: 0 });
  });
  const flickering: Material = {};
  return {
    plain: by(null),
    one: by({ emissiveGain: 1 }),
    half: by({ emissiveGain: 0.5 }),
    out: by({ emissiveGain: 0 }),
    twice: by({ emissiveGain: 2 }),
    'below nothing': by({ emissiveGain: -1 }),
    batch: batchOf(6, { emissiveGain: 0.5 }),
    'batch out': batchOf(7, { emissiveGain: 0 }),
    map: by({ emissive: map, emissiveScale: [2, 1, 0.5], emissiveGain: 0.5 }),
    model: by({ model: anisotropicModel({ strength: 0.5 }), emissiveGain: 0.5 }),
    'see-through': (index) => {
      renderer.setMaterial({ emissiveGain: 0.5 });
      renderer.drawTranslucentMesh(mesh, at(index), 0.5, { depthWrite: false });
      renderer.setMaterial(null);
    },
    /* The pass's gain after the material's, which lies on it all the same. */
    setter: (index) => {
      renderer.setMaterial({ emissiveGain: 0.5 });
      renderer.setEmissiveGain(gain / 2);
      renderer.drawMesh(mesh, at(index));
      renderer.setMaterial(null);
      renderer.setEmissiveGain(gain);
    },
    listed: () => renderer.drawStaticDraws(listed),
    'listed out': () => undefined,
    /* One material, turned every frame and left at a half. */
    flickers: (index, frame) => {
      flickering.emissiveGain = frame < FRAMES - 10 ? frame % 2 : 0.5;
      by(flickering)(index, frame);
    },
  };
}

/** Five panels of the pipeline that draws from the device, with a glow in their vertices, their materials or both. */
function devicePanels(
  renderer: RendererApi,
  camera: Camera,
  env: Environment,
): { names: string[]; draw: () => void; prepare: () => void } {
  const clustered = (mesh: MeshData, material: number): GpuDrivenMesh => {
    const set = buildClusters(mesh, 128);
    const { positions, normals, colors: colours, emissive } = mesh;
    return {
      positions,
      normals,
      colours,
      emissive,
      clusters: {
        ...set,
        ownError: new Float32Array(set.count),
        parentError: new Float32Array(set.count).fill(Infinity),
      },
      material,
    };
  };
  const names = ['device plain', 'device half', 'device both', 'device moved', 'device blended'];
  const glows = [1, 1, 1, 1, 1];
  const transforms = new Float32Array(names.length * 16);
  names.forEach((_, i) => transforms.set(at(i), i * 16));
  const white = { tint: [1, 1, 1] as const, emissive: 0 };
  const pass = new GpuDrivenPass(
    streamingScene(
      glows.map((glow, i) => clustered(panel(glow), i)),
      transforms,
    ),
    [
      white,
      { ...white, emissiveGain: 0.5 },
      { ...white, emissive: 1, emissiveGain: 0.5 },
      white,
      { ...white, emissiveGain: 0.5, blend: true, opacity: 1 },
    ],
  );
  const handle = renderer.registerPass(pass);
  let frame = 0;
  return {
    names,
    prepare: () => {
      pass.setEmissiveGain(3, ++frame < FRAMES - 10 ? frame % 2 : 0.25);
      pass.resize(renderer.sceneWidth, renderer.sceneHeight);
      pass.setView({
        viewProj: camera.viewProjection,
        eye: [camera.position[0] ?? 0, camera.position[1] ?? 0, camera.position[2] ?? 0],
        lightDir: env.directionalDir,
        lightColour: env.directionalColor,
        ambient: env.ambient,
        ambientGround: env.ambient,
        lodThreshold: 1,
        fovY: (45 * Math.PI) / 180,
        emissiveGain: env.emissiveGain,
        nightFactor: env.nightFactor,
      });
    },
    draw: () => renderer.drawPass(handle),
  };
}

function report(backend: RenderBackend, camera: Camera, names: readonly string[]): void {
  const seen = new Float32Array(2);
  const cells: Record<string, number[]> = {};
  names.forEach((name, i) => {
    const [x, y] = placeOf(i);
    camera.project(seen, x, y, 0, 1, 1);
    cells[name] = [...seen];
  });
  Object.assign(globalThis, { cells, drawnFor: backend });
}

async function main(): Promise<void> {
  const canvas = document.getElementById('canvas') as HTMLCanvasElement;
  const stats = document.getElementById('stats') as HTMLElement;
  const { renderer, backend } = await createRenderer(canvas, askedQuality(), DEV_RENDERER);
  renderer.resize();
  const camera = new Camera();
  camera.fovYDeg = 45;
  camera.near = 0.1;
  camera.far = 40;
  camera.position[2] = 6;
  camera.lookAt(0, 0, 0);
  camera.updateMatrices(canvas.width / canvas.height);
  /* No light at all but what the panels give off, and a sun with none behind them, whose far side they face. */
  const env = createEnvironment({
    ambient: [0, 0, 0],
    directionalColor: [0, 0, 0],
    directionalDir: [0, 0, -1],
    fogDensity: 0,
    emissiveGain: 0.8,
    nightFactor: 0.5,
    nightEmissive: 0.2,
  });
  const onDevice = askedPipeline().pipeline === 'gpu-driven';
  const device = onDevice ? devicePanels(renderer, camera, env) : null;
  const forward = onDevice ? {} : panels(renderer, env.emissiveGain);
  const names = device?.names ?? Object.keys(forward);
  let frames = 0;
  const frame = (): void => {
    device?.prepare();
    renderer.beginFrame([0, 0, 0]);
    renderer.bindMeshPass(camera, env);
    Object.values(forward).forEach((draw, i) => draw(i, frames));
    device?.draw();
    renderer.endFrame();
    if (++frames === FRAMES) report(backend, camera, names);
    requestAnimationFrame(frame);
  };
  frame();
  stats.textContent = `${backend} · by its own light · ${location.search}`;
}

void main();
