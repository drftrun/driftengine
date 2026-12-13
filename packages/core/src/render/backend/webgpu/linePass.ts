import { DEPTH_COMPARE } from '../../depthConvention.ts';
import {
  LINE_BINDINGS,
  LINE_FRAG_WGSL,
  LINE_VERT_WGSL,
} from '../../shaders/generated/line.wgsl.ts';
import { CANDIDATE_TEXELS, STROKE_TEXELS_WIDE, StrokeTexels } from '../../lineStroke.ts';
import type { UniformFields } from './scatterPass.ts';
import { DEPTH_FORMAT } from './flatPass.ts';
import type { PipelineCache } from './pipelineCache.ts';
import { shaderModule } from './shaderModules.ts';
import { SCENE_ALPHA_COVERS } from '../../sceneCoverage.ts';

/**
 * The line pass: a polyline with a real width, joined at its corners.
 *
 * **No vertex buffers.** Both stages read the segments from one texture, six vertices a segment, since
 * a fragment has to know its neighbours to leave them the pixels that are theirs. `lineStroke.ts`
 * writes the texels and `shaders/line.ts` says what is made of them, for this backend and WebGL2 alike;
 * what is here is the texture, its bind group and the pipeline.
 *
 * **Uniforms are a `UniformRing`, one slot a draw, not a single block like `boltPass.ts`'s.**
 * A bolt pool is drawn once a frame in every scene that has shipped so far, so a single block
 * happened to be safe there; a polyline is exactly the shape `uniformRing.ts`'s own comment
 * warns about — a waveform, several trails, a plotted curve, all in one frame — and
 * `queue.writeBuffer` does not interleave with recorded draw commands, so a single block
 * written more than once in a frame gives *every* draw that frame the last write. Found on
 * this page's own demo, which draws seven polylines a frame: every stroke rendered at the last
 * one's transform, colour and width, which on WebGPU alone put every shape at the last draw's
 * position and looked exactly like nothing had rendered rather than like a transform bug — see
 * `drawLines` in `webgpu/renderer.ts`.
 */

export const LINE_VERT_FIELDS: UniformFields = LINE_BINDINGS.LINE_VERT.fields;
export const LINE_VERT_SIZE = LINE_BINDINGS.LINE_VERT.uniformSize;
export const LINE_FRAG_FIELDS: UniformFields = LINE_BINDINGS.LINE_FRAG.fields;
export const LINE_FRAG_SIZE = LINE_BINDINGS.LINE_FRAG.uniformSize;

const VERT_BINDING = LINE_BINDINGS.LINE_VERT.uniforms;
const FRAG_BINDING = LINE_BINDINGS.LINE_FRAG.uniforms;
const VERT_STROKE = LINE_BINDINGS.LINE_VERT.textures.uStroke.texture;
const FRAG_STROKE = LINE_BINDINGS.LINE_FRAG.textures.uStroke.texture;

const VISIBILITY_VERTEX = 0x1;
const VISIBILITY_FRAGMENT = 0x2;
const USAGE_TEXELS = 0x4 | 0x2; // TEXTURE_BINDING | COPY_DST

/** A polyline batch on the device, behind the surface's opaque handle. */
export interface GpuLines {
  /** The segments as the shader reads them, and what is known of the strokes they make. */
  readonly texels: StrokeTexels;
  readonly texture: GPUTexture;
  /** Its texels beside the two uniform rings, so a batch's draws differ only in their offsets. */
  readonly bindGroup: GPUBindGroup;
  dispose(): void;
}

export function createGpuLines(
  device: GPUDevice,
  capacity: number,
  label: string,
  layout: GPUBindGroupLayout,
  vertices: GPUBuffer,
  fragments: GPUBuffer,
): GpuLines {
  const texels = new StrokeTexels(capacity);
  const texture = device.createTexture({
    label: `${label}.segments`,
    size: [STROKE_TEXELS_WIDE, texels.height],
    format: 'rgba32uint',
    usage: USAGE_TEXELS,
  });
  const view = texture.createView();
  const bindGroup = device.createBindGroup({
    label: `${label}.bindGroup`,
    layout,
    entries: [
      { binding: VERT_BINDING, resource: { buffer: vertices, size: LINE_VERT_SIZE } },
      { binding: FRAG_BINDING, resource: { buffer: fragments, size: LINE_FRAG_SIZE } },
      { binding: VERT_STROKE, resource: view },
      { binding: FRAG_STROKE, resource: view },
    ],
  });
  return { texels, texture, bindGroup, dispose: () => texture.destroy() };
}

/**
 * Send what changed: the segments, and their candidate lists where those were made again, in which
 * case the segments too, since a list's length is on its segment.
 */
export function uploadGpuLines(
  device: GPUDevice,
  lines: GpuLines,
  changed: boolean,
  listed: boolean,
): void {
  const { texels } = lines;
  const write = (row: number, rows: number): void =>
    device.queue.writeTexture(
      { texture: lines.texture, origin: [0, row, 0] },
      texels.words,
      {
        offset: row * STROKE_TEXELS_WIDE * 16,
        bytesPerRow: STROKE_TEXELS_WIDE * 16,
        rowsPerImage: rows,
      },
      [STROKE_TEXELS_WIDE, rows],
    );
  if (changed || listed) write(0, texels.segmentRows);
  if (listed) {
    write(
      texels.listsAt / STROKE_TEXELS_WIDE,
      Math.ceil((texels.count * CANDIDATE_TEXELS) / STROKE_TEXELS_WIDE),
    );
  }
}

/**
 * `hasDynamicOffset: true` on both bindings, which the ring needs for the reason this file's own
 * top comment gives.
 *
 * **This used to say "unlike `boltPass.ts`", and that stopped being true on 2026-09-02** when
 * bolts, caustics, the flock and the wind streaks all gained rings of their own. A comment naming
 * a neighbour's shortcoming is a comment that goes stale when the neighbour is fixed.
 */
export function createLineBindGroupLayout(device: GPUDevice): GPUBindGroupLayout {
  return device.createBindGroupLayout({
    label: 'line.layout',
    entries: [
      {
        binding: VERT_BINDING,
        visibility: VISIBILITY_VERTEX,
        buffer: { type: 'uniform', hasDynamicOffset: true, minBindingSize: LINE_VERT_SIZE },
      },
      {
        binding: FRAG_BINDING,
        visibility: VISIBILITY_FRAGMENT,
        buffer: { type: 'uniform', hasDynamicOffset: true, minBindingSize: LINE_FRAG_SIZE },
      },
      { binding: VERT_STROKE, visibility: VISIBILITY_VERTEX, texture: { sampleType: 'uint' } },
      { binding: FRAG_STROKE, visibility: VISIBILITY_FRAGMENT, texture: { sampleType: 'uint' } },
    ],
  });
}

/**
 * The pipeline.
 *
 * **Alpha blended, depth tested, depth not written, nothing culled.** Alpha rather than
 * `boltPipeline`'s additive, matching `LineBatch.drawTo`'s WebGL2 state exactly: a line occludes
 * in colour but must not punch a hole in the depth buffer from its own soft antialiased edge,
 * the same discipline the SDF text pass follows. Nothing culled for the reason `lineBatch.ts`
 * gives: the quad turns to the view, so its winding flips with the camera angle.
 */
export function linePipeline(
  cache: PipelineCache,
  device: GPUDevice,
  layout: GPUBindGroupLayout,
  /**
   * Whether this stroke is *light arriving* rather than a thing in the world.
   *
   * **A second pipeline rather than a second verb, and it does not make a line a bolt.** Blending
   * is pipeline state on this backend, so an additive stroke is a variant with its own cache key —
   * the same arrangement `depthWrite` already has for a translucent mesh. What it is not is a mode
   * flag turning `drawLines` into `drawBolts`: a bolt jitters along its own path because it is
   * lightning, which is a fact about geometry that nothing here touches.
   */
  additive = false,
): GPURenderPipeline {
  return cache.get(additive ? 'line:additive' : 'line', () => ({
    label: additive ? 'line.additive' : 'line',
    layout: device.createPipelineLayout({ bindGroupLayouts: [layout] }),
    vertex: {
      module: shaderModule(device, { label: 'line.vert', code: LINE_VERT_WGSL }),
      entryPoint: 'main',
      buffers: [],
    },
    fragment: {
      module: shaderModule(device, { label: 'line.frag', code: LINE_FRAG_WGSL }),
      entryPoint: 'main',
      targets: [
        {
          format: cache.format,
          /* The additive arm is `boltPass`'s exactly, because it is the same statement about the
             same kind of thing: light adds to what is behind it and never covers it. */
          blend: additive
            ? {
                color: { srcFactor: 'src-alpha', dstFactor: 'one', operation: 'add' },
                alpha: { srcFactor: 'zero', dstFactor: 'one', operation: 'add' },
              }
            : {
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
    primitive: { topology: 'triangle-list', cullMode: 'none' },
    multisample: { count: cache.sampleCount },
    depthStencil: { format: DEPTH_FORMAT, depthWriteEnabled: false, depthCompare: DEPTH_COMPARE },
  }));
}
