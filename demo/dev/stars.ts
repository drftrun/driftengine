/**
 * A night sky over a dark ground, to look at the stars by.
 *
 *     /stars.html?backend=webgl2&stars={"amount":2,"twinkle":1,"milkyWay":1}&up=35&fov=55&at=3.5&night=1&moon=0
 *
 * `at` holds their clock at a moment; without it they run. `up` is how far the eye looks up, in degrees. Nothing under `src/` may import this.
 */
import { Camera, createEnvironment, createRenderer } from '../../packages/core/src/index';
import type { SkyColors, SkyStars } from '../../packages/core/src/index';
import { DEV_RENDERER, askedQuality } from './askedQuality';

const asked = new URLSearchParams(location.search);
const num = (name: string, otherwise: number): number => Number(asked.get(name) ?? otherwise);

async function main(): Promise<void> {
  const canvas = document.querySelector('canvas') as HTMLCanvasElement;
  const { renderer, backend } = await createRenderer(canvas, askedQuality(), DEV_RENDERER);
  renderer.resize();
  const stars: SkyStars = JSON.parse(asked.get('stars') ?? '{}') as SkyStars;
  const night = num('night', 1);
  const sky: SkyColors = {
    top: [0.004, 0.006, 0.014],
    horizon: [0.012, 0.017, 0.03],
    deep: [0.004, 0.005, 0.008],
    sunDir: [0, -1, 0],
    sunColor: [0, 0, 0],
    sunAngularRadius: 0.0047,
    moonDir: [0.3507, 0.6212, -0.7014],
    moonColor: num('moon', 0) > 0 ? [0.9, 0.92, 1] : [0, 0, 0],
    moonAngularRadius: 0.0047,
    moonPhase: 0.38,
    nightFactor: night,
    cloudOffsetX: 0,
    cloudOffsetZ: 0,
    clouds: num('clouds', 0),
    stars,
  };
  const env = createEnvironment({ fogDensity: 0, nightFactor: night });
  const camera = new Camera();
  camera.fovYDeg = num('fov', 55);
  camera.near = 0.1;
  camera.far = 100;
  const up = (num('up', 35) * Math.PI) / 180;
  camera.lookAt(0, Math.sin(up), -Math.cos(up));
  const held = asked.get('at');
  let count = 0;
  const frame = (now: number): void => {
    requestAnimationFrame(frame);
    stars.clock = held === null ? now / 1000 : Number(held);
    camera.updateMatrices(canvas.width / canvas.height);
    renderer.beginFrame([0, 0, 0]);
    renderer.bindMeshPass(camera, env);
    renderer.drawSky(camera, sky, env);
    renderer.endFrame();
    count += 1;
    if (count === 30) (globalThis as { drawnFor?: string }).drawnFor = backend;
  };
  requestAnimationFrame(frame);
}
void main();
