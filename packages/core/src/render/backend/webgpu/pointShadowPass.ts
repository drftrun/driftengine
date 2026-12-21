import { mat3, type mat4 } from 'gl-matrix';

import { LIVE_POINT_SHADOW_MAPS, POINT_SHADOW_POOL } from '../../lightBudget.ts';
import { OCTAHEDRAL_EDGE } from '../../pointShadowArray.ts';
import {
  createFaceRange,
  DEFAULT_SOURCE_RADIUS,
  FACE_COUNT,
  POINT_SHADOW_NEAR,
  PointShadowImage,
  pointShadowFaceRotation,
  pointShadowFaceViewProj,
  type FaceRange,
  type PointShadowSource,
} from '../../pointShadowImage.ts';
import {
  OCTAHEDRAL_RESOLVE_FRAG_WGSL,
  OCTAHEDRAL_RESOLVE_VERT_WGSL,
} from '../../shaders/generated/octahedralResolve.wgsl.ts';
import { SHADOW_FORMAT } from './depthPass.ts';
import { GpuPointGlassTint } from './pointGlassTintPass.ts';
import type { MipPipelines } from './surfaceTexturePass.ts';
import { UniformRing } from './uniformRing.ts';

/**
 * A point light's shadow on this device: one octahedral layer, filled a face at a time.
 *
 * **The state is `PointShadowImage`'s and so is every decision in it**, which is what makes
 * this file short: a cube texture, six single-layer views to attach, one cube view to sample,
 * and a loop that opens a pass per face. Six shipped bug fixes come with the image rather than
 * being re-earned here — see that module.
 *
 * **Six passes, not six draws into one.** WebGPU attaches exactly one texture subresource to a
 * depth attachment, so a face is a render pass of its own; the clear that the GL path gets from
 * `gl.clear` is the pass's own `depthClearValue`. The cost is the same either way — the caster
 * set is walked once per face — which is why `pointShadowBudget.ts` exists on both backends.
 */

const USAGE_RENDER_ATTACHMENT = 0x10;
const USAGE_TEXTURE_BINDING = 0x4;
const USAGE_UNIFORM_DST = 0x40 | 0x8; // UNIFORM | COPY_DST
const VISIBILITY_FRAGMENT = 0x2;

/**
 * Slots for one frame's resolves: every pool layer's six faces, which no budget ever reaches.
 *
 * At 256 bytes a slot that is 24 KB of staging for a ceiling nothing approaches — the face
 * budget is a handful a frame — and the alternative is `allocate` returning null and a face
 * silently not landing in its layer.
 */
const RESOLVE_SLOTS = (POINT_SHADOW_POOL + LIVE_POINT_SHADOW_MAPS) * FACE_COUNT;
/** Twice once glass arrives: a face resolves its opaque depth and then its glass. */
const DEPTH_RESOLVE_SLOTS = 2 * RESOLVE_SLOTS;
const USAGE_COPY = 0x01 | 0x02; // COPY_SRC | COPY_DST

/** `mat3x3<f32>` then four scalars, at std140's sixteen-byte columns: see the generated struct. */
const RESOLVE_UNIFORM_SIZE = 64;

/** Filled per resolved face, at module scope, because a bake runs inside the frame's budget. */
const faceRotation = mat3.create();
/** One mat3x3 column, staged so `writeFloats` takes an array without allocating one. */
const rotationColumn = new Float32Array(3);

/**
 * Every point light's shadow as one array texture, and the scratch that fills it.
 *
 * The WebGPU half of `pointShadowArray.ts`; the reasoning lives there, and this is one texture,
 * one scratch and a pipeline. **The scratch is a separate texture on this backend too**, and not
 * for WebGL2's reason: WebGPU rejects a pass outright for holding a texture it is also sampling,
 * where WebGL2 raises `INVALID_OPERATION` at the draw. Two ways of saying the same thing, and
 * both say the resolve reads the scratch.
 */
export class GpuPointShadowArray {
  /** Lights this array holds; the storage doubles under it once glass arrives. */
  readonly layers: number;
  /** Where a face is rendered before it is resolved. One, shared by every light. */
  scratchView: GPUTextureView;

  /** Replaced once, when glass first casts: see `growForGlass`. */
  private texture: GPUTexture;
  private arrayView: GPUTextureView;
  private tint: GpuPointGlassTint | null = null;
  private readonly device: GPUDevice;
  private faceSize: number;
  private scratch: GPUTexture;
  private layerViews: GPUTextureView[] = [];
  private readonly pipeline: GPURenderPipeline;
  private bindGroup: GPUBindGroup;
  private readonly resolveLayout: GPUBindGroupLayout;
  private readonly resolveSampler: GPUSampler;
  /**
   * A slot per resolved face, not one buffer written six times.
   *
   * **`queue.writeBuffer` does not interleave with encoded commands.** Writes are ordered on
   * the queue timeline and the encoder is submitted afterwards, so six writes between six
   * passes give all six passes the *last* face's rotation and index — and five of them then
   * discard every fragment, because `uFaceIndex` does not match. The layer stays empty and the
   * light stops casting, which reads as a lighting change rather than as a missing upload.
   *
   * That is the failure `UniformRing` exists for, described in its own header, and this file
   * reproduced it exactly. Found by capturing: WebGPU diverged from WebGL2 by seven times and
   * came out *brighter*, and flipping a coordinate in the resolve changed the frame by not one
   * pixel — which is what an empty map looks like.
   */
  private readonly ring: UniformRing;

  constructor(
    device: GPUDevice,
    faceSize: number,
    lightCount: number,
    /** Layers above the point pool, for a world's casting rectangles. See `pointShadowArray.ts`. */
    extraLayers = 0,
  ) {
    this.layers =
      Math.min(lightCount, POINT_SHADOW_POOL) + LIVE_POINT_SHADOW_MAPS + Math.max(0, extraLayers);
    this.device = device;
    this.faceSize = faceSize;

    this.texture = depthArray(device, this.layers);
    this.arrayView = this.texture.createView({ dimension: '2d-array' });
    this.layerViews = layerViewsOf(this.texture, this.layers);

    this.scratch = device.createTexture({
      label: 'pointShadow.scratch',
      size: [faceSize, faceSize],
      format: SHADOW_FORMAT,
      usage: USAGE_RENDER_ATTACHMENT | USAGE_TEXTURE_BINDING,
    });
    this.scratchView = this.scratch.createView();

    this.ring = new UniformRing(
      device,
      RESOLVE_UNIFORM_SIZE,
      DEPTH_RESOLVE_SLOTS,
      USAGE_UNIFORM_DST,
      'pointShadow.resolve.uniforms',
    );
    /*
     * `non-filtering` and `unfilterable-float`, matching `flatPass.ts`: the scratch is a depth
     * format, whose supported sample types are UnfilterableFloat and Depth and never plain
     * Float, and nothing here asks the hardware to filter.
     */
    const layout = device.createBindGroupLayout({
      label: 'pointShadow.resolve.layout',
      entries: [
        {
          binding: 1,
          visibility: VISIBILITY_FRAGMENT,
          buffer: {
            type: 'uniform',
            hasDynamicOffset: true,
            minBindingSize: RESOLVE_UNIFORM_SIZE,
          },
        },
        {
          binding: 32,
          visibility: VISIBILITY_FRAGMENT,
          texture: { sampleType: 'unfilterable-float' },
        },
        { binding: 33, visibility: VISIBILITY_FRAGMENT, sampler: { type: 'non-filtering' } },
      ],
    });
    this.resolveLayout = layout;
    this.resolveSampler = device.createSampler({ label: 'pointShadow.resolve.sampler' });
    this.bindGroup = this.resolveGroup();
    this.pipeline = device.createRenderPipeline({
      label: 'pointShadow.resolve',
      layout: device.createPipelineLayout({ bindGroupLayouts: [layout] }),
      vertex: {
        module: device.createShaderModule({ code: OCTAHEDRAL_RESOLVE_VERT_WGSL }),
        entryPoint: 'main',
      },
      fragment: {
        module: device.createShaderModule({ code: OCTAHEDRAL_RESOLVE_FRAG_WGSL }),
        entryPoint: 'main',
        targets: [],
      },
      primitive: { topology: 'triangle-list' },
      /*
       * `always`, because this is a copy and not a render: the layer holds whatever the previous
       * bake of this light left, and a fragment that lost a comparison would leave half of one
       * image and half of another.
       */
      depthStencil: { format: SHADOW_FORMAT, depthWriteEnabled: true, depthCompare: 'always' },
    });
  }

  /**
   * Write the scratch's contents into `layer`'s region for `face`.
   *
   * A pass of its own on the caller's encoder, with `load` rather than `clear`: the other five
   * faces of this layer are already there and must survive. `discard` in the shader is what
   * keeps this face to its own region.
   */
  resolve(
    encoder: GPUCommandEncoder,
    layer: number,
    face: number,
    far: number,
    near: number,
  ): void {
    this.resolveInto(encoder, layer * this.stride, face, far, near);
  }

  /** The face's glass depth into light `layer`'s glass layer, 2L + 1. */
  resolveGlass(
    encoder: GPUCommandEncoder,
    layer: number,
    face: number,
    far: number,
    near: number,
  ): void {
    if (this.tint === null) return;
    this.resolveInto(encoder, 2 * layer + 1, face, far, near);
  }

  /** The array, as the shader samples it. Replaced once, when glass first casts. */
  get view(): GPUTextureView {
    return this.arrayView;
  }

  get hasGlass(): boolean {
    return this.tint !== null;
  }

  /** The resolve's bindings, which read the scratch. */
  private resolveGroup(): GPUBindGroup {
    return this.device.createBindGroup({
      label: 'pointShadow.resolve',
      layout: this.resolveLayout,
      entries: [
        { binding: 1, resource: { buffer: this.ring.buffer, size: RESOLVE_UNIFORM_SIZE } },
        { binding: 32, resource: this.scratchView },
        { binding: 33, resource: this.resolveSampler },
      ],
    });
  }

  /**
   * Draw each face at another size from now on. The images kept are another size of their own and stay as they are, to be
   * drawn again over the frames that follow; false where glass has grown a tint, whose own scratch is sized from the face
   * and is made with the pass that first draws glass, so the caller makes the array again instead.
   */
  resizeFaces(faceSize: number): boolean {
    if (this.tint !== null) return false;
    if (faceSize === this.faceSize) return true;
    this.scratch.destroy();
    this.faceSize = faceSize;
    this.scratch = this.device.createTexture({
      label: 'pointShadow.scratch',
      size: [faceSize, faceSize],
      format: SHADOW_FORMAT,
      usage: USAGE_RENDER_ATTACHMENT | USAGE_TEXTURE_BINDING,
    });
    this.scratchView = this.scratch.createView();
    this.bindGroup = this.resolveGroup();
    return true;
  }

  /** Physical layers a light: 1, or 2 once glass has interleaved the array. */
  get stride(): number {
    return this.tint === null ? 1 : 2;
  }

  /** The lights' glass tint, once glass has cast. */
  get glassTint(): GpuPointGlassTint | null {
    return this.tint;
  }

  /**
   * Interleave the array for glass, on `encoder`: light L's depth moves to 2L and its glass takes
   * 2L + 1, every glass layer born at the far plane, and the tint made. The reasoning, and why no
   * map re-bakes, is `PointShadowArray.growForGlass`'s.
   *
   * Returns the texture it replaced, which the caller destroys once `encoder` is submitted — the
   * copies out of it are recorded there — or null when the array had already grown.
   */
  growForGlass(
    encoder: GPUCommandEncoder,
    tintEdge: number,
    pipelines: MipPipelines,
  ): GPUTexture | null {
    if (this.tint !== null) return null;
    const old = this.texture;
    const texture = depthArray(this.device, this.layers * 2);
    for (let layer = 0; layer < this.layers; layer++) {
      encoder.copyTextureToTexture(
        { texture: old, origin: { x: 0, y: 0, z: layer } },
        { texture, origin: { x: 0, y: 0, z: 2 * layer } },
        [OCTAHEDRAL_EDGE, OCTAHEDRAL_EDGE, 1],
      );
    }
    this.texture = texture;
    this.arrayView = texture.createView({ dimension: '2d-array' });
    this.layerViews = layerViewsOf(texture, this.layers * 2);
    /* Nothing is nearer a lamp than a pane that has not been drawn. */
    for (let layer = 0; layer < this.layers; layer++) {
      encoder
        .beginRenderPass({
          label: 'pointShadow.glass.clear',
          colorAttachments: [],
          depthStencilAttachment: {
            view: this.layerViews[2 * layer + 1] as GPUTextureView,
            depthClearValue: 1,
            depthLoadOp: 'clear',
            depthStoreOp: 'store',
          },
        })
        .end();
    }
    this.tint = new GpuPointGlassTint(
      this.device,
      pipelines,
      this.faceSize,
      tintEdge,
      this.layers,
      RESOLVE_SLOTS,
      encoder,
    );
    return old;
  }

  /** The scratch into physical layer `physical`'s region for `face`. */
  private resolveInto(
    encoder: GPUCommandEncoder,
    physical: number,
    face: number,
    far: number,
    near: number,
  ): void {
    const view = this.layerViews[physical];
    if (view === undefined) return;
    const slot = this.ring.allocate();
    if (slot === null) return;

    pointShadowFaceRotation(face, faceRotation);
    /* WGSL pads a mat3x3 to three four-float columns; the generated struct expects that. */
    for (let column = 0; column < 3; column++) {
      rotationColumn[0] = faceRotation[column * 3] as number;
      rotationColumn[1] = faceRotation[column * 3 + 1] as number;
      rotationColumn[2] = faceRotation[column * 3 + 2] as number;
      this.ring.writeFloats(slot, column * 16, rotationColumn);
    }
    this.ring.writeInt(slot, 48, face);
    this.ring.writeFloat(slot, 52, far);
    this.ring.writeFloat(slot, 56, near);
    this.ring.writeFloat(slot, 60, OCTAHEDRAL_EDGE);

    const pass = encoder.beginRenderPass({
      label: 'pointShadow.resolve',
      colorAttachments: [],
      depthStencilAttachment: {
        view,
        depthLoadOp: 'load',
        depthStoreOp: 'store',
      },
    });
    pass.setPipeline(this.pipeline);
    pass.setBindGroup(0, this.bindGroup, [slot]);
    pass.draw(3);
    pass.end();
  }

  /** Start a frame's bakes. See the ring: slots are reused and nothing is freed. */
  beginFrame(): void {
    this.ring.reset();
    this.tint?.beginFrame();
  }

  /** Upload every slot this frame's resolves took, in one write, before the encoder is submitted. */
  flush(): void {
    this.ring.flush();
    this.tint?.flush();
  }

  dispose(): void {
    this.texture.destroy();
    this.scratch.destroy();
    this.ring.dispose();
    this.tint?.dispose();
  }
}

/** What a face's pass needs from the caller: somewhere to record, and the casters to record. */
export type PointShadowFacePass = (view: GPUTextureView, viewProj: mat4) => void;

/**
 * And what turns that face into its region of the light's octahedral layer — and, where the face
 * offered glass, draws and resolves that too, lit from the bake origin `x`, `y`, `z`.
 */
export type PointShadowResolve = (
  layer: number,
  face: number,
  far: number,
  near: number,
  x: number,
  y: number,
  z: number,
) => void;

export class GpuPointShadowMap implements PointShadowSource {
  readonly size: number;
  /** Which layer of the shared array this map's image lives in. See `pointShadowMap.ts`. */
  readonly layer: number;

  private readonly array: () => GpuPointShadowArray | null;
  private readonly image = new PointShadowImage();
  private readonly range: FaceRange = createFaceRange();

  constructor(array: () => GpuPointShadowArray | null, layer: number, size: number) {
    this.array = array;
    this.layer = layer;
    this.size = size;
  }

  get far(): number {
    return this.image.far;
  }

  get near(): number {
    return this.image.near;
  }

  get sourceRadius(): number {
    return this.image.sourceRadius;
  }

  /** Where the image was rendered from, not where the light is now. See the image. */
  get originX(): number {
    return this.image.originX;
  }

  get originY(): number {
    return this.image.originY;
  }

  get originZ(): number {
    return this.image.originZ;
  }

  get hasBaked(): boolean {
    return this.image.hasBaked;
  }

  get presence(): number {
    return this.image.presence;
  }

  matchesSource(
    x: number,
    y: number,
    z: number,
    range: number,
    near: number,
    sourceRadius = DEFAULT_SOURCE_RADIUS,
    tolerance = 0,
  ): boolean {
    return this.image.matchesSource(x, y, z, range, near, sourceRadius, tolerance);
  }

  advance(dt: number): void {
    this.image.advance(dt);
  }

  forget(): void {
    this.image.forget();
  }

  /** The still world changed under this image: render it again, and sample it until then. */
  outdate(): void {
    this.image.outdate();
  }

  /**
   * Render up to `maxFaces` of the six, resuming a bake already under way.
   *
   * Returns how many faces were rendered. `renderFace` is handed the attachment and the face's
   * view-projection and is expected to open a pass and draw the casters into it — the renderer
   * owns the encoder and the pipelines, so it owns the pass.
   *
   * The scratch matrix is the caller's for the same reason `pointShadowFaceViewProj` takes one:
   * this runs once per face of every bake and `AGENTS.md` allows no allocation there.
   */
  bake(
    x: number,
    y: number,
    z: number,
    range: number,
    renderFace: PointShadowFacePass,
    resolveFace: PointShadowResolve,
    scratch: mat4,
    near = POINT_SHADOW_NEAR,
    sourceRadius = DEFAULT_SOURCE_RADIUS,
    maxFaces = FACE_COUNT,
  ): number {
    /*
     * What to render now, **and what to render it for**. A bake in flight owns the parameters
     * it started with; the arguments here only propose one that is not already under way. See
     * `planBake` for the permanent artefact reading them unconditionally left in a moving
     * light's map, and `pointShadowMap.ts` for the other backend making the identical call.
     */
    const plan = this.image.planBake(x, y, z, range, near, sourceRadius, maxFaces, this.range);
    const { first, last } = plan;
    if (last <= first) return 0;
    const array = this.array();
    if (array === null) return 0;

    for (let face = first; face < last; face++) {
      renderFace(
        array.scratchView,
        pointShadowFaceViewProj(face, plan.x, plan.y, plan.z, plan.near, plan.range, scratch),
      );
      resolveFace(this.layer, face, plan.range, plan.near, plan.x, plan.y, plan.z);
    }

    this.image.completeBake(last, plan.x, plan.y, plan.z, plan.range, plan.near, plan.sourceRadius);
    return last - first;
  }

  /** Nothing to free: every GPU object belongs to `GpuPointShadowArray` now. */
  dispose(): void {}
}

/** The depth array, copyable so glass can interleave it without a re-bake. */
function depthArray(device: GPUDevice, layers: number): GPUTexture {
  return device.createTexture({
    label: 'pointShadow.array',
    size: [OCTAHEDRAL_EDGE, OCTAHEDRAL_EDGE, layers],
    format: SHADOW_FORMAT,
    usage: USAGE_RENDER_ATTACHMENT | USAGE_TEXTURE_BINDING | USAGE_COPY,
  });
}

/** One single-layer view per physical layer: a depth attachment takes exactly one. */
function layerViewsOf(texture: GPUTexture, layers: number): GPUTextureView[] {
  const views: GPUTextureView[] = [];
  for (let layer = 0; layer < layers; layer++) {
    views.push(
      texture.createView({
        label: `pointShadow.layer${layer}`,
        dimension: '2d',
        baseArrayLayer: layer,
        arrayLayerCount: 1,
      }),
    );
  }
  return views;
}
