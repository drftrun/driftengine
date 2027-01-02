import { expect, test, vi } from 'vitest';

import { DEPTH_OFFSET_SIGN, OVERLAY_DEPTH_UNITS } from '../../depthConvention.ts';
import { SCENE_OPAQUE_OWN_SHADE } from '../../sceneCoverage.ts';
import { LEANS_AFTER_FRAMES, PipelineCache, type LitSwitch } from './pipelineCache.ts';
import { leanDraw, PART, type LeanDraw } from '../../shaders/flat/switches.ts';
import {
  flatFragmentBindings,
  flatPipeline,
  flatVariant,
  flatVertexBindings,
  flatVertexKey,
  probeStageCeilings,
} from './flatPass.ts';
import { FLAT_BINDINGS, FLAT_FRAG_WGSL } from '../../shaders/generated/flat.wgsl.ts';

/** The switches a stage was cut to, which its module's label says: those that are off have left the text. */
function switchesOf(stage: GPUProgrammableStage | undefined): string[] {
  const label = (stage?.module as { label?: string } | undefined)?.label ?? '';
  return /\[(.*)\]$/.exec(label)?.[1]?.split(' ') ?? [];
}

/**
 * The depth state a blended draw is built with, which on this backend is pipeline state.
 *
 * **Why this is tested where nothing else about a pipeline is.** WebGL2 toggles depth writing
 * and the polygon offset around a draw, so a wrong value there is one line and is visible in the
 * next frame. Here the same two facts are baked into an object built once and cached under a
 * string, so a draw that asked not to write depth and got a pipeline that does looks exactly
 * like a draw that asked to — no validation error, no warning, and a picture that is wrong in a
 * way only a photograph shows.
 *
 * The sign is the other half. `depthBias` pulls a surface toward the viewer under one depth
 * convention and away from it under the other, and the failure mode is documented at `drawMesh`
 * on the other backend: a marking sinks into the road it is painted on, which reads as a draw
 * call that never happened.
 */

/** Enough of a device for a descriptor to be built and captured. */
function fakeDevice(): { device: GPUDevice; descriptors: GPURenderPipelineDescriptor[] } {
  const descriptors: GPURenderPipelineDescriptor[] = [];
  const device = {
    createRenderPipeline: vi.fn((descriptor: GPURenderPipelineDescriptor) => {
      descriptors.push(descriptor);
      return { id: descriptors.length };
    }),
    createPipelineLayout: vi.fn(() => ({})),
    createShaderModule: vi.fn((module: { label?: string; code: string }) => ({ ...module })),
  } as unknown as GPUDevice;
  return { device, descriptors };
}

/** One blended pipeline, built through the cache the renderer uses. */
function blended(
  options: { depthWrite?: boolean; depthLayer?: number } = {},
): GPURenderPipelineDescriptor {
  const { device, descriptors } = fakeDevice();
  const cache = new PipelineCache(device, 'bgra8unorm');
  flatPipeline(
    cache,
    device,
    {} as unknown as GPUBindGroupLayout,
    'none',
    'flat:s0:u0|blend',
    {},
    true,
    false,
    false,
    options.depthWrite ?? true,
    options.depthLayer ?? 0,
  );
  return descriptors[0] as GPURenderPipelineDescriptor;
}

test('a blended pipeline writes depth by default, which is what it has always done', () => {
  const depth = blended().depthStencil;
  expect(depth?.depthWriteEnabled, 'a sign hung in the air has to stand against the sky').toBe(
    true,
  );
  expect(depth?.depthBias ?? 0, 'and takes no offset it did not ask for').toBe(0);
});

test('a blended draw that asked not to write depth gets a pipeline that does not', () => {
  expect(blended({ depthWrite: false }).depthStencil?.depthWriteEnabled).toBe(false);
});

test('a depth layer becomes a bias, toward the viewer, scaled by the layer', () => {
  /* Hand-derived: the units constant times the layer times the convention's sign. */
  expect(blended({ depthLayer: 1 }).depthStencil?.depthBias).toBe(
    OVERLAY_DEPTH_UNITS * DEPTH_OFFSET_SIGN,
  );
  expect(blended({ depthLayer: 3 }).depthStencil?.depthBias).toBe(
    OVERLAY_DEPTH_UNITS * 3 * DEPTH_OFFSET_SIGN,
  );
});

/**
 * The two terms push the same way, which is the one thing about them a capture had to teach.
 *
 * A polygon offset is a constant plus a slope term, and the slope's sign is not free: given the
 * opposite sign to the constant it *fights* it, and at a grazing angle it wins — the overlay is
 * pushed behind the surface it decorates and disappears. That is what a slope of `+1` did here,
 * on both backends, and the symptom is indistinguishable from a draw call that never ran.
 *
 * Asserted as a relationship instead of as two values, because the values are tuning and the
 * relationship is the contract: whatever the constants become, they may not disagree about which
 * way is forward.
 */
test('the slope term pushes the same way the constant does', () => {
  const depth = blended({ depthLayer: 2 }).depthStencil;
  const bias = depth?.depthBias ?? 0;
  const slope = depth?.depthBiasSlopeScale ?? 0;
  expect(slope, 'a slope of zero cannot clear a fight at a grazing angle').not.toBe(0);
  expect(Math.sign(slope), 'and one that fights the constant hides the overlay').toBe(
    Math.sign(bias),
  );
});

test('a layer beyond the ceiling is clamped rather than dragging a surface through the world', () => {
  expect(blended({ depthLayer: 99 }).depthStencil?.depthBias).toBe(
    blended({ depthLayer: 4 }).depthStencil?.depthBias,
  );
  expect(blended({ depthLayer: -3 }).depthStencil?.depthBias, 'and so is a negative one').toBe(0);
});

/*
 * The instanced variant's block, which is the one that could have shipped a scrambled frame.
 *
 * It declares neither `uModel` nor `uTint` — placement and tint arrive as vertex attributes — so
 * it is shorter than the plain block. What must never differ is where the fields they *do* share
 * live, because the renderer writes them by offset from the plain table.
 *
 * This is asserted rather than trusted because it was wrong once, measured: with `uModel`
 * declared second in the source, the instanced block put `uHasTangents` at 64 against the plain
 * variant's 128, and `uLightViewProj` and `uUvScale` moved with it. Declaring the two optional
 * uniforms last is what fixes it, and nothing else in the file says so.
 */
test('the instanced vertex block omits placement and tint and moves nothing else', () => {
  const plain = flatVertexBindings(false, false, false);
  const instanced = flatVertexBindings(false, false, true);

  expect(instanced.fields.uModel).toBeUndefined();
  expect(instanced.fields.uTint).toBeUndefined();

  for (const field of ['uViewProj', 'uHasTangents', 'uLightViewProj', 'uUvScale']) {
    expect(instanced.fields[field]?.offset).toBe(plain.fields[field]?.offset);
  }
  expect(instanced.uniformSize).toBeLessThan(plain.uniformSize);
});

test('the instanced variant is keyed the way the generator keys it', () => {
  expect(flatVertexKey(false, false, true)).toBe('instanced');
  expect(flatVertexKey(false, false, false)).toBe('none');
});

/*
 * **What lets `writeWind` skip the instanced path safely.**
 *
 * The renderer writes this uniform block by offset, and `flatPass.ts` records what writing a field
 * a variant does not declare costs: the block is shorter, so the write lands on whatever occupies
 * that offset instead — a scrambled frame rather than an error. The instanced variant carries no
 * per-vertex channel, so it declares no wind, and the renderer must not write any for it.
 *
 * If a later change gives the instanced variant a channel, this fails and points at the write.
 */
test('every variant that can bend declares the wind, and the instanced one declares none', () => {
  /* In the view block, which is the pass's: the frame's wind, not the draw's. */
  const wind = ['uWindDirection', 'uWindSpeed', 'uWindGust', 'uWindTime', 'uWindSpatialPhase'];
  const view = (key: string): string[] =>
    Object.keys(
      (FLAT_BINDINGS.flatVert as Record<string, { viewFields?: Record<string, unknown> }>)[key]
        ?.viewFields ?? {},
    );
  for (const key of ['none', 'skinned', 'morphed', 'morphed+skinned']) {
    for (const name of wind) expect(view(key)).toContain(name);
  }
  for (const name of wind) expect(view('instanced')).not.toContain(name);
});

/*
 * **Every switch is in every variant.** The generated WGSL is one string for both values of each:
 * the lit stage branches on five overrides — glass, then `litSwitchesGlsl`'s four — which a pipeline
 * sets from its cache, and on the four shading models', skin's three halves and the lightmap's
 * (`models.ts`), which it sets from its own key, and last on the physical highlight's, from the
 * cache again, after it on a surface overlay's, from the cache too, and on the reflection
 * pass's surface half, from the key, and whether the frame's draws write its maps, from the cache,
 * and on whether a material's maps are placed by the world, whether its layers are blended, and
 * last whether they are picked from shared arrays with looks of their own, all from the cache, and
 * then on the two a draw does without (`lean.ts`), from the key. The
 * moving sun's switch sits after the four, ahead of the shadow lookup that reads it. Every variant
 * declares every one of them, because a pipeline naming an override its
 * module lacks fails validation and drops the frame, the permutations without shadows included,
 * which read the glass switch nowhere. The models and halves are generated off, the lit features on.
 */
test('EVERY LIT VARIANT DECLARES THE THIRTY-SEVEN SWITCHES ITS PIPELINES SET', () => {
  const variants = Object.entries(FLAT_FRAG_WGSL);
  expect(variants.length).toBe(16);
  const switches = [
    'GLASS_SHADOWS',
    'CLUSTERED_LIGHTS',
    'LIGHT_FIXTURES',
    'SURFACE_EFFECTS',
    'DRIFT_LIGHT',
    'MOVING_SUN',
    'SUN_FOURS',
    'MOVING_FOURS',
  ] as const;
  const models = [
    'MODEL_ANISOTROPIC',
    'MODEL_HAIR',
    'MODEL_SKIN',
    'MODEL_EYE',
    'SKIN_SCREEN',
    'SKIN_DIFFUSE',
    'SKIN_ALBEDO',
    'MODEL_LIGHTMAP',
  ] as const;
  for (const [variant, wgsl] of variants) {
    switches.forEach((name, id) => {
      expect(wgsl, `${variant}: ${name}`).toMatch(
        new RegExp(`@id\\(${id}\\) override ${name}: bool = true;`),
      );
    });
    models.forEach((name, k) => {
      expect(wgsl, `${variant}: ${name}`).toMatch(
        new RegExp(`@id\\(${8 + k}\\) override ${name}: bool = false;`),
      );
    });
    expect(wgsl, `${variant}: PHYSICAL_SPECULAR`).toMatch(
      /@id\(16\) override PHYSICAL_SPECULAR: bool = true;/,
    );
    expect(wgsl, `${variant}: MODEL_FINISH`).toMatch(
      /@id\(17\) override MODEL_FINISH: bool = false;/,
    );
    expect(wgsl, `${variant}: MODEL_CUSTOM`).toMatch(
      /@id\(18\) override MODEL_CUSTOM: bool = false;/,
    );
    expect(wgsl, `${variant}: SURFACE_OVERLAY`).toMatch(
      /@id\(19\) override SURFACE_OVERLAY: bool = true;/,
    );
    expect(wgsl, `${variant}: REFLECTION_SURFACE`).toMatch(
      /@id\(20\) override REFLECTION_SURFACE: bool = false;/,
    );
    expect(wgsl, `${variant}: REFLECTION_MAPS`).toMatch(
      /@id\(21\) override REFLECTION_MAPS: bool = true;/,
    );
    expect(wgsl, `${variant}: WORLD_UVS`).toMatch(/@id\(22\) override WORLD_UVS: bool = true;/);
    expect(wgsl, `${variant}: LAYERED`).toMatch(/@id\(23\) override LAYERED: bool = true;/);
    expect(wgsl, `${variant}: LAYER_LOOKS`).toMatch(/@id\(24\) override LAYER_LOOKS: bool = true;/);
    expect(wgsl, `${variant}: SURFACE_DETAIL`).toMatch(
      /@id\(25\) override SURFACE_DETAIL: bool = true;/,
    );
    expect(wgsl, `${variant}: EMISSIVE_FLOW`).toMatch(
      /@id\(26\) override EMISSIVE_FLOW: bool = true;/,
    );
    expect(wgsl, `${variant}: IRIDESCENT_OVERLAY`).toMatch(
      /@id\(27\) override IRIDESCENT_OVERLAY: bool = true;/,
    );
    expect(wgsl, `${variant}: BASE_DECALS`).toMatch(/@id\(28\) override BASE_DECALS: bool = true;/);
    [
      'SURFACE_CUTS',
      'SURFACE_GLASS',
      'SURFACE_EXTRAS',
      'LAMPS',
      'LAMP_KINDS',
      'SURFACE_RELIEF',
      'SURFACE_MIRROR',
      'WEATHER',
    ].forEach((name, k) => {
      expect(wgsl, `${variant}: ${name}`).toMatch(
        new RegExp(`@id\\(${29 + k}\\) override ${name}: bool = true;`),
      );
    });
    const bindings = (FLAT_BINDINGS.flatFrag as Record<string, { overrides?: unknown }>)[variant];
    expect(bindings?.overrides, variant).toEqual({
      GLASS_SHADOWS: 0,
      CLUSTERED_LIGHTS: 1,
      LIGHT_FIXTURES: 2,
      SURFACE_EFFECTS: 3,
      DRIFT_LIGHT: 4,
      MOVING_SUN: 5,
      SUN_FOURS: 6,
      MOVING_FOURS: 7,
      MODEL_ANISOTROPIC: 8,
      MODEL_HAIR: 9,
      MODEL_SKIN: 10,
      MODEL_EYE: 11,
      SKIN_SCREEN: 12,
      SKIN_DIFFUSE: 13,
      SKIN_ALBEDO: 14,
      MODEL_LIGHTMAP: 15,
      PHYSICAL_SPECULAR: 16,
      MODEL_FINISH: 17,
      MODEL_CUSTOM: 18,
      SURFACE_OVERLAY: 19,
      REFLECTION_SURFACE: 20,
      REFLECTION_MAPS: 21,
      WORLD_UVS: 22,
      LAYERED: 23,
      LAYER_LOOKS: 24,
      SURFACE_DETAIL: 25,
      EMISSIVE_FLOW: 26,
      IRIDESCENT_OVERLAY: 27,
      BASE_DECALS: 28,
      SURFACE_CUTS: 29,
      SURFACE_GLASS: 30,
      SURFACE_EXTRAS: 31,
      LAMPS: 32,
      LAMP_KINDS: 33,
      SURFACE_RELIEF: 34,
      SURFACE_MIRROR: 35,
      WEATHER: 36,
    });
  }
});

/*
 * **A lit pipeline reads glass once there is glass to read, and only then.** The switch was set from
 * the profile, so every scene built every lit pipeline with the glass lookups in it — three thousand
 * instructions and their registers on every surface, finding nothing in a world with no pane. On a
 * phone that was the lit pass. Now it is off until the renderer reports a glass caster, and that
 * report rebuilds every lit pipeline with it on, in one swap; a profile with glass shadows off
 * never turns it on at all.
 */
test('A LIT PIPELINE READS GLASS ONLY ONCE ITS CACHE IS TOLD THERE IS GLASS, and never where glass shadows are off', async () => {
  for (const glassShadows of [true, false]) {
    const { device, descriptors } = fakeDevice();
    const cache = new PipelineCache(device, 'bgra8unorm', 1, glassShadows);
    const before = flatPipeline(
      cache,
      device,
      {} as unknown as GPUBindGroupLayout,
      /* A variant with a sun's shadow in it, since without one there is no glass to read and no change. */
      'directionalShadows',
      'flat:s0:u0',
      {},
    );
    expect(switchesOf(descriptors[0]?.fragment), `${glassShadows}, before`).not.toContain(
      'GLASS_SHADOWS',
    );

    await cache.enable('GLASS_SHADOWS');
    if (!glassShadows) {
      expect(descriptors, 'nothing rebuilt where glass shadows are off').toHaveLength(1);
      continue;
    }
    expect(switchesOf(descriptors[1]?.fragment), 'rebuilt with it').toContain('GLASS_SHADOWS');
    expect(cache.peek('flat:s0:u0'), 'and that is the pipeline a draw finds').not.toBe(before);
  }
});

/*
 * **Every switch the lit stage declares is set, from the cache.** Clustering is the profile's and
 * fixed when the cache is made; DriftLight, like fixtures and effects, is off until it is used and
 * then rebuilt on, beside whatever else is already on. The ids are the generator's declaration
 * order, which `litSwitchesGlsl` keeps after glass.
 */
test('A LIT PIPELINE SETS ALL ITS SWITCHES, clustering from the profile and the rest as they are used', async () => {
  const { device, descriptors } = fakeDevice();
  const cache = new PipelineCache(device, 'bgra8unorm', 1, true, true);
  flatPipeline(
    cache,
    device,
    {} as unknown as GPUBindGroupLayout,
    'directionalShadows+environmentProbe+pointShadows',
    'flat:s0:u0',
    {},
  );
  const on = (k: number): string[] => switchesOf(descriptors[k]?.fragment);
  /* Every whole pipeline carries what a lean one goes without: `lean.ts`. */
  expect(on(0)).toEqual([
    'CLUSTERED_LIGHTS',
    'SUN_FOURS',
    'MOVING_FOURS',
    'SURFACE_CUTS',
    'SURFACE_GLASS',
    'SURFACE_EXTRAS',
    'LAMPS',
    'LAMP_KINDS',
  ]);
  await cache.enable('DRIFT_LIGHT');
  expect(on(1)).toEqual([
    'CLUSTERED_LIGHTS',
    'DRIFT_LIGHT',
    'SUN_FOURS',
    'MOVING_FOURS',
    'SURFACE_CUTS',
    'SURFACE_GLASS',
    'SURFACE_EXTRAS',
    'LAMPS',
    'LAMP_KINDS',
  ]);
  /* And each of the rest as it is first used, beside those already on. */
  for (const [k, name] of [
    'WORLD_UVS',
    'MOVING_SUN',
    'LAYERED',
    'LAYER_LOOKS',
    'SURFACE_DETAIL',
    'EMISSIVE_FLOW',
    'IRIDESCENT_OVERLAY',
    'BASE_DECALS',
    'SURFACE_RELIEF',
    'SURFACE_MIRROR',
    'WEATHER',
  ].entries()) {
    await cache.enable(name as Parameters<typeof cache.enable>[0]);
    expect(on(k + 2), name).toContain(name);
    expect(on(k + 2).length, name).toBe(k + 10);
  }
});

/*
 * **A material's model is its pipeline's own switch**, set from the key it was built for and kept
 * through a lit rebuild: a hair pipeline is hair whatever the cache turns on after it, and the
 * standard pipeline beside it is none of them.
 */
test('A MODELLED PIPELINE TURNS ON ITS OWN MODEL AND NO OTHER, and keeps it through a rebuild', async () => {
  const { device, descriptors } = fakeDevice();
  const cache = new PipelineCache(device, 'bgra8unorm', 1, true, true);
  const layout = {} as unknown as GPUBindGroupLayout;
  flatPipeline(
    cache,
    device,
    layout,
    'none',
    'flat:s0:u0|m:hair',
    {},
    false,
    false,
    false,
    true,
    0,
    false,
    'none',
    false,
    false,
    false,
    false,
    'hair',
  );
  flatPipeline(cache, device, layout, 'none', 'flat:s0:u0', {});
  /* And hair's picture has none of itself left for the frame's occlusion to darken: `sceneCoverage.ts`. */
  const blendOf = (k: number) => [...(descriptors[k]?.fragment?.targets ?? [])][0]?.blend;
  expect(blendOf(0)).toBe(SCENE_OPAQUE_OWN_SHADE);
  expect(blendOf(1)).toBeUndefined();
  const models = (k: number) =>
    switchesOf(descriptors[k]?.fragment).filter((name) => name.startsWith('MODEL_'));
  expect(models(0)).toEqual(['MODEL_HAIR']);
  expect(models(1)).toEqual([]);
  await cache.enable('SURFACE_EFFECTS');
  expect(models(2)).toEqual(['MODEL_HAIR']);
  expect(switchesOf(descriptors[2]?.fragment)).toContain('SURFACE_EFFECTS');
});

/*
 * **Skin's two halves under the screen-space blur are two pipelines of their own.** The frame's half
 * turns on `SKIN_SCREEN` and draws as any lit surface does; the diffuse half turns on `SKIN_DIFFUSE`
 * and is the same surface drawn again, so it writes no depth, finds the depth its frame half wrote by
 * equality, and never turns alpha into coverage — its alpha is the blur's profile, not a share. The
 * whole surface turns on neither.
 */
test('A SKIN DRAWS ITS TWO HALVES THROUGH PIPELINES THAT SAY WHICH, the diffuse one finding the depth its frame half wrote', () => {
  const { device, descriptors } = fakeDevice();
  const cache = new PipelineCache(device, 'rgba16float', 4, true, false);
  const layout = {} as unknown as GPUBindGroupLayout;
  for (const half of ['whole', 'scene', 'diffuse'] as const) {
    flatPipeline(
      cache,
      device,
      layout,
      'none',
      `flat:s0:u0|m:skin|${half}`,
      {},
      false,
      false,
      false,
      true,
      0,
      false,
      'none',
      false,
      true,
      false,
      false,
      'skin',
      half,
    );
  }
  const halves = (k: number) => switchesOf(descriptors[k]?.fragment);
  expect(halves(0)).toEqual([
    'SUN_FOURS',
    'MOVING_FOURS',
    'MODEL_SKIN',
    'SURFACE_CUTS',
    'SURFACE_GLASS',
    'SURFACE_EXTRAS',
    'LAMPS',
    'LAMP_KINDS',
  ]);
  expect(halves(1)).toEqual([
    'SUN_FOURS',
    'MOVING_FOURS',
    'MODEL_SKIN',
    'SKIN_SCREEN',
    'SURFACE_CUTS',
    'SURFACE_GLASS',
    'SURFACE_EXTRAS',
    'LAMPS',
    'LAMP_KINDS',
  ]);
  expect(halves(2)).toEqual([
    'SUN_FOURS',
    'MOVING_FOURS',
    'MODEL_SKIN',
    'SKIN_DIFFUSE',
    'SURFACE_CUTS',
    'SURFACE_GLASS',
    'SURFACE_EXTRAS',
    'LAMPS',
    'LAMP_KINDS',
  ]);
  expect(descriptors[1]?.depthStencil?.depthWriteEnabled).toBe(true);
  expect(descriptors[1]?.multisample?.alphaToCoverageEnabled).toBe(true);
  expect(descriptors[2]?.depthStencil?.depthWriteEnabled).toBe(false);
  expect(descriptors[2]?.depthStencil?.depthCompare).toBe('equal');
  expect(descriptors[2]?.multisample?.alphaToCoverageEnabled).toBeUndefined();
});

/*
 * **Every material field the renderer writes is in every layout it writes into.** `materialField`
 * reads an absent name as offset 0, so a uniform renamed in the GLSL, or added there and bound here
 * before `npm run wgsl` ran, writes over the first field of the block and the frame draws on with
 * no error anywhere. Read off the renderer's own source, so a new field is covered the day it is
 * written; checked against all sixteen permutations, because a field one leaves out is one that
 * permutation writes over its neighbour.
 */
test('EVERY MATERIAL FIELD THE WEBGPU RENDERER NAMES IS IN THE MATERIAL BLOCK OF EVERY PERMUTATION', async () => {
  /* Vite's `?raw` carries no type declaration; a variable path keeps TS quiet, as flat.test.ts does. */
  const path = './renderer.ts?raw';
  const source = (await import(/* @vite-ignore */ path)).default as string;
  const names = [...new Set([...source.matchAll(/materialField\('(\w+)'\)/g)].map((m) => m[1]))];
  expect(names, 'the renderer was read').toContain('uNormalStrength');
  for (let bits = 0; bits < 16; bits++) {
    const variant = flatVariant({
      directionalShadows: (bits & 1) !== 0,
      environmentProbe: (bits & 2) !== 0,
      nightEmissive: (bits & 4) !== 0,
      pointShadows: (bits & 8) !== 0,
    });
    /*
     * In the material block and not merely in the stage: a setter marks only the material changed,
     * so a field it writes that sat in the pass's block would reach no draw until the next pass.
     */
    const fields = flatFragmentBindings(variant).materialFields ?? {};
    for (const name of names) {
      expect(
        fields[name as string],
        `${name} in variant ${variant}'s material block`,
      ).toBeDefined();
    }
  }
});

/*
 * **The probe's ceilings are the generated bindings' own.** Counted by hand off the widest variant,
 * `directionalShadows+environmentProbe+pointShadows`: sixteen textures, from the refraction copy to
 * the model map, and twelve samplers once the four the shadow share holds and the two the glass tint
 * share holds are each counted once. The renderer typed seven and four here until it was derived.
 */
test('THE PROBE ASKS A DEVICE FOR THE TEXTURES AND SAMPLERS ITS WIDEST VARIANT BINDS', () => {
  expect(probeStageCeilings()).toEqual({ textures: 16, samplers: 12 });
});

/*
 * **The reflection pass's surface half is the frame's draw again**: the same layout and vertex stage,
 * its own switch on, the two maps as its targets with nothing at the colour's location, and a depth
 * it tests `equal` and never writes — so only what the frame kept writes a material, and the frame's
 * depth is left as the frame left it. The ordinary pipeline beside it has the switch off.
 */
test('THE REFLECTION SURFACE HALF WRITES ITS TWO MAPS AGAINST THE DEPTH THE FRAME WROTE', () => {
  const { device, descriptors } = fakeDevice();
  const cache = new PipelineCache(device, 'bgra8unorm', 1, true, true);
  const layout = {} as unknown as GPUBindGroupLayout;
  flatPipeline(cache, device, layout, 'none', 'flat:s0:u0', {});
  flatPipeline(
    cache,
    device,
    layout,
    'none',
    'flat:s0:u0|rs',
    {},
    false,
    false,
    false,
    true,
    0,
    false,
    'none',
    false,
    false,
    false,
    false,
    null,
    'whole',
    true,
  );
  const [frame, surface] = descriptors;
  expect(switchesOf(frame?.fragment), 'the frame’s own').not.toContain('REFLECTION_SURFACE');
  expect(switchesOf(surface?.fragment), 'the surface half').toContain('REFLECTION_SURFACE');
  expect(surface?.fragment?.targets).toEqual([
    null,
    { format: 'rgba16float' },
    { format: 'rgba16float' },
  ]);
  expect(surface?.depthStencil?.depthWriteEnabled).toBe(false);
  expect(surface?.depthStencil?.depthCompare).toBe('equal');
});

/*
 * **A pipeline gives a value to no constant its text does not read.** Cutting a shader to its switches leaves some
 * of them declared and asked by nobody, and a device whose Dawn is older than Chrome's refuses a value for one, as
 * not found: the native host drew nothing at all on 2026-12-13, while every browser here drew every scene.
 */
test('A LIT PIPELINE GIVES NO VALUE FOR A CONSTANT ITS OWN TEXT DOES NOT READ, whatever is on', async () => {
  const { device, descriptors } = fakeDevice();
  const cache = new PipelineCache(device, 'bgra8unorm', 1, true, true);
  flatPipeline(cache, device, {} as unknown as GPUBindGroupLayout, 'none', 'flat:s0:u0', {});
  for (const name of [
    'DRIFT_LIGHT',
    'WORLD_UVS',
    'LAYERED',
    'BASE_DECALS',
    'GLASS_SHADOWS',
  ] as const) {
    await cache.enable(name);
  }
  expect(descriptors.length).toBe(6);
  const ids = Object.entries(flatFragmentBindings(flatVariant({} as never)).overrides ?? {});
  let given = 0;
  for (const { fragment } of descriptors) {
    if (fragment === undefined) throw new Error('a lit pipeline with no fragment stage');
    const text = (fragment.module as unknown as { code: string }).code;
    for (const [name, id] of ids) {
      const asks = (text.match(new RegExp(`\\b${name}\\b`, 'g')) ?? []).length;
      const value = fragment.constants?.[String(id)];
      expect(value !== undefined, `${name}, named ${asks} times`).toBe(asks > 1);
      if (value !== undefined) given++;
    }
  }
  expect(given, 'and some are still asked, or this says nothing').toBeGreaterThan(0);
});

/*
 * Reading the sun's shadow four texels at a time takes registers, of which an Intel card has few: what overlays, wetness or moving shadows had of it in memory there from 4.35.0 on nothing said but
 * `scripts/intel-registers.ts`, which wants a driver to ask. Which programs have room is `registers.ts`, and that what moves is read singly there is why most do.
 */
test('AN INTEL CARD READS THE SHADOW OF THE SUN FOUR TEXELS AT A TIME WHERE THERE IS ROOM, and every other one everywhere', async () => {
  const variant = flatVariant({ directionalShadows: true } as never);
  const reads = async (
    vendor: string,
    lean: LeanDraw | null,
    ...scene: LitSwitch[]
  ): Promise<string[]> => {
    const { device, descriptors } = fakeDevice();
    Object.assign(device, {
      adapterInfo: { vendor },
      createRenderPipelineAsync: (descriptor: GPURenderPipelineDescriptor) => {
        descriptors.push(descriptor);
        return Promise.resolve({});
      },
    });
    const cache = new PipelineCache(device, 'bgra8unorm');
    for (const name of scene) cache.litSwitches[name] = true;
    for (let frame = 0; frame < LEANS_AFTER_FRAMES; frame++) cache.countFrame();
    const key = `flat:s0:u0${lean === null ? '' : lean.key}`;
    // prettier-ignore
    flatPipeline(cache, device, {} as unknown as GPUBindGroupLayout, variant, key, {}, false, false, false, true, 0, false, 'none',
      false, false, false, false, null, 'whole', false, false, lean);
    await Promise.resolve();
    await Promise.resolve();
    expect(descriptors.length, `${vendor} ${key}`).toBeGreaterThan(0);
    return switchesOf(descriptors.at(-1)?.fragment).filter((name) => name.endsWith('_FOURS'));
  };
  for (const vendor of ['amd', 'apple', 'qualcomm']) {
    expect(await reads(vendor, null), vendor).toEqual(['SUN_FOURS', 'MOVING_FOURS']);
    const overlay = leanDraw(PART.SURFACE_OVERLAY, 'none');
    expect(await reads(vendor, overlay), vendor).toContain('SUN_FOURS');
    expect(await reads(vendor, overlay, 'MOVING_SUN'), vendor).toContain('MOVING_FOURS');
  }
  expect(await reads('intel', null)).toEqual([]);
  expect(await reads('intel', leanDraw(0, 'none'))).toEqual(['SUN_FOURS']);
  expect(await reads('intel', leanDraw(0, 'bare'), 'MOVING_SUN')).toEqual(['SUN_FOURS']);
  expect(await reads('intel', leanDraw(PART.SURFACE_OVERLAY, 'none'))).toEqual([]);
  expect(await reads('intel', leanDraw(0, 'none'), 'WEATHER')).toEqual([]);
});

/*
 * A shader that can throw a pixel away keeps a phone's GPU from rejecting hidden ones early, whether or
 * not it ever does, so what matters is what the device is handed: the text, and not a constant in it.
 */
test('A LEAN PROGRAM CANNOT DISCARD A PIXEL AND HOLDS NO LAMP, where the whole one does both', async () => {
  const { device, descriptors } = fakeDevice();
  (device as { createRenderPipelineAsync?: unknown }).createRenderPipelineAsync = vi.fn(
    (descriptor: GPURenderPipelineDescriptor) => {
      descriptors.push(descriptor);
      return Promise.resolve({});
    },
  );
  const cache = new PipelineCache(device, 'bgra8unorm');
  for (let frame = 0; frame < LEANS_AFTER_FRAMES; frame++) cache.countFrame();
  const layout = {} as unknown as GPUBindGroupLayout;
  const variant = 'directionalShadows+environmentProbe+pointShadows';
  const build = async (lean: LeanDraw | null): Promise<string> => {
    const key = `flat:s0:u0${lean === null ? '' : lean.key}`;
    flatPipeline(
      cache,
      device,
      layout,
      variant,
      key,
      {},
      false,
      false,
      false,
      true,
      0,
      false,
      'none',
      false,
      false,
      false,
      false,
      null,
      'whole',
      false,
      false,
      lean,
    );
    /* Two compile at a time, so each has landed before the next is asked for. */
    await Promise.resolve();
    await Promise.resolve();
    const stage = descriptors.at(-1)?.fragment?.module as { code?: string } | undefined;
    return stage?.code ?? '';
  };
  const whole = await build(null);
  expect(whole).toContain('discard;');
  expect(whole).toContain('fn pointShadow');
  const plain = await build(leanDraw(0, 'all'));
  expect(plain).not.toContain('discard;');
  expect(plain, 'lamps light a plain surface too').toContain('fn pointShadow');
  const bare = await build(leanDraw(0, 'bare'));
  expect(bare, 'a bare lamp still lights').toContain('uLightCount');
  expect(whole, 'where the whole one has rectangles').toContain('fn areaSignedForm');
  expect(bare, 'no rectangle').not.toContain('fn areaSignedForm');
  expect(bare, 'no cone').not.toContain('uLightCone[');
  expect(bare.length).toBeLessThan(plain.length);
  const dark = await build(leanDraw(PART.SURFACE_CUTS, 'none'));
  expect(dark, 'a leaf is cut out in the dark too').toContain('discard;');
  expect(dark).not.toContain('fn pointShadow');
  const both = await build(leanDraw(0, 'none'));
  expect(both).not.toContain('discard;');
  /* Of the text. What is left names every map's read and every switch, which the device folds away, and the sun's shadow, which both have whole. */
  expect(both.length, 'and much of the shader goes').toBeLessThan(whole.length * 0.64);
});
