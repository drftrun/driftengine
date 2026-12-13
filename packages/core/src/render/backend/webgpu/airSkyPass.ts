/** The WebGPU half of a sky of real air: its pipeline, its ring and the blocks it reads, made at the first one. */
import type { AirTable } from '../../../environment/airTable.ts';
import type { SkyAir } from '../../../environment/skylight.ts';
import { AIR_BLOCK, airTexels, createAirSkyState, resolveAirSky } from '../../airSky.ts';
import { AIRSKY_BINDINGS, AIR_SKY_FRAG_WGSL } from '../../shaders/generated/airSky.wgsl.ts';
import type { PipelineCache } from './pipelineCache.ts';
import { skyPipeline } from './skyPass.ts';
import { UniformRing } from './uniformRing.ts';

const { fields, uniforms: UNIFORMS, uniformSize, textures } = AIRSKY_BINDINGS.AIR_SKY_FRAG;
const BLOCK = textures.uAirTable;
const VISIBILITY_FRAGMENT = 0x2;
const USAGE_TEXTURE = 0x4 | 0x2;

/** The fields, for the caller to write what every sky has into `floats`. */
export const AIR_SKY_FIELDS = fields;

export class AirSkyPass {
  /** The block being filled, and the same bytes as ints. */
  readonly floats = new Float32Array(uniformSize / 4);
  readonly ints = new Int32Array(this.floats.buffer);
  readonly ring: UniformRing;
  private readonly layout: GPUBindGroupLayout;
  private readonly sampler: GPUSampler;
  private readonly state = createAirSkyState();
  private readonly groups = new WeakMap<AirTable, GPUBindGroup>();

  constructor(
    private readonly device: GPUDevice,
    draws: number,
    usage: number,
  ) {
    this.ring = new UniformRing(device, uniformSize, draws, usage, 'airSky.ring');
    this.sampler = device.createSampler({
      label: 'airSky.sampler',
      magFilter: 'linear',
      minFilter: 'linear',
    });
    this.layout = device.createBindGroupLayout({
      label: 'airSky.layout',
      entries: [
        {
          binding: UNIFORMS,
          visibility: VISIBILITY_FRAGMENT,
          buffer: { type: 'uniform', hasDynamicOffset: true, minBindingSize: uniformSize },
        },
        {
          binding: BLOCK.texture,
          visibility: VISIBILITY_FRAGMENT,
          texture: { viewDimension: '3d' },
        },
        { binding: BLOCK.sampler, visibility: VISIBILITY_FRAGMENT, sampler: {} },
      ],
    });
  }

  pipeline(cache: PipelineCache): GPURenderPipeline {
    return skyPipeline(cache, this.device, this.layout, 'airSky', AIR_SKY_FRAG_WGSL);
  }

  /** Write what is the air's own into `floats`. */
  write(air: SkyAir, sky: Parameters<typeof resolveAirSky>[1]): void {
    const state = resolveAirSky(air, sky, this.state);
    const { floats } = this;
    floats.set(state.airSun, fields.uAirSun.offset / 4);
    floats.set(state.airMoon, fields.uAirMoon.offset / 4);
    floats.set(state.discLow, fields.uDiscLow.offset / 4);
    floats.set(state.discHigh, fields.uDiscHigh.offset / 4);
    floats.set(state.airShape, fields.uAirShape.offset / 4);
    floats.set(state.cloudColor, fields.uCloudColor.offset / 4);
    floats.set(state.starlight, fields.uStarlight.offset / 4);
    floats.set(state.starlitGround, fields.uStarlitGround.offset / 4);
  }

  /** The group for one table, whose block is uploaded the first time it is drawn. */
  groupOf(table: AirTable): GPUBindGroup {
    const held = this.groups.get(table);
    if (held !== undefined) return held;
    const { device } = this;
    const [width, height, depth] = AIR_BLOCK;
    const texture = device.createTexture({
      label: 'airSky.block',
      size: [width, height, depth],
      dimension: '3d',
      format: 'rgba16float',
      usage: USAGE_TEXTURE,
    });
    const texels = airTexels(table);
    device.queue.writeTexture(
      { texture },
      texels as Uint16Array<ArrayBuffer>,
      { bytesPerRow: width * 8, rowsPerImage: height },
      [width, height, depth],
    );
    const group = device.createBindGroup({
      label: 'airSky.group',
      layout: this.layout,
      entries: [
        { binding: UNIFORMS, resource: { buffer: this.ring.buffer, size: uniformSize } },
        { binding: BLOCK.texture, resource: texture.createView() },
        { binding: BLOCK.sampler, resource: this.sampler },
      ],
    });
    this.groups.set(table, group);
    return group;
  }
}
