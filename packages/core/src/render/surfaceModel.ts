/**
 * A material's shading model: how its surface answers light, when the standard model is not what
 * it is made of — brushed metal, hair, skin, an eye — or is not all there is, under a coat or a sheen.
 *
 * **A frozen descriptor, made once by a factory, carrying a kind and that model's numbers.** The
 * standard model is `null`, exactly today's shader, and a scene that never names a model compiles
 * nothing of any of them: each is a pipeline constant of its own (`MODEL_ANISOTROPIC` and the rest
 * in `shaders/flat/models.ts`), off in every pipeline but the ones a material asks for.
 *
 * **Two vectors of numbers a material, and no more.** The lit stage's eight-light build is 254 of
 * the 256 uniform vectors an Adreno 740 offers, so a model's numbers are packed into
 * `uModelParams[2]` — the last component of the second says whether a model map is bound — and
 * every model fits. See `packModel` for each layout.
 *
 * **The eye's axis is the one number that moves.** It is the eye's forward direction in the world,
 * which a turning head or a glance changes every frame; the lit stage has no room left for another
 * varying (sixteen, WebGPU's ceiling), so the renderer turns the descriptor's mesh-local axis by
 * the draw's model matrix and the eye's joint each draw, with `eyeAxisInWorld`.
 */
import type { Vec3 } from '../math/color.ts';
import { LIGHT_HOLDS } from '@driftengine/drft';
import type { LightKind } from '@driftengine/drft';
import { lightmapRegionOf } from './lightmap.ts';
import type { LightmapRegion } from './lightmap.ts';
import type { SurfaceCode } from './surfaceCode.ts';

/** Strands of brushed metal, satin or hair-like fibre: a highlight stretched across them. */
export interface AnisotropicModel {
  readonly kind: 'anisotropic';
  /** 0 to 1: how far the highlight is stretched along the tangent. */
  readonly strength: number;
  /** Radians, turning the stretch's direction from the tangent toward the bitangent. */
  readonly rotation: number;
  /**
   * How far the highlight is lifted where it is bright: the distribution `D` becomes
   * `D + min(3, D^1.5) · lift`, which is how a brushed finish that reads as polished along its
   * streak is authored. Where a model map is bound its alpha scales it texel by texel, so a map
   * storing a tenth of a region's lift takes `lift: 10`. 0, the default, is none.
   */
  readonly lift: number;
}

/**
 * Hair: three lobes along the strand, which is the mesh's tangent, running from root to tip
 * (`hairLobes.ts`). A model map's red is the strand's specular, twice it scaling the reflected lobe
 * (0.5 is the lobe as drawn), its green turns each strand's tilt by up to half of it either way and
 * its blue is occlusion; `directionOffset` names a layer of it holding each strand's direction.
 */
export interface HairModel {
  readonly kind: 'hair';
  /**
   * Radians the cuticle's scales tilt the strand's surface: positive moves the white highlight
   * toward the root and the coloured one toward the tip. A card whose tangent runs tip to root
   * takes it negative.
   */
  readonly shift: number;
  /** 0 to 1: the light scattered through many strands, tinted by their colour. */
  readonly scatter: number;
  /** How strongly light from behind glows through: the transmitted lobe. */
  readonly backlit: number;
  /**
   * Where the model map holds each strand's direction: this many layers past the layer the texel's
   * other channels are read at, so a model map of one layer with its directions in the next takes
   * 1. The direction is in the surface's tangent frame, red along the tangent, green along the
   * bitangent and blue out of the surface along its normal, each −1 to 1 packed as a normal map
   * packs them, and the strand runs along it rather than along the tangent: a card's strands can
   * lean out of its plane. 0, the default, is none.
   */
  readonly directionOffset: number;
}

/** Skin: light scattered beneath the surface, reddening its terminator and its thin parts. */
export interface SkinModel {
  readonly kind: 'skin';
  /** The colour light keeps travelling beneath the surface — the mean free path, as a colour. */
  readonly scatterColor: Vec3;
  /**
   * Metres: how far light travels beneath it, on average, before it leaves — from where it entered
   * to where it leaves, for a channel whose share of `scatterColor` is 1. Burley's profile, which
   * the lit stage and the screen-space blur both scatter by, does that at a distance `d` two fifths
   * of it, and carries a tail of light out to about three and a half times it.
   */
  readonly radius: number;
  /** 0 to 1: how much a light behind a thin part shows through it. */
  readonly transmission: number;
  /** Which of up to eight profiles the screen-space scattering blurs this skin by. */
  readonly profile: number;
}

/** An eye: an iris seen through a cornea, which refracts it, under a mirror-smooth highlight. */
export interface EyeModel {
  readonly kind: 'eye';
  /** The iris's radius, in texture coordinates from the centre of the eye's map. */
  readonly irisRadius: number;
  /** Metres from the cornea down to the iris. */
  readonly irisDepth: number;
  /** The cornea's index of refraction. */
  readonly ior: number;
  /** How smooth the cornea's highlight is. */
  readonly corneaRoughness: number;
  /** The eye's forward direction, in the mesh's own space at its bind pose. */
  readonly axis: Vec3;
  /** The joint the eye turns with, or -1 for an eye placed by its model matrix alone. */
  readonly joint: number;
}

/**
 * A surface whose static light was baked: the standard model, plus a lightmap page's light read at
 * the mesh's second coordinates (`MeshData.lightmapUvs`). The material's `modelMap` is the page,
 * from `createLightmap`; see `lightmap.ts` for what it adds and what it gives up.
 */
export interface LightmapModel {
  readonly kind: 'lightmap';
  /** Where this material's surfaces are on the page: `uv2 * scale + bias`. See `LightmapRegion`. */
  readonly region: LightmapRegion;
  /**
   * What light the page holds, which is then left out of what the frame adds to this surface: `'sky'` its ambient, `'sun'` the
   * sun, `'lamps'` every lamp marked `inLightmap`. Nothing where empty, so the page is added to all of it.
   */
  readonly holds: readonly LightKind[];
  /**
   * A clear coat over it, as `FinishModel.coat` is: how much of it, to the hundredth, 0 for none; how rough it is; and whether it faces as the mesh does or as the surface's normal
   * map says. One number each and no map, since the page is where a finish's map would be.
   */
  readonly coat: number;
  readonly coatRoughness: number;
  readonly coatNormal: 'mesh' | 'surface';
  /**
   * How much of the page's second light is there, 1 for as it was baked and 0 for none. The one thing of a model that changes in place: give every material of a
   * room the same object, set its `strength`, and all of them follow with the next frame.
   */
  readonly second: { strength: number } | null;
}

/**
 * A finish: the standard surface under a clear coat, with a sheen on it, or both. Lacquer over car paint
 * or wood, varnish, glazed ceramic; velvet, satin, the dust on a suede. After glTF's
 * `KHR_materials_clearcoat` and `KHR_materials_sheen`.
 */
export interface FinishModel {
  readonly kind: 'finish';
  /** 0 to 1: how much of the surface the coat covers. 0 is none. */
  readonly coat: number;
  /** 0 to 1: how rough the coat is, whatever is beneath it. Lacquer is near 0. */
  readonly coatRoughness: number;
  /**
   * Which way the coat faces. `'mesh'`: as the mesh does, so lacquer lies smooth over a weave or a flake
   * the material's normal map draws beneath it. `'surface'`: as that normal map says, a coat that follows
   * what it covers. `'map'`: as the model map's blue and alpha say, the coat's own.
   */
  readonly coatNormal: CoatNormal;
  /** The colour of the light fibres return at the surface's edges, linear. Black is no sheen. */
  readonly sheen: Vec3;
  /** 0 to 1: how far the sheen reaches in from the edge. Satin is low, velvet and dust are high. */
  readonly sheenRoughness: number;
  /**
   * What the material's `modelMap` holds. `'coat'`: red scales the coat and green its roughness, and blue
   * and alpha are its normal's two components under `coatNormal: 'map'`, half being flat. `'sheen'`: the
   * sheen's colour, as an image is painted, and alpha scaling its roughness. `'both'`: the coat's layer,
   * then the sheen's. `'coat-amount'` and `'coat-roughness'` read one channel of a coat's layer and leave
   * the other, for an image that means something else by it.
   */
  readonly map: FinishMap;
}

/** Which way a finish's coat faces: see `FinishModel.coatNormal`. */
export type CoatNormal = 'mesh' | 'surface' | 'map';

/** What a finish reads from its material's `modelMap`. */
export type FinishMap = 'coat' | 'coat-amount' | 'coat-roughness' | 'sheen' | 'both';

/**
 * A surface that code of the caller's makes: see `surfaceCode.ts`. The standard model lights what it answers.
 *
 * **Its numbers move**: `values` is the caller's own array, read each time a material with this model is set, so
 * a setting can change every frame and compile nothing.
 */
export interface CustomModel {
  readonly kind: 'custom';
  readonly code: SurfaceCode;
  /** Six numbers that mean what the code says, then its time in seconds: the renderer's (`setAnimationTime`) until one is written there, and again once that is NaN. */
  readonly values: Float32Array;
}

/** Every model a material can name, by its `kind`: see `SurfaceMaterial.model`. */
export type SurfaceModel =
  AnisotropicModel | HairModel | SkinModel | EyeModel | LightmapModel | FinishModel | CustomModel;
/** A model's name, which also picks its pipeline switch: `SURFACE_MODEL_SWITCH`. */
export type SurfaceModelKind = SurfaceModel['kind'];

/**
 * A page of baked light under a surface's own finish: its coat, which is all of a finish that goes over a page. The same page where there is no coat, and one model for the same two,
 * so that a material set every frame makes none.
 */
export function coatedPage(
  page: LightmapModel,
  finish: SurfaceModel | null | undefined,
): LightmapModel {
  if (finish?.kind !== 'finish' || finish.coat <= 0) return page;
  let known = coatedPages.get(page);
  if (known === undefined) coatedPages.set(page, (known = new WeakMap()));
  let made = known.get(finish);
  if (made === undefined) {
    const { coat, coatRoughness, coatNormal } = finish;
    made = lightmapModel({
      region: page.region,
      holds: page.holds,
      coat,
      coatRoughness,
      coatNormal: coatNormal === 'surface' ? 'surface' : 'mesh',
      ...(page.second === null ? {} : { second: page.second }),
    });
    known.set(finish, made);
  }
  return made;
}
const coatedPages = new WeakMap<LightmapModel, WeakMap<FinishModel, LightmapModel>>();

/** Whether a page is under a coat, which is another program. */
export const hasCoat = ({ coat }: LightmapModel): boolean => coat >= 0.005;

/** Every kind, in the order the lit stage declares their switches. */
export const SURFACE_MODEL_KINDS: readonly SurfaceModelKind[] = [
  'anisotropic',
  'hair',
  'skin',
  'eye',
  'lightmap',
  'finish',
  'custom',
];

/** The lit stage's switch for each kind. */
export const SURFACE_MODEL_SWITCH: Readonly<Record<SurfaceModelKind, string>> = {
  anisotropic: 'MODEL_ANISOTROPIC',
  hair: 'MODEL_HAIR',
  skin: 'MODEL_SKIN',
  eye: 'MODEL_EYE',
  lightmap: 'MODEL_LIGHTMAP',
  finish: 'MODEL_FINISH',
  custom: 'MODEL_CUSTOM',
};

/** Floats a material's model takes: `uModelParams[2]`. */
export const MODEL_PARAM_FLOATS = 8;

function check(model: string, name: string, value: number, low: number, high: number): number {
  if (!Number.isFinite(value) || value < low || value > high) {
    throw new Error(`${model}: ${name} must be from ${low} to ${high}, not ${String(value)}`);
  }
  return value;
}

function unit(model: string, name: string, v: Vec3): Vec3 {
  const length = Math.hypot(v[0], v[1], v[2]);
  if (!(length > 1e-6))
    throw new Error(`${model}: ${name} must be a direction, not [${v.join(', ')}]`);
  return [v[0] / length, v[1] / length, v[2] / length];
}

/** Brushed metal and the like, after glTF's `KHR_materials_anisotropy`: a strength and a turn. */
export function anisotropicModel(
  options: { strength?: number; rotation?: number; lift?: number } = {},
): AnisotropicModel {
  return Object.freeze({
    kind: 'anisotropic',
    lift: check('anisotropicModel', 'lift', options.lift ?? 0, 0, 100),
    strength: check('anisotropicModel', 'strength', options.strength ?? 1, 0, 1),
    rotation: check(
      'anisotropicModel',
      'rotation',
      options.rotation ?? 0,
      -2 * Math.PI,
      2 * Math.PI,
    ),
  });
}

/** Hair, along the mesh's tangent from root to tip. A tilt of 3°, within the 2.5° to 5° measured. */
export function hairModel(
  options: { shift?: number; scatter?: number; backlit?: number; directionOffset?: number } = {},
): HairModel {
  const directionOffset = check(
    'hairModel',
    'directionOffset',
    options.directionOffset ?? 0,
    0,
    255,
  );
  if (!Number.isInteger(directionOffset)) {
    throw new Error(
      `hairModel: directionOffset must be a whole number of layers, not ${directionOffset}`,
    );
  }
  return Object.freeze({
    kind: 'hair',
    shift: check('hairModel', 'shift', options.shift ?? (3 * Math.PI) / 180, -0.5, 0.5),
    scatter: check('hairModel', 'scatter', options.scatter ?? 0.7, 0, 1),
    backlit: check('hairModel', 'backlit', options.backlit ?? 1, 0, 4),
    directionOffset,
  });
}

/**
 * How far Burley's normalised diffusion carries light on average, in units of its own distance
 * `d`: its radial density `(e^(−r/d) + e^(−r/3d)) / 4d` has the mean `(d² + 9d²) / 4d = 2.5 d`. So a
 * skin whose light travels `radius` scatters by a profile at `d = radius / 2.5`.
 *
 * **Until 4.8.7 `radius` was `d` itself**, so light travelled two and a half times as far as the
 * model said, and the screen-space blur — whose taps reach nine `d` — spread a face at arm's length
 * over sixty pixels: a nose, lips and brows washed into one blur where a centimetre covers a few.
 * The lit stage's pre-integrated fit, transmission and penumbra take the same `d`, so the two paths
 * still agree with each other.
 */
export const SKIN_MEAN_EXIT = 2.5;

/** Burley's distance `d` for one channel of a skin, in metres: see `SKIN_MEAN_EXIT`. */
export function skinProfileDistance(model: SkinModel, channel: 0 | 1 | 2): number {
  return ((model.scatterColor[channel] as number) * model.radius) / SKIN_MEAN_EXIT;
}

/** Skin. The defaults are a fair skin's: red light leaving a little over a centimetre away. */
export function skinModel(
  options: { scatterColor?: Vec3; radius?: number; transmission?: number; profile?: number } = {},
): SkinModel {
  const color = options.scatterColor ?? [0.85, 0.35, 0.22];
  for (let c = 0; c < 3; c++) check('skinModel', 'scatterColor', color[c] as number, 0, 1);
  const profile = check('skinModel', 'profile', options.profile ?? 0, 0, 7);
  if (!Number.isInteger(profile))
    throw new Error(`skinModel: profile must be a whole number, not ${profile}`);
  return Object.freeze({
    kind: 'skin',
    scatterColor: Object.freeze([color[0], color[1], color[2]]) as unknown as Vec3,
    radius: check('skinModel', 'radius', options.radius ?? 0.012, 0, 0.1),
    transmission: check('skinModel', 'transmission', options.transmission ?? 0.5, 0, 1),
    profile,
  });
}

/** An eye. The defaults are a human eye's, its axis along the mesh's +Z. */
export function eyeModel(
  options: {
    irisRadius?: number;
    irisDepth?: number;
    ior?: number;
    corneaRoughness?: number;
    axis?: Vec3;
    joint?: number;
  } = {},
): EyeModel {
  const joint = options.joint ?? -1;
  if (!Number.isInteger(joint) || joint < -1) {
    throw new Error(`eyeModel: joint must be a joint index or -1, not ${String(joint)}`);
  }
  return Object.freeze({
    kind: 'eye',
    irisRadius: check('eyeModel', 'irisRadius', options.irisRadius ?? 0.15, 0.001, 0.5),
    irisDepth: check('eyeModel', 'irisDepth', options.irisDepth ?? 0.003, 0, 0.02),
    ior: check('eyeModel', 'ior', options.ior ?? 1.336, 1, 2),
    corneaRoughness: check('eyeModel', 'corneaRoughness', options.corneaRoughness ?? 0.02, 0, 1),
    axis: Object.freeze(unit('eyeModel', 'axis', options.axis ?? [0, 0, 1])) as unknown as Vec3,
    joint,
  });
}

/**
 * A baked surface, reading its region of a lightmap page: the whole page where none is named. An
 * instanced batch's regions compose with this one, each instance's applied first: see
 * `MeshInstances.lightmapRegions`.
 *
 * `holds` says what light is in the page, so that one environment serves the baked walls and whoever walks between them.
 */
export function lightmapModel(
  options: {
    region?: LightmapRegion;
    holds?: readonly LightKind[];
    coat?: number;
    coatRoughness?: number;
    coatNormal?: 'mesh' | 'surface';
    second?: { strength: number };
  } = {},
): LightmapModel {
  const region = lightmapRegionOf(options.region);
  return Object.freeze({
    kind: 'lightmap',
    region: Object.freeze([region[0], region[1], region[2], region[3]]) as LightmapRegion,
    holds: Object.freeze([...(options.holds ?? [])]),
    coat: check('lightmapModel', 'coat', options.coat ?? 0, 0, 1),
    coatRoughness: check('lightmapModel', 'coatRoughness', options.coatRoughness ?? 0.03, 0, 1),
    coatNormal: options.coatNormal ?? 'mesh',
    second: options.second ?? null,
  });
}

/**
 * A finish over the standard surface: a coat, a sheen, or both, and neither unless asked for. A coat alone
 * is `finishModel({ coat: 1 })`, and a sheen alone `finishModel({ sheen: [0.4, 0.1, 0.1] })`.
 */
export function finishModel(
  options: {
    coat?: number;
    coatRoughness?: number;
    coatNormal?: CoatNormal;
    sheen?: Vec3;
    sheenRoughness?: number;
    map?: FinishMap;
  } = {},
): FinishModel {
  const sheen = options.sheen ?? [0, 0, 0];
  for (let c = 0; c < 3; c++) check('finishModel', 'sheen', sheen[c] as number, 0, 1);
  const map = options.map ?? 'coat';
  if (!(map in FINISH_MAP)) {
    const known = Object.keys(FINISH_MAP).join(', ');
    throw new Error(`finishModel: map must be one of ${known}, not ${String(map)}`);
  }
  const coatNormal = options.coatNormal ?? 'mesh';
  if (!['mesh', 'surface', 'map'].includes(coatNormal)) {
    throw new Error(
      `finishModel: coatNormal must be 'mesh', 'surface' or 'map', not ${String(coatNormal)}`,
    );
  }
  return Object.freeze({
    kind: 'finish',
    coatNormal,
    coat: check('finishModel', 'coat', options.coat ?? 0, 0, 1),
    coatRoughness: check('finishModel', 'coatRoughness', options.coatRoughness ?? 0.03, 0, 1),
    sheen: Object.freeze([sheen[0], sheen[1], sheen[2]]) as unknown as Vec3,
    sheenRoughness: check('finishModel', 'sheenRoughness', options.sheenRoughness ?? 0.5, 0, 1),
    map,
  });
}

/** Numbers a surface of the caller's own can be given, beside its time. */
export const CUSTOM_VALUES = 6;

/** A surface made by code. `values` may be shorter than it can be: what is not said is 0. */
export function customModel(code: SurfaceCode, values: readonly number[] = []): CustomModel {
  if (values.length > CUSTOM_VALUES)
    throw new Error(`customModel: ${CUSTOM_VALUES} values at most, not ${values.length}`);
  const held = new Float32Array(CUSTOM_VALUES + 1);
  values.forEach((value, i) => (held[i] = value));
  held[CUSTOM_VALUES] = Number.NaN;
  return Object.freeze({ kind: 'custom', code, values: held });
}

/** A custom surface's time: its own, or the renderer's where it has none. */
function timeOf({ values }: CustomModel, seconds: number): number {
  const own = values[CUSTOM_VALUES] ?? 0;
  return Number.isNaN(own) ? seconds : own;
}

/**
 * What the shader is told a finish's map holds, in the lane that says one is bound: bits, 1 the coat's
 * amount, 8 its roughness, 2 a sheen's layer, and 4 added where the coat's holds its normal.
 */
const FINISH_MAP: Readonly<Record<FinishMap, number>> = {
  coat: 9,
  'coat-amount': 1,
  'coat-roughness': 8,
  sheen: 2,
  both: 11,
};

/**
 * A model's numbers into `out` — eight floats, `uModelParams[0]` then `[1]` — and whether a model
 * map is bound into the last. An eye's axis goes in with the descriptor's own until the draw turns
 * it: see `eyeAxisInWorld`. `physical` is `SurfaceMaterial.physicalSpecular`, in the lane the
 * models that read it leave free; skin, hair and the eye shade their own highlights and never do.
 *
 * - standard (null): − · −, −, physical, −
 * - anisotropic: strength, cos and sin of the rotation, lift · −, −, physical, map
 * - hair: shift, scatter, backlit, direction offset · −, −, −, map
 * - skin: the scatter colour, radius / `SKIN_MEAN_EXIT` · transmission, profile, −, map
 * - eye: iris radius, iris depth, ior, cornea roughness · the axis, map
 * - lightmap: the region's scale and bias · what light the page holds, its coat in hundredths with its
 *   roughness behind the point (below nothing where it faces as the surface does), physical, map
 * - custom: six values · its time, one more than it is and negative where the highlight is the look's, its pictures
 * - finish: the sheen's colour and roughness · coat (below nothing where it faces as the surface does),
 *   coat roughness, physical, what the map holds
 */
export function packModel(
  model: SurfaceModel | null,
  /** Whether a model map is bound; for code of the caller's, which of its pictures are, a bit each. */
  bound: boolean | number,
  out: Float32Array,
  physical = false,
  /** The renderer's own time in seconds, for code of the caller's that has none. */
  seconds = 0,
): void {
  out.fill(0);
  const highlight = physical ? 1 : 0;
  if (model === null) {
    out[6] = highlight;
    return;
  }
  const mapped = bound !== false && bound !== 0;
  out[7] = mapped ? 1 : 0;
  switch (model.kind) {
    case 'anisotropic':
      out[0] = model.strength;
      out[1] = Math.cos(model.rotation);
      out[2] = Math.sin(model.rotation);
      /* The lift, which the map's alpha scales texel by texel; 0, and a missing field, is none. */
      out[3] = model.lift ?? 0;
      out[6] = highlight;
      return;
    case 'custom':
      for (let i = 0; i < CUSTOM_VALUES; i += 1) out[i] = model.values[i] ?? 0;
      out[7] = Number(bound);
      /* One lane for two things: how long it has been, and whose highlight it has. */
      out[6] = (Math.max(0, timeOf(model, seconds)) + 1) * (physical ? 1 : -1);
      return;
    case 'hair':
      out[0] = model.shift;
      out[1] = model.scatter;
      out[2] = model.backlit;
      /* A layer offset the shader adds to the texel's own; 0 is none, and so is a missing field. */
      out[3] = model.directionOffset ?? 0;
      return;
    case 'skin':
      out[0] = model.scatterColor[0];
      out[1] = model.scatterColor[1];
      out[2] = model.scatterColor[2];
      /* Burley's distance for a channel of share 1, which the shader scales by each share. */
      out[3] = model.radius / SKIN_MEAN_EXIT;
      out[4] = model.transmission;
      out[5] = model.profile;
      return;
    case 'eye':
      out[0] = model.irisRadius;
      out[1] = model.irisDepth;
      out[2] = model.ior;
      out[3] = model.corneaRoughness;
      out[4] = model.axis[0];
      out[5] = model.axis[1];
      out[6] = model.axis[2];
      return;
    case 'lightmap':
      out[0] = model.region[0];
      out[1] = model.region[1];
      out[2] = model.region[2];
      out[3] = model.region[3];
      for (const kind of model.holds ?? []) out[4] = (out[4] as number) | LIGHT_HOLDS[kind];
      if (hasCoat(model))
        out[5] =
          (Math.round(model.coat * 100) + Math.min(model.coatRoughness, 0.998)) *
          (model.coatNormal === 'surface' ? -1 : 1);
      if (mapped && model.second !== null) out[7] = 1 + Math.max(0, model.second.strength);
      out[6] = highlight;
      return;
    case 'finish':
      out[0] = model.sheen[0];
      out[1] = model.sheen[1];
      out[2] = model.sheen[2];
      out[3] = model.sheenRoughness;
      /* The one bit left to say it in. A coat of nothing faces no way at all. */
      out[4] = model.coatNormal === 'surface' ? -model.coat : model.coat;
      out[5] = model.coatRoughness;
      out[6] = highlight;
      if (mapped) out[7] = FINISH_MAP[model.map] + (model.coatNormal === 'map' ? 4 : 0);
      return;
  }
}

/**
 * An eye's axis in the world for one draw, into `out[at…at+2]`: the descriptor's mesh-local axis
 * turned by its joint's palette entry, where it names one and a palette is set, and then by the
 * draw's model matrix — the turn its vertices take, without the translation. Normalised, because
 * a palette carries a joint's scale.
 */
export function eyeAxisInWorld(
  model: EyeModel,
  placement: ArrayLike<number>,
  palette: ArrayLike<number> | null,
  out: Float32Array,
  at: number,
): void {
  let [x, y, z] = model.axis;
  const j = model.joint * 16;
  if (palette !== null && model.joint >= 0 && j + 16 <= palette.length) {
    const px =
      (palette[j] as number) * x + (palette[j + 4] as number) * y + (palette[j + 8] as number) * z;
    const py =
      (palette[j + 1] as number) * x +
      (palette[j + 5] as number) * y +
      (palette[j + 9] as number) * z;
    const pz =
      (palette[j + 2] as number) * x +
      (palette[j + 6] as number) * y +
      (palette[j + 10] as number) * z;
    x = px;
    y = py;
    z = pz;
  }
  const m = placement;
  const wx = (m[0] as number) * x + (m[4] as number) * y + (m[8] as number) * z;
  const wy = (m[1] as number) * x + (m[5] as number) * y + (m[9] as number) * z;
  const wz = (m[2] as number) * x + (m[6] as number) * y + (m[10] as number) * z;
  const length = Math.hypot(wx, wy, wz) || 1;
  out[at] = wx / length;
  out[at + 1] = wy / length;
  out[at + 2] = wz / length;
}
