/**
 * Somebody with a strong lamp behind them: does it shine through them, and is the floor round them even?
 *
 * What a lamp's map may be off by is worked out from the map and the slant (`lampSlack.ts`), and on a surface that is nearly edge on it is much: 85 cm at eleven metres.
 * A floor goes on for as far as that and needs it. A trunk is thirty centimetres thick, and with it a headlight behind somebody lit the inside of their arm.
 *
 *     /lampBehind.html                from in front, the lamp eleven metres behind and to the left
 *     ?eye=lamp | side | floor        from the lamp's side, from their right, and along the floor
 *     ?shadow=0                       the same lamp with no map: what the light is where nothing stands in its way
 *     ?skin=1                         they are of skin, which is let be off by twelve centimetres at the most
 *     ?away=11.1&high=1.2             where the lamp is
 *
 * Deterministic: a fixed camera, no clock. `scripts/lamp-behind-check.mjs` reads it. Nothing under `src/` may import this.
 */
import type { PointLightSource } from '../../packages/core/src/index';

const ASKED = new URLSearchParams(location.search);
const numberOf = (name: string, fallback: number): number => {
  const value = Number(ASKED.get(name) ?? fallback);
  return Number.isFinite(value) ? value : fallback;
};
const AT = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
const EYES = {
  front: { from: [0.5, 1.35, 2.3], to: [0, 1.05, 0], fov: 34 },
  lamp: { from: [-0.9, 1.35, -2.3], to: [0, 1.05, 0], fov: 34 },
  side: { from: [2.4, 1.3, 0.4], to: [0, 1.05, 0], fov: 34 },
  floor: { from: [3.4, 1.7, 5], to: [2.4, 0, -2], fov: 50 },
} as const;

async function main(): Promise<void> {
  const {
    Camera,
    MeshBuilder,
    createEnvironment,
    createPointLightBuffer,
    createRenderer,
    selectPointLights,
    skinModel,
  } = await import('../../packages/core/src/index');
  const { DEV_RENDERER, askedQuality } = await import('./askedQuality');
  const canvas = document.getElementById('canvas') as HTMLCanvasElement;
  const { renderer, backend } = await createRenderer(
    canvas,
    { ...askedQuality(), directionalShadows: false },
    DEV_RENDERER,
  );
  const tone = [0.7, 0.7, 0.7] as const;
  const floor = renderer.createMesh(
    new MeshBuilder()
      .addQuad([-20, 0, 12], [20, 0, 12], [20, 0, -20], [-20, 0, -20], [0.5, 0.5, 0.5])
      .build(),
  );
  const somebody = new MeshBuilder();
  const part = (x: number, y: number, radius: number, half: number): void =>
    void somebody.addCapsule([x, y, 0], radius, half, [...tone], 0, 32, 12);
  part(0, 1.15, 0.16, 0.2);
  part(0, 1.68, 0.11, 0.02);
  for (const side of [-1, 1]) {
    part(side * 0.25, 1.14, 0.05, 0.27);
    part(side * 0.1, 0.45, 0.075, 0.38);
  }
  const body = renderer.createMesh(somebody.build());
  const lamp: PointLightSource = {
    x: numberOf('side', -7),
    y: numberOf('high', 1.2),
    z: -Math.sqrt(Math.max(0, numberOf('away', 11.1) ** 2 - numberOf('side', -7) ** 2)),
    r: numberOf('bright', 1.4),
    g: numberOf('bright', 1.4),
    b: numberOf('bright', 1.4),
    radius: 40,
    flicker: 0,
    shadowNear: 0.1,
    sourceRadius: numberOf('source', 0.04),
    castsShadow: ASKED.get('shadow') !== '0',
  };
  const lights = [lamp];
  const skin = ASKED.get('skin') === '1' ? { model: skinModel() } : null;
  const chosen = createPointLightBuffer();
  const env = createEnvironment({
    directionalColor: [0, 0, 0],
    ambient: [0.004, 0.004, 0.004],
    ambientGround: [0.004, 0.004, 0.004],
    nightFactor: 1,
    fogColor: [0, 0, 0],
    fogDensity: 0,
  });
  const eye = EYES[(ASKED.get('eye') ?? 'front') as keyof typeof EYES];
  const camera = new Camera();
  camera.fovYDeg = eye.fov;
  camera.near = 0.1;
  camera.far = 60;
  const [x, y, z] = eye.from;
  for (const [k, value] of [x, y, z].entries()) camera.position[k] = value;
  camera.lookAt(eye.to[0], eye.to[1], eye.to[2]);
  renderer.resize();
  camera.updateMatrices(canvas.width / canvas.height);
  renderer.prepareStaticPointShadows(lights);
  let drawn = 0;
  const tick = (): void => {
    selectPointLights(lights, x, y, z, chosen, 0, 60, 0, 1, 0);
    env.lightCount = chosen.count;
    env.lightPositions = chosen.positions;
    env.lightColors = chosen.colors;
    env.lightRadii = chosen.radii;
    env.lightSourceRadii = chosen.sourceRadii;
    env.lightWeights = chosen.weights;
    env.activeLightWorldIndices = chosen.sourceIndex;
    renderer.updatePointShadows(
      lights,
      chosen.sourceIndex,
      chosen.count,
      0,
      1,
      0,
      1 / 60,
      (sink) => sink.mesh(floor, AT),
      (sink) => sink.mesh(body, AT),
      chosen.shadowIndex,
      chosen.shadowCount,
    );
    renderer.beginFrame([0, 0, 0]);
    renderer.bindMeshPass(camera, env);
    renderer.setMaterial(null);
    renderer.drawMesh(floor, AT);
    renderer.setMaterial(skin);
    renderer.drawMesh(body, AT);
    renderer.endFrame();
    drawn += 1;
    Object.assign(globalThis, { drawnFor: drawn > 40 ? drawn : undefined });
    if (drawn < 90) requestAnimationFrame(tick);
  };
  document.getElementById('stats')!.textContent = '';
  document.title = `lampBehind ${backend}`;
  requestAnimationFrame(tick);
}
void main();
