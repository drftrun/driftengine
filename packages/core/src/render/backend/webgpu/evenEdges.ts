/**
 * A multisampled frame made one picture again with each sample weighed by how bright the eye will find it: `RenderQualityOptions.evenEdges`.
 *
 * The device's own resolve averages light, which is right for light and wrong for an edge that a tone curve comes after: of a pixel three quarters dark hair and one
 * quarter lit skin the skin is most, since it holds nearly all of the light, and the next pixel, whose hairs lie on other samples, comes out dark. Weighed by
 * `1 / (1 + brightness)` the pixel is near three quarters dark, and an edge goes evenly from one side to the other.
 *
 * What it gives up is light: a glint smaller than a pixel is dimmer than it is. What would make it wrong is a frame that is not graded after it, which has nothing
 * to even out; it is asked for with a composite alone. WebGL2 has no shader that reads a sample, and keeps the plain average.
 */
import { shaderModule } from './shaderModules.ts';

export const EVEN_EDGES_WGSL = /* wgsl */ `
@group(0) @binding(0) var samples: texture_multisampled_2d<f32>;
/* x: the frame's exposure, which is what makes light bright. */
@group(0) @binding(1) var<uniform> frame: vec4<f32>;

@vertex
fn vertexMain(@builtin(vertex_index) i: u32) -> @builtin(position) vec4<f32> {
  return vec4<f32>(f32((i << 1u) & 2u) * 2.0 - 1.0, f32(i & 2u) * 2.0 - 1.0, 0.5, 1.0);
}

@fragment
fn fragmentMain(@builtin(position) at: vec4<f32>) -> @location(0) vec4<f32> {
  let pixel = vec2<i32>(at.xy);
  let count = i32(textureNumSamples(samples));
  var light = vec3<f32>(0.0);
  var weights = 0.0;
  /* The alpha is a share of the pixel and no light, so it is averaged as it always was. */
  var there = 0.0;
  for (var s = 0; s < count; s = s + 1) {
    let one = textureLoad(samples, pixel, s);
    let bright = max(dot(one.rgb, vec3<f32>(0.2126, 0.7152, 0.0722)), 0.0) * frame.x;
    let weight = 1.0 / (1.0 + bright);
    light = light + one.rgb * weight;
    weights = weights + weight;
    there = there + one.a;
  }
  return vec4<f32>(light / weights, there / f32(count));
}
`;

export class EvenEdges {
  private readonly pipeline: GPURenderPipeline;
  private readonly numbers = new Float32Array(4);
  private readonly uniforms: GPUBuffer;
  private group: GPUBindGroup | null = null;
  private groupOf: GPUTextureView | null = null;

  constructor(
    private readonly device: GPUDevice,
    readonly format: GPUTextureFormat,
  ) {
    const module = shaderModule(device, { label: 'evenEdges', code: EVEN_EDGES_WGSL });
    this.pipeline = device.createRenderPipeline({
      label: 'evenEdges',
      layout: 'auto',
      vertex: { module, entryPoint: 'vertexMain' },
      fragment: { module, entryPoint: 'fragmentMain', targets: [{ format }] },
      primitive: { topology: 'triangle-list' },
    });
    this.uniforms = device.createBuffer({ label: 'evenEdges', size: 16, usage: 0x0040 | 0x0008 });
  }

  /** `samples` into `target`, over what the device's own average left there. */
  run(
    encoder: GPUCommandEncoder,
    samples: GPUTextureView,
    target: GPUTextureView,
    exposure: number,
    timestampWrites: GPURenderPassTimestampWrites | undefined,
  ): void {
    this.numbers[0] = exposure;
    this.device.queue.writeBuffer(this.uniforms, 0, this.numbers);
    if (this.group === null || this.groupOf !== samples) {
      this.groupOf = samples;
      this.group = this.device.createBindGroup({
        label: 'evenEdges',
        layout: this.pipeline.getBindGroupLayout(0),
        entries: [
          { binding: 0, resource: samples },
          { binding: 1, resource: { buffer: this.uniforms } },
        ],
      });
    }
    const pass = encoder.beginRenderPass({
      label: 'evenEdges',
      timestampWrites,
      colorAttachments: [{ view: target, loadOp: 'clear', storeOp: 'store' }],
    });
    pass.setPipeline(this.pipeline);
    pass.setBindGroup(0, this.group);
    pass.draw(3);
    pass.end();
  }

  dispose(): void {
    this.uniforms.destroy();
  }
}
