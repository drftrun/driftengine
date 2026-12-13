/**
 * Two boxes whose tops are in one plane, and the ways that is settled: what `look` has to find, and not.
 *
 *     /surfaces.html?case=level   a road and a kerb with equal tops, which flicker: reported
 *     ?case=layers                the same, the kerb on a higher depth layer: not
 *     ?case=apart                 the same, the kerb two centimetres higher: not
 *     ?case=twice                 one crate drawn twice in one place, in two colours: reported
 *     ?case=batch                 two instances of a batch that overlap: reported
 *     &backend=webgl2
 *
 * `scripts/surfaces-check.mjs` runs them all. The camera sways, so a tie can be seen to flicker.
 * Nothing under `src/` may import this.
 */
import { mat4 } from 'gl-matrix';

import {
  Camera,
  MeshBuilder,
  createEnvironment,
  createRenderer,
  srgbColor,
} from '../../packages/core/src/index';
import { DEV_RENDERER, askedQuality } from './askedQuality';

const which = new URLSearchParams(location.search).get('case') ?? 'level';
const canvas = document.getElementById('stage') as HTMLCanvasElement;
const stats = document.getElementById('stats') as HTMLDivElement;

async function start(): Promise<void> {
  const { renderer, backend } = await createRenderer(
    canvas,
    { ...askedQuality(), maxDevicePixelRatio: 1 },
    DEV_RENDERER,
  );
  renderer.resize();
  const box = (x: number, y: number, z: number, color: [number, number, number]) =>
    new MeshBuilder().addBox([0, 0, 0], [x, y, z], srgbColor(...color)).build();
  const road = renderer.createMesh(box(4, 0.25, 2, [0.35, 0.36, 0.4]), { label: 'road' });
  const kerb = renderer.createMesh(box(1, 0.25, 1, [0.85, 0.6, 0.3]), { label: 'kerb' });
  const crate = renderer.createMesh(box(0.7, 0.7, 0.7, [0.9, 0.9, 0.9]), { label: 'crate' });
  const batch = renderer.createInstanced(crate, 2);
  const place = (x: number, y: number, z: number): mat4 =>
    mat4.fromTranslation(mat4.create(), [x, y, z]);
  const pair = {
    count: 2,
    capacity: 2,
    models: new Float32Array([...place(-1, 0.95, 0), ...place(-0.1, 0.95, 0.3)]),
    tints: new Float32Array([1, 0.4, 0.3, 0.3, 0.6, 1]),
  };
  const env = createEnvironment({
    directionalDir: [0.4, 0.85, 0.35],
    directionalColor: srgbColor(1, 0.97, 0.9),
    ambient: srgbColor(0.4, 0.43, 0.5),
  });
  const camera = new Camera();
  let frames = 0;
  const frame = (): void => {
    camera.position[0] = 4 + Math.sin(frames / 90) * 0.6;
    camera.position[1] = 5;
    camera.position[2] = 7;
    camera.lookAt(0, 0, 0);
    camera.updateMatrices(canvas.width / canvas.height);
    renderer.beginFrame(srgbColor(0.08, 0.09, 0.12));
    renderer.bindMeshPass(camera, env);
    renderer.drawMesh(road, place(0, 0, 0));
    if (which === 'level') renderer.drawMesh(kerb, place(2, 0, 0.5));
    if (which === 'layers') renderer.drawMesh(kerb, place(2, 0, 0.5), 1);
    if (which === 'apart') renderer.drawMesh(kerb, place(2, 0.02, 0.5));
    if (which === 'twice') {
      renderer.drawMesh(crate, place(0, 0.95, 0), 0, srgbColor(1, 0.3, 0.25));
      renderer.drawMesh(crate, place(0, 0.95, 0), 0, srgbColor(0.25, 0.5, 1));
    }
    if (which === 'batch') {
      renderer.uploadInstanced(batch, pair);
      renderer.drawInstanced(batch, pair);
    }
    renderer.endFrame();
    frames += 1;
    stats.textContent = `${backend} · ${which} · frame ${frames}`;
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

start().catch((error: unknown) => {
  stats.textContent = `failed: ${error instanceof Error ? error.message : String(error)}`;
  console.error(error);
});
