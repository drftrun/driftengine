/**
 * The frame's depth as a picture a lit surface can read: `TranslucentMeshOptions.softDepth` on WebGPU.
 *
 * The copy every other reader takes is `r32float`, which no filter may read, and the place a lit surface has for a picture of the frame is one that filters: glass is bent
 * there. So the depth is written over into half floats. Reversed as the engine keeps it, half a float is as fine near and far, five millimetres at ten metres, and a
 * fade is over centimetres. What would make it wrong is a fade of a few millimetres, or a depth that is not reversed.
 */
import { shaderModule } from './shaderModules.ts';

const SOFT_DEPTH_WGSL = /* wgsl */ `
@group(0) @binding(0) var depth: texture_2d<f32>;

@vertex
fn vertexMain(@builtin(vertex_index) i: u32) -> @builtin(position) vec4<f32> {
  return vec4<f32>(f32((i << 1u) & 2u) * 2.0 - 1.0, f32(i & 2u) * 2.0 - 1.0, 0.5, 1.0);
}

@fragment
fn fragmentMain(@builtin(position) at: vec4<f32>) -> @location(0) vec4<f32> {
  return vec4<f32>(textureLoad(depth, vec2<i32>(at.xy), 0).r, 0.0, 0.0, 1.0);
}
`;

export class SoftDepth {
  private readonly pipeline: GPURenderPipeline;
  private texture: GPUTexture | null = null;
  private from: GPUTextureView | null = null;
  private group: GPUBindGroup | null = null;
  /** What a draw reads, of the size of the depth it was last given. */
  view: GPUTextureView | null = null;

  constructor(private readonly device: GPUDevice) {
    const module = shaderModule(device, { label: 'softDepth', code: SOFT_DEPTH_WGSL });
    this.pipeline = device.createRenderPipeline({
      label: 'softDepth',
      layout: device.createPipelineLayout({
        bindGroupLayouts: [
          device.createBindGroupLayout({
            label: 'softDepth',
            entries: [
              { binding: 0, visibility: 0x2, texture: { sampleType: 'unfilterable-float' } },
            ],
          }),
        ],
      }),
      vertex: { module, entryPoint: 'vertexMain' },
      fragment: { module, entryPoint: 'fragmentMain', targets: [{ format: 'r16float' }] },
      primitive: { topology: 'triangle-list' },
    });
  }

  /** Whether the texture a draw reads is another one now, for whoever keeps a bind group of it. */
  record(
    encoder: GPUCommandEncoder,
    depth: GPUTextureView,
    width: number,
    height: number,
  ): boolean {
    let isNew = false;
    if (this.texture === null || this.texture.width !== width || this.texture.height !== height) {
      this.texture?.destroy();
      this.texture = this.device.createTexture({
        label: 'softDepth',
        size: [width, height],
        format: 'r16float',
        usage: 0x10 | 0x4,
      });
      this.view = this.texture.createView();
      isNew = true;
    }
    if (this.group === null || this.from !== depth) {
      this.from = depth;
      this.group = this.device.createBindGroup({
        label: 'softDepth',
        layout: this.pipeline.getBindGroupLayout(0),
        entries: [{ binding: 0, resource: depth }],
      });
    }
    const pass = encoder.beginRenderPass({
      label: 'softDepth',
      colorAttachments: [{ view: this.view as GPUTextureView, loadOp: 'clear', storeOp: 'store' }],
    });
    pass.setPipeline(this.pipeline);
    pass.setBindGroup(0, this.group);
    pass.draw(3);
    pass.end();
    return isNew;
  }

  dispose(): void {
    this.texture?.destroy();
  }
}
