/**
 * One base mesh's per-instance placement and colour.
 *
 * **Many copies of one mesh are one draw and one material.** A street of thirty cars of five
 * models is five draws rather than thirty, and — the half that is easy to miss — five *material*
 * changes rather than thirty, which on the WebGPU backend is the scarcer of the two.
 *
 * Distinct from `InstanceData`, which `createScatter` takes, and deliberately not merged with it:
 * a scatter instance carries a uniform scale, a yaw and a wind response, because it describes a
 * plant. This one carries a full transform, because a vehicle pitches and rolls on its suspension
 * and a yaw cannot say so.
 *
 * **What it gives up** is a matrix per instance where a scatter spends five floats: 80 bytes
 * against 44, and no wind. **What would make it wrong** is a caller wanting per-instance
 * anything beyond an opacity and a texture cell — a morph weight, say — which wants another
 * attribute, and the sixteen WebGL2 guarantees are already spent. The opacity rides the float the
 * stride was padded with and the cell the matrix's bottom row, which is why neither costs a byte.
 */
export interface MeshInstances {
  /**
   * Sixteen floats each, column-major: one model matrix per instance.
   *
   * The same layout `drawMesh` takes, so a caller that already builds a matrix per object passes
   * what it has rather than decomposing it.
   */
  readonly models: Float32Array;
  /**
   * Three floats each, multiplied into the base mesh's colour exactly as `drawMesh`'s tint is.
   *
   * White is the identity. A batch whose instances share a colour still spends three floats each
   * — the alternative is a second batch per colour, which is the thing this exists to avoid.
   */
  readonly tints: Float32Array;
  /**
   * One float each, the instance's opacity from 0 to 1, which a blended draw
   * (`drawTranslucentInstanced`) multiplies into the batch's own. **Absent, or an instance past its
   * end, is 1** — wholly opaque, which is what every instance was before 4.8.6.
   *
   * What lets one draw carry particles fading at different rates: without it a consumer drew a
   * batch per opacity level, each a draw and a material of its own. It is the instance's twin of
   * the per-vertex alpha lane (`MeshData.channel`), multiplied in where that lane is.
   */
  readonly alphas?: Float32Array;
  /**
   * Four floats each, the instance's region of its lightmap page: `[scaleU, scaleV, biasU, biasV]`,
   * read by a draw whose material is a `lightmapModel` — instances of one mesh in one material sit
   * in different regions of one page, each applied before the material's own region. **They ride
   * the tint and the opacity**, which a lightmapped instance gives up (see `lightmap.ts`): where
   * these are given, the tints are not read. **A lightmapped batch needs them**, since a bake is
   * different light at each instance; one drawn without them reads its tints as its regions, and
   * either mismatch is said once on the console.
   *
   * **The opacity survives, in sixty-fourths**, so a lightmapped instance fades by
   * `setDitherOpacity` as any other does: its transparency travels as whole steps of 2 added to the
   * region's U offset, which is a place in a page and so under 1, and the vertex stage takes them
   * back off (`LIGHTMAP_OPACITY_STEPS`). Sixty-four is the screen door's own resolution, an 8x8
   * pattern. **What it gives up**: a fading instance's offset keeps 16 bits of fraction rather than
   * 23, a sixteenth of a texel on a 4,096 page; an opaque one is written to the bit as before.
   */
  readonly lightmapRegions?: Float32Array;
  /**
   * Four floats each, the instance's cell of its texture: `[scaleU, scaleV, offsetU, offsetV]`,
   * applied to the mesh's coordinates before the material's own scale and offset, in every pass
   * that reads them — so one draw carries particles in different cells of a flipbook, or props
   * wearing different tiles of one atlas. **Absent, or past `count`, is the whole texture**,
   * `[1, 1, 0, 0]`, which is what every instance read before 4.8.7.
   *
   * **It rides the matrix's bottom row**, which an instance's placement — a turn, a scale and a
   * move — leaves at `[0, 0, 0, 1]`, and which every stage drawing an instance rebuilds as that.
   * So a placement must be affine, as every placement of a solid object is; a projective one is
   * drawn as its affine part. A culled batch (`cullInstances`) carries the cells only into a
   * target that has the array.
   */
  readonly uvRegions?: Float32Array;
  /** How many instances the arrays hold. Fixed at creation; the buffers are sized from it. */
  /**
   * Two floats each, the instance's clock for a batch that plays a bone animation
   * (`InstancedOptions.animation`): its phase in seconds, added to the scene's time once the rate has
   * scaled it, and its rate, 1 for the clip's own speed. **Absent, or an instance past its end, is
   * `(0, 1)`** — every instance at the clip's speed and in step. Read by `uploadInstanced`, as the
   * matrices are; a batch with no animation ignores it.
   */
  readonly clocks?: Float32Array;
  readonly capacity: number;
  /** How many are live. The rest of the buffer is neither uploaded nor drawn. */
  count: number;
}

/**
 * Allocate both arrays at `capacity`, empty.
 *
 * Allocated once and rewritten in place, never per frame — the arrays are the caller's to fill
 * and the count is the caller's to set, which is what keeps a frame that redraws a batch
 * allocation-free.
 */
export function createMeshInstances(capacity: number): MeshInstances {
  return {
    models: new Float32Array(capacity * 16),
    tints: new Float32Array(capacity * 3),
    alphas: new Float32Array(capacity).fill(1),
    capacity,
    count: 0,
  };
}

/**
 * Says once for a batch that its instances were never uploaded, where its data has some: it draws nothing, since the device
 * holds noughts, and nothing about the draw is wrong.
 *
 * **An upload of none is an answer**, and so is data with nothing in it, which is what a pool is until it has something and
 * is first uploaded: both are quiet. What that leaves unsaid is an upload whose `count` was forgotten, which is the same call
 * as one that means none.
 *
 * `given` is true of a batch once `uploadInstanced` was called with it, and once this was said of it.
 */
export function warnUngiven(
  batch: { given: boolean; readonly capacity: number },
  data: MeshInstances,
): void {
  if (batch.given) return;
  const counted = data.count > 0;
  if (!counted && !firstPlaced(data.models)) return;
  batch.given = true;
  console.warn(
    `[driftengine] drawInstanced: this batch of ${batch.capacity} was never given its instances, so it draws ` +
      `nothing. Fill its data${counted ? '' : ', set data.count,'} and call uploadInstanced(batch, data), and again ` +
      'whenever it changes. Uploaded with a count of 0, a batch that is meant to be empty says nothing.',
  );
}

/** Whether a first placement was written: any of its sixteen numbers. Asked of a batch only until it is given something. */
function firstPlaced(models: Float32Array): boolean {
  for (let i = 0; i < 16; i += 1) if ((models[i] ?? 0) !== 0) return true;
  return false;
}

/**
 * Floats one instance occupies in the interleaved vertex buffer: the three rows an affine placement
 * has, the texture cell, the tint and the opacity, in five attributes of four.
 *
 * **Rows, and the cell apart from them.** They were four columns with the cell in the bottom row, which
 * is the same twenty numbers, and every vertex of every instance read all five. A placement is three
 * rows, so a draw with no picture and no tint reads three: an attribute read for a vertex costs a phone
 * 0.65 million GPU cycles a frame over a quarter of a million cubes. See `lean.ts`.
 *
 * **Twenty so the stride is 80 bytes rather than 76.** A vertex buffer's stride must be a multiple
 * of four on both backends, which 76 already is — the twentieth float was padding for the
 * *attribute* offsets: the tint sits at byte 64 and a three-float attribute ending at 76 leaves the
 * next instance's first column starting there, which is legal but puts every second instance on an
 * offset no driver aligns well. Since 4.8.6 it carries the instance's opacity, read with the tint
 * as one four-float attribute, so the opacity cost no attribute and no byte.
 */
export const INSTANCE_FLOATS = 20;

/**
 * How finely a lightmapped instance's opacity travels in its region: transparency in steps of
 * 1/64, each 2 on the U offset. See `MeshInstances.lightmapRegions`; the vertex stage reads it back.
 */
export const LIGHTMAP_OPACITY_STEPS = 64;

/** Bytes one instance occupies. See `INSTANCE_FLOATS`. */
export const INSTANCE_STRIDE = INSTANCE_FLOATS * 4;

/**
 * Whether no instance of these has a colour or an opacity of its own, so that a draw of them may leave
 * both unread. It stops at the first that has one, and reads a batch with none to its end.
 */
export function untinted(instances: MeshInstances): boolean {
  const { tints, alphas, lightmapRegions } = instances;
  if (lightmapRegions !== undefined) return false;
  const count = Math.min(instances.count, instances.capacity);
  for (let i = 0; i < count * 3; i += 1) if (tints[i] !== 1) return false;
  for (let i = 0; alphas !== undefined && i < count; i += 1) if (alphas[i] !== 1) return false;
  return true;
}

/**
 * Interleave `count` instances into `out`, matrix, tint and opacity, at `INSTANCE_FLOATS` apart.
 *
 * **Interleaved rather than two buffers** so a batch's upload is one `writeBuffer` and an
 * instance's colour sits beside the matrix that places it. Shared by both backends, because
 * which floats go where is a decision and not a binding — the rule this repository draws around
 * `resolveAtmosphere` and `resolvePointLights`.
 *
 * Writes nothing beyond `count`, and allocates nothing: `out` is the caller's staging array.
 */
export function packInstances(instances: MeshInstances, out: Float32Array): void {
  const { models, tints, alphas, lightmapRegions, uvRegions } = instances;
  const count = Math.min(instances.count, instances.capacity);
  if (alphas === undefined && lightmapRegions === undefined && uvRegions === undefined) {
    packPlain(models, tints, count, out);
    return;
  }
  for (let i = 0; i < count; i += 1) {
    const at = i * INSTANCE_FLOATS;
    packRows(out, at, models, i * 16);
    /* The texture cell. See `uvRegions`. */
    const cell = i * 4;
    out[at + 12] = uvRegions?.[cell] ?? 1;
    out[at + 13] = uvRegions?.[cell + 1] ?? 1;
    out[at + 14] = uvRegions?.[cell + 2] ?? 0;
    out[at + 15] = uvRegions?.[cell + 3] ?? 0;
    if (lightmapRegions !== undefined) {
      /* The region in the tint's and the opacity's place. See `lightmapRegions`. */
      for (let c = 0; c < 4; c += 1) out[at + 16 + c] = lightmapRegions[i * 4 + c] as number;
      /* And the opacity's transparency in whole steps of 2 on the U offset, none where opaque. */
      const alpha = Math.min(Math.max(alphas?.[i] ?? 1, 0), 1);
      const steps = Math.round((1 - alpha) * LIGHTMAP_OPACITY_STEPS);
      if (steps > 0) out[at + 18] = (out[at + 18] as number) + 2 * steps;
      continue;
    }
    const t = i * 3;
    out[at + 16] = tints[t] as number;
    out[at + 17] = tints[t + 1] as number;
    out[at + 18] = tints[t + 2] as number;
    out[at + 19] = alphas?.[i] ?? 1;
  }
}

/** The three rows an affine placement has, from a column-major matrix at `m`, into `out` at `at`. */
export function packRows(
  out: Float32Array,
  at: number,
  models: ArrayLike<number>,
  m: number,
): void {
  out[at] = models[m] as number;
  out[at + 1] = models[m + 4] as number;
  out[at + 2] = models[m + 8] as number;
  out[at + 3] = models[m + 12] as number;
  out[at + 4] = models[m + 1] as number;
  out[at + 5] = models[m + 5] as number;
  out[at + 6] = models[m + 9] as number;
  out[at + 7] = models[m + 13] as number;
  out[at + 8] = models[m + 2] as number;
  out[at + 9] = models[m + 6] as number;
  out[at + 10] = models[m + 10] as number;
  out[at + 11] = models[m + 14] as number;
}

/** The matrix those rows are of, column-major, its bottom row the one they leave unsaid. */
export function unpackRows(out: Float32Array, packed: ArrayLike<number>, at: number): void {
  for (let row = 0; row < 3; row += 1) {
    for (let column = 0; column < 4; column += 1) {
      out[column * 4 + row] = packed[at + row * 4 + column] as number;
    }
  }
  out[3] = 0;
  out[7] = 0;
  out[11] = 0;
  out[15] = 1;
}

/**
 * The same for a batch that gives only placements and tints, which is most of them, written out: a
 * hundred thousand that move are two million numbers a frame, and the loops and the tests around each
 * of them cost more than they did.
 */
function packPlain(
  models: Float32Array,
  tints: Float32Array,
  count: number,
  out: Float32Array,
): void {
  for (let i = 0; i < count; i += 1) {
    const at = i * INSTANCE_FLOATS;
    const t = i * 3;
    packRows(out, at, models, i * 16);
    out[at + 12] = 1;
    out[at + 13] = 1;
    out[at + 14] = 0;
    out[at + 15] = 0;
    out[at + 16] = tints[t] as number;
    out[at + 17] = tints[t + 1] as number;
    out[at + 18] = tints[t + 2] as number;
    out[at + 19] = 1;
  }
}

import type { BoneAnimationHandle } from './boneAnimation.ts';

/** How a batch made by `createInstanced` behaves. */
export interface InstancedOptions {
  /**
   * Cull the camera draw: the whole batch skipped when its instances' sphere is out of view or behind
   * the declared occluders, and otherwise each instance kept only where its sphere meets the view —
   * on the CPU on WebGL2, as compute into an indirect draw on WebGPU — once the batch is large enough
   * to repay that (`cullsInstances`); a smaller one is drawn whole. Shadow, mirror-free motion and
   * blended draws still see every instance. Off by default, because a batch small enough to draw whole
   * pays for nothing it would save.
   *
   * **For a batch spread over space** — a prop across a region, a crowd, traffic. A batch in one
   * place gains only the whole-batch test, which it could as well do itself.
   */
  readonly cull?: boolean;
  /**
   * A bone animation every instance plays (`createBoneAnimation`): each vertex follows the bone its
   * mesh's second coordinates name, at the instance's own moment of the clip (`MeshInstances.clocks`
   * and the clock `setAnimationTime` sets), in the colour pass and in every shadow. The mesh must
   * carry second coordinates. See `boneAnimation.ts`.
   *
   * **An animated batch is culled whole, never instance by instance**: its instances read their
   * clocks by index, which a cull that compacts the survivors would reorder. And its bounds are the
   * rest pose's, so a clip that carries vertices far from it wants a mesh whose bounds hold them.
   *
   * **What it gives up**: under reconstruction or the temporal resolve, a crowd's own movement is not
   * in the frame's motion — the motion pass places a batch by its matrices, not by its clip — so its
   * moving parts are reprojected as though still, which softens a fast clip a little; and a glass
   * batch's coloured shadow is cast from rest. What would make the first wrong is a clip fast enough
   * at the size it is seen to smear, which is then the motion pass's to learn.
   */
  readonly animation?: BoneAnimationHandle;
}
