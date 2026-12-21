import type { SurfaceTextureOptions } from '../../surfaceTexture.ts';
import { SURFACE_EFFECT_TEXELS, packSurfaceEffects } from '../../surfaceEffects.ts';
import { toHalfFloats } from '../../halfFloat.ts';
import { isLightmapTexels } from '../../lightmap.ts';
import type { LightmapTexels } from '../../lightmap.ts';
import { isSceneCaptureTexels } from '../../sceneCapture.ts';
import type { SceneCaptureTexels } from '../../sceneCapture.ts';
import { layerSize, refuseArrayUpdate, sourceSize } from '../../textureSource.ts';
import {
  compressedLayers,
  isCompressedSource,
  planBlocks,
  refuseBlockUpdate,
} from '../../compressedSource.ts';
import type {
  BlockFormat,
  CompressedTextureFormat,
  CompressedTextureSource,
  SurfaceSource,
} from '../../compressedSource.ts';
import { HELD_LIGHT_WGSL, LIGHT_SPREAD_MOST } from '../../shaders/heldLight.ts';
import { createCompressedTexture } from './compressedUpload.ts';
import { copyImageToTexture } from './copyImage.ts';
import type { PipelineCache } from './pipelineCache.ts';
import { shaderModule } from './shaderModules.ts';

/**
 * A caller's image on the device, and the mip chain WebGPU will not build for it.
 *
 * The boundary is `surfaceTexture.ts`'s and is unchanged: the engine ships no image assets and
 * fetches nothing, so what arrives is a `TexImageSource` the consumer already has. This owns
 * the texture and the sampler; where the pixels came from stays the caller's business.
 *
 * **The one real difference from WebGL2 is mipmaps.** `gl.generateMipmap` is a single call and
 * WebGPU has no equivalent at all — a chain is built by rendering each level from the one above
 * it. So this carries a blit pipeline and spends a render pass per level, once, at upload.
 * Everything else is a rename: `UNPACK_FLIP_Y_WEBGL` is `flipY` on the copy, `SRGB8_ALPHA8` is
 * the `-srgb` format suffix, and anisotropy is a sampler field rather than an extension.
 */

const DEFAULT_ANISOTROPY = 4;

/**
 * The blit that fills one mip level from the level above it.
 *
 * A fullscreen triangle from `vertex_index` rather than a quad from a buffer, because this
 * shader is this file's own — it is not generated from GLSL and has no WebGL2 counterpart to
 * stay honest against. `textureSampleLevel` at 0 reads the source view, which is a single level.
 */
const MIP_WGSL = `
struct Varying {
  @builtin(position) position: vec4<f32>,
  @location(0) uv: vec2<f32>,
}

@vertex
fn vertexMain(@builtin(vertex_index) index: u32) -> Varying {
  var out: Varying;
  let x = f32((index << 1u) & 2u);
  let y = f32(index & 2u);
  out.uv = vec2<f32>(x, y);
  out.position = vec4<f32>(x * 2.0 - 1.0, 1.0 - y * 2.0, 0.0, 1.0);
  return out;
}

@group(0) @binding(0) var source: texture_2d<f32>;
@group(0) @binding(1) var samp: sampler;

@fragment
fn fragmentMain(in: Varying) -> @location(0) vec4<f32> {
  return textureSampleLevel(source, samp, in.uv, 0.0);
}
`;

/**
 * The same blit for the first level of a chain whose source is the frame itself, with every texel
 * held to light before it is averaged: see `heldLight.ts`. Four fetches weighted by hand where the
 * sampler weights them above, because a filtered read has already averaged the bad texel in.
 */
const HELD_MIP_WGSL = `${MIP_WGSL}
${HELD_LIGHT_WGSL}
fn lightAt(at: vec2<i32>, last: vec2<i32>) -> vec4<f32> {
  let texel = textureLoad(source, clamp(at, vec2<i32>(0), last), 0);
  return vec4<f32>(heldLight(texel.rgb, ${LIGHT_SPREAD_MOST.toFixed(1)}), texel.a);
}

@fragment
fn heldMain(in: Varying) -> @location(0) vec4<f32> {
  let size = vec2<f32>(textureDimensions(source));
  let last = vec2<i32>(size) - 1;
  let at = in.uv * size - 0.5;
  let corner = vec2<i32>(floor(at));
  let share = fract(at);
  let low = mix(lightAt(corner, last), lightAt(corner + vec2<i32>(1, 0), last), share.x);
  let high =
    mix(lightAt(corner + vec2<i32>(0, 1), last), lightAt(corner + vec2<i32>(1, 1), last), share.x);
  return mix(low, high, share.y);
}
`;

/** How many levels an image of this size has, counting the one it arrives with. */
export function mipLevelCount(width: number, height: number): number {
  return Math.floor(Math.log2(Math.max(width, height))) + 1;
}

/**
 * Somewhere to keep one pipeline per format. `PipelineCache` satisfies it; so does a `Map`.
 *
 * Taken as an interface rather than as the class, because the other caller of the chain below is
 * `@driftengine/ui2d`, which builds its own pipeline from the device and has no cache of the
 * renderer's to hand.
 */
export interface MipPipelines {
  get(key: string, describe: () => GPURenderPipelineDescriptor): GPURenderPipeline;
}

/**
 * Fill every level of a texture from the one above it, which is what WebGPU asks for instead of a
 * call.
 *
 * **`gl.generateMipmap` is one line and WebGPU has no equivalent at all**, so this is the whole of
 * the difference between the two backends for any texture that wants a chain. One encoder, one
 * render pass per level, submitted together, once, at upload.
 *
 * The source view is a **single level**, so the sample cannot read the level being written — that
 * would be one texture bound as an attachment and as a resource at once, which is rejected, and
 * rejected quietly enough to matter.
 *
 * **A free function because there are two callers now.** A surface texture on a mesh has wanted a
 * chain since it existed; a sprite sheet wanted one the day a consumer baked type into an atlas and
 * drew it at a seventh of its authored size. Writing the blit twice would be two statements of one
 * thing, and the second copy is the one that would quietly disagree about the format.
 */
export function generateMipChain(
  device: GPUDevice,
  pipelines: MipPipelines,
  texture: GPUTexture,
  format: GPUTextureFormat,
  levels: number,
  /** How many array layers to fill, each its own chain. One for a plain texture. */
  layers = 1,
): void {
  if (levels < 2) return;
  const pipeline = mipBlitPipeline(device, pipelines, format);
  const sampler = device.createSampler({
    label: 'mip.sampler',
    magFilter: 'linear',
    minFilter: 'linear',
  });
  const encoder = device.createCommandEncoder({ label: 'mip.chain' });
  /* One level of one layer at a time: a render target is a single 2D subresource, and the source
     view is one level of the same layer, so no pass reads what it writes. */
  for (let layer = 0; layer < layers; layer++)
    for (let level = 1; level < levels; level++) {
      const one = { dimension: '2d' as const, baseArrayLayer: layer, arrayLayerCount: 1 };
      const source = texture.createView({ ...one, baseMipLevel: level - 1, mipLevelCount: 1 });
      const target = texture.createView({ ...one, baseMipLevel: level, mipLevelCount: 1 });
      const pass = encoder.beginRenderPass({
        label: `mip.level${level}`,
        colorAttachments: [
          { view: target, loadOp: 'clear', storeOp: 'store', clearValue: [0, 0, 0, 0] },
        ],
      });
      pass.setPipeline(pipeline);
      pass.setBindGroup(
        0,
        device.createBindGroup({
          layout: pipeline.getBindGroupLayout(0),
          entries: [
            { binding: 0, resource: source },
            { binding: 1, resource: sampler },
          ],
        }),
      );
      pass.draw(3);
      pass.end();
    }
  device.queue.submit([encoder.finish()]);
}

/**
 * Cached per format, because the two differ: an `-srgb` target encodes on write, and blitting a
 * linear chain through a pipeline declared for the other one is a gamma error per level.
 */
export function mipBlitPipeline(
  device: GPUDevice,
  pipelines: MipPipelines,
  format: GPUTextureFormat,
  /** Hold each texel to light first, for a level made of the frame itself. See `HELD_MIP_WGSL`. */
  held = false,
): GPURenderPipeline {
  const label = held ? 'surface.mip.held' : 'surface.mip';
  const code = held ? HELD_MIP_WGSL : MIP_WGSL;
  return pipelines.get(`${label}:${format}`, () => ({
    label: `${label}:${format}`,
    layout: 'auto' as const,
    vertex: {
      module: shaderModule(device, { label, code }),
      entryPoint: 'vertexMain',
    },
    fragment: {
      module: shaderModule(device, { label, code }),
      entryPoint: held ? 'heldMain' : 'fragmentMain',
      targets: [{ format }],
    },
    primitive: { topology: 'triangle-list' as const },
  }));
}

/**
 * An image uploaded once and bound per material — or several of one size, as an array's layers.
 * Every surface texture is a `2d-array` view, a plain image an array of one; `surfaceTexture.ts`
 * says why.
 */
export class GpuSurfaceTexture {
  readonly sampler: GPUSampler;

  private texture: GPUTexture | null;
  private current: GPUTextureView;
  private format: GPUTextureFormat;
  /** Whether this is a scene capture's target, which takes the world's format. */
  private readonly capture: boolean;
  private readonly mipmapped: boolean;
  private levels: number;
  private width: number;
  private height: number;
  /** How many images the array holds. */
  readonly layers: number;
  /** The per-layer effects table, or null for a texture given none. See `surfaceEffects.ts`. */
  private effectsTable: GPUTexture | null = null;
  /** Its view, which the flat group binds beside this image when it is a material's albedo. */
  effectsView: GPUTextureView | null = null;
  /** The block format a compressed texture holds, or null for one uploaded from images. */
  private blockFormat: BlockFormat | null;
  /** Whether the image is colour, decoded from sRGB as it is sampled: what blocks swapped in keep. */
  private readonly srgb: boolean;

  constructor(
    private readonly device: GPUDevice,
    private readonly pipelines: PipelineCache,
    source: SurfaceSource | readonly SurfaceSource[] | LightmapTexels | SceneCaptureTexels,
    options: SurfaceTextureOptions = {},
    compressed: readonly CompressedTextureFormat[] = [],
  ) {
    /* A scene capture's target: one empty layer the world is drawn into. See `sceneCapture.ts`. */
    const capture = isSceneCaptureTexels(source) ? source : null;
    this.capture = capture !== null;
    /* A lightmap's page: two layers of bytes, uploaded as they are. See `lightmap.ts`. */
    const baked = isLightmapTexels(source) ? source : null;
    const listed = (
      baked !== null || capture !== null ? [] : Array.isArray(source) ? source : [source]
    ) as readonly SurfaceSource[];
    const blocks = compressedLayers(listed);
    const srgb = (options.colorSpace ?? 'linear') === 'srgb';
    this.srgb = srgb;
    /* `SRGB8_ALPHA8`'s equivalent. Decoded in the sampler, before filtering, which is the only
       place it is correct — `surfaceTexture.ts` makes the argument in full. A capture takes the
       world's own format, which its pass resolves into. */
    this.format =
      capture !== null
        ? pipelines.format
        : srgb && baked === null
          ? 'rgba8unorm-srgb'
          : 'rgba8unorm';
    if (capture !== null) {
      this.layers = 1;
      this.blockFormat = null;
      this.mipmapped = false;
      this.width = capture.width;
      this.height = capture.height;
      this.levels = 1;
      this.texture = this.allocate();
    } else if (baked !== null) {
      /* No chain: a page is read at its own resolution, and a level of it would blend regions. */
      this.layers = baked.layers.length;
      this.blockFormat = null;
      this.mipmapped = false;
      this.width = baked.width;
      this.height = baked.height;
      this.levels = 1;
      this.texture = this.allocate();
      /* A layer at a time, so a page's arrays are uploaded where they lie rather than joined. */
      for (let layer = 0; layer < this.layers; layer++) {
        device.queue.writeTexture(
          { texture: this.texture, origin: [0, 0, layer] },
          baked.layers[layer] as Uint8Array<ArrayBuffer>,
          { bytesPerRow: baked.width * 4, rowsPerImage: baked.height },
          { width: baked.width, height: baked.height, depthOrArrayLayers: 1 },
        );
      }
    } else if (blocks !== null) {
      /* Refused before anything is allocated; the stored chain, or level 0 alone where no chain
         was asked for. See `compressedUpload.ts`. */
      const plan = planBlocks(blocks, srgb, compressed);
      const first = blocks[0] as CompressedTextureSource;
      this.layers = blocks.length;
      this.blockFormat = first.format;
      this.mipmapped = (options.mipmap ?? true) && plan.levels > 1;
      this.width = first.width;
      this.height = first.height;
      this.levels = this.mipmapped ? plan.levels : 1;
      this.texture = createCompressedTexture(device, plan.name, blocks, this.levels);
    } else {
      const sources = listed as readonly TexImageSource[];
      const { width, height } = layerSize(sources);
      this.layers = sources.length;
      this.blockFormat = null;
      this.mipmapped = options.mipmap ?? true;
      this.width = width;
      this.height = height;
      this.levels = this.mipmapped ? mipLevelCount(width, height) : 1;
      this.texture = this.allocate();
    }
    this.current = this.arrayView(this.texture);

    const wrap: GPUAddressMode =
      (options.wrap ?? 'repeat') === 'repeat' ? 'repeat' : 'clamp-to-edge';
    /*
     * Nearest where the caller said their pixels are the subject. `mipmapFilter` stays as it was:
     * the choice is about magnification, and taking the nearest mip *level* as well would trade a
     * smear for a visible pop as the camera pulls back. See `SurfaceTextureOptions.filter`.
     */
    const nearest = options.filter === 'nearest';
    this.sampler = device.createSampler({
      label: 'surface.sampler',
      addressModeU: wrap,
      addressModeV: wrap,
      magFilter: nearest ? 'nearest' : 'linear',
      minFilter: nearest ? 'nearest' : 'linear',
      mipmapFilter: this.mipmapped ? 'linear' : 'nearest',
      /*
       * A sampler field here, where WebGL2 needs `EXT_texture_filter_anisotropic`. **Only legal
       * above 1 when every filter is `linear`**, which is why it is gated on the mip chain — with
       * `mipmapFilter: 'nearest'` a value above 1 is a validation error rather than a nicety — and
       * now on the filter too.
       *
       * **That second gate is a real asymmetry between the backends and not a tidy-up.** WebGL2
       * accepts the anisotropy parameter beside `NEAREST` and simply gets nothing useful from it;
       * WebGPU refuses the sampler outright, and a refused sampler is a bind group that never
       * builds and a frame that draws nothing at all. So a caller asking for nearest gets 1 here
       * and an ignored request there, which is the same picture by two routes.
       */
      maxAnisotropy:
        this.mipmapped && !nearest
          ? Math.max(1, Math.floor(options.anisotropy ?? DEFAULT_ANISOTROPY))
          : 1,
    });

    if (blocks === null && baked === null && capture === null) {
      this.upload(listed as readonly TexImageSource[]);
    }

    /* Half floats, as `renderer.ts` uploads it: filterable, so the ordinary float layout takes it,
       and read by `textureLoad` alone, so the filter never runs. */
    const effects = options.effects ?? [];
    if (effects.length > 0) {
      const table = device.createTexture({
        label: 'surface.effects',
        size: [SURFACE_EFFECT_TEXELS, effects.length],
        format: 'rgba16float',
        usage: 0x4 | 0x2, // TEXTURE_BINDING | COPY_DST
      });
      device.queue.writeTexture(
        { texture: table },
        toHalfFloats(packSurfaceEffects(effects)),
        { bytesPerRow: SURFACE_EFFECT_TEXELS * 8, rowsPerImage: effects.length },
        { width: SURFACE_EFFECT_TEXELS, height: effects.length, depthOrArrayLayers: 1 },
      );
      this.effectsTable = table;
      this.effectsView = table.createView();
    }
  }

  /** A view of every layer, as the shaders' `texture_2d_array` bindings read it. */
  private arrayView(texture: GPUTexture): GPUTextureView {
    return texture.createView({ dimension: '2d-array', arrayLayerCount: this.layers });
  }

  /** The view every binding of this image holds. A new one when `update` changes the size. */
  get view(): GPUTextureView {
    return this.current;
  }

  /** The only layer as a plain 2D view, which a scene capture's pass resolves into. */
  layerView(): GPUTextureView | null {
    return (
      this.texture?.createView({ dimension: '2d', baseArrayLayer: 0, arrayLayerCount: 1 }) ?? null
    );
  }

  /**
   * Replace the pixels, keeping the handle and its sampler.
   *
   * **At the same size, the texture and its view are kept**, so a binding a draw loop already holds
   * stays valid and the swap is a swap rather than a rebuild — the same argument `surfaceTexture.ts`
   * makes. Not a hot path: it re-uploads the whole image and rebuilds the chain.
   *
   * **At another size, a texture of that size replaces it**, which is what WebGL2's `texImage2D`
   * does by itself. This used to keep the old size and copy that much of the new image — its
   * top-left corner, stretched — and a model loader updating a small preview with the real image
   * hit that whenever the preview's decode won the race. The view is new then, and the texture it
   * replaced is handed back rather than destroyed: a draw recorded earlier in this frame may still
   * read it, so the renderer destroys it once nothing can, and drops every binding of the old view.
   *
   * **Blocks replace an image the same way**, at any size: a texture of their format holds them,
   * read in the colour space this one was made for, and the image's is handed back. Refused, as a
   * texture made from them would be, where `compressed` — the formats the device samples — does not
   * take them. The way back is refused: an image cannot replace blocks.
   */
  update(
    source: TexImageSource | CompressedTextureSource,
    compressed: readonly CompressedTextureFormat[] = [],
  ): GPUTexture | null {
    const replaced = this.texture;
    if (replaced === null) return null;
    refuseArrayUpdate(this.layers);
    if (isCompressedSource(source)) {
      const plan = planBlocks([source], this.srgb, compressed);
      this.blockFormat = source.format;
      this.width = source.width;
      this.height = source.height;
      this.levels = this.mipmapped ? plan.levels : 1;
      this.texture = createCompressedTexture(this.device, plan.name, [source], this.levels);
      this.current = this.arrayView(this.texture);
      return replaced;
    }
    refuseBlockUpdate(this.blockFormat);
    const { width, height } = sourceSize(source);
    if (width === this.width && height === this.height) {
      this.upload([source]);
      return null;
    }
    this.width = width;
    this.height = height;
    this.levels = this.mipmapped ? mipLevelCount(width, height) : 1;
    this.texture = this.allocate();
    this.current = this.arrayView(this.texture);
    this.upload([source]);
    return replaced;
  }

  private allocate(): GPUTexture {
    return this.device.createTexture({
      label: 'surface.texture',
      size: [this.width, this.height, this.layers],
      format: this.format,
      mipLevelCount: this.levels,
      /*
       * **`RENDER_ATTACHMENT` is required by `copyExternalImageToTexture`, not by the mip
       * chain**, and the difference matters enough to state.
       *
       * This used to say the flag was there "because building the chain renders into levels 1
       * and below", which is true and is not the reason. The upload itself demands it: Dawn
       * rejects a destination without `CopyDst | RenderAttachment` outright, whatever its mip
       * count. Gating it on `levels > 1` therefore breaks every unmipped texture, and the read
       * of the old comment that led there cost a broken build to disprove.
       *
       * So it cannot be dropped to make a sampled-only allocation, and anything that wants one
       * has to leave `copyExternalImageToTexture` behind and write raw pixels instead, which
       * trades a driver cost for a CPU readback.
       */
      usage: 0x2 | 0x4 | 0x10, // COPY_DST | TEXTURE_BINDING | RENDER_ATTACHMENT
    });
  }

  /**
   * A scene capture made again in the format the world now draws to, after a quality changed while the game runs: the
   * texture it replaced, for the caller to retire after the work already submitted with it, or null where nothing changed.
   */
  refitCapture(format: GPUTextureFormat): GPUTexture | null {
    if (!this.capture || this.format === format || this.texture === null) return null;
    const replaced = this.texture;
    this.format = format;
    this.texture = this.allocate();
    this.current = this.arrayView(this.texture);
    return replaced;
  }

  dispose(): void {
    if (this.texture === null) return;
    this.texture.destroy();
    this.texture = null;
    this.effectsTable?.destroy();
    this.effectsTable = null;
    this.effectsView = null;
  }

  private upload(sources: readonly TexImageSource[]): void {
    const texture = this.texture;
    if (texture === null) return;
    /*
     * **No flip, matching WebGL2 — and this is where the two APIs differ most quietly.**
     *
     * `UNPACK_FLIP_Y_WEBGL` is ignored for an `ImageBitmap` and honoured for a canvas, so that
     * backend flipped one source type and not the other. `copyExternalImageToTexture`'s `flipY`
     * has no such exception and flips both. So a `flipY: true` here was *self*-consistent and
     * disagreed with WebGL2 on exactly the sources `drftLoader` uses for every model texture.
     *
     * The orientation check that passed this backend was run on a canvas alone, where the two
     * agreed. Measure both source types, or a texture pipeline is half tested.
     */
    for (let layer = 0; layer < sources.length; layer++) {
      copyImageToTexture(
        this.device,
        { source: sources[layer] as GPUCopyExternalImageSource, flipY: false },
        { texture, origin: [0, 0, layer] },
        { width: this.width, height: this.height },
      );
    }
    if (this.levels > 1) this.generateMips(texture);
  }

  /**
   * Each level rendered from the one above it, which is what WebGPU asks for instead of a call.
   *
   * One encoder and one pass per level, submitted together. The source view is a single level
   * so the sample cannot read the level being written, which would be the same texture bound as
   * an attachment and a resource at once — rejected, and rejected silently enough to matter.
   */
  private generateMips(texture: GPUTexture): void {
    generateMipChain(this.device, this.pipelines, texture, this.format, this.levels, this.layers);
  }
}
