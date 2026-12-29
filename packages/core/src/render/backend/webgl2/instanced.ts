import { cullInstances, instancesBox } from '../../instanceCull.ts';
import {
  INSTANCE_FLOATS,
  INSTANCE_STRIDE,
  createMeshInstances,
  packInstances,
  untinted,
} from '../../instances.ts';
import type { MeshInstances } from '../../instances.ts';
import type { Mesh } from '../../mesh.ts';
import type { FrustumPlanes } from '../../../math/frustum.ts';
import { boundsInClip, packInstanceClocks } from '../../boneAnimation.ts';
import type { Bounds } from '../../../math/bounds.ts';
import { GlInstanceClocks, type GlBoneAnimation } from './boneAnimations.ts';

/** Frames in a row a batch is rewritten in before it is one that moves, and is stored as one. */
const MOVING_AFTER = 8;
/** Frames without a rewrite before it is taken to have come to rest. */
const RESTING_AFTER = 120;

/**
 * One batch of a mesh: its per-instance buffer and a vertex array of its own.
 *
 * The twin of the WebGPU batch and deliberately the same shape, because which floats go where is
 * a decision shared through `instances.ts` and only the binding is per-backend. The vertex array is
 * the batch's rather than the mesh's (`Mesh.createInstanceArray`), which is what lets one mesh carry
 * a batch per region.
 *
 * **A culling batch holds a second buffer and array**, for the instances `cullInstances` keeps each
 * camera draw. The full set stays in the first, because a shadow pass, a mirror and a probe each
 * see a different part of the batch than the camera does, and they draw from it.
 *
 * Staging arrays are allocated here and rewritten in place, so a frame re-uploading or re-culling a
 * batch allocates nothing.
 */
export class InstancedBatch {
  readonly mesh: Mesh;
  readonly capacity: number;
  /** Whether the last upload gave no instance a colour or an opacity of its own. */
  untinted = false;
  /** Whether it was ever uploaded, be it with none. See `warnUngiven`. */
  given = false;
  /** Whether the camera draw culls this batch. See `InstancedOptions.cull`. */
  readonly cull: boolean;
  /** The world box around every live instance, fitted at upload. See `instancesBox`. */
  readonly box = new Float32Array([1, 1, 1, -1, -1, -1]);
  private readonly buffer: WebGLBuffer;
  private readonly vao: WebGLVertexArrayObject;
  private readonly staging: Float32Array;
  /** Whether the buffer is stored as one rewritten every frame. See `allocate`. */
  private moving = false;
  /** The frame of the last upload, how many it has had in as many frames, and how much is live. */
  private lastUpload = -1;
  private uploadsRunning = 0;
  private live = 0;
  /** Whether a cull has written its survivors over the staging since, which then holds no whole batch. */
  private culledSince = false;
  /** The survivors of a lightmapped batch's cull, made the first time one is culled. */
  private keptRegioned: MeshInstances | null = null;
  private readonly kept: {
    readonly buffer: WebGLBuffer;
    readonly vao: WebGLVertexArrayObject;
    readonly instances: MeshInstances;
  } | null;

  /** The bone animation every instance plays, and its clocks; null for a batch that plays none. */
  readonly animation: GlBoneAnimation | null;
  /** What one instance is culled by: the mesh's own, or where its clip puts its pieces. */
  readonly bounds: Bounds;
  readonly clocks: GlInstanceClocks | null;

  constructor(
    gl: WebGL2RenderingContext,
    mesh: Mesh,
    capacity: number,
    cull = false,
    animation: GlBoneAnimation | null = null,
  ) {
    this.mesh = mesh;
    this.capacity = capacity;
    this.cull = cull;
    this.animation = animation;
    this.bounds = animation === null ? mesh.bounds : boundsInClip(mesh.bounds, animation.reach);
    this.clocks = animation === null ? null : new GlInstanceClocks(gl, capacity);
    this.staging = new Float32Array(capacity * INSTANCE_FLOATS);
    this.buffer = allocate(gl, capacity, gl.STATIC_DRAW);
    this.vao = mesh.createInstanceArray(gl, this.buffer, INSTANCE_STRIDE);
    if (cull) {
      /* The survivors are another set each frame the view turns, whatever the batch does. */
      const buffer = allocate(gl, capacity, gl.DYNAMIC_DRAW);
      this.kept = {
        buffer,
        vao: mesh.createInstanceArray(gl, buffer, INSTANCE_STRIDE),
        instances: createMeshInstances(capacity),
      };
    } else {
      this.kept = null;
    }
  }

  /** Pack and push the live instances, in `frame`. */
  upload(gl: WebGL2RenderingContext, data: MeshInstances, frame: number): void {
    this.given = true;
    if (this.cull) instancesBox(data, this.bounds, this.box);
    const count = Math.min(data.count, this.capacity);
    if (count === 0) return;
    packInstances(data, this.staging);
    this.culledSince = false;
    this.untinted = untinted(data);
    this.live = count;
    if (frame !== this.lastUpload) {
      this.uploadsRunning = frame === this.lastUpload + 1 ? this.uploadsRunning + 1 : 0;
      this.lastUpload = frame;
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
    if (!this.moving && this.uploadsRunning >= MOVING_AFTER) this.store(gl, true);
    else gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.staging, 0, count * INSTANCE_FLOATS);
    if (this.clocks !== null) {
      packInstanceClocks(data, this.clocks.staging);
      this.clocks.upload(gl, count);
    }
  }

  /** Give the bound buffer its storage again, as one that moves or one that does not, and its data. */
  private store(gl: WebGL2RenderingContext, moving: boolean): void {
    this.moving = moving;
    const usage = moving ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW;
    gl.bufferData(gl.ARRAY_BUFFER, Math.max(1, this.capacity) * INSTANCE_STRIDE, usage);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.staging, 0, this.live * INSTANCE_FLOATS);
  }

  /** Draw the first `count` uploaded instances in `frame`: every draw but a culling camera draw. */
  draw(gl: WebGL2RenderingContext, count: number, frame: number): void {
    if (this.moving && frame - this.lastUpload > RESTING_AFTER && !this.culledSince) {
      gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
      this.store(gl, false);
    }
    this.mesh.drawInstancesThrough(gl, this.vao, count);
  }

  /**
   * Cull `data` against `frustum`, upload what survives into the second buffer and draw it. Returns
   * how many were drawn — 0 draws nothing. Only for a batch made with `cull`.
   */
  drawCulled(gl: WebGL2RenderingContext, data: MeshInstances, frustum: FrustumPlanes): number {
    const kept = this.kept;
    if (kept === null) return 0;
    /* A lightmapped batch's survivors keep their regions, in a copy that carries them. */
    const into =
      data.lightmapRegions === undefined
        ? kept.instances
        : (this.keptRegioned ??= {
            ...createMeshInstances(this.capacity),
            lightmapRegions: new Float32Array(this.capacity * 4),
          });
    const count = cullInstances(data, this.bounds, frustum, into);
    if (count === 0) return 0;
    packInstances(into, this.staging);
    this.culledSince = true;
    gl.bindBuffer(gl.ARRAY_BUFFER, kept.buffer);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.staging, 0, count * INSTANCE_FLOATS);
    this.mesh.drawInstancesThrough(gl, kept.vao, count);
    return count;
  }

  dispose(gl: WebGL2RenderingContext): void {
    gl.deleteVertexArray(this.vao);
    gl.deleteBuffer(this.buffer);
    this.clocks?.dispose(gl);
    if (this.kept !== null) {
      gl.deleteVertexArray(this.kept.vao);
      gl.deleteBuffer(this.kept.buffer);
    }
  }
}

/**
 * An instance buffer sized to capacity, stored for how it is used.
 *
 * **The hint is where the buffer lives, and it is not a detail.** A driver keeps one told it is rewritten
 * every frame in memory the processor can write, and a batch that never moves was read from there by
 * every draw: a million still boxes cost 3.6 ms a frame that way and cost 1.0 from the device's own
 * memory. The other way round is dearer too, by a sixth at a hundred thousand moving every frame. So a
 * batch starts as one that stands still, which most are, and is stored again as one that moves once it
 * has been rewritten in `MOVING_AFTER` frames running.
 */
function allocate(gl: WebGL2RenderingContext, capacity: number, usage: number): WebGLBuffer {
  const buffer = gl.createBuffer();
  if (buffer === null) throw new Error('InstancedBatch: createBuffer failed');
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, Math.max(1, capacity) * INSTANCE_STRIDE, usage);
  return buffer;
}
