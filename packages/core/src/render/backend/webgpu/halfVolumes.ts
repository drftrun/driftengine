/**
 * Light volumes marched at half the frame's size on WebGPU, and each run of them added back to the frame by depth:
 * `RenderQuality.lightVolumeHalfResolution`.
 *
 * The other backend's twin is `render/lightVolumeHalf.ts`, whose header says what this gives up and why a beam allows
 * it. Here a volume marches in a pass of its own, into a target of half the frame's size that the first of a run clears
 * to "nothing added, all let through", and the renderer adds the run to the frame as the first draw of its next frame
 * pass: under whatever is drawn after the beam, as the full-size volume was. The composite is the global medium's own
 * upsample (`MEDIUM_UPSAMPLE_FRAG_WGSL`), with a uniform buffer of its own, because a queue write to the medium's would
 * hand both composites of a frame whichever was written last.
 *
 * **Inside the frame pass and not a pass of its own**, which was measured: as its own pass at 2520 by 1575 with four
 * samples it cost 0.141 ms against the 0.12 ms the one beam of `gilded-chamber` spent marching at full size, because a
 * pass that loads and resolves a multisampled frame pays for every pixel of it whatever it draws.
 */
import { mat4 } from 'gl-matrix';
import type { ReadonlyMat4 } from 'gl-matrix';
import { mediumTargetSize } from '../../globalMedium.ts';
import { FULLSCREEN_VERT_WGSL } from '../../shaders/generated/fullscreen.wgsl.ts';
import { DEPTH_FORMAT } from './flatPass.ts';
import type { PipelineCache } from './pipelineCache.ts';
import {
  MEDIUM_TRANSMIT_BLEND,
  MEDIUM_UPSAMPLE_FIELDS,
  MEDIUM_UPSAMPLE_FRAG_WGSL,
  MEDIUM_UPSAMPLE_SIZE,
  MEDIUM_UPSAMPLE_TEXTURES,
  MEDIUM_UPSAMPLE_UNIFORMS,
} from './postPass.ts';
import { shaderModule } from './shaderModules.ts';
import type { Bounds } from '../../../math/bounds.ts';
import { emptyRect, rectPixels, volumeScreenRect, widenRect } from '../../volumeRect.ts';

/** Pixels the composite's rectangle is widened by: the upsample reads the half-size texels around a pixel. */
const PAD = 4;

/** RENDER_ATTACHMENT | TEXTURE_BINDING. */
const USAGE_TARGET = 0x10 | 0x4;
/** UNIFORM | COPY_DST. */
const USAGE_UNIFORM_DST = 0x0040 | 0x0008;

export class GpuHalfVolumes {
  /** Whether volumes were marched since the run was last added to the frame. */
  held = false;
  /** What the run covers on screen (see `volumeRect.ts`), or the whole screen where a hull stands around the eye. */
  private readonly run = new Float32Array(4);
  private readonly rect = new Float32Array(4);
  private readonly pixels = new Int32Array(4);
  private whole = false;
  private target: GPUTexture | null = null;
  private view: GPUTextureView | null = null;
  private frameWidth = 0;
  private frameHeight = 0;
  private width = 1;
  private height = 1;
  private readonly uniforms: GPUBuffer;
  private readonly staging = new ArrayBuffer(MEDIUM_UPSAMPLE_SIZE);
  private readonly floats = new Float32Array(this.staging);
  private readonly ints = new Int32Array(this.staging);
  private group: GPUBindGroup | null = null;
  private groupDepth: GPUTextureView | null = null;
  private readonly invProjection = mat4.create();
  private readonly clear: GPUColorDict = { r: 0, g: 0, b: 0, a: 1 };

  constructor(
    private readonly device: GPUDevice,
    private readonly layout: GPUBindGroupLayout,
  ) {
    this.uniforms = device.createBuffer({
      label: 'volume.halfUpsampleUniforms',
      size: MEDIUM_UPSAMPLE_SIZE,
      usage: USAGE_UNIFORM_DST,
    });
  }

  /**
   * Open the pass the next volume marches in, at half the frame's size; the first of a run clears it. Made on first use
   * and remade when the frame's size changes, which is not every frame.
   */
  begin(
    encoder: GPUCommandEncoder,
    frameWidth: number,
    frameHeight: number,
    timestampWrites: GPURenderPassTimestampWrites | undefined,
    bounds: Bounds,
    model: ReadonlyMat4,
    viewProjection: ReadonlyMat4,
  ): GPURenderPassEncoder {
    const view = this.ensure(frameWidth, frameHeight);
    if (!this.held) {
      emptyRect(this.run);
      this.whole = false;
    }
    if (!this.whole) {
      if (volumeScreenRect(bounds, model, viewProjection, this.rect))
        widenRect(this.run, this.rect);
      else this.whole = true;
    }
    const pass = encoder.beginRenderPass({
      label: 'volume.half',
      timestampWrites,
      colorAttachments: [
        this.held
          ? { view, loadOp: 'load', storeOp: 'store' }
          : { view, loadOp: 'clear', clearValue: this.clear, storeOp: 'store' },
      ],
    });
    this.held = true;
    return pass;
  }

  /** The march target's size: what a volume's reading of the frame's depth divides by. */
  get targetWidth(): number {
    return this.width;
  }

  get targetHeight(): number {
    return this.height;
  }

  /**
   * Add the run to the frame pass just opened, as its first draw, by the frame's full-size depth; the next run starts
   * empty. The pipeline matches that pass: its format, its samples, and a depth attachment it neither tests nor writes.
   */
  composite(
    pass: GPURenderPassEncoder,
    pipeline: GPURenderPipeline,
    depth: GPUTextureView,
    sampler: GPUSampler,
    projection: ReadonlyMat4,
    grade: number,
    exposure: number,
  ): void {
    this.held = false;
    const view = this.view;
    if (view === null) return;
    if (this.group === null || this.groupDepth !== depth) this.rebind(view, depth, sampler);
    const group = this.group;
    if (group === null) return;

    const f = this.floats;
    const at = (name: string): number => (MEDIUM_UPSAMPLE_FIELDS[name]?.offset ?? 0) / 4;
    f[at('uMediumTexel')] = 1 / this.width;
    f[at('uMediumTexel') + 1] = 1 / this.height;
    /* The same four terms the medium's composite reads: see `MEDIUM_UPSAMPLE_FRAG`. */
    mat4.invert(this.invProjection, projection);
    const inv = this.invProjection;
    f[at('uDepthToViewZ')] = inv[10] ?? 0;
    f[at('uDepthToViewZ') + 1] = inv[14] ?? 0;
    f[at('uDepthToViewZ') + 2] = inv[11] ?? 0;
    f[at('uDepthToViewZ') + 3] = inv[15] ?? 1;
    this.ints[at('uOutputTransform')] = grade;
    f[at('uOutputExposure')] = exposure;
    this.device.queue.writeBuffer(this.uniforms, 0, this.staging);

    /* Over what the run's hulls cover, so a small beam does not pay for the whole frame, and the frame pass's own scissor
       back after it. */
    const scissored = !this.whole;
    if (
      scissored &&
      !rectPixels(this.run, this.frameWidth, this.frameHeight, true, PAD, this.pixels)
    )
      return;
    pass.setPipeline(pipeline);
    pass.setBindGroup(0, group, [0]);
    if (scissored) {
      pass.setScissorRect(
        this.pixels[0] ?? 0,
        this.pixels[1] ?? 0,
        this.pixels[2] ?? 0,
        this.pixels[3] ?? 0,
      );
    }
    pass.draw(3);
    if (scissored) pass.setScissorRect(0, 0, this.frameWidth, this.frameHeight);
  }

  dispose(): void {
    this.target?.destroy();
    this.uniforms.destroy();
    this.target = null;
    this.view = null;
    this.group = null;
  }

  private ensure(frameWidth: number, frameHeight: number): GPUTextureView {
    if (this.view !== null && this.frameWidth === frameWidth && this.frameHeight === frameHeight)
      return this.view;
    const size = mediumTargetSize(frameWidth, frameHeight, true);
    this.target?.destroy();
    this.target = this.device.createTexture({
      label: 'volume.half',
      size: [size.width, size.height],
      format: 'rgba16float',
      usage: USAGE_TARGET,
    });
    this.view = this.target.createView();
    this.frameWidth = frameWidth;
    this.frameHeight = frameHeight;
    this.width = Math.max(1, size.width);
    this.height = Math.max(1, size.height);
    this.group = null;
    return this.view;
  }

  /** Both read unfiltered, as the medium's composite reads them: `r32float` cannot be filtered, and the march is fetched by depth. */
  private rebind(view: GPUTextureView, depth: GPUTextureView, sampler: GPUSampler): void {
    this.groupDepth = depth;
    this.group = this.device.createBindGroup({
      label: 'volume.halfUpsampleGroup',
      layout: this.layout,
      entries: [
        {
          binding: MEDIUM_UPSAMPLE_UNIFORMS,
          resource: { buffer: this.uniforms, size: MEDIUM_UPSAMPLE_SIZE },
        },
        { binding: MEDIUM_UPSAMPLE_TEXTURES.uMedium.texture, resource: view },
        { binding: MEDIUM_UPSAMPLE_TEXTURES.uMedium.sampler, resource: sampler },
        { binding: MEDIUM_UPSAMPLE_TEXTURES.uDepth.texture, resource: depth },
        { binding: MEDIUM_UPSAMPLE_TEXTURES.uDepth.sampler, resource: sampler },
      ],
    });
  }
}

/** The composite's pipeline for a frame pass of this cache's format and samples, with or without a depth attachment. */
export function halfCompositePipeline(
  cache: PipelineCache,
  device: GPUDevice,
  layout: GPUBindGroupLayout,
  withDepth: boolean,
): GPURenderPipeline {
  const key = withDepth ? 'volume.halfComposite|depth' : 'volume.halfComposite';
  return cache.get(key, (building) => ({
    label: key,
    layout: device.createPipelineLayout({ bindGroupLayouts: [layout] }),
    vertex: {
      module: shaderModule(device, { label: 'post.vert', code: FULLSCREEN_VERT_WGSL }),
      entryPoint: 'main',
    },
    fragment: {
      module: shaderModule(device, { label: key, code: MEDIUM_UPSAMPLE_FRAG_WGSL }),
      entryPoint: 'main',
      targets: [{ format: building.format, blend: MEDIUM_TRANSMIT_BLEND }],
    },
    primitive: { topology: 'triangle-list', cullMode: 'none' },
    multisample: { count: building.sampleCount },
    ...(withDepth
      ? {
          depthStencil: {
            format: DEPTH_FORMAT,
            depthWriteEnabled: false,
            depthCompare: 'always' as const,
          },
        }
      : {}),
  }));
}
