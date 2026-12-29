import { SCENE_ALPHA_KEEPS } from '../../sceneCoverage.ts';
import { FULLSCREEN_VERT_WGSL } from '../../shaders/generated/fullscreen.wgsl.ts';
import { WATERWET_BINDINGS, WATER_WET_FRAG_WGSL } from '../../shaders/generated/waterWet.wgsl.ts';
import { DEPTH_FORMAT } from './flatPass.ts';
import type { PipelineCache } from './pipelineCache.ts';
import type { UniformFields } from './scatterPass.ts';
import { shaderModule } from './shaderModules.ts';
import { shadowMapEntries, shadowMapLayout } from './sunShadeBinding.ts';
import { WATER_FRAG_FIELDS, WATER_VERT_FIELDS } from './waterPass.ts';

/**
 * The pass over what the water has wetted: one triangle into the frame's own pass, before the sheet that wetted it. What it
 * draws and why it is a pass at all is `shaders/waterWet.ts`'s.
 */

export const WATER_WET_FIELDS: UniformFields = WATERWET_BINDINGS.WATER_WET_FRAG.fields;
export const WATER_WET_SIZE = WATERWET_BINDINGS.WATER_WET_FRAG.uniformSize;

const UNIFORMS = WATERWET_BINDINGS.WATER_WET_FRAG.uniforms;
const DETAIL = WATERWET_BINDINGS.WATER_WET_FRAG.textures.uDetail;
const DEPTH = WATERWET_BINDINGS.WATER_WET_FRAG.textures.uSceneDepth;
const SUN_MAP = WATERWET_BINDINGS.WATER_WET_FRAG.textures.uSunShadows;
const LAMP_MAPS = WATERWET_BINDINGS.WATER_WET_FRAG.textures.uPointShadows;

const VISIBILITY_FRAGMENT = 0x2;

/** What this pass alone is told: everything else it reads is the sea's, which the water's own two blocks hold already. */
const ITS_OWN: readonly string[] = ['uWetReach', 'uWetWas', 'uWetDries'];

/** Where each thing of the sea lies in the water's blocks and in this one, in words: three numbers each, the block first. */
const SEA: readonly (readonly [from: 0 | 1, at: number, into: number, words: number])[] =
  Object.entries(WATER_WET_FIELDS).flatMap(([name, field]) => {
    if (ITS_OWN.includes(name)) return [];
    const from = WATER_FRAG_FIELDS[name] === undefined ? 0 : 1;
    const source = from === 1 ? WATER_FRAG_FIELDS[name] : WATER_VERT_FIELDS[name];
    if (source === undefined) throw new Error(`waterWetPass: the water is never told ${name}`);
    return [[from, source.offset / 4, field.offset / 4, field.size / 4] as const];
  });

/**
 * This pass's block from the two the water was just given, so that the wall and the sea beside it are told of one sea by
 * one list. Bits and not numbers, as a block holds both.
 */
export function wetFromWater(vertex: Int32Array, fragment: Int32Array, out: Int32Array): void {
  for (const [from, at, into, words] of SEA) {
    const source = from === 1 ? fragment : vertex;
    for (let i = 0; i < words; i += 1) out[into + i] = source[at + i] as number;
  }
}

export function createWaterWetLayout(device: GPUDevice): GPUBindGroupLayout {
  return device.createBindGroupLayout({
    label: 'waterWet.layout',
    entries: [
      {
        binding: UNIFORMS,
        visibility: VISIBILITY_FRAGMENT,
        buffer: { type: 'uniform', hasDynamicOffset: true, minBindingSize: WATER_WET_SIZE },
      },
      { binding: DETAIL.texture, visibility: VISIBILITY_FRAGMENT, texture: {} },
      { binding: DETAIL.sampler, visibility: VISIBILITY_FRAGMENT, sampler: {} },
      {
        binding: DEPTH.texture,
        visibility: VISIBILITY_FRAGMENT,
        texture: { sampleType: 'unfilterable-float' },
      },
      {
        binding: DEPTH.sampler,
        visibility: VISIBILITY_FRAGMENT,
        sampler: { type: 'non-filtering' },
      },
      ...shadowMapLayout(SUN_MAP, VISIBILITY_FRAGMENT),
      shadowMapLayout(LAMP_MAPS, VISIBILITY_FRAGMENT)[0] as GPUBindGroupLayoutEntry,
    ],
  });
}

export function createWaterWetGroup(
  device: GPUDevice,
  layout: GPUBindGroupLayout,
  uniforms: GPUBuffer,
  detail: GPUTextureView,
  detailSampler: GPUSampler,
  depth: GPUTextureView,
  depthSampler: GPUSampler,
  sunMap: GPUTextureView,
  lampMaps: GPUTextureView,
  shadowSampler: GPUSampler,
): GPUBindGroup {
  return device.createBindGroup({
    label: 'waterWet.bindGroup',
    layout,
    entries: [
      { binding: UNIFORMS, resource: { buffer: uniforms, size: WATER_WET_SIZE } },
      { binding: DETAIL.texture, resource: detail },
      { binding: DETAIL.sampler, resource: detailSampler },
      { binding: DEPTH.texture, resource: depth },
      { binding: DEPTH.sampler, resource: depthSampler },
      ...shadowMapEntries(SUN_MAP, sunMap, shadowSampler),
      { binding: LAMP_MAPS.texture, resource: lampMaps },
    ],
  });
}

/**
 * What it adds is added and what it leaves of the pixel is its alpha: a wet face darkened and shining, with foam on it. The
 * share of the pixel that is the opaque surface is as it was, since a film on a wall is a layer of the wall.
 */
export function waterWetPipeline(
  cache: PipelineCache,
  device: GPUDevice,
  layout: GPUBindGroupLayout,
): GPURenderPipeline {
  return cache.get('waterWet', () => ({
    label: 'waterWet',
    layout: device.createPipelineLayout({ bindGroupLayouts: [layout] }),
    vertex: {
      module: shaderModule(device, { label: 'post.vert', code: FULLSCREEN_VERT_WGSL }),
      entryPoint: 'main',
    },
    fragment: {
      module: shaderModule(device, { label: 'waterWet.frag', code: WATER_WET_FRAG_WGSL }),
      entryPoint: 'main',
      targets: [
        {
          format: cache.format,
          blend: {
            color: { srcFactor: 'one', dstFactor: 'src-alpha', operation: 'add' },
            alpha: SCENE_ALPHA_KEEPS,
          },
        },
      ],
    },
    primitive: { topology: 'triangle-list', cullMode: 'none' },
    multisample: { count: cache.sampleCount },
    /* The frame's pass has a depth, which a pipeline in it must name, and this covers the picture whatever is in it. */
    depthStencil: { format: DEPTH_FORMAT, depthWriteEnabled: false, depthCompare: 'always' },
  }));
}
