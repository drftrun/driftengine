/**
 * The test of `setQuality`: a renderer changed while it draws must draw what a renderer made with that quality draws.
 *
 *     /liveQuality.html?from=bloom%3D0.4&to=ao%3D0.6          made with `from`, changed to `to` at frame 20, held at 60
 *     /liveQuality.html?from=bloom%3D0.4&to=ao%3D0.6&live=0   the control: made with both at once, never changed
 *
 * `from` and `to` are each what `askedQuality` reads off an address, written into one parameter, and any field by its own
 * name as `q.<field>=<value>`. The two captures are held at
 * the same frame with no clock, so they differ only where the live change differs from a fresh start. `globalThis.__kept`
 * holds what `setQuality` said it kept, for a check that must know whether a field it asked for moved at all.
 *
 * Nothing under `src/` may import this.
 */
import {
  Camera,
  MeshBuilder,
  computeLightMatrix,
  createEnvironment,
  createPointLightBuffer,
  createRenderer,
  selectPointLights,
  skinModel,
} from '../../packages/core/src/index';
import type {
  GlassOptions,
  PointLightSource,
  RenderQualityOptions,
  RendererApi,
  SceneCasterMaterial,
  ShadowCasters,
  Vec3,
  WaterBody,
} from '../../packages/core/src/index';
import { mat4 } from 'gl-matrix';
import { DEV_RENDERER, askedQuality } from './askedQuality';

const ASKED = new URLSearchParams(location.search);
/** What `askedQuality` reads, and any field by its own name as `q.<field>=<value>`: a number, true, false, or a word. */
function qualityOf(search: string): RenderQualityOptions {
  const fields: Record<string, unknown> = {};
  for (const [name, value] of new URLSearchParams(search)) {
    if (!name.startsWith('q.')) continue;
    fields[name.slice(2)] =
      value === 'true'
        ? true
        : value === 'false'
          ? false
          : Number.isFinite(Number(value))
            ? Number(value)
            : value;
  }
  return { ...askedQuality(search), ...(fields as RenderQualityOptions) };
}
const FROM = qualityOf(`?${ASKED.get('from') ?? ''}`);
const TO = qualityOf(`?${ASKED.get('to') ?? ''}`);
const LIVE = ASKED.get('live') !== '0';
const GLOSSY = ASKED.get('glossy') === '1';
const SWITCH_AT = 20;
/** Held where `hold` says, 60 by default: a hold just past the switch shows what a change does on its way. */
const HOLD_AT = Number(ASKED.get('hold') ?? 60);
const CLEAR: Vec3 = [0.03, 0.035, 0.05];
const STONE: Vec3 = [0.45, 0.42, 0.38];
const IDENTITY = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);

const LAMPS: PointLightSource[] = [
  [-3, 2.2, -2, 1.8, 1.1, 0.6, 7],
  [3, 2.6, -1.5, 0.7, 1.0, 1.6, 8],
  [0, 3.2, 2.5, 1.2, 1.2, 1.1, 9],
  [-2.5, 1.2, 2.8, 1.6, 0.5, 0.4, 5],
].map(([x, y, z, r, g, b, radius]) => ({
  x: x ?? 0,
  y: y ?? 0,
  z: z ?? 0,
  r: r ?? 1,
  g: g ?? 1,
  b: b ?? 1,
  radius: radius ?? 6,
  flicker: 0,
  shadowNear: 0.1,
  sourceRadius: 0.05,
}));

/**
 * `field=1`: candles round the walls, summed into a DriftLight field with two lights exact at a time, for what
 * `pointLightFalloff` changes in a field already summed.
 */
const FIELD = ASKED.get('field') === '1';
const CANDLES: PointLightSource[] = Array.from({ length: 16 }, (_, i) => ({
  x: -5.6 + (i % 8) * 1.6,
  y: 0.9 + Math.floor(i / 8) * 1.4,
  z: i % 2 === 0 ? -5.6 : -5.2,
  r: 1.4,
  g: 0.8,
  b: 0.35,
  radius: 2.5,
  flicker: 0,
  shadowNear: 0.1,
  sourceRadius: 0.02,
}));
/* `candles=1`: the same candles as exact lights, more than an unclustered frame shades, for what `clusteredLights` changes. */
const CANDLES_EXACT = ASKED.get('candles') === '1';
/* `lamps=N`: the room lit by its first N lamps alone (`SurfaceMaterial.lampLimit`), for what a material's limit leaves out. */
const LAMP_LIMIT = Number(ASKED.get('lamps') ?? 0);
/* `lampview=1`: how many lamps light each pixel, in place of the picture (`showLampCounts`). */
const LAMP_VIEW = ASKED.get('lampview') === '1';
const LIGHTS = FIELD || CANDLES_EXACT ? [...LAMPS, ...CANDLES] : LAMPS;

/** A small picture of one colour, for a material's numbers: occlusion, roughness, metalness. */
function solid(r: number, g: number, b: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 4;
  canvas.height = 4;
  const context = canvas.getContext('2d');
  if (context !== null) {
    context.fillStyle = `rgb(${r * 255}, ${g * 255}, ${b * 255})`;
    context.fillRect(0, 0, 4, 4);
  }
  return canvas;
}

async function main(): Promise<void> {
  const canvas = document.getElementById('canvas') as HTMLCanvasElement;
  const stats = document.getElementById('stats') as HTMLElement;
  const kept: string[] = [];
  (globalThis as unknown as { __kept: string[] }).__kept = kept;
  const warn = console.warn.bind(console);
  console.warn = (...said: unknown[]): void => {
    if (typeof said[0] === 'string' && said[0].includes('setQuality')) kept.push(said[0]);
    warn(...said);
  };
  const created = await createRenderer(canvas, LIVE ? FROM : { ...FROM, ...TO }, DEV_RENDERER);
  created.renderer.showLampCounts(LAMP_VIEW);
  await created.renderer.ready();
  const renderer: RendererApi = created.renderer;
  /* For an instrument to read what the renderer holds after the switch. */
  (globalThis as unknown as { __renderer: RendererApi }).__renderer = renderer;

  const world = new MeshBuilder()
    .addBox([0, -0.1, 0], [6, 0.1, 6], STONE, 0, 0.4)
    .addBox([0, 2.5, -6.1], [6, 2.5, 0.1], STONE)
    .addBox([-6.1, 2.5, 0], [0.1, 2.5, 6], STONE)
    .addBox([-1.5, 0.7, -1], [0.6, 0.7, 0.6], [0.5, 0.3, 0.2])
    .addBox([1.6, 1.0, 0.4], [0.35, 1.0, 0.35], [0.3, 0.4, 0.55], 0, 0.8)
    .addBox([0.2, 0.3, 1.8], [0.3, 0.3, 0.3], [1.0, 0.85, 0.5], 6)
    /* Dimly emissive, so `nightEmissive` has something short of white to add to on its side away from the sun. */
    .addBox([-0.7, 0.25, 2.7], [0.25, 0.25, 0.25], [0.9, 0.6, 0.3], 0.3)
    .build();
  const mesh = renderer.createMesh(world);
  /* `mirror=1`: a polished slab showing a mirror the page draws, for what `surfaceMirrors` changes. */
  const slab = renderer.createMesh(
    new MeshBuilder()
      .addBox([1.4, 0.05, 2.4], [1.6, 0.05, 1.0], [0.05, 0.05, 0.06])
      .build({ planarUvs: true }),
  );
  const reflection =
    ASKED.get('mirror') === '1' ? renderer.createMirror({ resolution: 0.5 }) : null;
  const polished =
    reflection === null
      ? null
      : {
          orm: renderer.createSurfaceTexture(solid(1, 0.12, 0), { colorSpace: 'linear' as const }),
          mirror: { of: reflection },
        };
  /* `capture=1`: the room taken from the camera into a capture, shown on the slab, for what a format change does to one. */
  const shot = ASKED.get('capture') === '1' ? renderer.createSceneCapture(160, 100) : null;
  /* Its own camera, since a capture sets the one it is given to its own shape. */
  const taking = new Camera();
  taking.fovYDeg = 55;
  taking.position[0] = -1;
  taking.position[1] = 2.2;
  taking.position[2] = 5;
  taking.lookAt(0, 0.8, 0);
  const slabTop = { point: [1.4, 0.1, 2.4], normal: [0, 1, 0] } as const;
  /* `pool=1`: the floor under a sheet of water the boxes are mirrored in, for what reflections and water change. */
  const pool = ASKED.get('pool') === '1' ? renderer.createWater() : null;
  const poolBody: WaterBody = {
    level: 0.12,
    deepColor: [0.03, 0.07, 0.1],
    shallowColor: [0.08, 0.16, 0.18],
    density: 0.5,
  };
  /*
   * `env=1`: an environment picture in the probe, a dark sky with one bright window in it, for what the prefilter and the
   * probe's size change in something already filled. Needs a probe: `q.reflectionProbeSize=128` in both.
   */
  let picture: { width: number; height: number; data: Float32Array } | null = null;
  if (ASKED.get('env') === '1') {
    const width = 64;
    const height = 32;
    const data = new Float32Array(width * height * 3);
    for (let j = 0; j < height; j++) {
      for (let i = 0; i < width; i++) {
        const at = (j * width + i) * 3;
        const window = Math.abs(i - 20) < 4 && Math.abs(j - 10) < 3 ? 24 : 0;
        data[at] = 0.05 + window;
        data[at + 1] = 0.07 + (j < height / 2 ? 0.1 : 0) + window;
        data[at + 2] = 0.1 + window * 0.8;
      }
    }
    picture = { width, height, data };
    renderer.setEnvironmentImage(picture);
  }
  /* What a probe changed live no longer holds, given again, as a game does. See `probeEpoch`. */
  let probeEpoch = renderer.probeEpoch;
  await renderer.ready();

  const env = createEnvironment();
  env.ambient = [0.06, 0.065, 0.08];
  env.ambientGround = [0.03, 0.03, 0.03];
  env.directionalDir = [-0.4, 0.75, -0.5];
  env.directionalColor = [1.6, 1.5, 1.3];
  /* Zero by default, which is a sun with no shadow at all, and a size change that could never show. */
  env.shadowStrength = 0.85;
  env.nightFactor = 1;
  /* What `nightEmissive` reads: zero, and a switch of it could never show. */
  env.nightEmissive = 1;
  /* How many lights the frame is handed: two beside a field, all the candles where clustering may take them. */
  const handed = (): number => (FIELD ? 2 : CANDLES_EXACT ? 64 : renderer.shadedLights);
  let chosen = createPointLightBuffer(handed());
  const field = FIELD ? renderer.createLightField(LIGHTS, { fadeSec: 0 }) : null;
  field?.bake(field.layout.count);
  /* Whatever the quality says, as a game does: lamp shadows switched on later find their lamps prepared. */
  renderer.prepareStaticPointShadows(LIGHTS, []);
  /* `skin=1`: a block shaded as skin, lit by a lamp, for what `skinScattering` changes. */
  const skinBlock =
    ASKED.get('skin') === '1'
      ? renderer.createMesh(
          new MeshBuilder().addBox([-2.4, 0.9, 1.6], [0.5, 0.9, 0.5], [0.85, 0.62, 0.52]).build(),
        )
      : null;
  const skin = {
    model: skinModel({ scatterColor: [0.9, 0.3, 0.2], radius: 0.05, transmission: 0.3 }),
  };
  /* `glass=1`: a red pane over the floor, casting for the sun and the lamps, for what `glassShadows` changes. */
  const glass: GlassOptions = { transmission: 0.9, frost: 0, tint: [1, 0.15, 0.1] };
  const pane =
    ASKED.get('glass') === '1'
      ? renderer.createMesh(
          new MeshBuilder().addBox([0.6, 1.7, 0.9], [0.9, 0.02, 0.9], [1, 1, 1]).build(),
        )
      : null;
  const paneCaster: SceneCasterMaterial = { glass, doubleSided: true };
  const still: ShadowCasters = (sink) => {
    sink.mesh(mesh, IDENTITY);
    if (pane !== null) sink.mesh(pane, IDENTITY, paneCaster);
  };
  const nothing: ShadowCasters = () => {};

  const lightMatrix = mat4.create();
  /* `haze=1`: the air of the room carries light, for what the medium's steps and its resolution change. */
  if (ASKED.get('haze') === '1') renderer.setGlobalMedium(0.08, 0.85, 0.3, 20);
  const camera = new Camera();
  camera.fovYDeg = 55;
  camera.position[0] = 2.5;
  camera.position[1] = 2.4;
  camera.position[2] = 6.5;
  camera.lookAt(-0.3, 0.8, 0);

  let frame = 0;
  const draw = (): void => {
    if (LIVE && frame === SWITCH_AT) void renderer.setQuality(TO);
    /* As many lights as the renderer shades now, as a game follows a change of `maxLights`. */
    if (chosen.radii.length !== Math.max(1, handed())) chosen = createPointLightBuffer(handed());
    if (renderer.probeEpoch !== probeEpoch) {
      probeEpoch = renderer.probeEpoch;
      if (picture !== null) renderer.setEnvironmentImage(picture);
    }
    renderer.resize();
    camera.updateMatrices(canvas.height > 0 ? canvas.width / canvas.height : 1);
    selectPointLights(
      LIGHTS,
      camera.position[0],
      camera.position[1],
      camera.position[2],
      chosen,
      0,
    );
    field?.follow(
      chosen.complete,
      camera.position[0],
      camera.position[1],
      camera.position[2],
      1 / 60,
    );
    env.lightCount = chosen.count;
    env.lightPositions = chosen.positions;
    env.lightColors = chosen.colors;
    env.lightRadii = chosen.radii;
    env.lightSourceRadii = chosen.sourceRadii;
    env.lightWeights = chosen.weights;
    env.lightDirections = chosen.directions;
    env.lightConeCos = chosen.coneCos;
    env.lightIesProfiles = chosen.iesProfiles;
    env.lightFalloffExponents = chosen.falloffExponents;
    env.activeLightWorldIndices = chosen.sourceIndex;
    if (renderer.quality.pointShadows) {
      renderer.updatePointShadows(
        LIGHTS,
        chosen.sourceIndex,
        chosen.count,
        camera.position[0],
        camera.position[1],
        camera.position[2],
        1 / 60,
        still,
        nothing,
        chosen.shadowIndex,
        chosen.shadowCount,
        [],
      );
    }
    if (renderer.quality.directionalShadows) {
      env.shadowDepthSpan = computeLightMatrix(
        env.directionalDir,
        0,
        1,
        0,
        12,
        renderer.shadowMapSize,
        lightMatrix,
      );
      renderer.beginShadowPass(lightMatrix, 'static');
      renderer.drawShadowCasters(still);
      renderer.endShadowPass();
    }
    renderer.beginFrame(CLEAR);
    if (shot !== null) {
      renderer.captureScene(shot, taking, CLEAR, (view) => {
        renderer.bindMeshPass(view, env);
        renderer.drawMesh(mesh, IDENTITY);
      });
    }
    const mirrored =
      pool === null ? null : renderer.beginPlanarReflection(camera, poolBody.level, CLEAR);
    if (mirrored !== null) {
      renderer.bindMeshPass(mirrored, env);
      renderer.drawMesh(mesh, IDENTITY);
      renderer.endPlanarReflection();
    }
    if (reflection !== null) {
      renderer.drawMirror(reflection, camera, slabTop, CLEAR, (view) => {
        renderer.bindMeshPass(view, env);
        renderer.drawMesh(mesh, IDENTITY);
      });
    }
    renderer.bindMeshPass(camera, env);
    if (polished !== null) {
      renderer.setMaterial(polished);
      renderer.drawMesh(slab, IDENTITY);
      renderer.setMaterial(null);
    }
    if (shot !== null) {
      renderer.setMaterial({ albedo: shot });
      renderer.drawMesh(slab, IDENTITY);
      renderer.setMaterial(null);
    }
    /* `glossy=1`: every surface carries an image of what is around it, so the frame's reflections have something to swap. */
    if (GLOSSY) renderer.setSurfaceReflectivity(0.7);
    if (LAMP_LIMIT > 0) renderer.setMaterial({ lampLimit: LAMP_LIMIT });
    renderer.drawMesh(mesh, IDENTITY);
    if (LAMP_LIMIT > 0) renderer.setMaterial(null);
    if (skinBlock !== null) {
      renderer.setMaterial(skin);
      renderer.drawMesh(skinBlock, IDENTITY);
      renderer.setMaterial(null);
    }
    /* At time 0, so a held frame is the same whichever run drew it. */
    if (pool !== null) renderer.drawWater(pool, camera, 0, poolBody, env, 0, 0);
    if (pane !== null)
      renderer.drawTranslucentMesh(pane, IDENTITY, 1, { depthWrite: false, glass });
    renderer.endFrame();
    frame += 1;
    stats.textContent = `${created.backend} · ${LIVE ? `live at ${SWITCH_AT}` : 'made with both'} · frame ${frame}${kept.length > 0 ? ` · kept ${kept.length}` : ''}`;
    if (frame >= HOLD_AT) {
      (globalThis as unknown as { __drawn?: boolean }).__drawn = true;
      return;
    }
    requestAnimationFrame(draw);
  };
  requestAnimationFrame(draw);
}

main().catch((error: unknown) => {
  const box = document.getElementById('error');
  if (box !== null)
    box.textContent = error instanceof Error ? (error.stack ?? error.message) : String(error);
});
