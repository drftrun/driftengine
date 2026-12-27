/**
 * The WebGPU half of the sprite pass: a pipeline for each kind of target, and for each draw of a frame an instance buffer
 * and a bind group per slot.
 */

import {
  SPRITE_BINDINGS,
  SPRITE_FRAG_WGSL,
  SPRITE_VERT_WGSL,
} from './shaders/generated/sprite.wgsl.ts';
import { SPRITE_FLOATS } from './spriteBatch.ts';
import type { SpriteBatch } from './spriteBatch.ts';
/*
 * **The first runtime import this package takes from the engine, and it was measured before it was
 * taken.** Everything else here is `import type`, which erases, so `ui2d` has had no runtime edge
 * to `core` at all — and a value import from a barrel is how a package quietly acquires the whole
 * of another one. Bundled alone, with the import and with it stubbed out: **32,801 against 31,031
 * raw and 11,777 against 11,163 gzipped**, so 614 gzipped bytes, which is the blit and its shader
 * and nothing else. The alternative was a second copy of the mip blit living here, and the second
 * copy is the one that ends up disagreeing about the colour space.
 */
import {
  CANVAS_ALPHA_COVERS,
  SCENE_ALPHA_COVERS,
  copyImageToTexture,
  generateMipChain,
  mipLevelCount,
  type MipPipelines,
} from '@driftengine/core';
import type { SpriteImage, SpriteTextureOptions } from './spriteTexture.ts';

const VERT = SPRITE_BINDINGS.SPRITE_VERT;
const FRAG = SPRITE_BINDINGS.SPRITE_FRAG;

const STRIDE = SPRITE_FLOATS * 4;
const STAGE_VERTEX = 1; // GPUShaderStage.VERTEX
const STAGE_FRAGMENT = 2; // GPUShaderStage.FRAGMENT
const UNIFORM_COPY_DST = 64 | 8; // GPUBufferUsage.UNIFORM | COPY_DST
const VERTEX_COPY_DST = 32 | 8; // GPUBufferUsage.VERTEX | COPY_DST
const TEXTURE_USAGE = 4 | 2 | 16; // TEXTURE_BINDING | COPY_DST | RENDER_ATTACHMENT

export interface GpuSpriteSlot {
  readonly label: string;
  readonly texture: GPUTexture;
  readonly view: GPUTextureView;
  readonly sampler: GPUSampler;
  /** The texture with the buffers of each draw of a frame, by the number `keepGpuSprites` answers. */
  readonly groups: GPUBindGroup[];
  /** Kept so a partial update can rebuild the chain it overwrote part of. */
  readonly format: GPUTextureFormat;
  readonly levels: number;
}

/** What one draw of a frame shows, as it was where the draw was asked for. */
export interface GpuSpriteDraw {
  readonly vertexUniforms: GPUBuffer;
  readonly fragmentUniforms: GPUBuffer;
  readonly instances: GPUBuffer;
  runs: Int32Array;
  runCount: number;
}

/** Pipelines by colour format, then depth format, then sample count: a lookup that allocates nothing. */
type PipelinesByTarget = Map<
  GPUTextureFormat,
  Map<GPUTextureFormat, Map<number, GPURenderPipeline>>
>;

export interface GpuSprites {
  /**
   * One pipeline per pass the sprites have been drawn into, chosen at the draw by
   * `spritePipelineFor`. A pipeline must match its pass's attachments exactly, and a 2D layer is
   * drawn in the frame and over it, which are two different passes: the scene's target at the
   * scene's samples, and the canvas at one.
   */
  readonly pipelines: PipelinesByTarget;
  readonly pipelineLayout: GPUPipelineLayout;
  readonly vertexModule: GPUShaderModule;
  readonly fragmentModule: GPUShaderModule;
  readonly label: string;
  readonly layout: GPUBindGroupLayout;
  readonly capacity: number;
  /** One for each draw of a frame, as many as a frame ever had: the first with the pass, the rest as they are needed. */
  readonly draws: GpuSpriteDraw[];
  /** How many of them are taken in the round that is on. See `PassDefinition.keepDraw`. */
  used: number;
  round: number | null;
  readonly samplers: {
    readonly nearest: GPUSampler;
    readonly linear: GPUSampler;
    readonly nearestMip: GPUSampler;
    readonly linearMip: GPUSampler;
  };
  /** One mip-blit pipeline per format, built on first use. See `generateMipChain`. */
  readonly mipPipelines: MipPipelines;
  readonly slots: (GpuSpriteSlot | null)[];
  readonly vertexScratch: ArrayBuffer;
  readonly vertexFloats: Float32Array;
  readonly fragmentScratch: ArrayBuffer;
  readonly fragmentFloats: Float32Array;
  readonly fragmentInts: Int32Array;
}

function spriteDraw(device: GPUDevice, label: string, capacity: number): GpuSpriteDraw {
  return {
    vertexUniforms: device.createBuffer({
      label: `${label}.vertexUniforms`,
      size: VERT.uniformSize,
      usage: UNIFORM_COPY_DST,
    }),
    fragmentUniforms: device.createBuffer({
      label: `${label}.fragmentUniforms`,
      size: FRAG.uniformSize,
      usage: UNIFORM_COPY_DST,
    }),
    instances: device.createBuffer({
      label: `${label}.instances`,
      size: capacity * STRIDE,
      usage: VERTEX_COPY_DST,
    }),
    runs: new Int32Array(0),
    runCount: 0,
  };
}

export function createGpuSprites(
  device: GPUDevice,
  format: GPUTextureFormat,
  depthFormat: GPUTextureFormat,
  samples: number,
  capacity: number,
  slots: number,
  label: string,
): GpuSprites {
  const layout = device.createBindGroupLayout({
    label: `${label}.layout`,
    entries: [
      { binding: VERT.uniforms, visibility: STAGE_VERTEX, buffer: { type: 'uniform' } },
      { binding: FRAG.uniforms, visibility: STAGE_FRAGMENT, buffer: { type: 'uniform' } },
      {
        binding: FRAG.textures.uSpriteTexture.texture,
        visibility: STAGE_FRAGMENT,
        texture: { sampleType: 'float' },
      },
      {
        binding: FRAG.textures.uSpriteTexture.sampler,
        visibility: STAGE_FRAGMENT,
        sampler: { type: 'filtering' },
      },
    ],
  });

  const pipelineLayout = device.createPipelineLayout({ bindGroupLayouts: [layout] });
  const vertexModule = device.createShaderModule({
    label: `${label}.vert`,
    code: SPRITE_VERT_WGSL,
  });
  const fragmentModule = device.createShaderModule({
    label: `${label}.frag`,
    code: SPRITE_FRAG_WGSL,
  });

  const vertexScratch = new ArrayBuffer(VERT.uniformSize);
  const fragmentScratch = new ArrayBuffer(FRAG.uniformSize);

  const sprites: GpuSprites = {
    pipelines: new Map(),
    pipelineLayout,
    vertexModule,
    fragmentModule,
    label,
    layout,
    capacity,
    draws: [spriteDraw(device, label, capacity)],
    used: 0,
    round: null,
    samplers: {
      nearest: device.createSampler({ label: `${label}.nearest` }),
      linear: device.createSampler({
        label: `${label}.linear`,
        magFilter: 'linear',
        minFilter: 'linear',
      }),
      /*
       * The mipmapped pair. `mipmapFilter` is the level blend and is `linear` in both, because
       * that is minification; `magFilter` is what `filter` was asked about. Four samplers rather
       * than two because the questions are independent, and the same split `SurfaceTexture` makes.
       */
      nearestMip: device.createSampler({
        label: `${label}.nearestMip`,
        mipmapFilter: 'linear',
      }),
      linearMip: device.createSampler({
        label: `${label}.linearMip`,
        magFilter: 'linear',
        minFilter: 'linear',
        mipmapFilter: 'linear',
      }),
    },
    mipPipelines: mipPipelineCache(device),
    slots: new Array<null>(slots).fill(null),
    vertexScratch,
    vertexFloats: new Float32Array(vertexScratch),
    fragmentScratch,
    fragmentFloats: new Float32Array(fragmentScratch),
    fragmentInts: new Int32Array(fragmentScratch),
  };
  /* The frame's own target, built now, so the common case compiles before its first draw. */
  spritePipelineFor(device, sprites, format, depthFormat, samples);
  return sprites;
}

/**
 * The pipeline for a pass with these attachments, built the first time it is asked for.
 *
 * Chosen at the draw from what the pass is (`PassContext.format`, `depthFormat`, `samples`), so a
 * 2D layer drawn over the finished frame, on the canvas at one sample, is not refused for having
 * been built for the scene target. A lookup through three maps on every later draw, no allocation.
 */
export function spritePipelineFor(
  device: GPUDevice,
  sprites: GpuSprites,
  format: GPUTextureFormat,
  depthFormat: GPUTextureFormat,
  samples: number,
  /** Whether it lands on a canvas over a page: see `PassContext.coversCanvas`. */
  coversCanvas = false,
): GPURenderPipeline {
  let byDepth = sprites.pipelines.get(format);
  if (byDepth === undefined) {
    byDepth = new Map();
    sprites.pipelines.set(format, byDepth);
  }
  let bySamples = byDepth.get(depthFormat);
  if (bySamples === undefined) {
    bySamples = new Map();
    byDepth.set(depthFormat, bySamples);
  }
  /* A count is never negative, so its negative is the same attachments over a page. */
  const key = coversCanvas ? -samples : samples;
  const found = bySamples.get(key);
  if (found !== undefined) return found;
  const pipeline = device.createRenderPipeline({
    label: `${sprites.label}:${format}x${samples}`,
    layout: sprites.pipelineLayout,
    vertex: {
      module: sprites.vertexModule,
      entryPoint: 'main',
      buffers: [
        {
          arrayStride: STRIDE,
          stepMode: 'instance',
          attributes: [
            { shaderLocation: 0, offset: 0, format: 'float32x4' },
            { shaderLocation: 1, offset: 16, format: 'float32x4' },
            { shaderLocation: 2, offset: 32, format: 'float32x4' },
            { shaderLocation: 3, offset: 48, format: 'float32x2' },
          ],
        },
      ],
    },
    fragment: {
      module: sprites.fragmentModule,
      entryPoint: 'main',
      targets: [
        {
          format,
          /* Premultiplied `over`, matching the WebGL2 half exactly; a sprite covers the scene's
             surface by its alpha, so occlusion behind it does not darken it. */
          blend: {
            color: { srcFactor: 'one', dstFactor: 'one-minus-src-alpha', operation: 'add' },
            alpha: coversCanvas ? CANVAS_ALPHA_COVERS : SCENE_ALPHA_COVERS,
          },
        },
      ],
    },
    /*
     * Nothing is culled: a sprite is mirrored by giving it a negative width, which reverses its
     * winding, and a character facing left is exactly that.
     */
    primitive: { topology: 'triangle-list', cullMode: 'none' },
    multisample: { count: samples },
    /*
     * Neither tested nor written. The 2D layer's order *is* its layering — there is no z to sort
     * by — and a pass that depth-tested would let whatever 3D geometry is in the frame punch holes
     * in an overlay drawn over it. Declared all the same, because a pipeline in a render pass that
     * has a depth attachment must name its format.
     */
    depthStencil: { format: depthFormat, depthWriteEnabled: false, depthCompare: 'always' },
  });
  bySamples.set(key, pipeline);
  return pipeline;
}

/**
 * One pipeline per format, kept on the sprite pass rather than in the renderer's cache.
 *
 * The renderer's `PipelineCache` is not reachable from a contributed pass, and the chain builder
 * takes an interface for exactly that reason. A `Map` is the whole of what is needed: there are at
 * most two formats here, and they are built once each.
 */
function mipPipelineCache(device: GPUDevice): MipPipelines {
  const built = new Map<string, GPURenderPipeline>();
  return {
    get(key: string, describe: () => GPURenderPipelineDescriptor): GPURenderPipeline {
      const existing = built.get(key);
      if (existing !== undefined) return existing;
      const pipeline = device.createRenderPipeline(describe());
      built.set(key, pipeline);
      return pipeline;
    },
  };
}

export function setGpuSpriteTexture(
  device: GPUDevice,
  sprites: GpuSprites,
  slot: number,
  source: SpriteImage,
  options: SpriteTextureOptions,
): void {
  const previous = sprites.slots[slot];
  if (previous !== null && previous !== undefined) previous.texture.destroy();
  const format: GPUTextureFormat =
    options.colorSpace === 'linear' ? 'rgba8unorm' : 'rgba8unorm-srgb';
  /* One level unless a chain was asked for. `TEXTURE_USAGE` already carries RENDER_ATTACHMENT,
     which is what the blit needs to draw into each level. */
  const levels = options.mipmap === true ? mipLevelCount(source.width, source.height) : 1;
  const texture = device.createTexture({
    label: `ui2d.sprite.${slot}`,
    size: [source.width, source.height],
    format,
    mipLevelCount: levels,
    usage: TEXTURE_USAGE,
  });
  /*
   * **No flip, matching WebGL2** — `surfaceTexture.ts` carries the whole argument and the bug it
   * came from: `UNPACK_FLIP_Y_WEBGL` is ignored for an `ImageBitmap` and honoured for a canvas, so
   * a `flipY: true` here would be self-consistent and disagree with the other backend on exactly
   * the source type most callers use.
   */
  copyImageToTexture(
    device,
    { source: source as GPUCopyExternalImageSource, flipY: false },
    { texture },
    { width: source.width, height: source.height },
  );
  /* After the copy, which is the only order that works: every level is rendered from the one above
     it, and level 0 has to hold the image before the chain can be built from it. */
  generateMipChain(device, sprites.mipPipelines, texture, format, levels);
  const linear = options.filter === 'linear';
  const sampler =
    levels > 1
      ? linear
        ? sprites.samplers.linearMip
        : sprites.samplers.nearestMip
      : linear
        ? sprites.samplers.linear
        : sprites.samplers.nearest;
  holdSlot(device, sprites, slot, {
    label: `ui2d.sprite.${slot}.bindGroup`,
    texture,
    view: texture.createView(),
    sampler,
    groups: [],
    format,
    levels,
  });
}

/** Put a texture in a slot, with the bind group of a frame's first draw made now, before there is a frame to make it in. */
function holdSlot(device: GPUDevice, sprites: GpuSprites, slot: number, held: GpuSpriteSlot): void {
  sprites.slots[slot] = held;
  groupFor(device, sprites, held, 0);
}

/** A slot's texture with the buffers of one draw of a frame. */
function groupFor(
  device: GPUDevice,
  sprites: GpuSprites,
  slot: GpuSpriteSlot,
  at: number,
): GPUBindGroup {
  const known = slot.groups[at];
  if (known !== undefined) return known;
  const draw = sprites.draws[at] as GpuSpriteDraw;
  const group = device.createBindGroup({
    label: slot.label,
    layout: sprites.layout,
    entries: [
      { binding: VERT.uniforms, resource: { buffer: draw.vertexUniforms } },
      { binding: FRAG.uniforms, resource: { buffer: draw.fragmentUniforms } },
      { binding: FRAG.textures.uSpriteTexture.texture, resource: slot.view },
      { binding: FRAG.textures.uSpriteTexture.sampler, resource: slot.sampler },
    ],
  });
  slot.groups[at] = group;
  return group;
}

/**
 * Copy one rectangle of `source` into the slot's texture at the same place, keeping the texture and
 * its bind group: the WebGPU half of `SpritePass.updateTexture`, which checks that the slot holds a
 * texture of `source`'s size before it calls this, and has clipped the rectangle to it.
 *
 * **Why this exists.** `setGpuSpriteTexture` destroys the slot's texture, makes it again at full size
 * and copies the whole image in, so an atlas painted one picture at a time sent every texel of the
 * atlas for each picture: measured by a consumer at about 100 ms for a 5120-texel side. This sends
 * the rectangle. A chain, where the slot has one, is rendered again from level zero, because a lower
 * level mixes the texels just replaced with their neighbours; that is GPU work rather than an upload.
 *
 * **Ordered like `setTexture`, on the queue**: a copy issued after a draw that reads the slot was
 * recorded, and before that frame is submitted, is what the draw sees. Paint before `drawPass`.
 */
export function updateGpuSpriteTexture(
  device: GPUDevice,
  sprites: GpuSprites,
  slot: number,
  source: SpriteImage,
  x: number,
  y: number,
  width: number,
  height: number,
): void {
  const held = sprites.slots[slot];
  if (held === null || held === undefined) return;
  /* Refilled rather than built: a timer's digits are an update every frame. */
  COPY_SOURCE.source = source as GPUCopyExternalImageSource;
  COPY_ORIGIN.x = x;
  COPY_ORIGIN.y = y;
  COPY_TARGET.texture = held.texture;
  COPY_SIZE.width = width;
  COPY_SIZE.height = height;
  copyImageToTexture(device, COPY_SOURCE, COPY_TARGET, COPY_SIZE);
  /* Let go of the caller's canvas until the next copy, rather than holding it alive here. */
  COPY_SOURCE.source = EMPTY_SOURCE;
  generateMipChain(device, sprites.mipPipelines, held.texture, held.format, held.levels);
}

/* The one origin both ends of the copy share: a rectangle lands where it was in the image. */
const COPY_ORIGIN = { x: 0, y: 0 };
const EMPTY_SOURCE = null as unknown as GPUCopyExternalImageSource;
const COPY_SOURCE: {
  source: GPUCopyExternalImageSource;
  origin: typeof COPY_ORIGIN;
  flipY: boolean;
} = { source: EMPTY_SOURCE, origin: COPY_ORIGIN, flipY: false };
const COPY_TARGET: { texture: GPUTexture; origin: typeof COPY_ORIGIN } = {
  texture: null as unknown as GPUTexture,
  origin: COPY_ORIGIN,
};
const COPY_SIZE = { width: 0, height: 0 };

/** The same one white texel, written straight into a texture. See the WebGL2 half for why. */
export function setGpuWhiteTexture(device: GPUDevice, sprites: GpuSprites, slot: number): void {
  const texture = device.createTexture({
    label: 'ui2d.sprite.white',
    size: [1, 1],
    /* Not `-srgb`: 255 is 255 either way, and a linear format says so without a decode. */
    format: 'rgba8unorm',
    usage: TEXTURE_USAGE,
  });
  device.queue.writeTexture(
    { texture },
    new Uint8Array([255, 255, 255, 255]),
    { bytesPerRow: 4 },
    [1, 1],
  );
  holdSlot(device, sprites, slot, {
    label: 'ui2d.sprite.white.bindGroup',
    texture,
    view: texture.createView(),
    sampler: sprites.samplers.nearest,
    groups: [],
    format: 'rgba8unorm',
    levels: 1,
  });
}

/**
 * Keep what a batch holds and the transform in `vertexScratch`, for a draw of this frame, and answer the number to draw it
 * by. `round` as `PassDefinition.keepDraw` has it; null writes over what was kept first, for a draw nobody asked to keep.
 *
 * **Buffers for each draw and not for the pass**: what is written to one is there before anything recorded runs, so two
 * draws of a frame that wrote the same both showed the second.
 */
export function keepGpuSprites(
  device: GPUDevice,
  sprites: GpuSprites,
  round: number | null,
  batch: SpriteBatch,
): number {
  if (round === null || round !== sprites.round) sprites.used = 0;
  sprites.round = round;
  const at = sprites.used;
  sprites.used += 1;
  const kept = (sprites.draws[at] ??= spriteDraw(device, sprites.label, sprites.capacity));
  const numbers = batch.runCount * 3;
  if (kept.runs.length < numbers) kept.runs = new Int32Array(batch.runs.length);
  for (let i = 0; i < numbers; i += 1) kept.runs[i] = batch.runs[i] as number;
  kept.runCount = batch.runCount;
  device.queue.writeBuffer(kept.vertexUniforms, 0, sprites.vertexScratch);
  device.queue.writeBuffer(
    kept.instances,
    0,
    batch.instances.buffer,
    batch.instances.byteOffset,
    batch.count * STRIDE,
  );
  return at;
}

/** Draw what was kept as `at`, with the grade in `fragmentScratch`. */
export function drawGpuSprites(
  device: GPUDevice,
  pass: GPURenderPassEncoder,
  sprites: GpuSprites,
  at: number,
  /** The pipeline for this pass's attachments: `spritePipelineFor`. */
  pipeline: GPURenderPipeline,
): void {
  const kept = sprites.draws[at];
  if (kept === undefined) return;
  device.queue.writeBuffer(kept.fragmentUniforms, 0, sprites.fragmentScratch);
  pass.setPipeline(pipeline);
  for (let run = 0; run < kept.runCount; run += 1) {
    const slot = sprites.slots[kept.runs[run * 3] as number];
    if (slot === null || slot === undefined) continue;
    const first = kept.runs[run * 3 + 1] as number;
    const count = kept.runs[run * 3 + 2] as number;
    pass.setBindGroup(0, groupFor(device, sprites, slot, at));
    /*
     * The run's offset goes into the vertex buffer binding rather than into `firstInstance`,
     * which is the one place the two backends can be made to do the same arithmetic: WebGL2 has
     * no base-instance call at all and re-points its attributes the same way.
     */
    pass.setVertexBuffer(0, kept.instances, first * STRIDE, count * STRIDE);
    pass.draw(6, count);
  }
}

export function disposeGpuSprites(sprites: GpuSprites): void {
  for (const kept of sprites.draws) {
    kept.vertexUniforms.destroy();
    kept.fragmentUniforms.destroy();
    kept.instances.destroy();
  }
  for (const slot of sprites.slots) if (slot !== null) slot.texture.destroy();
}
