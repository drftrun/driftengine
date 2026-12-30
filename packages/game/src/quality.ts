/** How much work a frame of a game is, from what is in it, what it runs on and what its maker asked for. */
import type { Fineness } from './people/real/hair.ts';
import type { MirrorCare } from './view/mirrors.ts';
import { DEFAULT_RENDER_QUALITY, describeDevice } from '@driftengine/core';
import type { RenderQualityOptions } from '@driftengine/core';
import { defaultsOf } from './project/fields.ts';
import { SETTINGS } from './project/worldTable.ts';
import { surfaceOf } from './project/surfaceTable.ts';
import type { ComponentData, FieldValue, ProjectData } from './project/types.ts';

/** How much of a machine the picture may use. `extra` is `high` with the finest of every table, for a desk with room. */
export type Grade = 'low' | 'medium' | 'high' | 'extra';

/** What a player chose: a grade, or `auto`, the highest this machine holds (`LevelGovernor`). */
export type Detail = Grade | 'auto';

/** The grades from the lightest, as a governor counts them. */
export const GRADES: readonly Grade[] = ['low', 'medium', 'high', 'extra'];

/** The choices in the order a button steps through them. */
const DETAILS: readonly Detail[] = ['auto', 'low', 'medium', 'high', 'extra'];

/** The choice after this one, round again after the last. */
export function nextDetail(detail: Detail): Detail {
  return DETAILS[(DETAILS.indexOf(detail) + 1) % DETAILS.length] as Detail;
}

/** A choice read back from where it was kept, or `auto` where nothing was or it is not one. */
export function detailFrom(kept: unknown): Detail {
  return typeof kept === 'string' && (DETAILS as readonly string[]).includes(kept)
    ? (kept as Detail)
    : 'auto';
}

/** At least `high`: what a desk is given, which `extra` adds to. */
const finest = (grade: Grade): boolean => grade === 'high' || grade === 'extra';

/** A phone or a tablet gets the middle of it, with a pen or without, and a computer the top. A maker's choice goes over both. */
export function gradeFor(project: ProjectData): Grade {
  const asked = project.game.settings['quality'];
  if (asked === 'low' || asked === 'medium' || asked === 'high' || asked === 'extra') return asked;
  return describeDevice().kind === 'computer' ? 'high' : 'medium';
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
  /** Whether a shape anywhere, or the material it wears, reflects as a mirror. */
  readonly mirrors: boolean;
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
  /* Off: one laid while editing is compiled in then, a moment's wait, where named here it would cost every pixel of every
     scene edited without one. */
  mirrors: false,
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
    mirrors: false,
  };
  const look = (components: Components): number => {
    if (components?.['water'] !== undefined) contents.water = true;
    const camera = components?.['camera'];
    if (above(camera?.['motionBlur'])) contents.blur = true;
    if (camera?.['focus'] !== undefined && camera['focus'] !== 'all') contents.focus = true;
    const light = components?.['light'];
    if (light?.['shadow'] === true) contents.lampShadows = true;
    const shape = components?.['shape'];
    if (
      shape !== undefined &&
      above(surfaceOf(project, shape as Readonly<ComponentData>)['mirror'])
    )
      contents.mirrors = true;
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
  if (said.includes('shape.mirror')) contents.mirrors = true;
  return contents;
}

const one = <T>(table: Readonly<Record<string, T>>, said: FieldValue): T | undefined =>
  typeof said === 'string' && Object.hasOwn(table, said) ? table[said] : undefined;

const SUN_MAP = { off: 0, low: 1024, medium: 1536, high: 2048, finest: 4096 } as const;
const LAMP_MAP = { off: 0, low: 256, medium: 512, high: 1024 } as const;
const EDGE = { quick: 4, soft: 8, softest: 16 } as const;
const CORNERS = { off: 0, light: 0.25, medium: 0.45, strong: 0.8 } as const;
const PROBE = { off: 0, low: 64, medium: 128, high: 256 } as const;
const PROBE_SAMPLES = { low: 16, medium: 32, high: 128 } as const;
const DENSITY = { '0.75x': 0.75, '1x': 1, '1.5x': 1.5, '2x': 2, '3x': 3 } as const;
const PIXELS = { '1M': 1e6, '2M': 2e6, '4M': 4e6, '8M': 8e6, all: Infinity } as const;
const GLASS = { off: 'off', half: 'half', full: 'full' } as const;
const EDGES = { off: 0, quick: 1, whole: 2 } as const;
const WAVES = { low: 64, medium: 128, high: 256 } as const;
const MARCH = { off: 0, low: 12, medium: 24, high: 48 } as const;
/** How wide the picture is that what stands behind walls is looked up in. */
const HIDDEN = { off: 0, low: 128, medium: 256, high: 512 } as const;
/**
 * How many samples a beam takes along a ray. Measured on `demo/dev/volume.html`: sixteen is within two levels of 255 of
 * thirty-two, twelve within four, and at half size, which every level below a desk's draws, within two; sixty-four moved
 * four pixels of a million by one. Ten is where a beam starts to show its samples, and six bands.
 */
const BEAMS = { low: 12, medium: 16, high: 32 } as const;
/** How many steps a surface is looked into by. `reliefShadowFor` says what casts a shadow in it at each. */
const LOOKED = { off: 0, low: 8, medium: 12, high: 24 } as const;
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
 * choice only takes work away: the lighter of what was said and what the device would get. `everywhere` hands all of them
 * over. Until 4.21.0 only `off` was heard there, so a maker who asked for coarse shadows for a phone's sake got fine ones.
 */
export function qualityFor(
  grade: Grade,
  contents: Contents,
  settings: Readonly<ComponentData> = {},
): Partial<RenderQualityOptions> {
  const extra = grade === 'extra';
  const high = finest(grade);
  const low = grade === 'low';
  const own = defaultsOf(SETTINGS);
  const get = (name: string): FieldValue => settings[name] ?? own[name] ?? null;
  const all = high || get('everywhere') === true;
  /* How far something goes, where a table says so: the maker's, or the lighter of that and this device's own. */
  const level = (table: Readonly<Record<string, number>>, name: string, own: number): number => {
    const said = one(table, get(name));
    if (said === undefined) return own;
    return all ? said : Math.min(said, own);
  };
  /* A choice that is one thing or another and costs: the maker's, or `auto` where this device is spared it. */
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
  const sun = level(SUN_MAP, 'sunShadows', extra ? 4096 : high ? 2048 : low ? 1024 : 1536);
  const lamp = level(LAMP_MAP, 'lampShadows', low ? 0 : extra ? 1024 : 512);
  const mirror = get('waterMirror');
  /* A maker who wants all of it everywhere gets the mirror they named. Otherwise a phone has half of one, or none. */
  const named = all && mirror !== 'auto';
  const mirrors = contents.water && mirror !== 'off' && (named || !low);
  const halved = mirror === 'half' || !(high || named);
  const traced = ask('bounced') === 'on';
  /* Light that bounces is read from the photographs of the surroundings, so there have to be some. */
  const bounced = traced || ask('bounced') === 'baked';
  const probe = Math.max(
    level(PROBE, 'surroundings', contents.panorama ? (extra ? 256 : high ? 128 : 64) : 0),
    bounced ? 64 : 0,
  );
  const pixels = level(PIXELS, 'pixels', high ? Number.NaN : low ? 1_000_000 : 1_500_000);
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
    maxDevicePixelRatio: level(DENSITY, 'density', high ? 2 : low ? 1 : 1.5),
    /*
     * The renderer says "as many as there are" with a zero, and has a limit of its own where nothing is said, which is named
     * rather than left out: a grade changed while playing moves only what it names, and High kept Medium's cap that way.
     */
    maxDrawingBufferPixels: Number.isNaN(pixels)
      ? DEFAULT_RENDER_QUALITY.maxDrawingBufferPixels
      : Number.isFinite(pixels)
        ? pixels
        : 0,

    directionalShadows: sun > 0,
    directionalShadowMapSize: sun > 0 ? sun : DEFAULT_RENDER_QUALITY.directionalShadowMapSize,
    directionalShadowDepthLayers: get('shadowLayers') === '1' ? 1 : 2,
    directionalShadowMaxDistance: number('sunShadowLength'),
    directionalShadowMaxSlope: number('lowSun'),
    pointShadows: contents.lampShadows && lamp > 0,
    pointShadowFaceSize: lamp > 0 ? lamp : DEFAULT_RENDER_QUALITY.pointShadowFaceSize,
    pointShadowRebakeDistance: number('lampDrift'),
    pointShadowFacesPerFrame: number('lampShadowPace'),
    liveShadowFacesPerFrame: number('moverShadowPace'),
    /* Whoever walks between two lamps has a shadow of either. */
    movingLampShadows: extra ? 2 : 1,
    /* Dark hair over a lit face, a railing before a window: even at the edge, where a pixel has samples to weigh. */
    evenEdges: high,
    /* Nine of the sun's texels for each shadowed pixel at High, and at Extra all sixteen that are within reach. */
    shadowFilterTaps: level(EDGE, 'shadowEdge', extra ? 16 : low ? 4 : 8) as 4 | 8 | 16,
    glassShadows: one(GLASS, ask('glassShadows')) ?? 'full',
    ambientOcclusion: effects ? level(CORNERS, 'occlusion', high ? 0.45 : 0) : 0,
    ambientOcclusionRadius: number('occlusionReach'),
    ambientOcclusionHalfResolution: get('occlusionHalf') === true,

    screenSpaceReflections: reflects,
    reflectionProbeSize: probe,
    environmentReflections: ask('surroundings') !== 'off' || bounced,
    environmentPrefilter: probe > 0 && get('surroundingsBlur') === true,
    environmentPrefilterSamples: level(PROBE_SAMPLES, 'surroundings', 32),
    indirectLight: traced,

    water: contents.water,
    waterResolution: level(WAVES, 'waterDetail', extra ? 256 : 128),
    waterEdges: (['off', 'cheap', 'full'] as const)[
      level(EDGES, 'waterEdge', high ? 2 : low ? 0 : 1)
    ],
    waterReflections: mirrors,
    planarReflections: mirrors,
    waterReflectionScale: halved ? 0.5 : 1,
    /* The mirrors the game makes of flat things: none where there is no time for one. See `mirrorsFor`. */
    surfaceMirrors: mirrorsFor(grade, settings).most > 0,
    waterReflectionFilterTaps: halved ? 5 : 9,
    underwaterAtmosphere: get('underwater') === true,
    orderIndependent: all && get('glassInGlass') === true,
    globalMediumSteps:
      effects && contents.haze ? level(MARCH, 'hazeDetail', extra ? 48 : high ? 24 : 12) : 0,
    globalMediumHalfResolution: ask('hazeDetail') !== 'high' && !extra,
    lightVolumeSamples: level(BEAMS, 'beamDetail', high ? 32 : low ? 12 : 16),
    /* A beam is soft, so below a desk's its march is drawn at half size and added back by depth. */
    lightVolumeHalfResolution: !high,
    reliefSteps: level(LOOKED, 'reliefDetail', high ? 24 : low ? 8 : 12),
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
    /* A scene is drawn under the loading screen before anybody sees it, and that compiles what it draws with and nothing else. */
    prepareMeshes: false,
    movingSun: true,
    /* A mirror in the project is compiled in from the start, not at the first frame that draws one. */
    litFeatures: contents.mirrors ? ['mirror'] : [],
    capabilityClamp: get('spare') !== false,
  };
}

/** Whether light is to bounce at all on this device, traced or not. */
export function bounces(grade: Grade, settings: Readonly<ComponentData> = {}): boolean {
  const said = settings['bounced'];
  return (finest(grade) || settings['everywhere'] === true) && (said === 'on' || said === 'baked');
}

/** How finely a real person is made: every strand and eyelid at a desk, a third of it on a phone, and least where there is little to spare. */
export function finenessFor(grade: Grade): Fineness {
  return finest(grade) ? 0 : grade === 'medium' ? 1 : 2;
}

/** How closely clouds are walked through. `CloudOptions` has both of these and says what they are. */
export interface CloudCare {
  readonly resolution: number;
  readonly fineness: number;
}

/**
 * How clouds are drawn on this device, or null where they are only painted on the sky.
 *
 * Every line of sight walks through them a step at a time, which is the dearest thing in the picture of a game with a sky:
 * without them five of the eleven games the studio starts people with took half the time or less on the graphics card, at
 * the size of a phone's screen (2026-12-19), when a phone drew them as finely as a desk. A quarter of the size and a quarter
 * of the steps is about a quarter of their cost, and leaves their far edges a little softer. What it gives up is seen by
 * somebody who flies through one. Painted ones cost nothing that can be measured and are wisps overhead: near the horizon
 * there are none.
 */
export function cloudsFor(grade: Grade, settings: Readonly<ComponentData> = {}): CloudCare | null {
  if (finest(grade) || settings['everywhere'] === true) return { resolution: 0.5, fineness: 1 };
  return grade === 'medium' ? { resolution: 0.25, fineness: 0.25 } : null;
}

/** How many of the drops and flakes there are on this device. A card draws them all in next to no time, and a phone's has other things to do. */
export function dropsFor(grade: Grade): number {
  return grade === 'extra' ? 1.4 : finest(grade) ? 1 : grade === 'medium' ? 0.6 : 0.3;
}

/**
 * How many flat things show the game itself at once on this device, and how finely. Each is the scene drawn again, which a
 * phone has time for once and a weak one not at all.
 */
export function mirrorsFor(grade: Grade, settings: Readonly<ComponentData> = {}): MirrorCare {
  if (grade === 'extra') return { most: 4, resolution: 0.75 };
  if (finest(grade) || settings['everywhere'] === true) return { most: 3, resolution: 0.5 };
  return { most: grade === 'medium' ? 1 : 0, resolution: 0.35 };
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
