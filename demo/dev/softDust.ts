/**
 * A sheet of dust laid through a floor and through a box: a line where they cross, or nothing there and more of it farther off?
 *
 *     /softDust.html            as it was: a hard edge where the sheet goes through them
 *     /softDust.html?soft=0.5   `TranslucentMeshOptions.softDepth`, half a metre
 *     /softDust.html?rim=1      thinner toward its rim, by the opacity of its corners (`MeshData.channel`)
 *     /softDust.html?oit=1      the same in the order-independent set
 *
 * Deterministic: a fixed camera and no clock. Nothing under `src/` may import this.
 */
import {
  Camera,
  MeshBuilder,
  createEnvironment,
  createRenderer,
} from '../../packages/core/src/index';
import type { MeshData } from '../../packages/core/src/index';
import { DEV_RENDERER, askedQuality } from './askedQuality';

const ASKED = new URLSearchParams(location.search);
const AT = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);

/** A sheet four metres by four that rises to one side, from under the floor to over the box. */
function sheet(rim: boolean): MeshData {
  const [N, half] = [24, 2.4];
  const positions: number[] = [];
  const normals: number[] = [];
  const colors: number[] = [];
  const channels: number[] = [];
  const indices: number[] = [];
  for (let z = 0; z <= N; z += 1)
    for (let x = 0; x <= N; x += 1) {
      const [u, v] = [(x / N) * 2 - 1, (z / N) * 2 - 1];
      positions.push(u * half, 0.35 * u + 0.12 * v + 0.1, v * half);
      normals.push(-0.13, 0.99, -0.05);
      colors.push(0.9, 0.78, 0.55);
      channels.push(0, 1, rim ? Math.max(0, 1 - Math.hypot(u, v)) : 1, 0);
      if (x === N || z === N) continue;
      const i = z * (N + 1) + x;
      indices.push(i, i + N + 1, i + 1, i + 1, i + N + 1, i + N + 2);
    }
  return {
    positions: new Float32Array(positions),
    normals: new Float32Array(normals),
    colors: new Float32Array(colors),
    emissive: new Float32Array(positions.length / 3),
    channel: new Float32Array(channels),
    indices: new Uint32Array(indices),
  };
}

async function main(): Promise<void> {
  const canvas = document.getElementById('canvas') as HTMLCanvasElement;
  const isSet = ASKED.get('oit') === '1';
  const { renderer } = await createRenderer(
    canvas,
    { ...askedQuality(), screenEffects: true, orderIndependent: isSet },
    DEV_RENDERER,
  );
  renderer.resize();
  const box = (middle: [number, number, number], half: [number, number, number], tone: number) =>
    renderer.createMesh(
      new MeshBuilder().addBox(middle, half, [tone, tone * 0.95, tone * 0.9]).build(),
    );
  const ground = box([0, -0.1, 0], [20, 0.1, 20], 0.35);
  const crate = box([0.5, 0.4, 0.2], [0.4, 0.4, 0.4], 0.5);
  const dust = renderer.createMesh(sheet(ASKED.get('rim') === '1'));
  const env = createEnvironment({
    directionalDir: [0.4, 0.8, 0.3],
    directionalColor: [1.2, 1.1, 1],
    ambient: [0.4, 0.42, 0.46],
    ambientGround: [0.25, 0.25, 0.25],
    fogDensity: 0,
  });
  const camera = new Camera();
  camera.fovYDeg = 45;
  camera.near = 0.1;
  camera.far = 200;
  camera.position[0] = -1.2;
  camera.position[1] = 2.2;
  camera.position[2] = 5;
  camera.lookAt(0.2, 0.1, 0);
  const softDepth = Number(ASKED.get('soft') ?? 0);
  let drawn = 0;
  const frame = (): void => {
    requestAnimationFrame(frame);
    camera.updateMatrices(canvas.width / canvas.height);
    renderer.beginFrame([0.55, 0.6, 0.68]);
    renderer.bindMeshPass(camera, env);
    renderer.drawMesh(ground, AT);
    renderer.drawMesh(crate, AT);
    renderer.drawTranslucentMesh(dust, AT, 0.85, { softDepth, depthWrite: false });
    renderer.endFrame();
    drawn += 1;
    if (drawn === 12) (globalThis as { __drawn?: boolean }).__drawn = true;
  };
  await renderer.ready();
  frame();
}

void main().catch((error: unknown) => {
  (document.getElementById('error') as HTMLElement).textContent = String(error);
});
