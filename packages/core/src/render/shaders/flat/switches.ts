/**
 * The lit stage's switches by name, which both backends decide and neither needs the GLSL for.
 *
 * Apart from the shader text they switch, because a module that holds both hands every page that asks
 * for a name the text as well: WebGPU's renderer imported four shaders it has generated copies of.
 */
import type { LitFeature } from '../../renderQuality.ts';

/**
 * The lit stage's switches, by the name of the constant each is: the decision both backends make
 * about which optional code a lit program carries. See `litSwitchesGlsl`.
 */
export type LitSwitch =
  | 'GLASS_SHADOWS'
  | 'CLUSTERED_LIGHTS'
  | 'LIGHT_FIXTURES'
  | 'SURFACE_EFFECTS'
  | 'DRIFT_LIGHT'
  | 'PHYSICAL_SPECULAR'
  | 'SURFACE_OVERLAY'
  | 'REFLECTION_MAPS'
  | 'WORLD_UVS'
  | 'MOVING_SUN'
  | 'LAYERED'
  | 'LAYER_LOOKS'
  | 'SURFACE_DETAIL'
  | 'EMISSIVE_FLOW'
  | 'IRIDESCENT_OVERLAY'
  | 'BASE_DECALS'
  | 'SURFACE_RELIEF'
  | 'SURFACE_MIRROR'
  | 'WEATHER';

/**
 * The switch each lit feature a profile names turns on (`RenderQuality.litFeatures`). Only switches a material asks for:
 * the ones a scene's own resources turn on, such as a table of surface effects or a lamp's profile, read what is made
 * with them, which a switch named beforehand would read before it is there.
 */
export const LIT_FEATURE_SWITCH: Readonly<Record<LitFeature, LitSwitch>> = {
  detail: 'SURFACE_DETAIL',
  layers: 'LAYERED',
  layerLooks: 'LAYER_LOOKS',
  relief: 'SURFACE_RELIEF',
  mirror: 'SURFACE_MIRROR',
  projection: 'WORLD_UVS',
  physicalSpecular: 'PHYSICAL_SPECULAR',
  iridescentOverlay: 'IRIDESCENT_OVERLAY',
  emissiveScroll: 'EMISSIVE_FLOW',
  overlay: 'SURFACE_OVERLAY',
};

/**
 * The uniforms each part of the lit stage reads and nothing else does, by the constant that compiles the part in: what a
 * program built without it has no location for, so a strict lookup of one is not a miss. A uniform two parts read is under
 * both, and is compiled out only where both are. `switches.test.ts` finds every name here declared in the lit shader.
 */
export const LIT_PART_UNIFORMS: Readonly<Record<string, readonly string[]>> = {
  BASE_DECALS: ['uBaseDecals', 'uDecalReceiver'],
  CLUSTERED_LIGHTS: ['uClusterFrustum'],
  SURFACE_OVERLAY: ['uOverlay', 'uClusterFrustum'],
  SURFACE_DETAIL: ['uDetail'],
  EMISSIVE_FLOW: ['uEmissiveFlow'],
  IRIDESCENT_OVERLAY: ['uIridescence'],
  LAYERED: ['uLayers'],
  LAYER_LOOKS: ['uLayerLooks'],
  SURFACE_MIRROR: ['uMirror'],
  WEATHER: ['uWeather'],
  MOVING_SUN: ['uMovingLightViewProj', 'uMovingShadowDepthSpan'],
  NIGHT_EMISSIVE: ['uNightEmissive'],
  GLASS_SHADOWS: ['uPointGlassTints', 'uSunGlassTints'],
  SURFACE_RELIEF: ['uReliefMap'],
  SURFACE_EFFECTS: ['uSurfaceEffects'],
  WORLD_UVS: ['uWorldUv'],
};

/** The uniforms a lit program has no location for, given which of its parts are compiled in. Made where a program is. */
export function compiledOutUniforms(compiledIn: (part: string) => boolean): Set<string> {
  const out = new Set<string>();
  const kept = new Set<string>();
  for (const [part, names] of Object.entries(LIT_PART_UNIFORMS))
    for (const name of names) (compiledIn(part) ? kept : out).add(name);
  for (const name of kept) out.delete(name);
  return out;
}

/** Every switch off: what a renderer starts from before its profile and its content say otherwise. */
export function noLitSwitches(): Record<LitSwitch, boolean> {
  return {
    GLASS_SHADOWS: false,
    CLUSTERED_LIGHTS: false,
    LIGHT_FIXTURES: false,
    SURFACE_EFFECTS: false,
    DRIFT_LIGHT: false,
    PHYSICAL_SPECULAR: false,
    SURFACE_OVERLAY: false,
    REFLECTION_MAPS: false,
    WORLD_UVS: false,
    MOVING_SUN: false,
    LAYERED: false,
    LAYER_LOOKS: false,
    SURFACE_DETAIL: false,
    EMISSIVE_FLOW: false,
    IRIDESCENT_OVERLAY: false,
    BASE_DECALS: false,
    SURFACE_RELIEF: false,
    SURFACE_MIRROR: false,
    WEATHER: false,
  };
}

/**
 * Which half of a skin a lit pipeline draws under `skinScattering: 'screen-space'`: the whole
 * surface (every other pipeline), the frame's half without its diffuse, the diffuse's light alone
 * into the blur's target, or the colour that light is multiplied by after the blur into a target
 * of its own — those last two depth-tested for equality against what the frame's half wrote and
 * writing none, since they are the same surface drawn again. See `skinBlur.ts`.
 */
export type SkinHalf = 'whole' | 'scene' | 'diffuse' | 'albedo';

/** The constant each half of a skin turns on. See `SkinHalf`. */
export const SKIN_HALF_SWITCH = {
  scene: 'SKIN_SCREEN',
  diffuse: 'SKIN_DIFFUSE',
  albedo: 'SKIN_ALBEDO',
} as const;

/** What throws a pixel away: a clip plane, a fade, a dithered opacity, a cutout. See `lean.ts`. */
export const SURFACE_CUTS = 'SURFACE_CUTS';
/** Glass, what is seen bent through it, and an opaque surface that lets light through. */
export const SURFACE_GLASS = 'SURFACE_GLASS';
/** What costs next to nothing: relief, the highlight box and an order-independent weight. */
export const SURFACE_EXTRAS = 'SURFACE_EXTRAS';
/** The loops over the frame's lamps and area lights, with every shadow they filter. See `lean.ts`. */
export const LAMPS = 'LAMPS';

/** Switches a material turns on for the whole scene, which a surface without one is compiled without. */
export const MATERIAL_SWITCHES = [
  'SURFACE_EFFECTS',
  'SURFACE_OVERLAY',
  'WORLD_UVS',
  'LAYERED',
  'LAYER_LOOKS',
  'SURFACE_DETAIL',
  'EMISSIVE_FLOW',
  'IRIDESCENT_OVERLAY',
  'SURFACE_RELIEF',
  'SURFACE_MIRROR',
] as const satisfies readonly LitSwitch[];

/** Everything a surface may have that most have none of, each compiled in or left out by itself. */
export const SURFACE_PARTS = [
  SURFACE_CUTS,
  SURFACE_GLASS,
  SURFACE_EXTRAS,
  ...MATERIAL_SWITCHES,
] as const;
export type SurfacePart = (typeof SURFACE_PARTS)[number];

/** The bit each part is in a `LeanDraw`. */
export const PART = Object.fromEntries(
  SURFACE_PARTS.map((part, bit) => [part, 1 << bit]),
) as Readonly<Record<SurfacePart, number>>;

/** Everything a lamp can be beside a bare point: what `clusteredMode` calls a fixture. See `lean.ts`. */
export const LAMP_KINDS = 'LAMP_KINDS';

/** What lamps a frame has: none, bare points alone, or any that is more. */
export type FrameLamps = 'none' | 'bare' | 'all';

/**
 * And one that is no switch: maps on a mesh with no coordinates read the one point they are offset to, which the stage is then handed
 * rather than cut without (`absentVaryings.ts`).
 */
export const OFFSET_MAPS = 1 << SURFACE_PARTS.length;

/** What of the lit stage a draw needs, which its lean program is compiled with and nothing beside. */
export interface LeanDraw {
  /** What its surface has of `SURFACE_PARTS`, a bit of `PART` each, and `OFFSET_MAPS`: 0 for a plain one. */
  readonly parts: number;
  /** The lamps and area lights it is lit by. */
  readonly lamps: FrameLamps;
  /** Instances of it, and none with a colour or an opacity of its own. */
  readonly untinted: boolean;
  /** What it adds to the key its program is kept under. */
  readonly key: string;
}

const LAMPS_KEY: Readonly<Record<FrameLamps, string>> = { all: '', bare: '|bare', none: '|dark' };
const LAMPS_BITS: Readonly<Record<FrameLamps, number>> = { all: 0, bare: 1, none: 2 };

/** Each is made once and handed out again, since every draw of a frame asks for one. */
const LEAN_DRAWS = new Map<number, LeanDraw>();

export function leanDraw(parts: number, lamps: FrameLamps, untinted = false): LeanDraw {
  const code = ((parts << 2) | LAMPS_BITS[lamps]) * 2 + (untinted ? 1 : 0);
  let lean = LEAN_DRAWS.get(code);
  if (lean === undefined) {
    const has = SURFACE_PARTS.filter((part) => (parts & PART[part]) !== 0);
    const names = has.map((part) => part.replace('SURFACE_', '').toLowerCase());
    if ((parts & OFFSET_MAPS) !== 0) names.push('offset');
    const surface = names.join('+');
    const key = `|${surface === '' ? 'plain' : surface}${untinted ? '|untinted' : ''}${LAMPS_KEY[lamps]}`;
    LEAN_DRAWS.set(code, (lean = { parts, lamps, untinted, key }));
  }
  return lean;
}

/** The least lamps a program has to know for it to draw under all of these, and under `with_` too. */
export function lampsFor(of: ReadonlySet<FrameLamps>, with_: FrameLamps): FrameLamps {
  if (with_ === 'all' || of.has('all')) return 'all';
  return with_ === 'bare' || of.has('bare') ? 'bare' : 'none';
}

/** Whether the constant of this name is compiled in for a lean draw: for one the draw has no say in, null. */
export function leanSwitch({ parts, lamps }: LeanDraw, name: string): boolean | null {
  if (name === LAMPS) return lamps !== 'none';
  if (name === LAMP_KINDS) return lamps === 'all';
  const bit = PART[name as SurfacePart];
  return bit === undefined ? null : (parts & bit) !== 0;
}
