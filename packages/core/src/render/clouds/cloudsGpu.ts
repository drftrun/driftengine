/** The clouds on WebGPU: the same four programs, each with a uniform block filled by name. */
import { DEPTH_COMPARE } from '../depthConvention.ts';
import type { PassDevice } from '../pass.ts';
import { CANVAS_ALPHA_COVERS, SCENE_ALPHA_COVERS, SCENE_ALPHA_KEEPS } from '../sceneCoverage.ts';
import {
  CLOUDS_BINDINGS,
  CLOUD_DRAW_FRAG_WGSL,
  CLOUD_SHADE_FRAG_WGSL,
  CLOUD_SHADOW_FRAG_WGSL,
  CLOUD_WALK_FRAG_WGSL,
} from '../shaders/generated/clouds.wgsl.ts';
import { FULLSCREEN_VERT_WGSL } from '../shaders/generated/fullscreen.wgsl.ts';
import { DETAIL_SIZE, GROUND_SIZE, SHAPE_SIZE, type CloudNoise } from './cloudNoise.ts';
import { MASS_SIZE, type MassMap } from './cloudMasses.ts';
import type { CloudValue, CloudValues } from './cloudState.ts';
import { SHADOW_SIZE } from '../shaders/clouds/field.ts';
import type { CloudBackend, CloudGrade } from './cloudBackend.ts';

type Device = Extract<PassDevice, { backend: 'webgpu' }>;
type Name = keyof typeof CLOUDS_BINDINGS;
interface Slot {
  readonly texture: number;
  readonly sampler: number;
  readonly type: string;
}

const FRAGMENT = 0x2;
const SAMPLED = 0x04 | 0x02;
const DRAWN = 0x10 | 0x04;
const UNIFORM = 0x40 | 0x08;
/** Read texel by texel, and not between them. */
const EXACT = new Set(['uSceneDepth', 'uMarks']);
const REPEATING = new Set(['uShape', 'uDetail', 'uGround']);

/** One program: its block, its layout, and the pipeline for each kind of frame it has been drawn in. */
interface Stage {
  readonly name: Name;
  readonly floats: Float32Array<ArrayBuffer>;
  readonly ints: Int32Array;
  readonly block: GPUBuffer;
  readonly layout: GPUBindGroupLayout;
  readonly module: GPUShaderModule;
  pipeline: GPURenderPipeline | null;
  format: GPUTextureFormat | null;
  samples: number;
  covers: boolean;
  group: GPUBindGroup | null;
}

/** What a program draws into. */
interface Target {
  readonly targets: GPUColorTargetState[];
  readonly samples?: number;
  readonly depthStencil?: GPUDepthStencilState;
}

/** The clouds' own pictures: `count` of them at once. */
const PICTURE = (count: number): Target => ({
  targets: Array.from({ length: count }, () => ({ format: 'rgba16float' as const })),
});

export class CloudsGpu implements CloudBackend {
  private readonly device: GPUDevice;
  private readonly shadow: Stage;
  private readonly walk: Stage;
  private readonly shade: Stage;
  private readonly over: Stage;
  private readonly vertex: GPUShaderModule;
  private readonly repeat: GPUSampler;
  private readonly clamp: GPUSampler;
  private readonly exact: GPUSampler;
  /** What each name is read from. */
  private readonly views = new Map<string, GPUTextureView>();
  private readonly held: GPUTexture[] = [];
  private masses: GPUTexture | null = null;
  private pictures: GPUTexture[] = [];
  private readonly shadowPass: GPURenderPassDescriptor;
  private walkPass: GPURenderPassDescriptor | null = null;
  private width = 0;
  private height = 0;
  private depth: GPUTextureView | null = null;
  private readonly none: GPUTextureView;
  isCompiled = false;
  readonly compiled: Promise<unknown>;

  constructor(private readonly on: Device) {
    const { device } = on;
    this.device = device;
    this.vertex = device.createShaderModule({ label: 'clouds.vert', code: FULLSCREEN_VERT_WGSL });
    const sampler = (label: string, filter: GPUFilterMode, wrap: GPUAddressMode): GPUSampler =>
      device.createSampler({
        label,
        magFilter: filter,
        minFilter: filter,
        mipmapFilter: filter,
        addressModeU: wrap,
        addressModeV: wrap,
        addressModeW: wrap,
      });
    this.repeat = sampler('clouds.repeat', 'linear', 'repeat');
    this.clamp = sampler('clouds.clamp', 'linear', 'clamp-to-edge');
    this.exact = sampler('clouds.exact', 'nearest', 'clamp-to-edge');
    this.shadow = this.stage('CLOUD_SHADOW_FRAG', CLOUD_SHADOW_FRAG_WGSL);
    this.walk = this.stage('CLOUD_WALK_FRAG', CLOUD_WALK_FRAG_WGSL);
    this.shade = this.stage('CLOUD_SHADE_FRAG', CLOUD_SHADE_FRAG_WGSL);
    this.over = this.stage('CLOUD_DRAW_FRAG', CLOUD_DRAW_FRAG_WGSL);

    const shadow = this.target('clouds.shadow', SHADOW_SIZE, SHADOW_SIZE);
    this.held.push(shadow);
    this.views.set('uShadow', shadow.createView());
    /* What stands for the frame's depth where the frame keeps no copy: far away everywhere. */
    const none = device.createTexture({
      label: 'clouds.noDepth',
      size: [1, 1],
      format: 'r32float',
      usage: SAMPLED,
    });
    this.held.push(none);
    this.none = none.createView();
    this.shadowPass = this.into('clouds.shadow', [shadow]);
    this.setMasses(null);
    /* All four now, for the frame as it is: one that is drawn into another kind of target later is compiled there. */
    const { format, depthFormat, samples } = on;
    const ahead = async (stage: Stage, at: Target): Promise<void> => {
      const made = await device.createRenderPipelineAsync(this.describe(stage, at));
      stage.pipeline ??= made;
    };
    this.compiled = Promise.all([
      ahead(this.shadow, PICTURE(1)),
      ahead(this.walk, PICTURE(2)),
      ...[this.shade, this.over].map((stage) => {
        Object.assign(stage, { format, samples, covers: false });
        return ahead(stage, this.frameOf(stage, format, depthFormat, samples, false));
      }),
    ]).then(() => {
      this.isCompiled = true;
    });
  }

  setNoise(noise: CloudNoise): void {
    this.views.set('uShape', this.levels('clouds.shape', noise.shape, SHAPE_SIZE, true));
    this.views.set('uDetail', this.levels('clouds.detail', noise.detail, DETAIL_SIZE, true));
    this.views.set('uGround', this.levels('clouds.ground', noise.ground, GROUND_SIZE, false));
    this.shadow.group = null;
    this.walk.group = null;
  }

  setMasses(map: MassMap | null): void {
    this.masses?.destroy();
    const levels = map?.levels ?? [new Uint8Array(4)];
    const texture = this.upload('clouds.masses', levels, map === null ? 1 : MASS_SIZE, false);
    this.masses = texture;
    this.views.set('uMasses', texture.createView());
    this.shadow.group = null;
    this.walk.group = null;
  }

  resize(width: number, height: number): void {
    if (width === this.width && height === this.height) return;
    for (const picture of this.pictures) picture.destroy();
    this.width = width;
    this.height = height;
    this.pictures = [
      this.target('clouds.picture', width, height),
      this.target('clouds.marks', width, height),
    ];
    const [picture, marks] = this.pictures as [GPUTexture, GPUTexture];
    this.views.set('uPicture', picture.createView());
    this.views.set('uMarks', marks.createView());
    this.walkPass = this.into('clouds.walk', this.pictures);
    this.over.group = null;
  }

  prepare(values: CloudValues, shadow: boolean, encoder?: GPUCommandEncoder): void {
    if (encoder === undefined || this.walkPass === null) return;
    if (shadow) this.fill(encoder, this.shadowPass, this.shadow, values);
    this.fill(encoder, this.walkPass, this.walk, values);
  }

  /** The frame's depth for this frame's draw, as `prepare` was handed it. */
  depthFrom(view: GPUTextureView | null): void {
    const next = view ?? this.none;
    if (next === this.depth) return;
    this.depth = next;
    this.views.set('uSceneDepth', next);
    this.shade.group = null;
    this.over.group = null;
  }

  draw(
    pass: GPURenderPassEncoder,
    values: CloudValues,
    shades: boolean,
    grade: CloudGrade,
    format: GPUTextureFormat,
    depthFormat: GPUTextureFormat,
    samples: number,
    coversCanvas: boolean,
  ): void {
    for (const stage of shades ? [this.shade, this.over] : [this.over]) {
      const { fields } = CLOUDS_BINDINGS[stage.name] as {
        fields: Record<string, { offset: number }>;
      };
      const transform = fields['uOutputTransform'];
      const exposure = fields['uOutputExposure'];
      if (transform !== undefined) stage.ints[transform.offset / 4] = grade.outputTransform;
      if (exposure !== undefined) stage.floats[exposure.offset / 4] = grade.outputExposure;
      this.write(stage, values);
      pass.setPipeline(this.inFrame(stage, format, depthFormat, samples, coversCanvas));
      pass.setBindGroup(0, this.groupOf(stage));
      pass.draw(3);
    }
  }

  dispose(): void {
    for (const texture of [...this.held, ...this.pictures]) texture.destroy();
    this.masses?.destroy();
    for (const { block } of [this.shadow, this.walk, this.shade, this.over]) block.destroy();
  }

  private fill(
    encoder: GPUCommandEncoder,
    into: GPURenderPassDescriptor,
    stage: Stage,
    values: CloudValues,
  ): void {
    this.write(stage, values);
    stage.pipeline ??= this.pipeline(stage, PICTURE(stage === this.walk ? 2 : 1));
    const pass = encoder.beginRenderPass(into);
    pass.setPipeline(stage.pipeline);
    pass.setBindGroup(0, this.groupOf(stage));
    pass.draw(3);
    pass.end();
  }

  private write(stage: Stage, values: CloudValues): void {
    const { fields } = CLOUDS_BINDINGS[stage.name] as {
      fields: Record<string, { offset: number }>;
    };
    for (const name in fields) {
      const value = values[name as CloudValue] as Float32Array | undefined;
      if (value !== undefined) stage.floats.set(value, (fields[name]?.offset ?? 0) / 4);
    }
    this.device.queue.writeBuffer(stage.block, 0, stage.floats);
  }

  private inFrame(
    stage: Stage,
    format: GPUTextureFormat,
    depthFormat: GPUTextureFormat,
    samples: number,
    covers: boolean,
  ): GPURenderPipeline {
    if (
      stage.pipeline !== null &&
      stage.format === format &&
      stage.samples === samples &&
      stage.covers === covers
    ) {
      return stage.pipeline;
    }
    stage.format = format;
    stage.samples = samples;
    stage.covers = covers;
    stage.pipeline = this.pipeline(
      stage,
      this.frameOf(stage, format, depthFormat, samples, covers),
    );
    return stage.pipeline;
  }

  private frameOf(
    stage: Stage,
    format: GPUTextureFormat,
    depthFormat: GPUTextureFormat,
    samples: number,
    covers: boolean,
  ): Target {
    const shades = stage === this.shade;
    const color: GPUBlendComponent = shades
      ? { srcFactor: 'zero', dstFactor: 'src', operation: 'add' }
      : { srcFactor: 'one', dstFactor: 'one-minus-src-alpha', operation: 'add' };
    const alpha = shades ? SCENE_ALPHA_KEEPS : covers ? CANVAS_ALPHA_COVERS : SCENE_ALPHA_COVERS;
    return {
      targets: [{ format, blend: { color, alpha } }],
      samples,
      depthStencil: {
        format: depthFormat,
        depthWriteEnabled: false,
        depthCompare: shades ? 'always' : DEPTH_COMPARE,
      },
    };
  }

  private pipeline(stage: Stage, at: Target): GPURenderPipeline {
    return this.device.createRenderPipeline(this.describe(stage, at));
  }

  private describe(stage: Stage, at: Target): GPURenderPipelineDescriptor {
    return {
      label: `clouds.${stage.name}`,
      layout: this.device.createPipelineLayout({ bindGroupLayouts: [stage.layout] }),
      vertex: { module: this.vertex, entryPoint: 'main' },
      fragment: { module: stage.module, entryPoint: 'main', targets: at.targets },
      primitive: { topology: 'triangle-list' },
      multisample: { count: at.samples ?? 1 },
      ...(at.depthStencil === undefined ? {} : { depthStencil: at.depthStencil }),
    };
  }

  private stage(name: Name, code: string): Stage {
    const { device } = this;
    const bindings = CLOUDS_BINDINGS[name];
    const floats = new Float32Array(bindings.uniformSize / 4);
    const entries: GPUBindGroupLayoutEntry[] = [
      {
        binding: bindings.uniforms,
        visibility: FRAGMENT,
        buffer: { type: 'uniform', minBindingSize: bindings.uniformSize },
      },
    ];
    for (const [from, slot] of Object.entries(bindings.textures as Record<string, Slot>)) {
      const exact = EXACT.has(from);
      entries.push(
        {
          binding: slot.texture,
          visibility: FRAGMENT,
          texture: {
            sampleType: exact ? 'unfilterable-float' : 'float',
            viewDimension: slot.type === 'sampler3D' ? '3d' : '2d',
          },
        },
        {
          binding: slot.sampler,
          visibility: FRAGMENT,
          sampler: { type: exact ? 'non-filtering' : 'filtering' },
        },
      );
    }
    return {
      name,
      floats,
      ints: new Int32Array(floats.buffer),
      block: device.createBuffer({
        label: `clouds.${name}`,
        size: bindings.uniformSize,
        usage: UNIFORM,
      }),
      layout: device.createBindGroupLayout({ label: `clouds.${name}`, entries }),
      module: device.createShaderModule({ label: `clouds.${name}`, code }),
      pipeline: null,
      format: null,
      samples: 0,
      covers: false,
      group: null,
    };
  }

  private groupOf(stage: Stage): GPUBindGroup {
    if (stage.group !== null) return stage.group;
    const bindings = CLOUDS_BINDINGS[stage.name];
    const entries: GPUBindGroupEntry[] = [
      { binding: bindings.uniforms, resource: { buffer: stage.block } },
    ];
    for (const [from, slot] of Object.entries(bindings.textures as Record<string, Slot>)) {
      const view = this.views.get(from);
      if (view === undefined) throw new Error(`clouds: nothing to read ${from} from`);
      entries.push(
        { binding: slot.texture, resource: view },
        {
          binding: slot.sampler,
          resource: EXACT.has(from) ? this.exact : REPEATING.has(from) ? this.repeat : this.clamp,
        },
      );
    }
    stage.group = this.device.createBindGroup({
      label: `clouds.${stage.name}`,
      layout: stage.layout,
      entries,
    });
    return stage.group;
  }

  private into(label: string, textures: readonly GPUTexture[]): GPURenderPassDescriptor {
    return {
      label,
      colorAttachments: textures.map((texture) => ({
        view: texture.createView(),
        loadOp: 'clear' as const,
        storeOp: 'store' as const,
      })),
    };
  }

  private target(label: string, width: number, height: number): GPUTexture {
    return this.device.createTexture({
      label,
      size: [width, height],
      format: 'rgba16float',
      usage: DRAWN,
    });
  }

  private levels(
    label: string,
    levels: readonly Uint8Array<ArrayBuffer>[],
    size: number,
    volume: boolean,
  ): GPUTextureView {
    const texture = this.upload(label, levels, size, volume);
    this.held.push(texture);
    return texture.createView();
  }

  private upload(
    label: string,
    levels: readonly Uint8Array<ArrayBuffer>[],
    size: number,
    volume: boolean,
  ): GPUTexture {
    const texture = this.device.createTexture({
      label,
      size: volume ? [size, size, size] : [size, size],
      dimension: volume ? '3d' : '2d',
      mipLevelCount: levels.length,
      format: 'rgba8unorm',
      usage: SAMPLED,
    });
    for (const [mipLevel, data] of levels.entries()) {
      const n = Math.max(size >> mipLevel, 1);
      this.device.queue.writeTexture(
        { texture, mipLevel },
        data,
        { bytesPerRow: n * 4, rowsPerImage: n },
        volume ? [n, n, n] : [n, n],
      );
    }
    return texture;
  }
}
