import { DEPTH_COMPARE } from '../../depthConvention.ts';
import {
  drawsImage,
  fadesAsCard,
  particleShaders,
  type ParticleMaterial,
} from '../../particleMaterial.ts';
import { PARTICLE_WGSL } from './particleShaders.ts';
import { PARTICLE_BINDINGS } from '../../shaders/generated/particle.wgsl.ts';
import { PARTICLE_BLADES, PARTICLE_INDICES, PARTICLE_VERTS } from '../../particleQuad.ts';
import type { ParticleInstances } from '../../particlePool.ts';
import { DEVICE_PARTICLE_FLOATS } from '../../particlePool.ts';
import {
  packSpriteStream,
  SPRITE_FLOATS,
  type ParticleBatchOptions,
  type ParticleBlend,
  type ParticleFacing,
} from '../../particleBatch.ts';
import { resolveParticleCover } from '../../particleCover.ts';
import { createParticleSort, type ParticleSort } from '../../particleSort.ts';
import { DEPTH_FORMAT } from './flatPass.ts';
import type { PipelineCache } from './pipelineCache.ts';
import type { UniformFields } from './scatterPass.ts';
import { shaderModule } from './shaderModules.ts';
import { shadowMapEntries, shadowMapLayout } from './sunShadeBinding.ts';
import { SCENE_ALPHA_COVERS, SCENE_ALPHA_KEEPS } from '../../sceneCoverage.ts';

/**
 * The particle pass: a crossed pair of quads per live particle, rebuilt every frame.
 *
 * **The one pass here whose per-instance data changes entirely every frame**, which is what
 * separates it from `scatter`: foliage is placed once and never touched, and a particle system
 * has nothing that survives a tick.
 */

export const PARTICLE_VERT_FIELDS: UniformFields = PARTICLE_BINDINGS.PARTICLE_VERT.fields;
export const PARTICLE_VERT_SIZE = PARTICLE_BINDINGS.PARTICLE_VERT.uniformSize;

const VERT_BINDING = PARTICLE_BINDINGS.PARTICLE_VERT.uniforms;
/** The sun's map, which a puff asks at each corner. In every material's group, as they share the vertex stage. */
const SUN_MAP = PARTICLE_BINDINGS.PARTICLE_VERT.textures.uSunShadows;
const FRAG_BINDING = PARTICLE_BINDINGS.PARTICLE_SMOKE_FRAG.uniforms;

/** Each material's own fragment block; the three are very different sizes. */
export function particleFragBindings(material: ParticleMaterial): {
  fields: UniformFields;
  size: number;
} {
  const stage =
    material === 'spark'
      ? PARTICLE_BINDINGS.PARTICLE_SPARK_FRAG
      : material === 'mote'
        ? PARTICLE_BINDINGS.PARTICLE_MOTE_FRAG
        : material === 'sprite'
          ? PARTICLE_BINDINGS.PARTICLE_SPRITE_FRAG
          : material === 'puff'
            ? PARTICLE_BINDINGS.PARTICLE_PUFF_FRAG
            : PARTICLE_BINDINGS.PARTICLE_SMOKE_FRAG;
  return { fields: stage.fields as UniformFields, size: stage.uniformSize };
}

const VISIBILITY_VERTEX = 0x1;
const VISIBILITY_FRAGMENT = 0x2;
const USAGE_VERTEX = 0x0020 | 0x0008;
const USAGE_INDEX = 0x0010 | 0x0008;
const USAGE_UNIFORM_DST = 0x0040 | 0x0008;

/**
 * Eleven attributes and eight slots, so the per-instance nine share one buffer.
 *
 * **`maxVertexBuffers` is eight and this shader declares eleven inputs**, so something has to
 * interleave. The per-instance streams are the ones that do: the engine holds them as separate
 * arrays and they are packed into one interleaved buffer per frame, which is a copy the upload
 * was already paying per stream rather than new work.
 *
 * Floats per instance, in the order they are packed: position 3, size 1, spin 1, colour 3,
 * alpha 1, age 1, seed 1, velocity 3, a sprite's frame and half-height 2, and the cover of its own 1, which what a caller's
 * compute wrote (`DEVICE_PARTICLE_FLOATS`) does not have.
 */
const INSTANCE_FLOATS = DEVICE_PARTICLE_FLOATS + 1;

const INSTANCE_ATTRIBUTES: GPUVertexAttribute[] = [
  { shaderLocation: 2, offset: 0, format: 'float32x3' },
  { shaderLocation: 3, offset: 12, format: 'float32' },
  { shaderLocation: 4, offset: 16, format: 'float32' },
  { shaderLocation: 5, offset: 20, format: 'float32x3' },
  { shaderLocation: 6, offset: 32, format: 'float32' },
  { shaderLocation: 7, offset: 36, format: 'float32' },
  { shaderLocation: 8, offset: 40, format: 'float32' },
  { shaderLocation: 9, offset: 44, format: 'float32x3' },
];

export function particleVertexLayouts(isDevices: boolean): GPUVertexBufferLayout[] {
  return [
    {
      /* The cross itself: two floats of corner and one of blade index, built once. */
      arrayStride: 12,
      stepMode: 'vertex',
      attributes: [
        { shaderLocation: 0, offset: 0, format: 'float32x2' },
        { shaderLocation: 1, offset: 8, format: 'float32' },
      ],
    },
    {
      arrayStride: (isDevices ? DEVICE_PARTICLE_FLOATS : INSTANCE_FLOATS) * 4,
      stepMode: 'instance',
      attributes: [
        ...INSTANCE_ATTRIBUTES,
        { shaderLocation: 10, offset: 56, format: isDevices ? 'float32x2' : 'float32x3' },
      ],
    },
  ];
}

/** A particle pool on the device, behind the surface's opaque handle. */
export interface GpuParticles {
  readonly corners: GPUBuffer;
  readonly instances: GPUBuffer;
  readonly indexBuffer: GPUBuffer;
  readonly capacity: number;
  readonly material: ParticleMaterial;
  readonly blend: ParticleBlend;
  /** `uCover` as this batch asks it. See `particleCover.ts`. */
  readonly cover: Float32Array;
  readonly stretchSec: number;
  /** One camera-facing quad, or the world-fixed cross. See `ParticleBatchOptions.facing`. */
  readonly facing: ParticleFacing;
  readonly erosion: number;
  readonly coreGain: number;
  /** Whether the mote fragment stage mixes toward the medium. Ignored by the other materials. */
  readonly fog: boolean;
  /** A sprite's image view, or null for a procedural material. See `ParticleBatchOptions`. */
  readonly texture: GPUTextureView | null;
  readonly cells: readonly [number, number];
  readonly blendCells: boolean;
  readonly softDepth: number;
  readonly cameraFade: number;
  readonly cameraOffset: number;
  /** Room to draw farthest first, where the batch asked. See `particleSort.ts`. */
  readonly order: ParticleSort | null;
  /** The bind group of a material that fades, which holds the frame's depth copy and is rebuilt when that moves. */
  fadeGroup: GPUBindGroup | null;
  fadeGroupDepth: GPUTextureView | null;
  /** Reused every frame; see `packInstances`. */
  readonly staging: Float32Array;
  /** The sprite stream, two floats a particle, before it is woven into `staging`. */
  readonly spriteStaging: Float32Array;
  /**
   * This batch's own uniform buffers, staging and bind group — never shared with another
   * batch of the same material. See the note on `createGpuParticles` for why: two pools of one
   * material legitimately want different `fog`/`erosion`/`coreGain`, and a buffer shared
   * between them would let one draw's `writeBuffer` overwrite what the other's draw call reads.
   */
  readonly vertUniforms: GPUBuffer;
  readonly fragUniforms: GPUBuffer;
  readonly vertStaging: ArrayBuffer;
  readonly vertFloats: Float32Array;
  readonly vertInts: Int32Array;
  readonly fragStaging: ArrayBuffer;
  readonly fragFloats: Float32Array;
  readonly fragInts: Int32Array;
  readonly fields: UniformFields;
  /** The group of a material that does not fade; one that does holds the depth copy, so it is `fadeGroup`. */
  bindGroup: GPUBindGroup | null;
  /** The sun's map as its group holds it: another one, and the group is made again. */
  sunMap: GPUTextureView | null;
  /**
   * The encoder this batch was last drawn into, by the renderer's count, or -1.
   *
   * **A second draw into the same encoder is refused**, because this batch's buffers are written
   * at each draw and every write lands before the encoder runs: both draws would show the second.
   * WebGL2 has no such limit, and a limit one backend has is said, not left to a wrong picture.
   */
  drawnInEncoder: number;
  dispose(): void;
}

/**
 * **Every batch gets its own uniform buffers and bind group, not one shared per material.**
 *
 * They used to be shared, cached once per material and reused by every batch that named it —
 * fine on WebGL2, where `gl.uniform*` and `gl.draw*` run synchronously in call order, so a
 * shared uniform location always holds the value the draw right after it wrote. WebGPU's
 * queue has no such guarantee across *two draws in one frame*: every `drawParticles` call here
 * records into the same open encoder and calls `device.queue.writeBuffer` immediately, but the
 * encoder is not submitted until `endFrame`, so every `writeBuffer` targeting one shared buffer
 * completes before the submitted command buffer runs at all — by the time any of that buffer's
 * draws execute on the GPU, the buffer holds only the *last* JS-side write, not the value each
 * draw call thought it was setting. Two `'mote'` batches in one frame — a near field left
 * `fog` unset and a far one at `{ fog: true }`, exactly what this material exists to let a
 * caller ask for — drew identically, both taking whichever batch's uniforms happened to be
 * written last. The layout is shared per material: it is structural, not data, so nothing about
 * sharing it can go stale mid-frame. The group itself is made at the first draw, which knows the sun's map.
 */
export function createGpuParticles(
  device: GPUDevice,
  capacity: number,
  material: ParticleMaterial,
  blend: ParticleBlend,
  stretchSec: number,
  facing: ParticleFacing,
  erosion: number,
  coreGain: number,
  fog: boolean,
  fragFields: UniformFields,
  fragSize: number,
  sprite: SpriteOptions | null = null,
): GpuParticles {
  /* The cross, built once: two blades of four corners, interleaved with the blade index. */
  const corners = new Float32Array(PARTICLE_VERTS * 3);
  const CORNERS = [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ] as const;
  const indices = new Uint32Array(PARTICLE_INDICES);
  for (let b = 0; b < PARTICLE_BLADES; b++) {
    for (let c = 0; c < 4; c++) {
      const v = b * 4 + c;
      const corner = CORNERS[c] as readonly [number, number];
      corners[v * 3] = corner[0];
      corners[v * 3 + 1] = corner[1];
      corners[v * 3 + 2] = b;
    }
    const base = b * 4;
    const i = b * 6;
    indices[i] = base;
    indices[i + 1] = base + 1;
    indices[i + 2] = base + 2;
    indices[i + 3] = base;
    indices[i + 4] = base + 2;
    indices[i + 5] = base + 3;
  }

  const cornerBuffer = device.createBuffer({
    label: 'particle.corners',
    size: corners.byteLength,
    usage: USAGE_VERTEX,
  });
  device.queue.writeBuffer(cornerBuffer, 0, corners);

  const instances = device.createBuffer({
    label: 'particle.instances',
    size: Math.max(4, capacity * INSTANCE_FLOATS * 4),
    usage: USAGE_VERTEX,
  });

  const indexBuffer = device.createBuffer({
    label: 'particle.indices',
    size: indices.byteLength,
    usage: USAGE_INDEX,
  });
  device.queue.writeBuffer(indexBuffer, 0, indices);

  /* This batch's own uniform buffers and bind group — see the doc comment above for why they
     may not be shared with any other batch, including another one of the same material. */
  const vertUniforms = device.createBuffer({
    label: `particle.vert:${material}`,
    size: PARTICLE_VERT_SIZE,
    usage: USAGE_UNIFORM_DST,
  });
  const fragUniforms = device.createBuffer({
    label: `particle.frag:${material}`,
    size: fragSize,
    usage: USAGE_UNIFORM_DST,
  });
  const vertStaging = new ArrayBuffer(PARTICLE_VERT_SIZE);
  const fragStaging = new ArrayBuffer(fragSize);

  return {
    drawnInEncoder: -1,
    corners: cornerBuffer,
    instances,
    indexBuffer,
    capacity,
    material,
    blend,
    cover: resolveParticleCover({ blend, ...sprite }, new Float32Array(4)),
    stretchSec,
    facing,
    erosion,
    coreGain,
    fog,
    texture: sprite?.texture ?? null,
    cells: sprite?.cells ?? [1, 1],
    blendCells: sprite?.blendCells ?? false,
    softDepth: sprite?.softDepth ?? 0,
    cameraFade: sprite?.cameraFade ?? 0,
    cameraOffset: sprite?.cameraOffset ?? 0,
    order: sprite?.sort === true ? createParticleSort(capacity) : null,
    fadeGroup: null,
    fadeGroupDepth: null,
    staging: new Float32Array(capacity * INSTANCE_FLOATS),
    spriteStaging: new Float32Array(capacity * SPRITE_FLOATS),
    vertUniforms,
    fragUniforms,
    vertStaging,
    vertFloats: new Float32Array(vertStaging),
    vertInts: new Int32Array(vertStaging),
    fragStaging,
    fragFloats: new Float32Array(fragStaging),
    fragInts: new Int32Array(fragStaging),
    fields: fragFields,
    bindGroup: null,
    sunMap: null,
    dispose(): void {
      cornerBuffer.destroy();
      instances.destroy();
      indexBuffer.destroy();
      vertUniforms.destroy();
      fragUniforms.destroy();
    },
  };
}

/**
 * Interleave the live prefix of eight streams into the batch's own staging array.
 *
 * Only `data.count` particles, which is what the pool's compaction guarantees is live, and
 * into an array allocated with the batch — the frame loop may not allocate.
 */
export function packInstances(batch: GpuParticles, data: ParticleInstances): number {
  const n = Math.min(data.count, batch.capacity);
  const out = batch.staging;
  /* The sprite's frame and half-height and the cover, three floats a particle, woven in below. */
  packSpriteStream(data, n, batch.spriteStaging);
  for (let i = 0; i < n; i++) {
    const o = i * INSTANCE_FLOATS;
    const p = i * 3;
    out[o] = data.positions[p] as number;
    out[o + 1] = data.positions[p + 1] as number;
    out[o + 2] = data.positions[p + 2] as number;
    out[o + 3] = data.sizes[i] as number;
    out[o + 4] = data.spins[i] as number;
    out[o + 5] = data.colors[p] as number;
    out[o + 6] = data.colors[p + 1] as number;
    out[o + 7] = data.colors[p + 2] as number;
    out[o + 8] = data.alphas[i] as number;
    out[o + 9] = data.ages[i] as number;
    out[o + 10] = data.seeds[i] as number;
    out[o + 11] = data.velocities[p] as number;
    out[o + 12] = data.velocities[p + 1] as number;
    out[o + 13] = data.velocities[p + 2] as number;
    for (let c = 0; c < SPRITE_FLOATS; c++)
      out[o + 14 + c] = batch.spriteStaging[i * SPRITE_FLOATS + c] as number;
  }
  return n;
}

/** The floats `packInstances` writes per particle, for the caller's upload. */
export const PARTICLE_INSTANCE_FLOATS = INSTANCE_FLOATS;

/** What a batch may ask beyond its material's own numbers, a `'sprite'`'s first. See `ParticleBatchOptions`. */
export interface SpriteOptions extends Pick<ParticleBatchOptions, 'cover' | 'premultipliedImage'> {
  readonly texture: GPUTextureView | null;
  readonly cells: readonly [number, number];
  readonly blendCells: boolean;
  readonly softDepth: number;
  readonly cameraFade: number;
  readonly cameraOffset: number;
  readonly sort: boolean;
}

export function createParticleBindGroupLayout(
  device: GPUDevice,
  fragSize: number,
  material: ParticleMaterial,
): GPUBindGroupLayout {
  const uSprite = imageBinding(material);
  return device.createBindGroupLayout({
    label: `particle.layout:${material}`,
    entries: [
      {
        binding: VERT_BINDING,
        visibility: VISIBILITY_VERTEX,
        buffer: { type: 'uniform', minBindingSize: PARTICLE_VERT_SIZE },
      },
      {
        binding: FRAG_BINDING,
        visibility: VISIBILITY_FRAGMENT,
        buffer: { type: 'uniform', minBindingSize: fragSize },
      },
      ...shadowMapLayout(SUN_MAP, VISIBILITY_VERTEX),
      /* The image, filtered. */
      ...(drawsImage(material)
        ? [
            {
              binding: uSprite.texture,
              visibility: VISIBILITY_FRAGMENT,
              texture: { sampleType: 'float' as const, viewDimension: '2d-array' as const },
            },
            {
              binding: uSprite.sampler,
              visibility: VISIBILITY_FRAGMENT,
              sampler: { type: 'filtering' as const },
            },
          ]
        : []),
      /* And the frame's depth copy, read texel for texel. */
      ...(fadesAsCard(material)
        ? [
            {
              binding: depthBinding(material).texture,
              visibility: VISIBILITY_FRAGMENT,
              texture: { sampleType: 'unfilterable-float' as const },
            },
            {
              binding: depthBinding(material).sampler,
              visibility: VISIBILITY_FRAGMENT,
              sampler: { type: 'non-filtering' as const },
            },
          ]
        : []),
    ],
  });
}

/** Where a material that fades binds the frame's depth: each stage numbers its own. */
function depthBinding(material: ParticleMaterial): { texture: number; sampler: number } {
  const stage =
    material === 'sprite'
      ? PARTICLE_BINDINGS.PARTICLE_SPRITE_FRAG
      : material === 'puff'
        ? PARTICLE_BINDINGS.PARTICLE_PUFF_FRAG
        : PARTICLE_BINDINGS.PARTICLE_SMOKE_FRAG;
  return stage.textures.uDepth;
}
/** And its image, for the same reason. */
const imageBinding = (material: ParticleMaterial): { texture: number; sampler: number } =>
  (material === 'puff'
    ? PARTICLE_BINDINGS.PARTICLE_PUFF_FRAG
    : PARTICLE_BINDINGS.PARTICLE_SPRITE_FRAG
  ).textures.uSprite;

/**
 * The bind group of a batch that fades: its uniforms, a sprite's image, and the frame's depth copy — or any
 * single-sample float texture standing in, where the batch asks for no soft edge.
 */
export function createFadingBindGroup(
  device: GPUDevice,
  layout: GPUBindGroupLayout,
  batch: GpuParticles,
  fragSize: number,
  depth: GPUTextureView,
  linear: GPUSampler,
  nearest: GPUSampler,
  sunMap: GPUTextureView,
  shadowSampler: GPUSampler,
): GPUBindGroup {
  const uSprite = imageBinding(batch.material);
  const at = depthBinding(batch.material);
  return device.createBindGroup({
    label: `particle.bindGroup:${batch.material}`,
    layout,
    entries: [
      { binding: VERT_BINDING, resource: { buffer: batch.vertUniforms, size: PARTICLE_VERT_SIZE } },
      { binding: FRAG_BINDING, resource: { buffer: batch.fragUniforms, size: fragSize } },
      ...shadowMapEntries(SUN_MAP, sunMap, shadowSampler),
      /* By the material and not by whether there is one: smoke that was given an image ignores it. */
      ...(drawsImage(batch.material)
        ? [
            { binding: uSprite.texture, resource: batch.texture as GPUTextureView },
            { binding: uSprite.sampler, resource: linear },
          ]
        : []),
      { binding: at.texture, resource: depth },
      { binding: at.sampler, resource: nearest },
    ],
  });
}

export function createParticleBindGroup(
  device: GPUDevice,
  layout: GPUBindGroupLayout,
  perDraw: GPUBuffer,
  perFrame: GPUBuffer,
  fragSize: number,
  sunMap: GPUTextureView,
  shadowSampler: GPUSampler,
): GPUBindGroup {
  return device.createBindGroup({
    label: 'particle.bindGroup',
    layout,
    entries: [
      { binding: VERT_BINDING, resource: { buffer: perDraw, size: PARTICLE_VERT_SIZE } },
      { binding: FRAG_BINDING, resource: { buffer: perFrame, size: fragSize } },
      ...shadowMapEntries(SUN_MAP, sunMap, shadowSampler),
    ],
  });
}

/** A blend as a pipeline states it: `ParticleBatch.drawTo`'s three, colour for colour. */
function blendState(blend: ParticleBlend): GPUBlendState {
  if (blend === 'additive') {
    return {
      color: { srcFactor: 'src-alpha', dstFactor: 'one', operation: 'add' },
      alpha: SCENE_ALPHA_KEEPS,
    };
  }
  return {
    /* Premultiplied, the stage has multiplied already: see `particleCover.ts`. */
    color: {
      srcFactor: blend === 'premultiplied' ? 'one' : 'src-alpha',
      dstFactor: 'one-minus-src-alpha',
      operation: 'add',
    },
    alpha: SCENE_ALPHA_COVERS,
  };
}

/**
 * The pipeline for one material and blend.
 *
 * **No material writes depth**, which `particleBatch.ts` explains: a soft particle that
 * did would punch a hole in everything drawn after it.
 */
export function particlePipeline(
  cache: PipelineCache,
  device: GPUDevice,
  layout: GPUBindGroupLayout,
  material: ParticleMaterial,
  blend: ParticleBlend,
  /** Drawn from a buffer a caller's own compute wrote, which has a layout of its own. */
  isDevices = false,
): GPURenderPipeline {
  const shaders = particleShaders(PARTICLE_WGSL, material);
  return cache.get(`particle:${material}:${blend}${isDevices ? ':device' : ''}`, () => ({
    label: `particle:${material}`,
    layout: device.createPipelineLayout({ bindGroupLayouts: [layout] }),
    vertex: {
      module: shaderModule(device, { label: 'particle.vert', code: shaders.vertexWgsl }),
      entryPoint: 'main',
      buffers: particleVertexLayouts(isDevices),
    },
    fragment: {
      module: shaderModule(device, {
        label: `particle.frag:${material}`,
        code: shaders.fragmentWgsl,
      }),
      entryPoint: 'main',
      targets: [
        {
          format: cache.format,
          blend: blendState(blend),
        },
      ],
    },
    primitive: { topology: 'triangle-list', cullMode: 'none' },
    multisample: { count: cache.sampleCount },
    depthStencil: { format: DEPTH_FORMAT, depthWriteEnabled: false, depthCompare: DEPTH_COMPARE },
  }));
}
