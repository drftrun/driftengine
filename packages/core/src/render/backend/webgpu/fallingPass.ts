import { COVER_SIDE, type CoverGrid } from '../../coverGrid.ts';
import { DEPTH_COMPARE } from '../../depthConvention.ts';
import { SCENE_ALPHA_COVERS } from '../../sceneCoverage.ts';
import {
  FALLING_BINDINGS,
  FALLING_FRAG_WGSL,
  FALLING_VERT_WGSL,
  SPLASH_FRAG_WGSL,
  SPLASH_VERT_WGSL,
} from '../../shaders/generated/falling.wgsl.ts';
import { DEPTH_FORMAT } from './flatPass.ts';
import type { PipelineCache } from './pipelineCache.ts';
import type { UniformFields } from './scatterPass.ts';
import { shaderModule } from './shaderModules.ts';
import { shadowMapEntries, shadowMapLayout } from './sunShadeBinding.ts';
import type { UniformRing } from './uniformRing.ts';

/**
 * What falls, and what it does where it lands, on WebGPU: two pipelines and no vertex buffer, since the card places every
 * drop itself. See `falling.ts` for what it is told and `shaders/falling.ts` for what it does with it.
 */

const STAGES = {
  falling: {
    vertex: FALLING_BINDINGS.FALLING_VERT,
    fragment: FALLING_BINDINGS.FALLING_FRAG,
    vertexCode: FALLING_VERT_WGSL,
    fragmentCode: FALLING_FRAG_WGSL,
  },
  splash: {
    vertex: FALLING_BINDINGS.SPLASH_VERT,
    fragment: FALLING_BINDINGS.SPLASH_FRAG,
    vertexCode: SPLASH_VERT_WGSL,
    fragmentCode: SPLASH_FRAG_WGSL,
  },
} as const;
export type FallingStage = keyof typeof STAGES;

/** The larger of the two blocks, so that one ring holds a slot of either. */
export const FALLING_VERT_SIZE = Math.max(
  STAGES.falling.vertex.uniformSize,
  STAGES.splash.vertex.uniformSize,
);
export const FALLING_FRAG_SIZE = STAGES.falling.fragment.uniformSize;

export function fallingFields(stage: FallingStage): {
  vertex: UniformFields;
  fragment: UniformFields;
} {
  return { vertex: STAGES[stage].vertex.fields, fragment: STAGES[stage].fragment.fields };
}

const VISIBILITY_VERTEX = 0x1;
const VISIBILITY_FRAGMENT = 0x2;
/** TEXTURE_BINDING | COPY_DST. */
const USAGE_TEXTURE = 0x4 | 0x2;
/** How many games' grounds are held at once: a field of rain and one of snow, in two views. */
const COVERS_HELD = 4;

/** The layouts, the grounds and the groups, for as long as the renderer lives. Made when something first falls. */
export class FallingPass {
  private readonly layouts: Readonly<Record<FallingStage, GPUBindGroupLayout>>;
  private readonly groups = new Map<string, GPUBindGroup>();
  private sunMap: GPUTextureView | null = null;
  private readonly covers: {
    grid: CoverGrid | null;
    texture: GPUTexture;
    view: GPUTextureView;
    revision: number;
  }[] = [];
  private readonly nearest: GPUSampler;

  constructor(
    private readonly device: GPUDevice,
    private readonly vertices: UniformRing,
    private readonly fragments: UniformRing,
  ) {
    const layoutOf = (stage: FallingStage): GPUBindGroupLayout => {
      const { vertex, fragment } = STAGES[stage];
      const cover = vertex.textures.uCover;
      return device.createBindGroupLayout({
        label: `${stage}.layout`,
        entries: [
          {
            binding: vertex.uniforms,
            visibility: VISIBILITY_VERTEX,
            buffer: { type: 'uniform', hasDynamicOffset: true, minBindingSize: vertex.uniformSize },
          },
          {
            binding: fragment.uniforms,
            visibility: VISIBILITY_FRAGMENT,
            buffer: {
              type: 'uniform',
              hasDynamicOffset: true,
              minBindingSize: fragment.uniformSize,
            },
          },
          {
            binding: cover.texture,
            visibility: VISIBILITY_VERTEX,
            texture: { sampleType: 'unfilterable-float' },
          },
          {
            binding: cover.sampler,
            visibility: VISIBILITY_VERTEX,
            sampler: { type: 'non-filtering' },
          },
          ...shadowMapLayout(vertex.textures.uSunShadows, VISIBILITY_VERTEX),
        ],
      });
    };
    this.layouts = { falling: layoutOf('falling'), splash: layoutOf('splash') };
    this.nearest = device.createSampler({ label: 'falling.nearest' });
  }

  /**
   * The group of a stage over a game's own ground, or over one with nothing in it. Another ground has a texture of its own,
   * since what is written into one is written before the frame that reads it runs.
   */
  group(
    stage: FallingStage,
    grid: CoverGrid | null,
    sunMap: GPUTextureView,
    shadowSampler: GPUSampler,
  ): GPUBindGroup {
    if (this.sunMap !== sunMap) {
      this.groups.clear();
      this.sunMap = sunMap;
    }
    const at = this.coverOf(grid);
    const key = `${stage}${at}`;
    let group = this.groups.get(key);
    if (group === undefined) {
      const { vertex, fragment } = STAGES[stage];
      group = this.device.createBindGroup({
        label: `${stage}.bindGroup`,
        layout: this.layouts[stage],
        entries: [
          {
            binding: vertex.uniforms,
            resource: { buffer: this.vertices.buffer, size: vertex.uniformSize },
          },
          {
            binding: fragment.uniforms,
            resource: { buffer: this.fragments.buffer, size: fragment.uniformSize },
          },
          {
            binding: vertex.textures.uCover.texture,
            resource: (this.covers[at] as { view: GPUTextureView }).view,
          },
          { binding: vertex.textures.uCover.sampler, resource: this.nearest },
          ...shadowMapEntries(vertex.textures.uSunShadows, sunMap, shadowSampler),
        ],
      });
      this.groups.set(key, group);
    }
    return group;
  }

  private coverOf(grid: CoverGrid | null): number {
    let at = this.covers.findIndex((held) => held.grid === grid);
    if (at < 0) {
      at = this.covers.length;
      if (at >= COVERS_HELD) {
        /* The one that came first, whose field is most likely gone. */
        at = 0;
        const [oldest] = this.covers.splice(0, 1);
        if (oldest !== undefined) this.covers.push({ ...oldest, grid, revision: -1 });
        at = this.covers.length - 1;
        this.groups.clear();
      } else {
        const texture = this.device.createTexture({
          label: 'falling.cover',
          size: [COVER_SIDE, COVER_SIDE],
          format: 'r32float',
          usage: USAGE_TEXTURE,
        });
        this.covers.push({ grid, texture, view: texture.createView(), revision: -1 });
      }
    }
    const held = this.covers[at];
    if (held !== undefined && grid !== null && held.revision !== grid.revision) {
      held.revision = grid.revision;
      this.device.queue.writeTexture(
        { texture: held.texture },
        grid.heights as Float32Array<ArrayBuffer>,
        { bytesPerRow: COVER_SIDE * 4, rowsPerImage: COVER_SIDE },
        [COVER_SIDE, COVER_SIDE],
      );
    }
    return at;
  }

  pipeline(cache: PipelineCache, stage: FallingStage): GPURenderPipeline {
    const { vertexCode, fragmentCode } = STAGES[stage];
    return cache.get(stage, () => ({
      label: stage,
      layout: this.device.createPipelineLayout({ bindGroupLayouts: [this.layouts[stage]] }),
      vertex: {
        module: shaderModule(this.device, { label: `${stage}.vert`, code: vertexCode }),
        entryPoint: 'main',
      },
      fragment: {
        module: shaderModule(this.device, { label: `${stage}.frag`, code: fragmentCode }),
        entryPoint: 'main',
        targets: [
          {
            format: cache.format,
            blend: {
              color: {
                srcFactor: 'src-alpha',
                dstFactor: 'one-minus-src-alpha',
                operation: 'add',
              },
              alpha: SCENE_ALPHA_COVERS,
            },
          },
        ],
      },
      primitive: { topology: 'triangle-strip', cullMode: 'none' },
      multisample: { count: cache.sampleCount },
      depthStencil: { format: DEPTH_FORMAT, depthWriteEnabled: false, depthCompare: DEPTH_COMPARE },
    }));
  }

  dispose(): void {
    for (const { texture } of this.covers) texture.destroy();
    this.covers.length = 0;
    this.groups.clear();
  }
}
