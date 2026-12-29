/**
 * Is a picture drawn by short shaders the whole ones' picture, and is none made once a game has waited for them?
 *
 * One kind of mesh drawn plain, with holes and in a colour of its own, first under a lamp and then under none. After the wait come a line of light that was made before it and
 * never drawn, and a mesh that was prepared and never drawn, with its shadow. What is compiled from there on is counted by `compiledSinceReady`: each would hold a picture
 * in the middle of a game.
 *
 *     /leanStandIns.html?hold=1    after `ready({ leanShaders: true })`
 *     /leanStandIns.html?all=1     after `ready({ leanShaders: 'all' })`
 *     /leanStandIns.html?whole=1   drawn by the whole shaders, `leanShaders: false`
 *
 *     /leanStandIns.html?control=1 with a text that is made after the wait, which has to be counted
 *
 * `scripts/lean-stand-ins-check.mjs` compares them on both backends. Nothing under `src/` may import this.
 */
import { mat4 } from 'gl-matrix';

import {
  Camera,
  DEFAULT_TEXT_STYLE,
  createEnvironment,
  createLineSegments,
  createMeshInstances,
  createRenderer,
} from '../../packages/core/src/index';
import type { MeshData, RendererApi } from '../../packages/core/src/index';
import { DEV_RENDERER, askedQuality } from './askedQuality';

const ASKED = new URLSearchParams(location.search);
const state = globalThis as { late?: readonly string[]; drawnFor?: string };

function ball(): MeshData {
  const [rows, round] = [24, 36];
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  for (let r = 0; r <= rows; r += 1)
    for (let k = 0; k <= round; k += 1) {
      const [a, b] = [(Math.PI * r) / rows, (2 * Math.PI * k) / round];
      positions.push(Math.sin(a) * Math.sin(b), Math.cos(a), Math.sin(a) * Math.cos(b));
      uvs.push(k / round, r / rows);
      if (r === rows || k === round) continue;
      const p = r * (round + 1) + k;
      indices.push(p, p + round + 1, p + 1, p + 1, p + round + 1, p + round + 2);
    }
  const count = positions.length / 3;
  return {
    positions: new Float32Array(positions),
    normals: new Float32Array(positions),
    uvs: new Float32Array(uvs),
    colors: new Float32Array(count * 3).fill(0.7),
    emissive: new Float32Array(count),
    indices: new Uint32Array(indices),
  };
}
/** A picture of squares, every other one with nothing in its alpha. */
function squares(renderer: RendererApi, a: number, b: number, alpha: number) {
  const size = 32;
  const data = new Uint8ClampedArray(size * size * 4);
  for (let i = 0; i < size * size; i += 1) {
    const isOn = ((i % size) >> 2) % 2 === (Math.floor(i / size) >> 2) % 2;
    data.set([isOn ? a : b, isOn ? b : a, 120, isOn ? 255 : alpha], i * 4);
  }
  return renderer.createSurfaceTexture(new ImageData(data, size, size), { colorSpace: 'srgb' });
}

async function main(): Promise<void> {
  const canvas = document.getElementById('canvas') as HTMLCanvasElement;
  const quality = {
    ...askedQuality(),
    leanShaders: !ASKED.has('whole'),
  };
  const { renderer, backend } = await createRenderer(canvas, quality, DEV_RENDERER);
  renderer.resize();
  const camera = new Camera();
  camera.fovYDeg = 40;
  camera.position[1] = 1.2;
  camera.position[2] = 9;
  camera.lookAt(0, 0, 0);
  camera.updateMatrices(canvas.width / canvas.height);
  const mesh = renderer.createMesh(ball());
  const full = squares(renderer, 220, 90, 255);
  const holes = squares(renderer, 200, 120, 0);
  const materials = [
    { albedo: full },
    { albedo: holes, cutout: 0.5 },
    { albedo: holes, cutout: 0.5, uvScale: [2, 1] as const },
    { albedo: full, tint: [0.4, 0.9, 0.5] as const },
  ];
  const at = (x: number, y: number) =>
    new Float32Array([0.8, 0, 0, 0, 0, 0.8, 0, 0, 0, 0, 0.8, 0, x, y, 0, 1]);
  const crowd = createMeshInstances(2);
  crowd.models.set([...at(-3, -1.2), ...at(-1, -1.2)]);
  crowd.tints.fill(1);
  crowd.count = 2;
  const batch = renderer.createInstanced(mesh, 2);
  renderer.uploadInstanced(batch, crowd);
  const lit = createEnvironment({
    fogDensity: 0,
    ambient: [0.25, 0.27, 0.3],
    directionalDir: [0.4, 0.7, 0.6],
    directionalColor: [1.2, 1.1, 1],
  });
  lit.lightPositions = new Float32Array([2, 2, 3]);
  lit.lightColors = new Float32Array([9, 5, 2]);
  lit.lightRadii = new Float32Array([9]);
  lit.lightWeights = new Float32Array([1]);
  const light = renderer.createLines(4, 'light');
  const path = createLineSegments(4);
  path.from.set([-4, 0, 1]);
  path.to.set([4, 0.2, 1]);
  path.count = 1;
  const { uvs: _none, ...bare } = ball();
  const stranger = renderer.createMesh(bare, { label: 'stranger' });
  const rust = { metalness: 0.6, roughness: 0.5, doubleSided: true };
  void renderer.prepareMesh(stranger, rust);
  let text: ReturnType<RendererApi['createText']> | null = null;
  const drawShadow = (): void => {
    renderer.beginShadowPass(lit.lightViewProj, 'static');
    renderer.drawShadowCasters((sink) => sink.mesh(stranger, at(3, -1.2), rust));
    renderer.endShadowPass();
  };
  const sun = mat4.create();
  mat4.lookAt(sun, [4, 7, 6], [0, 0, 0], [0, 1, 0]);
  lit.lightViewProj = mat4.multiply(sun, mat4.ortho(mat4.create(), -6, 6, -6, 6, 1, 25), sun);
  const draw = (hasLamp: boolean, isLater = false): void => {
    if (isLater) drawShadow();
    renderer.beginFrame([0.1, 0.12, 0.15]);
    lit.lightCount = hasLamp ? 1 : 0;
    renderer.bindMeshPass(camera, lit);
    materials.forEach((material, i) => {
      renderer.setMaterial(material);
      renderer.drawMesh(mesh, at(-3 + i * 2, 1));
    });
    renderer.setMaterial({ albedo: full });
    renderer.drawInstanced(batch, crowd);
    renderer.setMaterial(null);
    renderer.drawMesh(mesh, at(1, -1.2));
    if (isLater) {
      renderer.setMaterial(rust);
      renderer.drawMesh(stranger, at(3, -1.2));
      renderer.setMaterial(null);
      const colour: [number, number, number] = [1, 0.7, 0.3];
      renderer.drawLines(light, path, mat4.create(), camera, lit, colour, 0.05, 1, 0.5, 0, true);
    }
    renderer.endFrame();
    if (text !== null) renderer.drawText(text, 960, 540, 20, 20, DEFAULT_TEXT_STYLE, 0);
  };
  const next = () => new Promise((resolve) => requestAnimationFrame(resolve));
  for (const hasLamp of [true, false]) {
    draw(hasLamp);
    await next();
  }
  await renderer.ready({ leanShaders: ASKED.has('all') ? 'all' : true });
  if (ASKED.has('control')) {
    text = renderer.createText();
    renderer.setText(text, 'made late');
  }
  const hasLamp = ASKED.get('lamp') === '1';
  for (let f = 0; f < 30; f += 1) {
    draw(hasLamp, true);
    await next();
  }
  state.late = renderer
    .compiledSinceReady()
    .map(({ shader, mesh: whose }) => `${shader} ${whose ?? ''}`.trim());
  state.drawnFor = backend;
  const again = (): void => {
    draw(hasLamp, true);
    requestAnimationFrame(again);
  };
  again();
}

void main();
