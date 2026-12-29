/**
 * Glass under lamps that cast: the longest lit shader there is, for a card that has few registers.
 *
 * Coloured panes stand between two lamps and a white wall, one frosted and one clear, before a ball and a post, so that every pane has something behind it, a highlight of its own and a coloured patch
 * it throws. No other page has glass and casting lamps in one picture, and on an Intel card what a shader keeps in memory there can show as scattered bright pixels.
 *
 *     /glassLamps.html?backend=webgl2    the other backend
 *     /glassLamps.html?leans=0           whole shaders only
 *
 * What to look at: no stray bright or black pixels on the panes or behind them, now and after ten seconds, when the short shaders have come. Nothing under `src/` may import this.
 */
import {
  Camera,
  MeshBuilder,
  createEnvironment,
  createPointLightBuffer,
  createRenderer,
  selectPointLights,
} from '../../packages/core/src/index';
import type { PointLightSource, ShadowCasters } from '../../packages/core/src/index';
import { DEV_RENDERER, askedQuality } from './askedQuality';

const ASKED = new URLSearchParams(location.search);
const AT = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
const PANES = [
  { x: -1.5, glass: { transmission: 0.9, frost: 0, tint: [0.95, 0.25, 0.2] } },
  { x: -0.5, glass: { transmission: 0.85, frost: 0.5, tint: [0.3, 0.9, 0.4] } },
  { x: 0.5, glass: { transmission: 0.85, frost: 0.2, tint: [0.25, 0.45, 0.98] } },
  { x: 1.5, glass: { transmission: 0.9, frost: 0, tint: [0.98, 0.9, 0.4] } },
] as const;

async function main(): Promise<void> {
  const canvas = document.getElementById('canvas') as HTMLCanvasElement;
  const quality = {
    ...askedQuality(),
    directionalShadows: false,
    leanShaders: ASKED.get('leans') !== '0',
  };
  const { renderer, backend } = await createRenderer(canvas, quality, DEV_RENDERER);
  const mesh = (build: (into: MeshBuilder) => void) => {
    const made = new MeshBuilder();
    build(made);
    return renderer.createMesh(made.build());
  };
  const room = mesh((m) => {
    m.addBox([0, -0.1, 0], [6, 0.1, 5], [0.8, 0.8, 0.8]);
    m.addBox([0, 2, -2.6], [6, 2.1, 0.1], [0.85, 0.85, 0.85]);
  });
  const things = mesh((m) => {
    m.addSphere([-0.7, 0.5, -1], 0.5, [0.8, 0.75, 0.7]);
    m.addBox([1.1, 0.8, -1.1], [0.15, 0.8, 0.15], [0.5, 0.55, 0.6]);
  });
  const panes = PANES.map(({ x, glass }) => ({
    pane: mesh((m) => m.addBox([x, 1.1, 0.2], [0.42, 0.9, 0.02], [1, 1, 1])),
    glass: { ...glass, tint: [...glass.tint] as [number, number, number] },
  }));
  const lights: PointLightSource[] = [-1.2, 1.4].map((x) => ({
    x,
    y: 2.3,
    z: 2.4,
    r: 1.1,
    g: 0.95,
    b: 0.8,
    radius: 11,
    flicker: 0,
    shadowNear: 0.1,
    sourceRadius: 0.05,
    castsShadow: true,
  }));
  const stands: ShadowCasters = (sink) => {
    sink.mesh(room, AT);
    sink.mesh(things, AT);
    for (const { pane, glass } of panes) sink.mesh(pane, AT, { glass });
  };
  const env = createEnvironment({
    directionalColor: [0, 0, 0],
    ambient: [0.05, 0.05, 0.06],
    ambientGround: [0.03, 0.03, 0.03],
    fogDensity: 0,
    nightFactor: 1,
  });
  const lamps = createPointLightBuffer();
  renderer.prepareStaticPointShadows(lights);
  const camera = new Camera();
  camera.fovYDeg = 46;
  const frame = (now: number): void => {
    requestAnimationFrame(frame);
    renderer.resize();
    const turn = 0.35 * Math.sin(now / 4000);
    const [x, y, z] = [6 * Math.sin(turn), 1.7, 6 * Math.cos(turn)];
    camera.position[0] = x;
    camera.position[1] = y;
    camera.position[2] = z;
    camera.lookAt(0, 1, 0);
    camera.updateMatrices(canvas.width / canvas.height);
    selectPointLights(lights, x, y, z, lamps, 0, 60, 0, 1, 0);
    Object.assign(env, {
      lightCount: lamps.count,
      lightPositions: lamps.positions,
      lightColors: lamps.colors,
      lightRadii: lamps.radii,
      lightSourceRadii: lamps.sourceRadii,
      lightWeights: lamps.weights,
      lightDirections: lamps.directions,
      lightConeCos: lamps.coneCos,
      lightIesProfiles: lamps.iesProfiles,
      activeLightWorldIndices: lamps.sourceIndex,
    });
    renderer.updatePointShadows(
      lights,
      lamps.sourceIndex,
      lamps.count,
      0,
      1,
      0,
      1 / 60,
      stands,
      () => {},
      lamps.shadowIndex,
      lamps.shadowCount,
    );
    renderer.beginFrame([0.02, 0.02, 0.03]);
    renderer.bindMeshPass(camera, env);
    renderer.drawMesh(room, AT);
    renderer.drawMesh(things, AT);
    for (const { pane, glass } of panes) renderer.drawTranslucentMesh(pane, AT, 1, { glass });
    renderer.endFrame();
  };
  requestAnimationFrame(frame);
  document.title = `glass under lamps, ${backend}`;
}

void main();
