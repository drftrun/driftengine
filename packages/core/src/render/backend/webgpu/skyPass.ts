import { DEPTH_COMPARE_EQUAL } from '../../depthConvention.ts';
import { SKY_BINDINGS, SKY_FRAG_WGSL, SKY_VERT_WGSL } from '../../shaders/generated/sky.wgsl.ts';
import { DEPTH_FORMAT } from './flatPass.ts';
import type { PipelineCache } from './pipelineCache.ts';
import { shaderModule } from './shaderModules.ts';

/**
 * The sky: one triangle covering the screen, with the world reconstructed per fragment.
 *
 * **No vertex buffers at all.** The vertex shader builds its three corners from
 * `gl_VertexIndex` — `gl_VertexID` in the GLSL, which the transform renames — so there is
 * nothing to upload and nothing to bind. That makes this the simplest pass in the engine to
 * port and a good second one after `flat`.
 */

export const SKY_FIELDS = SKY_BINDINGS.SKY_FRAG.fields;
export const SKY_UNIFORM_SIZE = SKY_BINDINGS.SKY_FRAG.uniformSize;

const SKY_BINDING = SKY_BINDINGS.SKY_FRAG.uniforms;
const VISIBILITY_FRAGMENT = 0x2;

export function createSkyBindGroupLayout(device: GPUDevice): GPUBindGroupLayout {
  return device.createBindGroupLayout({
    label: 'sky.bindGroupLayout',
    entries: [
      {
        binding: SKY_BINDING,
        visibility: VISIBILITY_FRAGMENT,
        /*
         * A dynamic offset, because a frame draws more than one sky — a probe's six faces, a mirror
         * and the view — and one buffer rewritten between them hands every draw the last write.
         */
        buffer: { type: 'uniform', hasDynamicOffset: true, minBindingSize: SKY_UNIFORM_SIZE },
      },
    ],
  });
}

export function createSkyBindGroup(
  device: GPUDevice,
  layout: GPUBindGroupLayout,
  uniforms: GPUBuffer,
): GPUBindGroup {
  return device.createBindGroup({
    label: 'sky.bindGroup',
    layout,
    entries: [{ binding: SKY_BINDING, resource: { buffer: uniforms, size: SKY_UNIFORM_SIZE } }],
  });
}

/**
 * The sky pipeline, for this module's sky or for the one of real air, which differs in its colours alone.
 *
 * **Depth is tested but not written**, which is what `gl.depthMask(false)` does on the
 * WebGL2 path. The sky sits at the far plane, so writing its depth would push every later
 * pass behind it; not testing at all would paint it over geometry already drawn.
 */
export function skyPipeline(
  cache: PipelineCache,
  device: GPUDevice,
  layout: GPUBindGroupLayout,
  label = 'sky',
  fragment: string = SKY_FRAG_WGSL,
): GPURenderPipeline {
  return cache.get(label, () => ({
    label,
    layout: device.createPipelineLayout({ bindGroupLayouts: [layout] }),
    vertex: {
      module: shaderModule(device, { label: 'sky.vert', code: SKY_VERT_WGSL }),
      entryPoint: 'main',
      buffers: [],
    },
    fragment: {
      module: shaderModule(device, { label: `${label}.frag`, code: fragment }),
      entryPoint: 'main',
      targets: [cache.opaqueTarget],
    },
    primitive: { topology: 'triangle-list' },
    multisample: { count: cache.sampleCount },
    depthStencil: {
      format: DEPTH_FORMAT,
      depthWriteEnabled: false,
      /*
       * `less-equal` rather than `less`: the triangle is emitted at exactly the far plane,
       * and a cleared depth buffer holds exactly that value, so `less` would reject every
       * fragment and the sky would never appear.
       */
      depthCompare: DEPTH_COMPARE_EQUAL,
    },
  }));
}
