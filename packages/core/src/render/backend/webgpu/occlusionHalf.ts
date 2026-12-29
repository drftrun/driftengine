import {
  AMBIENTOCCLUSION_BINDINGS,
  AO_HALF_DEPTH_FRAG_WGSL,
  AO_UPSAMPLE_FRAG_WGSL,
} from '../../shaders/generated/ambientOcclusion.wgsl.ts';
import { halfOf } from '../../ambientOcclusionSize.ts';
import type { PipelineCache } from './pipelineCache.ts';
import { createPostStageLayout, postPipeline } from './postPass.ts';

const SHRINK = AMBIENTOCCLUSION_BINDINGS.AO_HALF_DEPTH_FRAG;
const GROW = AMBIENTOCCLUSION_BINDINGS.AO_UPSAMPLE_FRAG;
const [UNIFORM, SAMPLED] = [0x40 | 0x8, 0x4 | 0x10];

/**
 * What ambient occlusion at half size has more than at the frame's own: a small picture of the depth to measure it from, a
 * place to measure it into, and the way back up. The estimate and its blur are the renderer's, as at full size.
 *
 * See `AO_UPSAMPLE_FRAG` for how it comes up, and `ambientOcclusionPass.ts` for WebGL2's.
 */
export class HalfOcclusion {
  /** The depth at half size, and the estimate, which the blur goes through and back into. */
  depthView: GPUTextureView | null = null;
  estimateView: GPUTextureView | null = null;

  private depth: GPUTexture | null = null;
  private estimate: GPUTexture | null = null;
  private readonly shrinkLayout: GPUBindGroupLayout;
  private readonly growLayout: GPUBindGroupLayout;
  private readonly shrinkUniforms: GPUBuffer;
  private readonly growUniforms: GPUBuffer;
  private readonly told = new Float32Array(GROW.uniformSize / 4);
  private shrinkGroup: GPUBindGroup | null = null;
  private growGroup: GPUBindGroup | null = null;

  constructor(
    private readonly device: GPUDevice,
    private readonly sampler: GPUSampler,
  ) {
    this.shrinkLayout = createPostStageLayout(device, SHRINK.uniforms, SHRINK.uniformSize, [
      { binding: SHRINK.textures.uDepth, filterable: false },
    ]);
    /* Read texel by texel, so none of them filters, the occlusion no more than the depths. */
    this.growLayout = createPostStageLayout(device, GROW.uniforms, GROW.uniformSize, [
      { binding: GROW.textures.uAo, filterable: false },
      { binding: GROW.textures.uHalfDepth, filterable: false },
      { binding: GROW.textures.uDepth, filterable: false },
    ]);
    const buffer = (label: string, size: number): GPUBuffer =>
      device.createBuffer({ label, size, usage: UNIFORM });
    this.shrinkUniforms = buffer('post.aoShrinkUniforms', SHRINK.uniformSize);
    this.growUniforms = buffer('post.aoGrowUniforms', GROW.uniformSize);
  }

  /** Its targets for a frame of this size, whose depth is `frameDepth`. What it had goes into `retired`. */
  fit(width: number, height: number, frameDepth: GPUTextureView, retired: GPUTexture[]): void {
    this.release(retired);
    const { device } = this;
    const size: [number, number] = [halfOf(width), halfOf(height)];
    const target = (label: string, format: GPUTextureFormat): GPUTexture =>
      device.createTexture({ label, size, format, usage: SAMPLED });
    this.depth = target('post.aoHalfDepth', 'r32float');
    this.estimate = target('post.aoHalf', 'r8unorm');
    this.depthView = this.depth.createView();
    this.estimateView = this.estimate.createView();
    const read = (
      at: { readonly texture: number; readonly sampler: number },
      view: GPUTextureView,
    ): GPUBindGroupEntry[] => [
      { binding: at.texture, resource: view },
      { binding: at.sampler, resource: this.sampler },
    ];
    this.shrinkGroup = device.createBindGroup({
      label: 'post.aoShrink',
      layout: this.shrinkLayout,
      entries: [
        {
          binding: SHRINK.uniforms,
          resource: { buffer: this.shrinkUniforms, size: SHRINK.uniformSize },
        },
        ...read(SHRINK.textures.uDepth, frameDepth),
      ],
    });
    this.growGroup = device.createBindGroup({
      label: 'post.aoGrow',
      layout: this.growLayout,
      entries: [
        { binding: GROW.uniforms, resource: { buffer: this.growUniforms, size: GROW.uniformSize } },
        ...read(GROW.textures.uAo, this.estimateView),
        ...read(GROW.textures.uHalfDepth, this.depthView),
        ...read(GROW.textures.uDepth, frameDepth),
      ],
    });
    this.told.fill(0);
    this.told.set(size, SHRINK.fields.uHalf.offset / 4);
    device.queue.writeBuffer(this.shrinkUniforms, 0, this.told, 0, SHRINK.uniformSize / 4);
    this.told.fill(0);
    this.told.set(size, GROW.fields.uHalf.offset / 4);
  }

  /** The frame's depth into the small one, before the estimate is made from it. */
  shrink(
    encoder: GPUCommandEncoder,
    pipelines: PipelineCache,
    timestampWrites: GPURenderPassTimestampWrites | undefined,
  ): void {
    if (this.depthView === null || this.shrinkGroup === null) return;
    this.draw(
      encoder,
      'post.aoShrink',
      this.depthView,
      postPipeline(
        pipelines,
        this.device,
        this.shrinkLayout,
        'post.aoShrink',
        AO_HALF_DEPTH_FRAG_WGSL,
        'r32float',
      ),
      this.shrinkGroup,
      timestampWrites,
    );
  }

  /** And the blurred estimate up into `target`, which is as large as the frame. `inverse` is the projection's. */
  grow(
    encoder: GPUCommandEncoder,
    pipelines: PipelineCache,
    target: GPUTextureView,
    inverse: Float32Array,
    timestampWrites: GPURenderPassTimestampWrites | undefined,
  ): void {
    if (this.growGroup === null) return;
    const at = GROW.fields.uDepthToViewZ.offset / 4;
    this.told[at] = inverse[10] as number;
    this.told[at + 1] = inverse[14] as number;
    this.told[at + 2] = inverse[11] as number;
    this.told[at + 3] = inverse[15] as number;
    this.device.queue.writeBuffer(this.growUniforms, 0, this.told);
    this.draw(
      encoder,
      'post.aoGrow',
      target,
      postPipeline(
        pipelines,
        this.device,
        this.growLayout,
        'post.aoGrow',
        AO_UPSAMPLE_FRAG_WGSL,
        'r8unorm',
      ),
      this.growGroup,
      timestampWrites,
    );
  }

  private draw(
    encoder: GPUCommandEncoder,
    label: string,
    view: GPUTextureView,
    pipeline: GPURenderPipeline,
    group: GPUBindGroup,
    timestampWrites: GPURenderPassTimestampWrites | undefined,
  ): void {
    const pass = encoder.beginRenderPass({
      label,
      timestampWrites,
      colorAttachments: [{ view, loadOp: 'clear', storeOp: 'store', clearValue: [1, 1, 1, 1] }],
    });
    pass.setPipeline(pipeline);
    pass.setBindGroup(0, group, [0]);
    pass.draw(3);
    pass.end();
  }

  /** Its targets let go, for a frame that has none of this or another size. */
  release(retired: GPUTexture[]): void {
    for (const one of [this.depth, this.estimate]) if (one !== null) retired.push(one);
    this.depth = this.estimate = null;
    this.depthView = this.estimateView = null;
    this.shrinkGroup = this.growGroup = null;
  }

  dispose(): void {
    this.depth?.destroy();
    this.estimate?.destroy();
    this.shrinkUniforms.destroy();
    this.growUniforms.destroy();
  }
}
