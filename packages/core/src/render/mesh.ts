/** Static GPU mesh: interleaving is skipped in favor of three tight buffers. */

import type { ReadonlyMat4 } from 'gl-matrix';

import { INSTANCE_FLOATS, INSTANCE_STRIDE, unpackRows } from './instances.ts';
import { MorphTexture } from './backend/webgl2/morphTexture.ts';
import { SHARED_COLOR, SHARED_GLOW, absentVaryings } from './shaders/flat/absentVaryings.ts';
import { ABSENT_ATTRIBUTE } from './vertexDefaults.ts';
import { UPLOAD_BYTES_PER_STEP } from './uploadStep.ts';
import { compactIndices } from './indexWidth.ts';
import { joinBounds, joinIndices } from './meshJoin.ts';
import {
  fixedArray,
  sharedValue,
  vertexPackingOf,
  type AttributePacking,
} from './vertexPacking.ts';

/*
 * `MeshData` and its validator live in `@driftengine/drft`, because the container's whole
 * job is to carry one and the format package must be readable by something that never
 * draws. Re-exported here so every consumer that took them from the renderer still can.
 */
import { boundsOfPositions, copyBounds, createBounds } from '../math/bounds.ts';
import type { Frustum } from '../math/frustum.ts';
import { sectionsInView, sectionsOf, type MeshSections } from './meshSections.ts';
import { jointPairs } from './shaders/jointPairs.ts';
import type { Bounds } from '../math/bounds.ts';

export type { MeshData } from '@driftengine/drft';
export { validateMeshData } from '@driftengine/drft';
import type { MeshData } from '@driftengine/drft';
import { validateMeshData } from '@driftengine/drft';
import { joinSpheres, skinSpheresOf } from './skinBounds.ts';
import type { SkinSpheres } from './skinBounds.ts';

/**
 * The roughness a mesh that never mentions one is shaded with.
 *
 * Solved rather than picked: it is the roughness whose normalised lobe has the same
 * half-power width — 6.88 degrees — as the fixed `pow(ndh, 96)` this engine used before
 * roughness existed. A world built before the attribute therefore keeps the highlight it
 * was authored against, in width as well as in strength.
 *
 * It was 0.28, which claimed to do that and did not: 0.28 is 2.9 degrees, less than half
 * as wide, and against the un-normalised lobe of the time it peaked 52 times higher as
 * well. Both halves are fixed — `flat.ts` normalises the lobe, and this is the width that
 * actually matches.
 */

/** Attribute locations are fixed engine-wide (`layout(location = n)` in GLSL). */
const ATTR_POSITION = 0;
/** What the motion pass reads: positions, and a rig's two sets of joints and weights. */
const MOTION_LOCATIONS: readonly number[] = [ATTR_POSITION, 11, 12, 14, 15];
const ATTR_NORMAL = 1;
const ATTR_COLOR = 2;
const ATTR_EMISSIVE = 3;
const ATTR_SPECULAR = 4;
const ATTR_UV = 5;
const ATTR_EMISSIVE_COLOR = 6;
const ATTR_ROUGHNESS = 7;
const ATTR_GRAIN = 8;
const ATTR_RELIEF = 9;
/** Four components, which makes it the widest attribute the layout carries. See `generateTangents`. */
const ATTR_TANGENT = 10;
/* Skinning. Thirteen of WebGL2's guaranteed sixteen attributes are spoken for with these two. */
const ATTR_JOINTS = 11;
/*
 * The four-lane per-vertex channel, and the fourteenth attribute.
 *
 * **13 is the last location the plain and skinned variants can both spare.** Skinning holds 11 and
 * 12; an instanced draw holds 11 through 15 and therefore cannot carry this at all, which is why
 * `flatVert` throws on the pair rather than dropping the attribute. A silent drop is a consumer
 * setting sway, watching nothing move, and having nothing to read about why.
 */
const ATTR_CHANNEL = 13;

const ATTR_WEIGHTS = 12;
/*
 * The second four influences, at the last two locations: a skinned draw spends 11, 12 and 13 and an
 * instanced one cannot skin, so 14 and 15 are free exactly where they are read. The first of them carries the first four
 * joints as well, so that a program for eight has an input to spare. See `jointPairs`.
 */
const ATTR_JOINTS2 = 14;
const ATTR_WEIGHTS2 = 15;

/**
 * One absent attribute's constant, at the width the table gave it.
 *
 * **The four-component arm is the one that was missing**, and it was missing in both draw paths
 * because they held a copy of this each. `vertexAttrib3f` leaves `w` at its default of **1**, so a
 * four-float entry in `ABSENT_ATTRIBUTE` reached the driver with its last lane overwritten:
 * `channel`'s `(0, 1, 1, 0)` arrived as `(0, 1, 1, 1)`. Nothing showed it — that lane is the
 * reserved one and nothing reads it, and `tangents`' `(1, 0, 0, 1)` happens to want the default —
 * but `joints` and `weights` are four-wide too, and the table is meant to be the one place an
 * absent attribute's meaning is written down. A table nothing applies faithfully is not a source
 * of truth. `vertexDefaults.test.ts` pins the tuples; this is what pins that they arrive.
 */
function applyConstant(
  gl: WebGL2RenderingContext,
  location: number,
  value: readonly number[],
): void {
  const [x = 0, y = 0, z = 0, w = 0] = value;
  if (value.length === 1) gl.vertexAttrib1f(location, x);
  else if (value.length === 2) gl.vertexAttrib2f(location, x, y);
  else if (value.length === 3) gl.vertexAttrib3f(location, x, y, z);
  else gl.vertexAttrib4f(location, x, y, z, w);
}

/** A run's placements, one at a time. Consumed by the upload that follows it. */
const RUN_MODEL = new Float32Array(16);

/** Meshes already on the device, and the data each was made from. See `meshJoin.ts`. */
interface JoinedMeshes {
  readonly members: readonly Mesh[];
  readonly data: readonly MeshData[];
}

export class Mesh {
  private readonly vao: WebGLVertexArrayObject;
  private readonly buffers: WebGLBuffer[] = [];
  /** Every attribute bound from a buffer, so a batch can build a vertex array of its own. */
  private readonly layout: {
    location: number;
    buffer: WebGLBuffer;
    size: number;
    /** `FLOAT`, or a sixteen-bit type read normalised: `vertexPacking.ts`. */
    type: number;
    normalized: boolean;
  }[] = [];
  private indexBuffer: WebGLBuffer | null = null;
  /**
   * The position and normal buffers, kept so `update` can rewrite them.
   *
   * Null unless the mesh was created `dynamic`. A mesh that never deforms pays nothing for
   * this — two references, and only where a consumer asked.
   */
  private readonly deformable: { positions: WebGLBuffer; normals: WebGLBuffer } | null = null;
  /** A dynamic mesh's position and normal buffers, for a pose written on the device; else null. */
  get streams(): { readonly positions: WebGLBuffer; readonly normals: WebGLBuffer } | null {
    return this.deformable;
  }
  /**
   * A dynamic mesh's positions as they stood before this frame's first rewrite, for the motion
   * WebGL2's temporal resolve follows (`backend/webgl2/motionTarget.ts`). Made the first time one is
   * kept, so a mesh that never moves under the resolve pays nothing.
   */
  private previousPositions: WebGLBuffer | null = null;
  /** The frame that rewrite belongs to (`frameOfChange`), or -1 for none yet. */
  changedFrame = -1;
  /** A vertex array for the motion pass, without and with last frame's positions, made on demand. */
  private motionArrays: (WebGLVertexArrayObject | null)[] = [null, null];
  /** The colour buffer, kept so `updateColors` can rewrite it. Null unless `dynamicColors`. */
  private readonly recolourable: WebGLBuffer | null = null;
  /** How many floats the position buffer holds, so an update of the wrong size is refused. */
  private readonly positionFloats: number;
  /**
   * Indices one draw of it issues; the batch-size rule reads it (`cullsInstances`). **At zero the
   * mesh has nothing to draw and no verb draws it**, as on WebGPU (`GpuMesh.indexCount`): a draw of
   * nothing is silent here but is still a call and a counted draw, and the two backends count the
   * same frame.
   */
  readonly indexCount: number;
  /** `UNSIGNED_SHORT` or `UNSIGNED_INT`, as `compactIndices` stored them: every draw says which. */
  private readonly indexType: number;
  /**
   * The constant values this mesh's *absent* attributes are shaded with, re-applied on
   * every draw.
   *
   * **`vertexAttrib*f` is context state, not vertex-array state.** `enableVertexAttribArray`
   * and the pointers belong to the VAO and are restored when it is bound; the constant a
   * *disabled* attribute reads is global and is not. So setting these once in the
   * constructor and trusting the VAO to carry them is wrong: it makes a mesh's appearance
   * depend on which mesh was constructed last, which is a property of unrelated code
   * somewhere else in the frame.
   *
   * It survived because every mesh here happens to want the same constants, so the global
   * values are correct by coincidence. The first mesh to want a different roughness would
   * have silently changed the shading of every mesh that never mentioned one — a defect
   * with no error, no warning and no plausible connection to its cause.
   *
   * Re-applying per draw costs four calls on a mesh that omits everything and none on a
   * mesh that supplies it all, and makes a draw depend on nothing but itself.
   */
  private readonly constants: { readonly location: number; readonly value: readonly number[] }[] =
    [];
  /** `lacks`, worked out once for each way it is asked, for as many constants as there were. */
  private readonly lacking: [number, number] = [-1, -1];
  private lackingOf = -1;
  /** The colour and the glow every vertex shares, where `lacks` says it does. */
  readonly shared = new Float32Array(4);

  /**
   * What this mesh's vertices have nothing to say in, as `absentVaryings` counts it, and whether they share
   * a colour and a glow. Another attribute every vertex shares is a constant here too, of its own value and
   * not the absent one's, so it is not lacking. `tinted` is a batch with an instance that has a colour of its own or an
   * opacity: a single draw's colour is told beside the shared one.
   */
  lacks(tinted: boolean): number {
    if (this.lackingOf !== this.constants.length) {
      this.lackingOf = this.constants.length;
      const has = (name: string): boolean => {
        /* A layer rides in the coordinates' third lane. */
        const absent = ABSENT_ATTRIBUTE[name === 'layers' ? 'uvs' : name];
        return !this.constants.some(({ value }) => value === absent);
      };
      const color = this.constants.find(({ location }) => location === ATTR_COLOR)?.value;
      const glow = this.constants.find(({ location }) => location === ATTR_EMISSIVE)?.value;
      if (color !== undefined) this.shared.set(color, 0);
      if (glow !== undefined) this.shared.set(glow, 3);
      const glowing = glow === undefined ? 0 : SHARED_GLOW;
      this.lacking[0] =
        absentVaryings(has, false) | glowing | (color === undefined ? 0 : SHARED_COLOR);
      this.lacking[1] = absentVaryings(has, true) | glowing;
    }
    return this.lacking[tinted ? 1 : 0] as number;
  }

  /**
   * How big this mesh is, in its own space.
   *
   * Measured here because the positions are already in hand: the upload walks them anyway, so a
   * caller gets bounds for nothing and no `MeshData` producer has to supply them. Everything that
   * wants to know whether this is on screen starts from this object.
   */
  readonly bounds: Bounds = createBounds();
  /** How far each joint's vertices reach, which is what it is culled by in a pose. See `skinBounds.ts`. */
  readonly skinSpheres: SkinSpheres | null;
  /** Whether this mesh carries a rig, which decides which flat program draws it. */
  readonly isSkinned: boolean;
  /**
   * Whether its rig moves a vertex by eight influences rather than four, which decides whether the
   * skinned program it takes is built with `SKIN_EIGHT` on. See `skinning.ts`.
   */
  readonly isSkinnedEight: boolean;
  /** Whether it has texture coordinates, without which a material's maps read one texel. */
  readonly hasUvs: boolean;
  /** The parts this was joined from, or null for a mesh drawn whole. See `meshSections.ts`. */
  readonly sections: MeshSections | null = null;
  /**
   * Whether it carries a grain lane, which is where second coordinates ride (`lightmap.ts`): what
   * a bone animation reads each vertex's bone from.
   */
  readonly hasGrain: boolean;
  /** Whether it carries a per-vertex channel, which an instance has no lane for. See `InstancedMesh`. */
  readonly hasChannel: boolean;
  /** How many vertices it has, which a cloth binding is checked against. */
  readonly vertexCount: number;

  /**
   * This mesh's morph deltas, or null for geometry that does not deform.
   *
   * **Owned by the mesh rather than set per draw**, which is the difference between this and the
   * joint palette: a palette belongs to a *pose* and changes every frame, where deltas are
   * geometry and never change. Uploaded once with the vertex buffers; only the weights are
   * per-draw state.
   */
  readonly morph: MorphTexture | null;

  /**
   * Whether this mesh carries a tangent frame, for the shader that has to be told.
   *
   * The attribute cannot say so itself: `vertexDefaults.ts` supplies `[1, 0, 0, 1]` when it is
   * absent — a usable frame rather than a sentinel, because a zero tangent normalises to a NaN.
   * Read off the same branch below that chooses between the buffer and that constant.
   */
  readonly hasTangents: boolean;

  /**
   * Buffers allocated but not yet filled, in the order the constructor made them.
   *
   * Empty except between the steps of an incremental upload; `uploads` drains it and nothing
   * else touches it. Held as the source arrays rather than as copies, so spreading an upload
   * costs no memory — the caller's `MeshData` is alive until the last step either way.
   */
  private readonly pending: { target: number; buffer: WebGLBuffer; data: ArrayBufferView }[] = [];

  /** Set by the constructor before it allocates anything. See the `spread` parameter. */
  private readonly spread: boolean;

  /**
   * Whether all of this mesh's geometry has reached the device.
   *
   * False only between the steps of an incremental upload. **`drawMesh` refuses to draw an
   * incomplete mesh**, and that refusal is the contract: the buffers are allocated and zeroed
   * from the first frame, so drawing one would be a fan of degenerate triangles through the
   * origin. Drawing *what has landed* was the other option and is worse — a mesh whose triangle
   * count grows over several frames is a stranger artefact than a square that is briefly absent.
   */
  get complete(): boolean {
    return this.pending.length === 0;
  }

  /**
   * @param spread Allocate the buffers now and fill them from `uploads` later. Off by default,
   * and the default is the fast path: filling a buffer with `bufferData` in one call skips the
   * zero-fill that `bufferData(size)` then `bufferSubData` pays for, and every mesh in the
   * engine that does not need to be spread should keep skipping it.
   * @param dynamicColors Colours as floats in a buffer kept for `updateColors`.
   */
  constructor(
    gl: WebGL2RenderingContext,
    source: MeshData | JoinedMeshes,
    dynamic = false,
    spread = false,
    dynamicColors = false,
  ) {
    this.spread = spread;
    if ('members' in source) {
      const { members, data } = source;
      const first = members[0] as Mesh;
      this.hasUvs = first.hasUvs;
      this.hasChannel = first.hasChannel;
      this.hasGrain = first.hasGrain;
      this.hasTangents = first.hasTangents;
      this.isSkinned = first.isSkinned;
      this.isSkinnedEight = first.isSkinnedEight;
      this.morph = null;
      this.vertexCount = members.reduce((sum, member) => sum + member.vertexCount, 0);
      this.positionFloats = this.vertexCount * 3;
      this.indexCount = members.reduce((sum, member) => sum + member.indexCount, 0);
      joinBounds(members, data, this.bounds);
      this.skinSpheres = this.isSkinned
        ? joinSpheres(
            data.map((one) => skinSpheresOf(one)),
            this.bounds.radius,
          )
        : null;
      if (!this.isSkinned && !this.hasChannel) this.sections = sectionsOf(members);
      const array = gl.createVertexArray();
      if (array === null) throw new Error('createVertexArray failed');
      this.vao = array;
      gl.bindVertexArray(array);
      this.constants.push(...first.constants);
      this.copyAttributes(gl, members);
      this.indexType = this.attachIndices(gl, joinIndices(data));
      gl.bindVertexArray(null);
      return;
    }
    const data = source;
    validateMeshData(data);
    this.hasUvs = data.uvs !== undefined;
    this.hasChannel = data.channel !== undefined;
    boundsOfPositions(data.positions, this.bounds);
    this.skinSpheres = data.joints === undefined ? null : skinSpheresOf(data, this.bounds.radius);
    this.positionFloats = data.positions.length;
    const vao = gl.createVertexArray();
    if (vao === null) throw new Error('createVertexArray failed');
    this.vao = vao;
    this.indexCount = data.indices.length;

    gl.bindVertexArray(vao);
    /*
     * `DYNAMIC_DRAW` where a consumer said the geometry moves, and only there. The hint is
     * advisory — a `STATIC_DRAW` buffer accepts `bufferSubData` perfectly well — but a driver
     * that has been told the truth can place the buffer where a rewrite is cheap, and a driver
     * that has been told a lie every frame is the shape of a stall nobody can find.
     */
    const usage = dynamic ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW;
    /* How each attribute travels: sixteen-bit fixed point, or one value as a constant. */
    const packing = vertexPackingOf(data, dynamic, dynamicColors);
    const positions = this.attachAttribute(gl, ATTR_POSITION, data.positions, 3, usage);
    const normals = this.attachAttribute(gl, ATTR_NORMAL, data.normals, 3, usage, packing.normals);
    if (dynamic) this.deformable = { positions, normals };
    if (packing.colors === 'stream') {
      this.recolourable = this.attachAttribute(gl, ATTR_COLOR, data.colors, 3, gl.DYNAMIC_DRAW);
    } else {
      this.attachShared(gl, ATTR_COLOR, data.colors, 3, packing.colors);
    }
    this.attachShared(gl, ATTR_EMISSIVE, data.emissive, 1, packing.emissive);
    /*
     * Absent means "not shiny", supplied as a constant rather than as a buffer of
     * zeroes. `vertexAttrib1f` sets the value a *disabled* attribute reads, so this
     * costs no buffer, no upload and no per-vertex fetch — which is what lets the
     * seventeen other places that build a mesh stay exactly as they are.
     */
    if (data.specular === undefined) {
      gl.disableVertexAttribArray(ATTR_SPECULAR);
      this.constants.push({ location: ATTR_SPECULAR, value: ABSENT_ATTRIBUTE['specular'] });
    } else {
      this.attachAttribute(gl, ATTR_SPECULAR, data.specular, 1);
    }
    /* Absent means "no surface texture", by the same constant-attribute trick. */
    if (data.uvs === undefined) {
      gl.disableVertexAttribArray(ATTR_UV);
      this.constants.push({ location: ATTR_UV, value: ABSENT_ATTRIBUTE['uvs'] });
    } else if (data.layers !== undefined) {
      /* The texture-array layer rides as the third coordinate — every vertex location is spent —
         so a layered mesh uploads (u, v, layer) packed. See `MeshData.layers`. */
      this.attachAttribute(gl, ATTR_UV, packUvLayers(data.uvs, data.layers), 3);
    } else {
      /* Two components; the shader's vec3 reads z as 0 by the GL rule for a missing component,
         which is layer 0 — the only layer a plain texture has. */
      this.attachAttribute(gl, ATTR_UV, data.uvs, 2);
    }

    /* Absent means "inherit albedo", supplied as the constant the shader tests for. */
    if (data.emissiveColor === undefined) {
      gl.disableVertexAttribArray(ATTR_EMISSIVE_COLOR);
      this.constants.push({
        location: ATTR_EMISSIVE_COLOR,
        value: ABSENT_ATTRIBUTE['emissiveColor'],
      });
    } else {
      this.attachAttribute(gl, ATTR_EMISSIVE_COLOR, data.emissiveColor, 3);
    }

    /* Absent means the engine's long-standing fixed lobe. See `roughness`. */
    if (data.roughness === undefined) {
      gl.disableVertexAttribArray(ATTR_ROUGHNESS);
      this.constants.push({ location: ATTR_ROUGHNESS, value: ABSENT_ATTRIBUTE['roughness'] });
    } else {
      this.attachAttribute(gl, ATTR_ROUGHNESS, data.roughness, 1);
    }

    /*
     * Absent means no grain at all, and that is the whole point of the attribute rather
     * than a default chosen for convenience: a surface that never says it is mineral is
     * not mineral. The two previous versions inferred it, and both inferences were wrong.
     */
    if (data.relief === undefined) {
      gl.disableVertexAttribArray(ATTR_RELIEF);
      this.constants.push({ location: ATTR_RELIEF, value: ABSENT_ATTRIBUTE['relief'] });
    } else {
      this.attachAttribute(gl, ATTR_RELIEF, data.relief, 1);
    }

    /*
     * Both or neither — `validateMeshData` refuses one without the other, so a mesh reaching here
     * with joints has weights. `isSkinned` is what decides which of the two flat programs a draw
     * takes; see `WebGL2Renderer.drawMesh`.
     */
    this.isSkinned = data.joints !== undefined;
    this.vertexCount = data.positions.length / 3;
    this.morph = MorphTexture.of(gl, data);
    if (data.joints === undefined || data.weights === undefined) {
      this.constants.push({ location: ATTR_JOINTS, value: ABSENT_ATTRIBUTE['joints'] });
      this.constants.push({ location: ATTR_WEIGHTS, value: ABSENT_ATTRIBUTE['weights'] });
    } else {
      this.attachAttribute(gl, ATTR_JOINTS, data.joints, 4);
      this.attachAttribute(gl, ATTR_WEIGHTS, data.weights, 4, gl.STATIC_DRAW, packing.weights);
    }
    /* The fifth to eighth influences, or zeros, which add nothing. See `isSkinnedEight`. */
    this.isSkinnedEight = this.isSkinned && data.joints2 !== undefined;
    if (data.joints2 === undefined || data.weights2 === undefined) {
      this.constants.push({ location: ATTR_JOINTS2, value: ABSENT_ATTRIBUTE['joints2'] });
      this.constants.push({ location: ATTR_WEIGHTS2, value: ABSENT_ATTRIBUTE['weights2'] });
    } else {
      /* All eight of them, two to a float: what a program built for eight reads, and no other. */
      this.attachAttribute(gl, ATTR_JOINTS2, jointPairs(data.joints ?? [], data.joints2), 4);
      this.attachAttribute(gl, ATTR_WEIGHTS2, data.weights2, 4, gl.STATIC_DRAW, packing.weights2);
    }

    this.hasTangents = data.tangents !== undefined;
    if (data.tangents === undefined) {
      gl.disableVertexAttribArray(ATTR_TANGENT);
      this.constants.push({ location: ATTR_TANGENT, value: ABSENT_ATTRIBUTE['tangents'] });
    } else {
      this.attachAttribute(gl, ATTR_TANGENT, data.tangents, 4, gl.STATIC_DRAW, packing.tangents);
    }

    this.hasGrain = data.grain !== undefined;
    if (data.grain === undefined) {
      gl.disableVertexAttribArray(ATTR_GRAIN);
      this.constants.push({ location: ATTR_GRAIN, value: ABSENT_ATTRIBUTE['grain'] });
    } else {
      this.attachAttribute(gl, ATTR_GRAIN, data.grain, 1);
    }

    /*
     * Absent means planted, fully sunlit and opaque, by the same constant-attribute trick every
     * optional attribute above uses — no buffer, no upload, no per-vertex fetch. That is what
     * lets a mesh which never heard of this attribute cost exactly what it cost before, and it
     * is the property that ruled out folding the loose material floats into vec4s to buy the
     * location this spends.
     */
    if (data.channel === undefined) {
      gl.disableVertexAttribArray(ATTR_CHANNEL);
      this.constants.push({ location: ATTR_CHANNEL, value: ABSENT_ATTRIBUTE['channel'] });
    } else {
      this.attachAttribute(gl, ATTR_CHANNEL, data.channel, 4);
    }

    this.indexType = this.attachIndices(gl, compactIndices(data.indices, this.vertexCount));

    gl.bindVertexArray(null);
  }

  /**
   * Whether these can be one mesh by copying their buffers: every one uploaded, none rewritten or
   * deformed, and all of them reading the same attributes the same way and the same constants.
   */
  static joinable(members: readonly Mesh[]): boolean {
    const [first] = members;
    if (first === undefined) return false;
    return members.every(
      (mesh) =>
        mesh.complete &&
        mesh.morph === null &&
        mesh.deformable === null &&
        mesh.recolourable === null &&
        mesh.layout.length === first.layout.length &&
        mesh.layout.every((attribute, at) => {
          const other = first.layout[at];
          return (
            attribute.location === other?.location &&
            attribute.size === other.size &&
            attribute.type === other.type
          );
        }) &&
        mesh.constants.length === first.constants.length &&
        mesh.constants.every(({ location, value }, at) => {
          const other = first.constants[at];
          return location === other?.location && value.every((part, c) => part === other.value[c]);
        }),
    );
  }

  /** Every attribute of `members`, each into one buffer of this mesh's, copied on the device. */
  private copyAttributes(gl: WebGL2RenderingContext, members: readonly Mesh[]): void {
    (members[0] as Mesh).layout.forEach(({ location, size, type, normalized }, which) => {
      const bytes = size * (type === gl.FLOAT ? 4 : 2);
      const buffer = gl.createBuffer();
      if (buffer === null) throw new Error('createBuffer failed');
      this.buffers.push(buffer);
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(gl.ARRAY_BUFFER, this.vertexCount * bytes, gl.STATIC_DRAW);
      let at = 0;
      for (const member of members) {
        const length = member.vertexCount * bytes;
        gl.bindBuffer(
          gl.COPY_READ_BUFFER,
          (member.layout[which] as { buffer: WebGLBuffer }).buffer,
        );
        gl.copyBufferSubData(gl.COPY_READ_BUFFER, gl.ARRAY_BUFFER, 0, at, length);
        at += length;
      }
      gl.enableVertexAttribArray(location);
      gl.vertexAttribPointer(location, size, type, normalized, 0, 0);
      this.layout.push({ location, buffer, size, type, normalized });
    });
    gl.bindBuffer(gl.COPY_READ_BUFFER, null);
  }

  /** The index buffer, into the bound vertex array; the type a draw of it names. */
  private attachIndices(gl: WebGL2RenderingContext, indices: Uint16Array | Uint32Array): number {
    const buffer = gl.createBuffer();
    if (buffer === null) throw new Error('createBuffer failed');
    this.buffers.push(buffer);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, buffer);
    this.indexBuffer = buffer;
    this.allocate(gl, gl.ELEMENT_ARRAY_BUFFER, buffer, indices, gl.STATIC_DRAW);
    return indices instanceof Uint16Array ? gl.UNSIGNED_SHORT : gl.UNSIGNED_INT;
  }

  /** Caller is responsible for having the flat program + uniforms bound. */
  draw(gl: WebGL2RenderingContext): void {
    gl.bindVertexArray(this.vao);
    /*
     * No instance columns to disable: a batch draws through a vertex array of its own
     * (`createInstanceArray`), so this array never carries them. It used to, and location 13 — the
     * channel — then read the third column of instance zero's matrix on a plain draw, which lit a
     * mesh by ambient alone on this backend and not the other.
     */
    // The VAO restores the arrays; these it cannot. See `constants`.
    for (const constant of this.constants) {
      const value = constant.value;
      applyConstant(gl, constant.location, value);
    }
    gl.drawElements(gl.TRIANGLES, this.indexCount, this.indexType, 0);
  }

  /**
   * `draw`, leaving out the parts of a joined mesh a camera does not see: see `meshSections.ts`. Returns
   * the draws issued.
   */
  drawSeen(gl: WebGL2RenderingContext, frustum: Frustum, model: ReadonlyMat4): number {
    const runs = this.sections === null ? -1 : sectionsInView(this.sections, frustum, model);
    if (runs < 0) {
      this.draw(gl);
      return 1;
    }
    if (runs === 0) return 0;
    gl.bindVertexArray(this.vao);
    for (const constant of this.constants) applyConstant(gl, constant.location, constant.value);
    this.drawRuns(gl, runs);
    return runs;
  }

  /** The runs `sectionsInView` found, from the buffers already bound. */
  private drawRuns(gl: WebGL2RenderingContext, runs: number): void {
    const found = (this.sections as MeshSections).runs;
    const bytes = this.indexType === gl.UNSIGNED_SHORT ? 2 : 4;
    for (let i = 0; i < runs; i++) {
      const first = found[i * 2] as number;
      gl.drawElements(gl.TRIANGLES, found[i * 2 + 1] as number, this.indexType, first * bytes);
    }
  }

  /**
   * Draw this mesh once for each of `count` packed instances, writing nothing between two but the
   * placement and, where it changes, the tint. See `drawRun.ts`.
   *
   * **What a draw costs on this backend is its calls**, and a draw after another of the same mesh in
   * the same material needs two of them: the rest is still bound.
   */
  drawEach(
    gl: WebGL2RenderingContext,
    packed: Float32Array,
    count: number,
    model: WebGLUniformLocation | null,
    tint: WebGLUniformLocation | null,
    /** What the camera sees, which a joined mesh draws the parts of: see `meshSections.ts`. */
    frustum: Frustum,
  ): number {
    let draws = 0;
    gl.bindVertexArray(this.vao);
    for (const constant of this.constants) applyConstant(gl, constant.location, constant.value);
    const placed = RUN_MODEL;
    let r = 1;
    let g = 1;
    let b = 1;
    for (let i = 0; i < count; i += 1) {
      const at = i * INSTANCE_FLOATS;
      unpackRows(placed, packed, at);
      const runs =
        this.sections === null
          ? -1
          : sectionsInView(this.sections, frustum, placed as ReadonlyMat4);
      if (runs === 0) continue;
      gl.uniformMatrix4fv(model, false, placed);
      const nextR = packed[at + 16] as number;
      const nextG = packed[at + 17] as number;
      const nextB = packed[at + 18] as number;
      if (nextR !== r || nextG !== g || nextB !== b) {
        gl.uniform3f(tint, nextR, nextG, nextB);
        r = nextR;
        g = nextG;
        b = nextB;
      }
      if (runs < 0) gl.drawElements(gl.TRIANGLES, this.indexCount, this.indexType, 0);
      else this.drawRuns(gl, runs);
      draws += Math.max(runs, 1);
    }
    if (r !== 1 || g !== 1 || b !== 1) gl.uniform3f(tint, 1, 1, 1);
    return draws;
  }

  /**
   * A vertex array for one instanced batch: every attribute this mesh binds from a buffer, its index
   * buffer, and what the batch says of each instance: its placement's rows at 11 to 13, its texture
   * cell at 14, its tint at 15.
   *
   * **A batch owns its own array**, which is what lets a mesh have more than one batch: a prop drawn
   * once per region is one mesh and a batch per region. With one array a mesh had one batch, since a
   * second would rebind the columns the first draws through and place one batch's instances by the
   * other's matrices. The arrays share every buffer, so a batch costs its instances and nothing of
   * the geometry. The caller deletes what this returns.
   */
  createInstanceArray(
    gl: WebGL2RenderingContext,
    instances: WebGLBuffer,
    stride: number,
  ): WebGLVertexArrayObject {
    const vao = gl.createVertexArray();
    if (vao === null) throw new Error('createVertexArray failed');
    gl.bindVertexArray(vao);
    for (const attribute of this.layout) {
      gl.bindBuffer(gl.ARRAY_BUFFER, attribute.buffer);
      gl.enableVertexAttribArray(attribute.location);
      gl.vertexAttribPointer(
        attribute.location,
        attribute.size,
        attribute.type,
        attribute.normalized,
        0,
        0,
      );
    }
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.indexBuffer);
    gl.bindBuffer(gl.ARRAY_BUFFER, instances);
    /* A mat4 is not a vertex attribute in GLSL ES 300. See `INSTANCE_FLOATS` for the order. */
    for (let column = 0; column < 4; column += 1) {
      const location = 11 + column;
      gl.enableVertexAttribArray(location);
      gl.vertexAttribPointer(location, 4, gl.FLOAT, false, stride, column * 16);
      gl.vertexAttribDivisor(location, 1);
    }
    gl.enableVertexAttribArray(15);
    /* The tint and, in w, the opacity: one attribute for both. See `INSTANCE_FLOATS`. */
    gl.vertexAttribPointer(15, 4, gl.FLOAT, false, stride, 64);
    gl.vertexAttribDivisor(15, 1);
    gl.bindVertexArray(null);
    return vao;
  }

  /** The vertex array this mesh's gathered runs draw through, made the first time one is. */
  private runArray: WebGLVertexArrayObject | null = null;
  /** The instance that array reads first: WebGL2 draws no other, so the columns are pointed at it. */
  private runFirst = 0;

  /** Draw a gathered run: `count` instances from `first` of `instances`, the renderer's own buffer. */
  drawRun(gl: WebGL2RenderingContext, instances: WebGLBuffer, count: number, first = 0): void {
    this.runArray ??= this.createInstanceArray(gl, instances, INSTANCE_STRIDE);
    if (first !== this.runFirst) {
      this.runFirst = first;
      gl.bindVertexArray(this.runArray);
      gl.bindBuffer(gl.ARRAY_BUFFER, instances);
      const from = first * INSTANCE_STRIDE;
      for (let column = 0; column < 5; column += 1) {
        gl.vertexAttribPointer(
          11 + column,
          4,
          gl.FLOAT,
          false,
          INSTANCE_STRIDE,
          from + column * 16,
        );
      }
    }
    this.drawInstancesThrough(gl, this.runArray, count);
  }

  /** Draw `count` instances through a batch's own vertex array. See `createInstanceArray`. */
  drawInstancesThrough(
    gl: WebGL2RenderingContext,
    vao: WebGLVertexArrayObject,
    count: number,
  ): void {
    gl.bindVertexArray(vao);
    for (const constant of this.constants) {
      const value = constant.value;
      applyConstant(gl, constant.location, value);
    }
    gl.drawElementsInstanced(gl.TRIANGLES, this.indexCount, this.indexType, 0, count);
  }

  dispose(gl: WebGL2RenderingContext): void {
    this.morph?.dispose(gl);
    for (const buffer of this.buffers) gl.deleteBuffer(buffer);
    gl.deleteVertexArray(this.vao);
    if (this.runArray !== null) gl.deleteVertexArray(this.runArray);
    for (const vao of this.motionArrays) if (vao !== null) gl.deleteVertexArray(vao);
    if (this.previousPositions !== null) gl.deleteBuffer(this.previousPositions);
  }

  /**
   * Keep this dynamic mesh's positions as they stand, before a rewrite: one buffer copy on the
   * device. The caller decides whether this rewrite is the frame's first (`keepsPrevious`).
   */
  keepPrevious(gl: WebGL2RenderingContext): void {
    const deformable = this.deformable;
    if (deformable === null) return;
    const bytes = this.positionFloats * 4;
    if (this.previousPositions === null) {
      const buffer = gl.createBuffer();
      if (buffer === null) throw new Error('createBuffer failed');
      gl.bindBuffer(gl.COPY_WRITE_BUFFER, buffer);
      gl.bufferData(gl.COPY_WRITE_BUFFER, bytes, gl.DYNAMIC_COPY);
      this.previousPositions = buffer;
    }
    gl.bindBuffer(gl.COPY_READ_BUFFER, deformable.positions);
    gl.bindBuffer(gl.COPY_WRITE_BUFFER, this.previousPositions);
    gl.copyBufferSubData(gl.COPY_READ_BUFFER, gl.COPY_WRITE_BUFFER, 0, 0, bytes);
    gl.bindBuffer(gl.COPY_READ_BUFFER, null);
    gl.bindBuffer(gl.COPY_WRITE_BUFFER, null);
  }

  /** Whether last frame's positions have been kept: a dynamic mesh rewritten under the resolve. */
  get keptPrevious(): boolean {
    return this.previousPositions !== null;
  }

  /**
   * Draw this mesh for the motion pass: its positions at 0, last frame's at 1 where `previous` asks
   * and they were kept, and its rig's influences where `flat`'s skinning reads them, 11, 12, 14 and
   * 15. A vertex array of its own, made once a variant, so the one the lit pass draws with is never
   * touched.
   */
  drawMotion(gl: WebGL2RenderingContext, previous: boolean): void {
    const at = previous && this.previousPositions !== null ? 1 : 0;
    let vao = this.motionArrays[at] ?? null;
    if (vao === null) {
      vao = gl.createVertexArray();
      if (vao === null) throw new Error('createVertexArray failed');
      gl.bindVertexArray(vao);
      for (const attribute of this.layout) {
        if (!MOTION_LOCATIONS.includes(attribute.location)) continue;
        gl.bindBuffer(gl.ARRAY_BUFFER, attribute.buffer);
        gl.enableVertexAttribArray(attribute.location);
        gl.vertexAttribPointer(
          attribute.location,
          attribute.size,
          attribute.type,
          attribute.normalized,
          0,
          0,
        );
      }
      if (at === 1 && this.previousPositions !== null) {
        gl.bindBuffer(gl.ARRAY_BUFFER, this.previousPositions);
        gl.enableVertexAttribArray(1);
        gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 0, 0);
      }
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.indexBuffer);
      gl.bindVertexArray(null);
      gl.bindBuffer(gl.ARRAY_BUFFER, null);
      this.motionArrays[at] = vao;
    }
    gl.bindVertexArray(vao);
    gl.drawElements(gl.TRIANGLES, this.indexCount, this.indexType, 0);
    gl.bindVertexArray(null);
  }

  /**
   * Rewrite this mesh's positions, and its normals where the caller has them.
   *
   * **Only the two attributes that move.** Emissive and the rest describe what a surface *is* and
   * do not change because it bent; rewriting them would be uploading unchanged bytes every frame.
   * A caller whose colours change has `updateColors`, on a mesh made `dynamicColors`.
   *
   * **The bounds are recomputed**, because everything that decides whether this is on screen
   * starts from them — a cloth that blew sideways out of its original box would be culled while
   * still visible, which is the kind of bug that only shows up at the edge of the frame.
   */
  update(
    gl: WebGL2RenderingContext,
    positions: Float32Array,
    normals?: Float32Array,
    bounds?: Bounds,
  ): void {
    if (this.deformable === null) {
      throw new Error(
        'this mesh was not created with { dynamic: true }, so its buffers are not set up to be ' +
          'rewritten. Say so at `createMesh` — the flag is what decides the buffer hint and ' +
          'what is kept to make an update possible.',
      );
    }
    if (positions.length !== this.positionFloats) {
      throw new Error(
        `this mesh has ${this.positionFloats / 3} vertices and the update has ` +
          `${positions.length / 3}. A mesh's vertex count is fixed at creation: the index buffer, ` +
          'the pipeline and every other attribute are sized against it.',
      );
    }
    if (bounds === undefined) boundsOfPositions(positions, this.bounds);
    else copyBounds(bounds, this.bounds);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.deformable.positions);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, positions);
    if (normals !== undefined) {
      gl.bindBuffer(gl.ARRAY_BUFFER, this.deformable.normals);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, normals);
    }
  }

  /**
   * Rewrite this mesh's colours, three floats a vertex, into the buffer they have to themselves.
   *
   * Nothing else moves, the bounds included: a colour does not change where a vertex is.
   */
  updateColors(gl: WebGL2RenderingContext, colors: Float32Array): void {
    if (this.recolourable === null) {
      throw new Error(
        'this mesh was not created with { dynamicColors: true }, so its colours are packed or are ' +
          'one value with no buffer at all, and cannot be rewritten. Say so at `createMesh`: the ' +
          'flag gives the colours a buffer of their own.',
      );
    }
    if (colors.length !== this.positionFloats) {
      throw new Error(
        `this mesh has ${this.positionFloats / 3} vertices and the colours have ` +
          `${colors.length / 3}. A mesh's vertex count is fixed at creation: the index buffer, ` +
          'the pipeline and every other attribute are sized against it.',
      );
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, this.recolourable);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, colors);
  }

  /**
   * One attribute's buffer, as floats or in its sixteen-bit fixed point (`vertexPacking.ts`), which
   * WebGL2 reads back through a normalised `SHORT` or `UNSIGNED_SHORT`: three lanes wide where
   * WebGPU needs four, so a normal costs six bytes here.
   */
  private attachAttribute(
    gl: WebGL2RenderingContext,
    location: number,
    data: Float32Array,
    size: number,
    usage: number = gl.STATIC_DRAW,
    packing: AttributePacking = 'float',
  ): WebGLBuffer {
    const buffer = gl.createBuffer();
    if (buffer === null) throw new Error('createBuffer failed');
    this.buffers.push(buffer);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    const fixed = packing === 'snorm16' || packing === 'unorm16';
    this.allocate(gl, gl.ARRAY_BUFFER, buffer, fixed ? fixedArray(data, packing) : data, usage);
    const type =
      packing === 'snorm16' ? gl.SHORT : packing === 'unorm16' ? gl.UNSIGNED_SHORT : gl.FLOAT;
    gl.enableVertexAttribArray(location);
    gl.vertexAttribPointer(location, size, type, fixed, 0, 0);
    this.layout.push({ location, buffer, size, type, normalized: fixed });
    return buffer;
  }

  /** A buffer, or the one value every vertex shares as a constant, as the packing says. */
  private attachShared(
    gl: WebGL2RenderingContext,
    location: number,
    data: Float32Array,
    size: number,
    packing: AttributePacking,
  ): void {
    if (packing !== 'constant') {
      this.attachAttribute(gl, location, data, size, gl.STATIC_DRAW, packing);
      return;
    }
    gl.disableVertexAttribArray(location);
    this.constants.push({ location, value: sharedValue(data, size) });
  }

  /**
   * Give a bound buffer its storage, and its contents now or later.
   *
   * The one place the two paths differ, and they differ in exactly one call: eagerly, the data
   * goes in with the allocation; spread, the allocation is sized and the array is queued. Both
   * hand the same bytes to the same buffer, which is what keeps a mesh that lands over six
   * frames identical to one that lands in a single call.
   */
  private allocate(
    gl: WebGL2RenderingContext,
    target: number,
    buffer: WebGLBuffer,
    data: ArrayBufferView,
    usage: number,
  ): void {
    if (!this.spread) {
      gl.bufferData(target, data as ArrayBufferView & { byteLength: number }, usage);
      return;
    }
    gl.bufferData(target, data.byteLength, usage);
    this.pending.push({ target, buffer, data });
  }

  /**
   * Fill the buffers, a bounded step at a time. Done when it returns `done`.
   *
   * A step is one attribute, or a slice of one where the attribute is bigger than
   * `UPLOAD_BYTES_PER_STEP`. **There is still no interleave here** — this backend's three tight
   * buffers are the reason a consumer measured the same drive as smooth on WebGL2 and hitching
   * on the other one, and dividing an upload is not a reason to give that up.
   *
   * The call that returns `done` is the one that does the last step's work, so a mesh of *n*
   * chunks takes exactly *n* calls.
   *
   * The vertex array object is bound around each step because one of these writes an index
   * buffer, and an `ELEMENT_ARRAY_BUFFER` binding belongs to whichever array object is current —
   * writing it with somebody else's bound would quietly repoint their indices at this mesh.
   */
  *uploads(gl: WebGL2RenderingContext): Generator<void, void, void> {
    const chunks: {
      target: number;
      buffer: WebGLBuffer;
      data: ArrayBufferView;
      from: number;
      to: number;
    }[] = [];
    for (const one of this.pending) {
      const width = (one.data as { BYTES_PER_ELEMENT?: number }).BYTES_PER_ELEMENT ?? 1;
      const length = one.data.byteLength / width;
      const per = Math.max(1, Math.floor(UPLOAD_BYTES_PER_STEP / width));
      for (let from = 0; from < length; from += per) {
        chunks.push({ ...one, from, to: Math.min(from + per, length) });
      }
    }

    for (let at = 0; at < chunks.length; at++) {
      const chunk = chunks[at] as (typeof chunks)[number];
      const width = (chunk.data as { BYTES_PER_ELEMENT?: number }).BYTES_PER_ELEMENT ?? 1;
      gl.bindVertexArray(this.vao);
      gl.bindBuffer(chunk.target, chunk.buffer);
      gl.bufferSubData(
        chunk.target,
        chunk.from * width,
        chunk.data as ArrayBufferView & { byteLength: number },
        chunk.from,
        chunk.to - chunk.from,
      );
      gl.bindVertexArray(null);
      if (at < chunks.length - 1) yield;
    }

    this.pending.length = 0;
  }
}

/** A mesh on its way to the device, and the iterator that gets it there. */
export interface IncrementalMesh {
  /**
   * Usable at once — it can be held, measured and disposed — but not drawable until the upload
   * finishes. See `Mesh.complete`.
   */
  readonly mesh: Mesh;
  /** Advance the upload by one bounded step. Done when it returns `done`. */
  readonly upload: Iterator<void, void>;
}

/**
 * Upload a mesh over as many frames as the caller gives it.
 *
 * The twin of `createGpuMeshIncremental` on the other backend, and the cheaper of the two: there
 * is no interleave to divide here, so a step is an attribute or a slice of one.
 *
 * What is paid at creation and not spread: validation, the bounds, the vertex array object and
 * the allocations. The bounds are the deliberate one — a streamer places and culls a region from
 * them before a byte of it has landed.
 */
export function createMeshIncremental(
  gl: WebGL2RenderingContext,
  data: MeshData,
  dynamic = false,
  dynamicColors = false,
): IncrementalMesh {
  const mesh = new Mesh(gl, data, dynamic, true, dynamicColors);
  return { mesh, upload: mesh.uploads(gl) };
}

/** Texture coordinates and layers interleaved as (u, v, layer), one row a vertex. */
export function packUvLayers(uvs: Float32Array, layers: Float32Array): Float32Array {
  const count = layers.length;
  const packed = new Float32Array(count * 3);
  for (let v = 0; v < count; v++) {
    packed[v * 3] = uvs[v * 2] as number;
    packed[v * 3 + 1] = uvs[v * 2 + 1] as number;
    packed[v * 3 + 2] = layers[v] as number;
  }
  return packed;
}
