import { kindOfKey, surfaceCodeWgsl, switchesOf } from '../../surfaceCode.ts';
import type { ModelKey } from '../../surfaceCode.ts';

import {
  leanDraw,
  leanSwitch,
  OFFSET_MAPS,
  SKIN_HALF_SWITCH,
  type LeanDraw,
  type SkinHalf,
} from '../../shaders/flat/switches.ts';
import { DEPTH_COMPARE, DEPTH_FORMAT, depthOffsetForLayer } from '../../depthConvention.ts';
import { FLAT_BINDINGS, FLAT_FRAG, FLAT_VERT } from '../../shaders/generated/flat.wgsl.ts';
import {
  absentVaryings,
  unreadOfInstance,
  withoutVaryingsWgsl,
} from '../../shaders/flat/absentVaryings.ts';
import { hasRoomForFours } from '../../shaders/flat/registers.ts';
import { absentLocations, sharedAttributes, withoutAbsent } from './absentAttributes.ts';
import { vertexBufferLayouts } from './buffers.ts';
import type { LitSwitch, PipelineCache } from './pipelineCache.ts';
import type { ClothViews } from './clothTextures.ts';
import { shaderModule } from './shaderModules.ts';
import { SCENE_ALPHA_COVERS, SCENE_OPAQUE_OWN_SHADE } from '../../sceneCoverage.ts';
import { REFLECTION_SURFACE_FORMAT } from './reflectionSurfacePass.ts';

/** What is asked which switches a lean draw has a say in. */
const WHOLE = leanDraw(0, 'all');

/** The material maps the flat pass reads: `2d-array` colour, filtered, not shadow maps. */
const SURFACE_MAPS: ReadonlySet<string> = new Set([
  'uAlbedo',
  'uNormalMap',
  'uOrmMap',
  'uEmissiveMap',
  'uModelMap',
]);

/**
 * The flat pipeline: the shader that draws the world.
 *
 * Built from the generated WGSL, with the bind group layout, the uniform sizes and every
 * byte offset taken from the same generated file. **Nothing here restates a number the
 * generator already knows** — a binding or an offset written twice is one that can disagree,
 * and the disagreement draws a picture rather than raising an error.
 *
 * **Driven by the variant, not fixed to one.** `flatFrag` is sixteen permutations and they
 * are not interchangeable: the one that compiles in the directional shadow path declares
 * three more samplers and a 1,104-byte uniform block against the plain one's 1,072. Building
 * the right shader and binding it against the wrong layout is a mistake that validates,
 * draws, and is wrong, so the layout is derived from the variant every time.
 */

/** A key into `FLAT_FRAG_WGSL`: the flags that are on, sorted, joined by `+`, or `none`. */
export type FlatVariant = string;

/** The four flags `flatFrag` permutes on, which is what decides which of sixteen to build. */
export interface FlatVariantFlags {
  readonly directionalShadows: boolean;
  readonly environmentProbe: boolean;
  readonly nightEmissive: boolean;
  readonly pointShadows: boolean;
}

/**
 * The key for a set of flags.
 *
 * **The rule is `variantKey` in `scripts/wgsl.ts` and this is a second statement of it**, which
 * is exactly the kind of restatement that drifts — except that a drift here cannot be silent:
 * `flatFragmentBindings` throws on a key the generated table does not hold, at construction,
 * naming the key it looked for. `scripts/` is a build tool and nothing under `src/` may import
 * it, so a copy is the only option and a loud one is the acceptable form of it.
 */
export function flatVariant(flags: FlatVariantFlags): FlatVariant {
  const on = (Object.keys(flags) as (keyof FlatVariantFlags)[])
    .filter((flag) => flags[flag])
    .sort();
  return on.length === 0 ? 'none' : on.join('+');
}

/** Where one sampler's two halves ended up. */
export interface TextureBinding {
  readonly texture: number;
  readonly sampler: number;
  readonly type: string;
}

/** What the generator recorded about one shader stage. */
export interface StageBindings {
  readonly uniforms: number;
  readonly uniformSize: number;
  /**
   * Byte offsets, and for an array the shape a `std140` block gives it.
   *
   * `length` and `stride` are present only on arrays, and `stride` is not `size / length`:
   * every element gets its own sixteen-byte slot whatever it holds, so a `float[10]` is 160
   * bytes. A writer that assumed packing would put ten lights in the space of two and a half
   * and raise nothing, which is why the generator emits the number rather than leaving it to
   * be derived.
   */
  readonly fields: Readonly<
    Record<
      string,
      {
        readonly offset: number;
        readonly size: number;
        readonly length?: number;
        readonly stride?: number;
      }
    >
  >;
  readonly textures: Readonly<Record<string, TextureBinding>>;
  /** Each pipeline-overridable constant's id, by the GLSL name it was declared under. */
  readonly overrides?: Readonly<Record<string, number>>;
  /**
   * The second block, of the uniforms marked `// wgsl:material`: its binding, size and fields.
   * Absent from a stage that marks none, which is every stage but the lit fragment's.
   */
  readonly materialUniforms?: number;
  readonly materialSize?: number;
  readonly materialFields?: StageBindings['fields'];
  /**
   * The vertex stage's view block, of the uniforms marked `// wgsl:view`: the camera, the light's
   * matrix and the wind, which a pass settles. Absent from every stage but the lit vertex one.
   */
  readonly viewUniforms?: number;
  readonly viewSize?: number;
  readonly viewFields?: StageBindings['fields'];
}

/*
 * The generated file is `as const`, which makes every variant its own literal type and makes
 * indexing it by a computed key an error. Declaring the shape once here is what lets the
 * renderer choose a variant at runtime, and it is checked against the real object rather than
 * asserted about it: a generator that stopped emitting `uniformSize` would fail here.
 */
const FRAGMENT_BINDINGS = FLAT_BINDINGS.flatFrag as unknown as Readonly<
  Record<string, StageBindings>
>;

/**
 * The vertex stage's four variants, keyed like the fragment stage's sixteen.
 *
 * **The morphed variants have a larger uniform block — 384 bytes against 240 — and every shared
 * field keeps its offset anyway.** That is not luck: a block is packed in declaration order, and
 * `flat/index.ts` declares morph's uniforms after every other one for exactly this reason. The
 * assertion below is on the *offsets* rather than on the size, because the offsets are what the
 * renderer writes by and a moved one does not fail — it puts the model matrix where the view
 * projection should be and draws a scrambled frame.
 *
 * The first version of this guard compared only the unskinned and skinned sizes, which are equal
 * because skinning added a sampler and no uniform. It would have stayed silent through exactly the
 * change it was written to catch.
 */
const VERTEX_BINDINGS = FLAT_BINDINGS.flatVert as unknown as Readonly<
  Record<string, StageBindings>
>;

/** The key for a set of vertex flags: the same rule `variantKey` uses, flags on, sorted, joined. */
export function flatVertexKey(
  skinned: boolean,
  morphed: boolean,
  instanced = false,
  /** Whether an instanced variant plays a bone animation. See `shaders/boneAnimation.ts`. */
  animated = false,
): string {
  const on: string[] = [];
  /* Alphabetical, because the generator's own `variantKey` sorts and the two keys must agree. */
  if (animated) on.push('animated');
  if (instanced) on.push('instanced');
  if (morphed) on.push('morphed');
  if (skinned) on.push('skinned');
  return on.length === 0 ? 'none' : on.join('+');
}

/** Everything the generator recorded about one variant of the vertex stage. */
export function flatVertexBindings(
  skinned: boolean,
  morphed = false,
  instanced = false,
  animated = false,
): StageBindings {
  const key = flatVertexKey(skinned, morphed, instanced, animated);
  const found = VERTEX_BINDINGS[key];
  if (found === undefined) throw new Error(`flatPass: no vertex bindings for variant "${key}"`);
  return found;
}

const PLAIN_VERTEX = flatVertexBindings(false);

/**
 * A vertex stage's constants, keyed by each override's **id** as the fragment's are: `SKIN_EIGHT` and
 * `CLOTH_BOUND` in a skinned stage, `LIGHTMAP_REGIONS` in an instanced one, nothing in any other. Every override a stage declares is set, and one this does
 * not know is refused here rather than defaulted. Shared with the shadow and glass-tint casters,
 * whose skinned stages declare the same switch.
 */
export function vertexConstants(
  bindings: StageBindings,
  skinEight: boolean,
  cloth = false,
  /** Whether an instanced stage reads its tint lane as a lightmap region. See `lightmap.ts`. */
  lightmapRegions = false,
): Record<string, number> {
  const constants: Record<string, number> = {};
  for (const [name, id] of Object.entries(bindings.overrides ?? {})) {
    if (name === 'SKIN_EIGHT') constants[String(id)] = skinEight ? 1 : 0;
    else if (name === 'CLOTH_BOUND') constants[String(id)] = cloth ? 1 : 0;
    else if (name === 'LIGHTMAP_REGIONS') constants[String(id)] = lightmapRegions ? 1 : 0;
    else throw new Error(`flatPass: a vertex stage declares a switch "${name}" nothing sets`);
  }
  return constants;
}
/** Where a skinned stage declares the cloth binding's three textures: binding, particles, rest. */
function clothBindings(skinned: boolean, morphed: boolean): [number, number, number] {
  const textures = flatVertexBindings(skinned, morphed).textures;
  const at = (name: string): number => {
    const found = textures[name];
    if (found === undefined)
      throw new Error(`flatPass: the skinned vertex shader declares no ${name}`);
    return found.texture;
  };
  return [at('uClothBinding'), at('uClothParticles'), at('uClothRest')];
}

/*
 * **A variant may drop a field; it may never move one.**
 *
 * The renderer writes this block by offset, so two variants disagreeing about where a shared
 * field lives is a scrambled frame rather than an error. The check was `undefined || moved` until
 * the instanced variant, which legitimately declares neither `uModel` nor `uTint` — its placement
 * and tint arrive as vertex attributes — and an absent field is not a moved one: nothing writes
 * it, so nothing can write it to the wrong place.
 *
 * What still has to hold, and what this asserts, is that every field a variant *does* declare sits
 * where the plain variant has it. That is what `flat/index.ts` declares the optional uniforms last
 * for, and it was worth asserting: with `uModel` declared second, the instanced block put
 * `uHasTangents` at 64 against the plain variant's 128, and a draw writing by the plain table
 * would have put the tangent flag into the model matrix.
 *
 * **What would make this wrong** is a caller writing a field the variant it is drawing does not
 * declare. That is the failure this no longer catches, and it is `drawInstanced`'s to avoid by
 * writing the shared fields only.
 */
for (const [key, bindings] of Object.entries(VERTEX_BINDINGS)) {
  for (const [field, shared] of Object.entries(PLAIN_VERTEX.fields)) {
    const here = bindings.fields[field];
    if (here !== undefined && here.offset !== shared.offset) {
      throw new Error(
        `flatPass: vertex variant "${key}" puts ${field} at ${here.offset} where the ` +
          `plain variant has it at ${shared.offset}. A variant may omit a field, but every field ` +
          `it declares must sit where the plain variant has it, because the renderer writes them ` +
          `by offset — declare a new flag's uniforms after the existing ones.`,
      );
    }
  }
}

export const FLAT_VERT_FIELDS = FLAT_BINDINGS.flatVert.none.fields;
/** The animated instanced variant's block: the instanced fields, and the clip's `uBoneClip`. */
export const FLAT_ANIMATED_VERT_FIELDS = FLAT_BINDINGS.flatVert['animated+instanced'].fields;
/**
 * The **largest** variant's block, because one ring serves every draw.
 *
 * A ring strided for the plain block would leave a morphed draw writing its weights into the next
 * slot, which is a scrambled neighbour rather than an error. The unused tail on a plain draw is
 * 144 bytes a slot and is what a single ring costs.
 */
export const FLAT_VERT_SIZE = Math.max(
  ...Object.values(VERTEX_BINDINGS).map((bindings) => bindings.uniformSize),
);
const FLAT_VERT_BINDING = PLAIN_VERTEX.uniforms;

/*
 * **The view block may be shorter in a variant, never different.** One slot serves every lit draw
 * of a pass, plain and instanced alike, so every field a variant's view block declares must sit
 * where the plain variant has it. The instanced variant declares no wind, and its block is the plain
 * one's first two matrices.
 */
const PLAIN_VIEW_FIELDS = PLAIN_VERTEX.viewFields ?? {};
for (const [key, bindings] of Object.entries(VERTEX_BINDINGS)) {
  if (bindings.viewUniforms !== PLAIN_VERTEX.viewUniforms) {
    throw new Error(`flatPass: vertex variant "${key}" binds its view block elsewhere`);
  }
  for (const [field, here] of Object.entries(bindings.viewFields ?? {})) {
    if (PLAIN_VIEW_FIELDS[field]?.offset !== here.offset) {
      throw new Error(
        `flatPass: vertex variant "${key}" puts view field ${field} at ${here.offset} where the ` +
          `plain variant has it at ${PLAIN_VIEW_FIELDS[field]?.offset}.`,
      );
    }
  }
}

/** The view block's fields, binding and size: the largest variant's, as `FLAT_VERT_SIZE` is. */
export const FLAT_VIEW_FIELDS = PLAIN_VIEW_FIELDS;
export const FLAT_VIEW_SIZE = Math.max(
  ...Object.values(VERTEX_BINDINGS).map((bindings) => bindings.viewSize ?? 0),
);
const FLAT_VIEW_BINDING = PLAIN_VERTEX.viewUniforms ?? -1;
if (FLAT_VIEW_BINDING < 0) throw new Error('flatPass: the lit vertex stage declares no view block');

/**
 * The most sampled textures and distinct samplers any lit variant carrying the environment probe
 * binds in its fragment stage, counted from the generated bindings: what a device must allow per
 * stage before the probe's permutation can be built. A sampler several textures share counts once,
 * which is what `// wgsl:share` buys.
 */
export function probeStageCeilings(): { readonly textures: number; readonly samplers: number } {
  let textures = 0;
  let samplers = 0;
  for (const [variant, bindings] of Object.entries(FLAT_BINDINGS.flatFrag)) {
    if (!variant.includes('environmentProbe')) continue;
    const listed = Object.values(
      (bindings as { textures?: Record<string, { sampler: number }> }).textures ?? {},
    );
    textures = Math.max(textures, listed.length);
    samplers = Math.max(samplers, new Set(listed.map((entry) => entry.sampler)).size);
  }
  return { textures, samplers };
}

/** Everything the generator recorded about one permutation of the fragment stage. */
export function flatFragmentBindings(variant: FlatVariant): StageBindings {
  const found = FRAGMENT_BINDINGS[variant];
  if (found === undefined) throw new Error(`flatPass: no bindings for variant "${variant}"`);
  return found;
}

/**
 * The lit fragment stage's two blocks as the renderer keeps them on the CPU: the pass's, then the
 * material's straight after it, in one scratch, with every field at its offset in that scratch.
 *
 * **One scratch rather than two, so no setter has to know which block its field is in.** A setter
 * writes by name, as it always has; the draw copies the material's bytes — `passSize` onwards — into
 * the store and the pass's bytes into a ring slot, each only when something has changed it.
 */
export interface FlatFragmentScratch {
  readonly fields: StageBindings['fields'];
  /** Bytes of the pass's block, which is where the material's starts in the scratch. */
  readonly passSize: number;
  readonly passBinding: number;
  readonly materialSize: number;
  readonly materialBinding: number;
}

export function flatFragmentScratch(variant: FlatVariant): FlatFragmentScratch {
  const bindings = flatFragmentBindings(variant);
  const { materialUniforms, materialSize, materialFields } = bindings;
  if (
    materialUniforms === undefined ||
    materialSize === undefined ||
    materialFields === undefined
  ) {
    throw new Error(`flatPass: variant "${variant}" has no material block`);
  }
  const fields: Record<string, StageBindings['fields'][string]> = { ...bindings.fields };
  for (const [name, field] of Object.entries(materialFields)) {
    fields[name] = { ...field, offset: bindings.uniformSize + field.offset };
  }
  return {
    fields,
    passSize: bindings.uniformSize,
    passBinding: bindings.uniforms,
    materialSize,
    materialBinding: materialUniforms,
  };
}

/**
 * The lit fragment stage's constants, set from the cache's switches, keyed by each one's **id**.
 *
 * Not by its name, because an override declared with `@id` answers to the id alone — WebGPU's
 * "pipeline-overridable constant identifier string" — and naga writes one on every specialisation
 * constant. Keyed by name, Chrome refused every lit pipeline: *Pipeline overridable constant
 * "GLASS_SHADOWS" not found*, and the frame drew nothing. Every override the variant declares is
 * set, so a switch added to the shader and not to the cache is refused here rather than defaulted.
 */
function flatFragmentConstants(
  variant: FlatVariant,
  cache: PipelineCache,
  model: ModelKey | null,
  skinPass: SkinHalf = 'whole',
  reflectionSurface = false,
  lean: LeanDraw | null = null,
): Record<string, number> {
  const overrides = flatFragmentBindings(variant).overrides;
  if (overrides?.['GLASS_SHADOWS'] === undefined) {
    throw new Error(`flatPass: variant "${variant}" has no glass switch`);
  }
  const modelSwitches = model === null ? [] : switchesOf(model);
  const constants: Record<string, number> = {};
  for (const [name, id] of Object.entries(overrides)) {
    /* A model's switch is the pipeline's own, set from its key rather than from the cache. */
    if (name.startsWith('MODEL_')) {
      constants[String(id)] = modelSwitches.includes(name) ? 1 : 0;
      continue;
    }
    /* Skin's halves under the screen-space blur, set from the key as a model's switch is. */
    if (name === 'SKIN_SCREEN' || name === 'SKIN_DIFFUSE' || name === 'SKIN_ALBEDO') {
      constants[String(id)] = skinPass !== 'whole' && name === SKIN_HALF_SWITCH[skinPass] ? 1 : 0;
      continue;
    }
    /* The reflection pass's surface half, set from the key too. See `reflectionSurface.ts`. */
    if (name === 'REFLECTION_SURFACE') {
      constants[String(id)] = reflectionSurface ? 1 : 0;
      continue;
    }
    /* The card's, and on one with few registers what this program has left of them: see `PipelineCache.readsFours`. */
    if (name === 'SUN_FOURS' || name === 'MOVING_FOURS') {
      const fits =
        name === 'SUN_FOURS' && hasRoomForFours(lean, model, (each) => cache.litSwitches[each]);
      constants[String(id)] = cache.readsFours || fits ? 1 : 0;
      continue;
    }
    /* What this draw does without, from its key: see `flat/lean.ts`. Nothing, for a whole pipeline. */
    const without = lean !== null && leanSwitch(lean, name) === false;
    const isTheScenes = name in cache.litSwitches;
    if (!isTheScenes && leanSwitch(WHOLE, name) === null) {
      throw new Error(`flatPass: variant "${variant}" declares a switch "${name}" no cache sets`);
    }
    constants[String(id)] =
      !without && (!isTheScenes || cache.litSwitches[name as LitSwitch]) ? 1 : 0;
  }
  return constants;
}

/**
 * The switches a stage's constants turn on, by name: what its text is cut to, so the module holds the
 * code of those and of no others. See `storedShaders.ts`.
 */
function switchesOn(
  stage: StageBindings,
  constants: Readonly<Record<string, number>>,
): ReadonlySet<string> {
  const on = new Set<string>();
  for (const [name, id] of Object.entries(stage.overrides ?? {})) {
    if (constants[String(id)] === 1) on.add(name);
  }
  return on;
}

/**
 * Of a stage's constants, those its text still reads once it is cut: a switch that is off has taken with it the
 * lines that asked, and is only declared.
 *
 * **A device may refuse a value for a constant its stage does not use**, as *not found*, and Chrome's has stopped
 * doing so while the native host's Dawn and any older browser still do: every lit pipeline of the cut shaders was
 * refused there, and nothing was drawn. Read off the text because the text is what the device reads.
 */
function constantsIn(
  text: string,
  stage: StageBindings,
  constants: Readonly<Record<string, number>>,
): Record<string, number> {
  const out: Record<string, number> = {};
  for (const [name, id] of Object.entries(stage.overrides ?? {})) {
    const value = constants[String(id)];
    if (value === undefined) continue;
    /* Once is its declaration, and a second time is somebody asking. */
    const word = new RegExp(`\\b${name}\\b`, 'g');
    word.test(text);
    if (word.test(text)) out[String(id)] = value;
  }
  return out;
}

/** A module's label, with what it was cut to: an error names the label, and the text has lost the names. */
function labelled(name: string, on: ReadonlySet<string>): string {
  return on.size === 0 ? name : `${name} [${[...on].join(' ')}]`;
}

/** The material block's binding, which every lit variant declares. */
function materialBinding(fragment: StageBindings): number {
  if (fragment.materialUniforms === undefined) {
    throw new Error('flatPass: the lit fragment stage declares no material block');
  }
  return fragment.materialUniforms;
}

/** The depth format both backends compare with. */
/* Re-exported so the twenty passes that already import it from here do not each learn a new
   module; `depthConvention.ts` is where the decision lives and why. */
export { DEPTH_FORMAT } from '../../depthConvention.ts';

const VISIBILITY_VERTEX = 0x1;
const VISIBILITY_FRAGMENT = 0x2;

/**
 * The layout this variant binds against.
 *
 * All four blocks are **dynamic**: the vertex block because every draw supplies its own model
 * matrix and tint from its own slot of one buffer; the fragment stage's pass block — the lights, the
 * fog, the camera — and the vertex stage's view block because a frame binds more than one pass; and
 * the material block because a material changes between draws. Their dynamic offsets go in binding
 * order: the draw's, the pass's, the material's, the view's.
 */
export function createFlatBindGroupLayout(
  device: GPUDevice,
  variant: FlatVariant,
  skinned = false,
  morphed = false,
  /** The instanced variant that plays a bone animation: its three vertex textures. */
  animated = false,
): GPUBindGroupLayout {
  const fragment = flatFragmentBindings(variant);
  const entries: GPUBindGroupLayoutEntry[] = [
    {
      binding: FLAT_VERT_BINDING,
      visibility: VISIBILITY_VERTEX,
      buffer: { type: 'uniform', hasDynamicOffset: true, minBindingSize: FLAT_VERT_SIZE },
    },
    {
      binding: FLAT_VIEW_BINDING,
      visibility: VISIBILITY_VERTEX,
      /* Dynamic, a slot a pass, for the reason the fragment stage's pass block is. */
      buffer: { type: 'uniform', hasDynamicOffset: true, minBindingSize: FLAT_VIEW_SIZE },
    },
    {
      binding: fragment.uniforms,
      visibility: VISIBILITY_FRAGMENT,
      /*
       * Dynamic, because a pass's lights and camera change between passes of one frame — a
       * mirror's, a capture's — and one buffer cannot hold two answers. See `WebGPURenderer.passRing`.
       */
      buffer: { type: 'uniform', hasDynamicOffset: true, minBindingSize: fragment.uniformSize },
    },
    {
      binding: materialBinding(fragment),
      visibility: VISIBILITY_FRAGMENT,
      /* Dynamic, because a material changes between draws. See `MaterialStore`. */
      buffer: {
        type: 'uniform',
        hasDynamicOffset: true,
        minBindingSize: fragment.materialSize ?? 0,
      },
    },
  ];

  /** What each sampler binding was declared as, so a shared one is declared once and agrees. */
  const samplerKind = new Map<number, 'filtering' | 'non-filtering'>();

  for (const [name, texture] of Object.entries(fragment.textures)) {
    /*
     * A shadow map is a depth texture, and a depth texture's supported sample types are
     * `UnfilterableFloat | Depth` — never plain `Float`, which is what an empty `texture: {}`
     * asks for. Declaring the wrong one is rejected at bind time:
     *
     *   None of the supported sample types (UnfilterableFloat|Depth) of [Texture
     *   "shadow.static"] match the expected sample types (Float)
     *
     * Unfilterable rather than a comparison sampler, because the shader does its own PCF
     * loop over explicit taps rather than asking the hardware to compare and blend.
     */
    const cube = texture.type === 'samplerCube';
    /*
     * The point-shadow array is a depth texture too, and is read the same way: `pointShadow`
     * takes one `textureLod(maps, vec3(octEncode(dir), layer), 0.0)` per tap and estimates its
     * own penumbra, so nothing here asks the hardware to filter.
     *
     * **`uEnvironment` is a cube and is *not* a shadow map.** It is a colour cubemap, and its
     * mip chain **is** the roughness: a polished surface reads level 0 and a satin one reads
     * further up, blending between them. That needs a filtering sampler and a filterable float,
     * and declaring it `non-filtering` alongside the depth textures made the pipeline invalid —
     * which, being a pipeline, drew nothing and said nothing beyond a device warning.
     *
     * Named explicitly rather than by a pattern. `uPointShadow0` did not end in `ShadowMap`, so
     * a rule wide enough to catch the twelve cubes also caught the probe; naming the one
     * exception was the answer then and there is one binding to catch now.
     */
    const array = texture.type === 'sampler2DArray';
    /*
     * **An integer texture is its own sample type and cannot be anything else.** The froxel table
     * is `rgba32uint`; declaring it `float` is rejected at bind time exactly as a depth texture
     * declared `float` is, with the same shape of message and the same consequence — a bind group
     * that is invalid, a pass that records nothing, and a frame that presents anyway.
     *
     * It is also the reason the entry below asks for a non-filtering sampler: WebGPU permits no
     * other kind against a `uint` texture, and the shader never samples it — every read is a
     * `texelFetch`, which is why the declaration shares a sampler rather than bringing its own.
     */
    const integer = texture.type === 'usampler2D' || texture.type === 'usampler3D';
    /* DriftLight's brick index and atlas, the lit pass's only volumes. See `driftLight.ts`. */
    const volume = texture.type === 'sampler3D' || texture.type === 'usampler3D';
    /* Glass tints are colour, mipmapped and filtered: a frosted pane is read at a coarser level. */
    const tint = name.endsWith('GlassTints');
    /*
     * **The four material maps are arrays too, and they are colour.** Every surface texture is a
     * `2d-array` view since texture arrays landed, so the rule below — an array is a shadow map —
     * would declare albedo unfilterable and bind a non-filtering sampler to it, which reads as
     * every textured surface going nearest-neighbour and losing its mip chain. Named, as
     * `uEnvironment` is, because a pattern wide enough to catch them catches the shadow arrays.
     */
    const surface = SURFACE_MAPS.has(name);
    const isShadow =
      integer ||
      (!tint &&
        !surface &&
        name !== 'uEnvironment' &&
        (name.endsWith('ShadowMap') || cube || array));
    entries.push({
      binding: texture.texture,
      visibility: VISIBILITY_FRAGMENT,
      texture: {
        sampleType: integer ? 'uint' : isShadow ? 'unfilterable-float' : 'float',
        ...(cube ? { viewDimension: 'cube' as const } : {}),
        ...(array ? { viewDimension: '2d-array' as const } : {}),
        ...(volume ? { viewDimension: '3d' as const } : {}),
      },
    });
    /*
     * **One entry per sampler *binding*, not per texture**, because the fifteen shadow
     * declarations now share one. `// wgsl:share shadow` in `flat.ts` is what collapsed them,
     * and it is what lets the environment probe fit under a sixteen-sampler ceiling at all.
     * Declaring the same binding fifteen times is rejected outright.
     */
    const declared = samplerKind.get(texture.sampler);
    const kind = isShadow ? ('non-filtering' as const) : ('filtering' as const);
    if (declared === undefined) {
      samplerKind.set(texture.sampler, kind);
      entries.push({
        binding: texture.sampler,
        visibility: VISIBILITY_FRAGMENT,
        sampler: { type: kind },
      });
    } else if (declared !== kind) {
      /*
       * Loud, at init, because the alternative is silent and wrong. A group whose members
       * disagree about filtering cannot share a sampler — `uEnvironment`'s mip chain *is* its
       * roughness and needs a filtering one, where a depth cube cannot have it — and a marker
       * that put them together would otherwise produce a pipeline that draws nothing and says
       * nothing beyond a device warning.
       */
      throw new Error(
        `flat: ${name} shares sampler binding ${texture.sampler} but wants ${kind} where the ` +
          `group is ${declared}. Check its wgsl:share marker in flat.ts.`,
      );
    }
  }
  /*
   * The joint palette, on the **vertex** stage.
   *
   * `unfilterable-float`, because `rgba32float` is not filterable without an extension and the
   * shader reads it with an integer fetch that involves no sampler at all. Declaring it filterable
   * is a pipeline-creation failure rather than a wrong picture, which is the loud direction.
   *
   * Added only for the skinned variant, so an unskinned layout declares nothing the unskinned
   * shader module cannot reach — a bind group layout and its module must agree exactly or WebGPU
   * refuses the pipeline.
   */
  if (morphed) {
    const deltas = flatVertexBindings(skinned, true).textures['uMorphDeltas'];
    if (deltas === undefined) {
      throw new Error('flatPass: the morphed vertex shader declares no uMorphDeltas');
    }
    entries.push({
      binding: deltas.texture,
      visibility: VISIBILITY_VERTEX,
      texture: { sampleType: 'unfilterable-float' },
    });
  }

  if (skinned) {
    const palette = flatVertexBindings(skinned, morphed).textures['uJointPalette'];
    if (palette === undefined) {
      throw new Error('flatPass: the skinned vertex shader declares no uJointPalette');
    }
    entries.push({
      binding: palette.texture,
      visibility: VISIBILITY_VERTEX,
      texture: { sampleType: 'unfilterable-float' },
    });
    /* The cloth binding's three textures, declared by every skinned stage whether a draw sets a
       cloth or not; see `clothBinding.ts`. */
    for (const binding of clothBindings(skinned, morphed)) {
      entries.push({
        binding,
        visibility: VISIBILITY_VERTEX,
        texture: { sampleType: 'unfilterable-float' },
      });
    }
  }

  /* A bone animation's places, turns and the batch's clocks, read by index as the palette is. */
  if (animated) {
    for (const binding of animationBindings()) {
      entries.push({
        binding,
        visibility: VISIBILITY_VERTEX,
        texture: { sampleType: 'unfilterable-float' },
      });
    }
  }

  return device.createBindGroupLayout({
    label: `flat.layout:${variant}|${flatVertexKey(skinned, morphed, animated, animated)}`,
    entries,
  });
}

/** The three textures a bone animation binds, in the order `AnimationViews` holds them. */
function animationBindings(): [number, number, number] {
  const textures = flatVertexBindings(false, false, true, true).textures;
  const at = (name: string): number => {
    const found = textures[name];
    if (found === undefined) {
      throw new Error(`flatPass: the animated vertex shader declares no ${name}`);
    }
    return found.texture;
  };
  return [at('uBonePlaces'), at('uBoneTurns'), at('uInstanceClocks')];
}

/** What an animated draw binds besides its material: the clip's two textures and its batch's clocks. */
export interface AnimationViews {
  readonly places: GPUTextureView;
  readonly turns: GPUTextureView;
  readonly clocks: GPUTextureView;
}

/**
 * Bind the buffers and one view per declared texture.
 *
 * `resolve` is asked for a view by the shader's own name for it, so a caller supplies the
 * shadow maps it has and a stand-in for the rest. **Every declared binding must be filled
 * even when the shader never samples it** — the albedo's flag is zero for nearly all geometry
 * and WebGPU still requires something there, which is why `renderer.ts` keeps an
 * `emptyTexture2D` for the same reason on the other side.
 */
export function createFlatBindGroup(
  device: GPUDevice,
  layout: GPUBindGroupLayout,
  variant: FlatVariant,
  perDraw: GPUBuffer,
  passes: GPUBuffer,
  materials: GPUBuffer,
  views: GPUBuffer,
  resolve: (name: string) => { view: GPUTextureView; sampler: GPUSampler },
  /** The palette view for a skinned bind group, or null for an unskinned one. */
  palette: GPUTextureView | null = null,
  /** The delta view for a morphed bind group, or null for an unmorphed one. */
  deltas: GPUTextureView | null = null,
  /** A skinned bind group's cloth views — the draw's, or the stand-in where it sets none. */
  cloth: ClothViews | null = null,
  /** An animated instanced group's views. See `AnimationViews`. */
  animation: AnimationViews | null = null,
): GPUBindGroup {
  const fragment = flatFragmentBindings(variant);
  const entries: GPUBindGroupEntry[] = [
    {
      binding: FLAT_VERT_BINDING,
      resource: { buffer: perDraw, size: FLAT_VERT_SIZE },
    },
    { binding: FLAT_VIEW_BINDING, resource: { buffer: views, size: FLAT_VIEW_SIZE } },
    { binding: fragment.uniforms, resource: { buffer: passes, size: fragment.uniformSize } },
    {
      binding: materialBinding(fragment),
      resource: { buffer: materials, size: fragment.materialSize ?? 0 },
    },
  ];

  /* The same dedupe the layout does, and for the same reason: the shadow bindings share one
     sampler, and a bind group that filled it fifteen times would be rejected. Every member
     resolves to the one object anyway — that is why sharing the declaration was free. */
  const filled = new Set<number>();
  for (const [name, texture] of Object.entries(fragment.textures)) {
    const supplied = resolve(name);
    entries.push({ binding: texture.texture, resource: supplied.view });
    if (filled.has(texture.sampler)) continue;
    filled.add(texture.sampler);
    entries.push({ binding: texture.sampler, resource: supplied.sampler });
  }
  if (deltas !== null) {
    const binding = flatVertexBindings(palette !== null, true).textures['uMorphDeltas'];
    if (binding === undefined) {
      throw new Error('flatPass: the morphed vertex shader declares no uMorphDeltas');
    }
    entries.push({ binding: binding.texture, resource: deltas });
  }

  if (palette !== null) {
    const binding = flatVertexBindings(true, deltas !== null).textures['uJointPalette'];
    if (binding === undefined) {
      throw new Error('flatPass: the skinned vertex shader declares no uJointPalette');
    }
    entries.push({ binding: binding.texture, resource: palette });
    if (cloth === null) {
      throw new Error(
        'flatPass: a skinned bind group needs cloth views, the stand-in at the least',
      );
    }
    const [bindingAt, particlesAt, restAt] = clothBindings(true, deltas !== null);
    entries.push({ binding: bindingAt, resource: cloth.binding });
    entries.push({ binding: particlesAt, resource: cloth.particles });
    entries.push({ binding: restAt, resource: cloth.rest });
  }

  if (animation !== null) {
    const [places, turns, clocks] = animationBindings();
    entries.push({ binding: places, resource: animation.places });
    entries.push({ binding: turns, resource: animation.turns });
    entries.push({ binding: clocks, resource: animation.clocks });
  }

  return device.createBindGroup({
    label: `flat.bindGroup:${variant}|${flatVertexKey(palette !== null, deltas !== null, animation !== null, animation !== null)}`,
    layout,
    entries,
  });
}

/**
 * The pipeline, cached by the state that distinguishes it.
 *
 * The key names the variant and which optional attributes the mesh supplied, because those
 * two decide the fragment module and the vertex layout. Built once per mesh at construction
 * time rather than per frame, which is the rule `PipelineCache` exists to keep.
 */
export function flatPipeline(
  cache: PipelineCache,
  device: GPUDevice,
  layout: GPUBindGroupLayout,
  variant: FlatVariant,
  key: string,
  present: Readonly<Record<string, boolean>>,
  /**
   * Alpha-blended, for `drawTranslucentMesh`.
   *
   * **A second pipeline rather than a flag on the first**, because blend state is baked into a
   * WebGPU pipeline where WebGL2 toggles it around the draw with `gl.enable(BLEND)`. Keyed
   * separately, so one mesh drawn both ways gets both and neither is rebuilt per frame.
   *
   * Depth still written, matching the other backend: `drawTranslucentMesh` there leaves
   * `depthMask` alone and only turns blending on. A translucent part of a loaded model is a
   * pane of glass in a solid object, not a particle, and it has to occlude what is behind it
   * for the rest of the model to sort correctly.
   *
   * `'additive'` adds instead: colour times alpha onto the target, its alpha kept. The key must
   * carry it (`|add`).
   */
  translucent: boolean | 'additive' = false,
  /** Whether this pipeline reads a joint palette. See `FlatVertexOptions`. */
  skinned = false,
  /** Whether this pipeline reads morph deltas. See `FlatVertexOptions`. */
  morphed = false,
  /**
   * Whether this pipeline writes depth, and which coplanar layer it draws on.
   *
   * **Both are pipeline state here and per-draw state on the other backend**, which is why they
   * arrive as arguments and why the caller's key has to carry them: two draws of one mesh that
   * differ only in these would otherwise share a cached pipeline and the second would silently
   * get the first one's depth behaviour.
   */
  depthWrite = true,
  depthLayer = 0,
  /** Whether placement and tint arrive per instance. See `FlatVertexOptions`. */
  instanced = false,
  /** Which order-independent buffer this pipeline writes, if any. The key must carry it. */
  oit: OitTarget = 'none',
  /** Culls nothing, for a surface seen from both faces. The key must carry it: `|2s`. */
  doubleSided = false,
  /**
   * Turns the fragment's alpha into the pixel's samples, for a dithered cutout in a multisampled
   * frame with no temporal resolve. The key must carry it: `|a2c`. See `cutoutDither.ts`.
   */
  alphaToCoverage = false,
  /**
   * Whether a skinned pipeline reads the second four influences: the vertex stage's `SKIN_EIGHT`.
   * The key must carry it: `|s8`. See `skinning.ts`.
   */
  skinEight = false,
  /** Whether its vertex stage places vertices by a cloth binding. See `clothBinding.ts`. */
  cloth = false,
  /** Which shading model its fragment stage shades by, null the standard. The key must carry it. */
  model: ModelKey | null = null,
  /** Which half of a skin it draws. The key must carry it: `|ss`, `|sd` or `|sa`. See `SkinHalf`. */
  skinPass: SkinHalf = 'whole',
  /**
   * The reflection pass's surface half: the draw again, against its own depth, into the two
   * targets `reflectionSurfacePass.ts` holds. The key must carry it: `|rs`.
   */
  reflectionSurface = false,
  /** An instanced pipeline that plays a bone animation. The key must carry it: `|anim`. */
  animated = false,
  /** What its stages are cut to, null for the whole of them. `key` is the whole one's either way. */
  lean: LeanDraw | null = null,
): GPURenderPipeline | null {
  /* Of the cache that builds it, which need not be the one asked: see `PipelineCache.warmFrom`. */
  const describe =
    (cut: LeanDraw | null) =>
    (target: PipelineCache): GPURenderPipelineDescriptor =>
      flatDescriptor(
        target,
        device,
        layout,
        variant,
        cut === null ? key : key + cut.key,
        present,
        translucent,
        skinned,
        morphed,
        depthWrite,
        depthLayer,
        instanced,
        oit,
        doubleSided,
        alphaToCoverage,
        skinEight,
        cloth,
        model,
        skinPass,
        reflectionSurface,
        animated,
        cut,
      );
  /* A lean one is only started here, and found by a later draw. Of the rest, none where draws skip a
     compile and this one has not landed. See `PipelineCache`. */
  if (lean === null) return cache.lit(key, describe(null));
  cache.compileLean(key, lean, describe, model, translucent !== false);
  return null;
}

/**
 * The same pipeline, compiled off the main thread.
 *
 * **Preferred by everything that builds a mesh**, which is all of them: `createRenderPipeline`
 * defers the shader compile to the first draw, so a scene that builds its meshes and then
 * renders pays for every one of them inside a single frame. On a phone that is seconds of a
 * blocked GPU queue with an idle main thread, which is invisible to every timer that is not
 * this one. The descriptor is identical; only when the driver does the work changes.
 */
export function flatPipelineAsync(
  cache: PipelineCache,
  device: GPUDevice,
  layout: GPUBindGroupLayout,
  variant: FlatVariant,
  key: string,
  present: Readonly<Record<string, boolean>>,
  translucent = false,
  /** Whether this pipeline reads a joint palette. See `FlatVertexOptions`. */
  skinned = false,
  /** Whether this pipeline reads morph deltas. See `FlatVertexOptions`. */
  morphed = false,
  /** Whether the skinned stage reads the second four influences. See `flatPipeline`. */
  skinEight = false,
  /** Whether its vertex stage places vertices by a cloth binding. See `clothBinding.ts`. */
  cloth = false,
  /** Which shading model its fragment stage shades by. See `flatPipeline`. */
  model: ModelKey | null = null,
): Promise<GPURenderPipeline> {
  return cache.getAsync(
    key,
    (target) =>
      flatDescriptor(
        target,
        device,
        layout,
        variant,
        key,
        present,
        translucent,
        skinned,
        morphed,
        true,
        0,
        false,
        'none',
        false,
        false,
        skinEight,
        cloth,
        model,
      ),
    true,
  );
}

/** Which of the two order-independent buffers a pipeline writes, or neither. */
export type OitTarget = 'none' | 'accum' | 'reveal';

/**
 * The colour target for an order-independent pass, or null where this is an ordinary draw.
 *
 * **The accumulation sums and the revealage multiplies**, which is the whole mechanism: a sum and
 * a product both commute, so the frame stops depending on the order its fragments arrived in.
 * `orderIndependent.ts` holds the same arithmetic on the CPU, where it is asserted against numbers.
 *
 * The revealage pass draws with the *ordinary* shader — `(zero, one-minus-src-alpha)` multiplies
 * whatever colour it computed by nothing, so only its alpha lands. Both passes therefore decide a
 * fragment's alpha with the same code and cannot disagree about it.
 */
function oitTarget(oit: OitTarget): GPUColorTargetState | null {
  if (oit === 'accum') {
    return {
      format: 'rgba16float',
      blend: {
        color: { srcFactor: 'one', dstFactor: 'one', operation: 'add' },
        alpha: { srcFactor: 'one', dstFactor: 'one', operation: 'add' },
      },
    };
  }
  if (oit === 'reveal') {
    return {
      format: 'r8unorm',
      blend: {
        color: { srcFactor: 'zero', dstFactor: 'one-minus-src-alpha', operation: 'add' },
        alpha: { srcFactor: 'zero', dstFactor: 'one-minus-src-alpha', operation: 'add' },
      },
    };
  }
  return null;
}

const NOTHING_UNREAD: ReadonlyMap<number, readonly number[]> = new Map();

/** The descriptor both paths build, written once so the two can never diverge. */
function flatDescriptor(
  cache: PipelineCache,
  device: GPUDevice,
  given: GPUBindGroupLayout,
  asked: FlatVariant,
  key: string,
  present: Readonly<Record<string, boolean>>,
  translucent: boolean | 'additive',
  /** Whether this pipeline reads a joint palette. See `FlatVertexOptions`. */
  skinned: boolean,
  /** Whether this pipeline reads morph deltas. See `FlatVertexOptions`. */
  morphed = false,
  /** Whether this pipeline writes depth. See `TranslucentMeshOptions.depthWrite`. */
  depthWrite = true,
  /** Which coplanar layer this pipeline draws on. See `TranslucentMeshOptions.depthLayer`. */
  depthLayer = 0,
  /** Whether placement and tint arrive per instance. See `FlatVertexOptions`. */
  instanced = false,
  /**
   * Which order-independent transparency buffer this pipeline writes, if any.
   *
   * **A pipeline variant and not a shader one.** The two buffers are two blend states and two
   * formats, both of which are pipeline state on this backend; the *shader* is the same one the
   * ordinary translucent path uses, weighted by a uniform. That is what keeps this off
   * `flatFrag`'s permutation axis, which `scripts/wgsl.ts` measures at about 247 KB gzipped.
   */
  oit: OitTarget = 'none',
  /** Culls nothing: a surface seen from both faces. */
  doubleSided = false,
  alphaToCoverage = false,
  skinEight = false,
  /** Whether its vertex stage places vertices by a cloth binding. See `clothBinding.ts`. */
  cloth = false,
  model: ModelKey | null = null,
  skinPass: SkinHalf = 'whole',
  reflectionSurface = false,
  /** An instanced pipeline that plays a bone animation. See `shaders/boneAnimation.ts`. */
  animated = false,
  /** What its fragment stage is cut without. See `flat/lean.ts`. */
  lean: LeanDraw | null = null,
): GPURenderPipelineDescriptor {
  /*
   * **The cache's variant and its layouts, where it carries them, over what the description was given.** A cache serves
   * one variant, and a description warmed into it from a cache of another (`PipelineCache.warmFrom`, a quality changed
   * while the game runs) was written with that one's: built as written it would ask for a block the new rings do not hold.
   */
  const variant = cache.flatVariant ?? asked;
  const layout = cache.flatLayouts?.get(given) ?? given;
  const offset = depthOffsetForLayer(depthLayer);
  /* The diffuse and colour halves are the same surface again, into the blur's targets; and so is
     the reflection pass's surface half, into its two. */
  const diffuseAlone = skinPass === 'diffuse' || skinPass === 'albedo' || reflectionSurface;
  const vertexKey = flatVertexKey(skinned, morphed, instanced, animated);
  const vertexBindings = flatVertexBindings(skinned, morphed, instanced, animated);
  const vertexSwitches = vertexConstants(vertexBindings, skinEight, cloth, model === 'lightmap');
  /* Every variant declares them all, so every lit pipeline may set them: see `PipelineCache`. */
  const switches = flatFragmentConstants(variant, cache, model, skinPass, reflectionSurface, lean);
  const fragmentBindings = flatFragmentBindings(variant);
  const vertexOn = switchesOn(vertexBindings, vertexSwitches);
  const fragmentOn = switchesOn(fragmentBindings, switches);
  const declared = FLAT_VERT.cut(vertexKey, vertexOn);
  const missing = new Map<number, readonly number[] | string>(absentLocations(present, instanced));
  if (lean !== null) {
    for (const [location, read] of sharedAttributes(declared, present)) missing.set(location, read);
  }
  const { code: vertexWhole, gone } = withoutAbsent(declared, missing);
  const lacks =
    lean !== null
      ? absentVaryings(
          (name) => present[name] === true || (name === 'uvs' && (lean.parts & OFFSET_MAPS) !== 0),
          instanced && !lean.untinted,
        )
      : 0;
  const handed = withoutVaryingsWgsl(
    { vertex: vertexWhole, fragment: FLAT_FRAG.cut(variant, fragmentOn) },
    lacks,
  );
  /* Not on the canvas after the frame, whose alpha is the cover. */
  const ownShade = model !== null && kindOfKey(model) === 'hair' && !cache.coversCanvas;
  /* And a surface the caller wrote, where the draw wears one: surfaceCode.ts. */
  const fragmentText = surfaceCodeWgsl(handed.fragment, model);
  const { code: vertexText, gone: unread } = withoutAbsent(
    handed.vertex,
    instanced ? unreadOfInstance(lacks) : NOTHING_UNREAD,
  );
  return {
    label: key,
    layout: device.createPipelineLayout({ bindGroupLayouts: [layout] }),
    vertex: {
      /*
       * Selected per draw, like the fragment variant beside it — and the layout, the bind group
       * and the cache key all carry the same flag. Building a skinned module against an unskinned
       * layout validates, draws, and is wrong, exactly as this file's header says.
       */
      module: shaderModule(device, {
        label: labelled(`flat.vert:${vertexKey}`, vertexOn),
        code: vertexText,
      }),
      entryPoint: 'main',
      buffers: vertexBufferLayouts(present, instanced, gone, unread),
      constants: constantsIn(vertexText, vertexBindings, vertexSwitches),
    },
    fragment: {
      module: shaderModule(device, {
        label: labelled(`flat.frag:${variant}`, fragmentOn),
        code: fragmentText,
      }),
      entryPoint: 'main',
      constants: constantsIn(fragmentText, fragmentBindings, switches),
      targets: reflectionSurface
        ? [null, { format: REFLECTION_SURFACE_FORMAT }, { format: REFLECTION_SURFACE_FORMAT }]
        : [
            oitTarget(oit) ??
              (translucent === 'additive'
                ? {
                    format: cache.format,
                    blend: {
                      color: { srcFactor: 'src-alpha', dstFactor: 'one', operation: 'add' },
                      alpha: { srcFactor: 'zero', dstFactor: 'one', operation: 'add' },
                    },
                  }
                : translucent
                  ? {
                      format: cache.format,
                      blend: {
                        color: {
                          srcFactor: 'src-alpha',
                          dstFactor: 'one-minus-src-alpha',
                          operation: 'add',
                        },
                        alpha: SCENE_ALPHA_COVERS,
                      },
                    }
                  : ownShade
                    ? { format: cache.format, blend: SCENE_OPAQUE_OWN_SHADE }
                    : cache.opaqueTarget),
          ],
    },
    primitive: { topology: 'triangle-list', cullMode: doubleSided ? 'none' : 'back' },
    /* Coverage only where a sample count can carry it: WebGPU refuses it at one sample. */
    multisample: {
      count: cache.sampleCount,
      ...(alphaToCoverage && cache.sampleCount > 1 && !diffuseAlone
        ? { alphaToCoverageEnabled: true }
        : {}),
    },
    /*
     * `less`, matching the WebGL2 path's `LESS` rather than `LEQUAL`, and for the reason
     * `drawMesh` documents there: under `LEQUAL` two coplanar surfaces do not merely tie,
     * they overwrite each other, and a unit of rounding decides which survives per pixel.
     */
    depthStencil: {
      format: DEPTH_FORMAT,
      /* The diffuse half is the same surface again: it finds the depth the frame's half wrote. */
      depthWriteEnabled: depthWrite && !diffuseAlone,
      depthCompare: diffuseAlone ? 'equal' : DEPTH_COMPARE,
      /*
       * Baked in, where the other backend toggles it around the draw. Both read
       * `depthOffsetForLayer`, so a layer is worth the same depth on either one, and a pipeline
       * that asked for no layer carries the zeroes WebGPU's default already is.
       */
      depthBias: offset.units,
      depthBiasSlopeScale: offset.slope,
    },
  };
}
