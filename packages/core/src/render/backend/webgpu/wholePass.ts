/**
 * Says of everything in a picture that it is there: writes 1 into its alpha and touches nothing else.
 *
 * The last thing drawn into a scene capture. While a world is drawn its alpha is how much of each pixel the frame's occlusion may
 * darken (`sceneCoverage.ts`), which is 0 where there is hair and little behind glass; a capture is given to materials, where alpha is how much of it there is.
 * So a screen half seen through had holes where the people on it had hair. WebGL2 says the same with a clear of that one channel.
 */
import { DEPTH_FORMAT } from './flatPass.ts';
import { shaderModule } from './shaderModules.ts';
import type { PipelineCache } from './pipelineCache.ts';

const WHOLE_WGSL = /* wgsl */ `
@vertex
fn vertexMain(@builtin(vertex_index) i: u32) -> @builtin(position) vec4<f32> {
  return vec4<f32>(f32((i << 1u) & 2u) * 2.0 - 1.0, f32(i & 2u) * 2.0 - 1.0, 0.5, 1.0);
}

@fragment
fn fragmentMain() -> @location(0) vec4<f32> {
  return vec4<f32>(1.0);
}
`;

/** Three corners over all of the picture, with no group and no buffer. */
export function wholePipeline(cache: PipelineCache, device: GPUDevice): GPURenderPipeline {
  return cache.get('whole', () => {
    const module = shaderModule(device, { label: 'whole', code: WHOLE_WGSL });
    return {
      label: 'whole',
      layout: device.createPipelineLayout({ bindGroupLayouts: [] }),
      vertex: { module, entryPoint: 'vertexMain' },
      fragment: {
        module,
        entryPoint: 'fragmentMain',
        /* The alpha alone. */
        targets: [{ format: cache.format, writeMask: 0x8 }],
      },
      primitive: { topology: 'triangle-list' as const, cullMode: 'none' as const },
      multisample: { count: cache.sampleCount },
      depthStencil: {
        format: DEPTH_FORMAT,
        depthWriteEnabled: false,
        depthCompare: 'always' as const,
      },
    };
  });
}
