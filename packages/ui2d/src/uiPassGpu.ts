/**
 * The WebGPU half of an interface pass: a pipeline for each kind of target, and for each draw of a frame the buffers it
 * reads and a bind group for each picture.
 *
 * **Buffers for each draw and not for the pass**, because what is written to one is there before anything recorded runs:
 * two draws of a frame that wrote the same both showed the second. They are made the first time a frame draws so often and
 * kept, so a pass drawn once has what it always had.
 */
import { CANVAS_ALPHA_COVERS, REVERSED_DEPTH, SCENE_ALPHA_COVERS } from '@driftengine/core';
import type { PassContext } from '@driftengine/core';
import { GLYPH_REACH } from './glyphAtlas.ts';
import { UI_BINDINGS, UI_FRAG_WGSL, UI_VERT_WGSL } from './shaders/generated/ui.wgsl.ts';
import { UI_FLOATS } from './uiBatch.ts';
import type { UiBatch } from './uiBatch.ts';
import type { UiStore, UiTexture } from './uiStore.ts';

const VERT = UI_BINDINGS.UI_VERT;
const FRAG = UI_BINDINGS.UI_FRAG;
const STRIDE = UI_FLOATS * 4;
const STAGE_VERTEX = 1; // GPUShaderStage.VERTEX
const STAGE_FRAGMENT = 2; // GPUShaderStage.FRAGMENT
const UNIFORM_COPY_DST = 64 | 8; // GPUBufferUsage.UNIFORM | COPY_DST
const VERTEX_COPY_DST = 32 | 8; // GPUBufferUsage.VERTEX | COPY_DST

type Target = Extract<PassContext, { backend: 'webgpu' }>;

interface Bound {
  readonly group: GPUBindGroup;
  readonly letters: number;
  readonly picture: number;
}

/** What one draw of a frame shows, as it was where the draw was asked for. */
interface Kept {
  readonly vertexUniforms: GPUBuffer;
  readonly fragmentUniforms: GPUBuffer;
  instances: GPUBuffer | null;
  /** Floats there is room for in `instances`. */
  room: number;
  runs: Int32Array;
  runCount: number;
  gain: number;
  readonly groups: Map<UiTexture, Bound>;
}

export interface UiGpu {
  /** A pipeline for the target this pass was registered for, made before its first draw. */
  ready(format: GPUTextureFormat, depthFormat: GPUTextureFormat, samples: number): void;
  /**
   * Keep what a batch holds now, and answer the number to draw it by. `round` as `PassDefinition.keepDraw` has it; null writes
   * over what was kept first, for a draw nobody asked to keep.
   */
  keep(round: number | null, batch: UiBatch, toClip: Float32Array, gain: number): number;
  draw(target: Target, kept: number, transform: number): void;
  dispose(): void;
}

export function createUiGpu(
  device: GPUDevice,
  store: UiStore,
  inWorld: boolean,
  label: string,
): UiGpu {
  const texture = (binding: number): GPUBindGroupLayoutEntry => ({
    binding,
    visibility: STAGE_FRAGMENT,
    texture: { sampleType: 'float' },
  });
  const sampler = (binding: number): GPUBindGroupLayoutEntry => ({
    binding,
    visibility: STAGE_FRAGMENT,
    sampler: { type: 'filtering' },
  });
  const { uLetters, uPicture } = FRAG.textures;
  const layout = device.createBindGroupLayout({
    label: `${label}.layout`,
    entries: [
      { binding: VERT.uniforms, visibility: STAGE_VERTEX, buffer: { type: 'uniform' } },
      { binding: FRAG.uniforms, visibility: STAGE_FRAGMENT, buffer: { type: 'uniform' } },
      texture(uLetters.texture),
      sampler(uLetters.sampler),
      texture(uPicture.texture),
      sampler(uPicture.sampler),
    ],
  });
  const pipelineLayout = device.createPipelineLayout({ bindGroupLayouts: [layout] });
  const vertex = device.createShaderModule({ label: `${label}.vert`, code: UI_VERT_WGSL });
  const fragment = device.createShaderModule({ label: `${label}.frag`, code: UI_FRAG_WGSL });
  const uniforms = (size: number): GPUBuffer =>
    device.createBuffer({ label: `${label}.uniforms`, size, usage: UNIFORM_COPY_DST });
  const draws: Kept[] = [];
  let used = 0;
  let current: number | null = null;
  const next = (round: number | null): number => {
    if (round === null || round !== current) used = 0;
    current = round;
    if (used === draws.length)
      draws.push({
        vertexUniforms: uniforms(VERT.uniformSize),
        fragmentUniforms: uniforms(FRAG.uniformSize),
        instances: null,
        room: 0,
        runs: new Int32Array(0),
        runCount: 0,
        gain: 1,
        groups: new Map(),
      });
    used += 1;
    return used - 1;
  };
  const scratch = new ArrayBuffer(FRAG.uniformSize);
  const floats = new Float32Array(scratch);
  const ints = new Int32Array(scratch);
  const linear = device.createSampler({
    label: `${label}.linear`,
    magFilter: 'linear',
    minFilter: 'linear',
    mipmapFilter: 'linear',
  });

  /* Two levels of map and a number, so that a draw looks one up and makes nothing. */
  const pipelines = new Map<string, Map<number, GPURenderPipeline>>();
  const pipelineFor = (
    format: GPUTextureFormat,
    depthFormat: GPUTextureFormat,
    samples: number,
    covers: boolean,
  ): GPURenderPipeline => {
    /* The depth format is the frame's for as long as it lives, so the colour's says which target it is. */
    let held = pipelines.get(format);
    if (held === undefined) pipelines.set(format, (held = new Map()));
    const key = covers ? -samples : samples;
    let made = held.get(key);
    if (made === undefined) {
      made = device.createRenderPipeline({
        label: `${label}:${format}x${samples}`,
        layout: pipelineLayout,
        vertex: {
          module: vertex,
          entryPoint: 'main',
          buffers: [
            {
              arrayStride: STRIDE,
              stepMode: 'instance',
              attributes: Array.from({ length: 8 }, (_, i) => ({
                shaderLocation: i,
                offset: i * 16,
                format: 'float32x4' as const,
              })),
            },
          ],
        },
        fragment: {
          module: fragment,
          entryPoint: 'main',
          targets: [
            {
              format,
              blend: {
                color: { srcFactor: 'one', dstFactor: 'one-minus-src-alpha', operation: 'add' },
                alpha: covers ? CANVAS_ALPHA_COVERS : SCENE_ALPHA_COVERS,
              },
            },
          ],
        },
        primitive: { topology: 'triangle-list', cullMode: 'none' },
        multisample: { count: samples },
        depthStencil: {
          format: depthFormat,
          depthWriteEnabled: false,
          depthCompare: !inWorld ? 'always' : REVERSED_DEPTH ? 'greater-equal' : 'less-equal',
        },
      });
      held.set(key, made);
    }
    return made;
  };

  const groupFor = (kept: Kept, picture: UiTexture): GPUBindGroup | null => {
    const { letters } = store;
    if (picture.view === null || letters.view === null) return null;
    const known = kept.groups.get(picture);
    if (known?.letters === letters.version && known.picture === picture.version) return known.group;
    const group = device.createBindGroup({
      label: `${label}.bindGroup`,
      layout,
      entries: [
        { binding: VERT.uniforms, resource: { buffer: kept.vertexUniforms } },
        { binding: FRAG.uniforms, resource: { buffer: kept.fragmentUniforms } },
        { binding: uLetters.texture, resource: letters.view },
        { binding: uLetters.sampler, resource: linear },
        { binding: uPicture.texture, resource: picture.view },
        { binding: uPicture.sampler, resource: linear },
      ],
    });
    kept.groups.set(picture, { group, letters: letters.version, picture: picture.version });
    return group;
  };

  return {
    ready: (format, depthFormat, samples) => void pipelineFor(format, depthFormat, samples, false),
    keep(round, batch, toClip, gain) {
      const at = next(round);
      const kept = draws[at] as Kept;
      if (kept.instances === null || kept.room < batch.instances.length) {
        kept.instances?.destroy();
        kept.room = batch.instances.length;
        kept.instances = device.createBuffer({
          label: `${label}.instances`,
          size: kept.room * 4,
          usage: VERTEX_COPY_DST,
        });
      }
      const numbers = batch.runCount * 2;
      if (kept.runs.length < numbers) kept.runs = new Int32Array(batch.runs.length);
      for (let i = 0; i < numbers; i += 1) kept.runs[i] = batch.runs[i] as number;
      kept.runCount = batch.runCount;
      kept.gain = gain;
      device.queue.writeBuffer(kept.vertexUniforms, 0, toClip as Float32Array<ArrayBuffer>);
      device.queue.writeBuffer(
        kept.instances,
        0,
        batch.instances.buffer as ArrayBuffer,
        0,
        batch.count * STRIDE,
      );
      return at;
    },
    draw(target, at, transform) {
      const kept = draws[at];
      if (kept === undefined || kept.instances === null) return;
      floats[FRAG.fields.uGain.offset / 4] = kept.gain;
      floats[FRAG.fields.uReach.offset / 4] = GLYPH_REACH;
      ints[FRAG.fields.uOutputTransform.offset / 4] = transform;
      floats[FRAG.fields.uOutputExposure.offset / 4] = 1;
      device.queue.writeBuffer(kept.fragmentUniforms, 0, scratch);
      const { pass } = target;
      pass.setPipeline(
        pipelineFor(
          target.format,
          target.depthFormat,
          target.samples,
          target.coversCanvas === true,
        ),
      );
      let first = 0;
      for (let run = 0; run < kept.runCount; run += 1) {
        const slot = kept.runs[run * 2] as number;
        const count = kept.runs[run * 2 + 1] as number;
        const picture = slot < 0 ? store.colored : store.pictures[slot];
        const group = picture === null || picture === undefined ? null : groupFor(kept, picture);
        if (group !== null) {
          pass.setBindGroup(0, group);
          pass.setVertexBuffer(0, kept.instances, first * STRIDE, count * STRIDE);
          pass.draw(6, count);
        }
        first += count;
      }
    },
    dispose() {
      for (const kept of draws.splice(0)) {
        kept.vertexUniforms.destroy();
        kept.fragmentUniforms.destroy();
        kept.instances?.destroy();
      }
      used = 0;
    },
  };
}
