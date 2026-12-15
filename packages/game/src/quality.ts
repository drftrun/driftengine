/** How much work a frame of a game is, from what is in it, what it runs on and what its maker asked for. */
import type { RenderQualityOptions } from '@driftengine/core';
import { defaultsOf } from './project/fields.ts';
import { SETTINGS } from './project/worldTable.ts';
import type { ComponentData, FieldValue, ProjectData } from './project/types.ts';

/** How much of a machine the picture may use. */
export type Grade = 'low' | 'medium' | 'high';

/** A phone or a tablet gets the middle of it, and anything with a mouse the top. A maker's choice goes over both. */
export function gradeFor(project: ProjectData): Grade {
  const asked = project.game.settings['quality'];
  if (asked === 'low' || asked === 'medium' || asked === 'high') return asked;
  // platform: feature probe — a host with no pointer to ask about is a desk
  const coarse = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
  return coarse ? 'medium' : 'high';
}

/** What the scenes of a project have in them that a renderer has to be built for. */
export interface Contents {
  readonly water: boolean;
  /** The most lamps any of its scenes has. */
  readonly lamps: number;
  readonly lampShadows: boolean;
  /** Whether a camera anywhere blurs as it moves, and whether one has a lens to focus. */
  readonly blur: boolean;
  readonly focus: boolean;
  /** Whether light shows in the haze of a scene, and whether the sky of one is a picture. */
  readonly haze: boolean;
  readonly panorama: boolean;
}

/** What an editor builds for: anything may be added to a scene the next moment. */
export const EVERYTHING: Contents = Object.freeze({
  water: true,
  lamps: 64,
  lampShadows: true,
  blur: true,
  focus: true,
  haze: true,
  panorama: false,
});

type Components = Readonly<Record<string, Readonly<Record<string, unknown>>>> | undefined;
const above = (value: unknown): boolean => typeof value === 'number' && value > 0;

/** What the scenes of a project have in them, and what its rules and scripts may give them while it is played. */
export function contentsOf(project: ProjectData): Contents {
  const contents = {
    water: false,
    lamps: 0,
    lampShadows: false,
    blur: false,
    focus: false,
    haze: false,
    panorama: false,
  };
  const look = (components: Components): number => {
    if (components?.['water'] !== undefined) contents.water = true;
    const camera = components?.['camera'];
    if (above(camera?.['motionBlur'])) contents.blur = true;
    if (camera?.['focus'] !== undefined && camera['focus'] !== 'all') contents.focus = true;
    const light = components?.['light'];
    if (light?.['shadow'] === true) contents.lampShadows = true;
    return light === undefined ? 0 : 1;
  };
  let prefabs = 0;
  for (const prefab of Object.values(project.prefabs))
    for (const one of Object.values(prefab.entities)) prefabs += look(one.components);
  for (const scene of Object.values(project.scenes)) {
    if (above(scene.world['thickness'])) contents.haze = true;
    if (scene.world['sky'] === 'picture') contents.panorama = true;
    let lamps = prefabs * 4;
    for (const one of Object.values(scene.entities)) lamps += look(one.components);
    contents.lamps = Math.max(contents.lamps, lamps);
  }
  /* A value a rule, a script or a timeline sets while it plays is a value the renderer has to be ready for. */
  const said = JSON.stringify([project.scenes, project.prefabs, project.scripts]);
  if (said.includes('camera.motionBlur')) contents.blur = true;
  if (said.includes('camera.focus')) contents.focus = true;
  if (said.includes('world.thickness')) contents.haze = true;
  return contents;
}

const one = <T>(table: Readonly<Record<string, T>>, said: FieldValue): T | undefined =>
  typeof said === 'string' && Object.hasOwn(table, said) ? table[said] : undefined;

const SUN_MAP = { off: 0, low: 1024, medium: 1536, high: 2048, finest: 4096 } as const;
const LAMP_MAP = { off: 0, low: 256, medium: 512, high: 1024 } as const;
const EDGE = { quick: 4, soft: 8, softest: 12 } as const;
const CORNERS = { off: 0, light: 0.25, medium: 0.45, strong: 0.8 } as const;
const PROBE = { off: 0, low: 64, medium: 128, high: 256 } as const;
const PROBE_SAMPLES = { low: 16, medium: 32, high: 128 } as const;
const GLASS = { off: 'off', half: 'half', full: 'full' } as const;
const WAVES = { low: 64, medium: 128, high: 256 } as const;
const MARCH = { off: 0, low: 12, medium: 24, high: 48 } as const;
/** How wide the picture is that what stands behind walls is looked up in. */
const HIDDEN = { off: 0, low: 128, medium: 256, high: 512 } as const;
const BEAMS = { low: 16, medium: 32, high: 64 } as const;
const REFLECT = {
  off: false,
  on: true,
  fine: { reachM: 20, steps: 32, maxRoughness: 0.75 },
} as const;

/** How wide a lens may blur, as a share of the height of the picture: a portrait's. */
const LENS = 0.025;

/**
 * What the renderer is asked for: what a scene has in it, how much of the machine it may use, and what its maker chose.
 *
 * **A device that was given less keeps it.** A choice made at a desk with a large card would stop a phone, so there a
 * choice only takes work away, unless `everywhere` says to hand all of them over.
 */
export function qualityFor(
  grade: Grade,
  contents: Contents,
  settings: Readonly<ComponentData> = {},
): Partial<RenderQualityOptions> {
  const high = grade === 'high';
  const low = grade === 'low';
  const own = defaultsOf(SETTINGS);
  const get = (name: string): FieldValue => settings[name] ?? own[name] ?? null;
  const all = high || get('everywhere') === true;
  /* A choice that costs: the maker's, or `auto` where this device is spared it. */
  const ask = (name: string): FieldValue => {
    const said = get(name);
    return all || said === 'off' || said === 'none' ? said : 'auto';
  };

  const effects = get('effects') !== false;
  const reflects = effects ? (one(REFLECT, ask('screenReflections')) ?? false) : false;
  const edges = ask('antialiasing');
  const rebuilt = effects && edges === 'rebuilt';
  /* The reflections are read from a picture of one sample, so edges are smoothed over frames instead. */
  const temporal =
    effects && (edges === 'temporal' || rebuilt || (reflects !== false && edges !== 'none'));
  const samples = edges === 'samples' || (edges === 'auto' && high) ? 4 : 1;
  const sun = one(SUN_MAP, ask('sunShadows')) ?? (high ? 2048 : low ? 1024 : 1536);
  const lamp = one(LAMP_MAP, ask('lampShadows')) ?? (low ? 0 : 512);
  const mirror = ask('waterMirror');
  const mirrors = contents.water && (mirror === 'auto' ? !low : mirror !== 'off');
  const traced = ask('bounced') === 'on';
  /* Light that bounces is read from the photographs of the surroundings, so there have to be some. */
  const bounced = traced || ask('bounced') === 'baked';
  const probe = Math.max(
    one(PROBE, ask('surroundings')) ?? (contents.panorama ? (high ? 128 : 64) : 0),
    bounced ? 64 : 0,
  );
  const pixels = ask('pixels');
  const number = (name: string): number => Number(get(name));
  const cluster = ask('manyLamps');

  return {
    outputTransform: get('tone') as RenderQualityOptions['outputTransform'],
    screenEffects: effects,
    hdrScene: effects,
    highDynamicRange: effects && get('wideRange') === true,
    bloom: effects ? 1 : 0,
    bloomThreshold: 1.1,
    cameraMotionBlur: effects && contents.blur ? 1 : 0,
    depthOfField: effects && contents.focus ? LENS : 0,

    sceneSamples: temporal || !effects ? 1 : samples,
    temporalAa: temporal,
    reconstruction: rebuilt ? number('rebuiltFrom') : 0,
    maxDevicePixelRatio:
      ask('density') === 'auto'
        ? high
          ? 2
          : low
            ? 1
            : 1.5
        : Number.parseFloat(String(ask('density'))),
    ...(pixels === 'auto'
      ? {}
      : {
          maxDrawingBufferPixels:
            pixels === 'all' ? 0 : Number.parseFloat(String(pixels)) * 1_000_000,
        }),

    directionalShadows: sun > 0,
    ...(sun > 0 ? { directionalShadowMapSize: sun } : {}),
    directionalShadowDepthLayers: get('shadowLayers') === '1' ? 1 : 2,
    directionalShadowMaxDistance: number('sunShadowLength'),
    directionalShadowMaxSlope: number('lowSun'),
    pointShadows: contents.lampShadows && lamp > 0,
    ...(lamp > 0 ? { pointShadowFaceSize: lamp } : {}),
    pointShadowRebakeDistance: number('lampDrift'),
    pointShadowFacesPerFrame: number('lampShadowPace'),
    liveShadowFacesPerFrame: number('moverShadowPace'),
    shadowFilterTaps: one(EDGE, ask('shadowEdge')) ?? 12,
    glassShadows: one(GLASS, ask('glassShadows')) ?? 'full',
    ambientOcclusion: effects ? (one(CORNERS, ask('occlusion')) ?? (high ? 0.45 : 0)) : 0,
    ambientOcclusionRadius: number('occlusionReach'),

    screenSpaceReflections: reflects,
    reflectionProbeSize: probe,
    environmentReflections: ask('surroundings') !== 'off' || bounced,
    environmentPrefilter: probe > 0 && get('surroundingsBlur') === true,
    environmentPrefilterSamples: one(PROBE_SAMPLES, ask('surroundings')) ?? 32,
    indirectLight: traced,

    water: contents.water,
    waterResolution: one(WAVES, ask('waterDetail')) ?? 128,
    waterReflections: mirrors,
    planarReflections: mirrors,
    waterReflectionScale: mirror === 'half' ? 0.5 : 1,
    waterReflectionFilterTaps: mirror === 'half' ? 5 : 9,
    underwaterAtmosphere: get('underwater') === true,
    orderIndependent: all && get('glassInGlass') === true,
    globalMediumSteps:
      effects && contents.haze ? (one(MARCH, ask('hazeDetail')) ?? (high ? 24 : 12)) : 0,
    globalMediumHalfResolution: ask('hazeDetail') !== 'high',
    lightVolumeSamples: one(BEAMS, ask('beamDetail')) ?? 32,
    plumeNoiseOctaves: Number(get('smokeDetail')),
    skinScattering: all && get('skin') === 'deep' ? 'screen-space' : 'pre-integrated',

    clusteredLights: cluster === 'auto' ? contents.lamps > 12 : cluster === 'on',
    pointLightFalloff: get('lampFade') === 'physical' ? 'inverseSquare' : 'smooth',
    maxLights: number('lampsAtOnce'),
    maxAreaLights: number('panelsAtOnce'),
    occlusionCulling: one(HIDDEN, get('hidden')) ?? 0,
    cullDraws: get('outside') === true,
    drawsPerFrame: number('drawsAtOnce'),
    materialChangesPerFrame: number('looksAtOnce'),
    pipelineCompile: get('firstUse') === 'skip' ? 'skip' : 'wait',
    leanShaders: get('trimmed') !== false,
    capabilityClamp: get('spare') !== false,
  };
}

/** Whether light is to bounce at all on this device, traced or not. */
export function bounces(grade: Grade, settings: Readonly<ComponentData> = {}): boolean {
  const said = settings['bounced'];
  return (
    (grade === 'high' || settings['everywhere'] === true) && (said === 'on' || said === 'baked')
  );
}

/** The same on the renderer there turned out to be: what one cannot do is not asked of it, which it would answer on the console. */
export function onBackend(
  asked: Partial<RenderQualityOptions>,
  backend: 'webgpu' | 'webgl2',
): Partial<RenderQualityOptions> {
  return backend === 'webgpu'
    ? asked
    : { ...asked, indirectLight: false, reconstruction: 0, highDynamicRange: false };
}

/** Options of the renderer that are no setting of a game, and why. Read by the test that holds the settings to it. */
export const LEFT_OUT: Readonly<Partial<Record<keyof RenderQualityOptions, string>>> = {
  outputExposure:
    'Set every frame from how bright the sky is and from Brightness, which is a scene’s.',
  nightEmissive:
    'A thing that glows at night says so itself: Only at night, on a light, and Lit windows.',
  transparentCanvas:
    'A game has a sky or a colour behind it everywhere. For a model on somebody’s page.',
  gpuTiming: 'A measurement for whoever works on the engine, and it has stopped a driver before.',
  discardResolvedAttachments:
    'A switch for finding a fault in a driver. It changes nothing that is seen.',
  deferFramePass: 'A switch for finding a fault in a driver. It changes nothing that is seen.',
  frameGraph: 'A switch for finding a fault in the engine. It changes nothing that is seen.',
  identifierGraph: 'A switch for finding a fault in the engine. It changes nothing that is seen.',
};
