/**
 * The joint palette's shape: how wide its texture is, how many joints fit, and which unit it takes.
 *
 * **Backend-neutral by the 2026-08-13 rule.** Both backends upload a palette and both need the
 * same three answers, so the decision lives here and only the binding is per-backend. A helper
 * that took a `WebGL2RenderingContext` would be a decision the other backend could not reach, and
 * two implementations of one rule drift.
 *
 * **The palette is a texture and not a `uniform mat4[]`, and the rule that would have barred one
 * does not reach here.** The 2026-08-07 rule governs implicit derivatives in non-uniform control
 * flow — a *fragment*-stage hazard. A vertex stage computes no derivatives, so `texelFetch` there
 * is unconditional and that rule has nothing to say about it.
 *
 * What a uniform array would have cost is the reason: `MAX_VERTEX_UNIFORM_VECTORS` is 256 on the
 * WebGL2 floor and `FLAT_VERT` already spends fifteen, so four vectors a matrix caps a rig at
 * **sixty joints** — under a humanoid with fingers, and on exactly the mid-range hardware the
 * engine hard-gates 60 fps on.
 *
 * What the texture costs is an upload per skinned draw where an array would be a uniform write.
 * What would make it wrong is a profile showing that upload is the limit at a realistic character
 * count; the fix is then one texture holding every character's palette with a per-draw row offset,
 * which is a follow-on rather than a starting point.
 *
 * **A palette belongs to a draw, and what it takes to honour that differs per backend.** WebGL2
 * uploads with `texSubImage2D`, a command in the same stream as the draws around it, so one texture
 * rewritten between two draws separates them by construction. WebGPU's `queue.writeTexture` is
 * ordered on the queue timeline and the frame's encoder is submitted after every upload in it, so
 * the same one texture hands *every* skinned draw of the frame the last palette written — and since
 * a rig carries its placement in its palette, that is every character standing where the last one
 * drawn stands. That backend therefore binds a ring of palettes, one slot per palette a frame sets:
 * `backend/webgpu/skinPaletteRing.ts`. The decision here is one; only the binder differs, per the
 * 2026-08-13 rule.
 */

/**
 * The palette's texture unit, from the lit pass's own budget.
 *
 * Re-exported rather than declared, because a unit number written twice is a collision waiting to
 * happen and `lightBudget.ts` is where every other unit in this pass is decided. It carries the
 * reason it is not 0.
 */
export { SKIN_PALETTE_TEXTURE_UNIT } from './lightBudget.ts';

/** Four `rgba32float` texels hold one column-major 4x4. */
const TEXELS_PER_JOINT = 4;

/**
 * The most joints one palette can hold.
 *
 * WebGL2 guarantees `MAX_TEXTURE_SIZE` of 2048 and promises nothing above it, so a single-row
 * palette holds 2048 / 4 matrices. A humanoid rig is sixty to ninety joints, so this is not a
 * limit anybody meets by accident — but it is stated, refused at construction and named in the
 * error, because a limit a consumer discovers is a defect and a limit they read is a
 * specification.
 *
 * What it costs is that a crowd cannot share one palette. What would make it wrong is a rig above
 * it, and the fix is wrapping onto more rows — which costs one division in the vertex stage and is
 * why it is not the starting point.
 */
export const MAX_JOINTS = 512;

/**
 * How a draw's joints are blended into each vertex.
 *
 * **`linear`** sums the joints' matrices by weight, which every engine does by default: cheap, and what a rig's weights were
 * painted against. Where a joint bends or twists far, the sum of two rotations is no rotation and the skin between them
 * loses volume: an ankle pointed down shrinks at its front, a wrist turned half round pinches to a ribbon. **`dualQuaternion`**
 * blends the joints as rigid motions instead, so a bend keeps its volume and a twist its width. What it gives up is a joint's
 * own scale, of which a uniform one is kept and a stretch along one axis is not, and some twenty more operations an influence
 * in the vertex stage. What would make it wrong is a rig whose weights were painted to correct linear blending's loss, which
 * then bulges where it was meant to fill.
 *
 * Carried to the shader in the palette texture's second row, one texel, so it needs no program of its own.
 */
export type SkinBlend = 'linear' | 'dualQuaternion';

/** How wide the palette texture is for a rig of this many joints. */
export function paletteTextureWidth(jointCount: number): number {
  if (!Number.isInteger(jointCount) || jointCount < 1) {
    throw new Error(`skin palette: a rig needs at least one joint, got ${jointCount}`);
  }
  if (jointCount > MAX_JOINTS) {
    throw new Error(
      `skin palette: ${jointCount} joints exceeds the ${MAX_JOINTS} a single-row palette holds. ` +
        `WebGL2 guarantees a texture width of 2048 and four texels carry one matrix, so this is ` +
        `the floor rather than this machine's limit.`,
    );
  }
  return jointCount * TEXELS_PER_JOINT;
}

/**
 * Refuse a palette that is not whole matrices, naming the length.
 *
 * A caller error with exactly one correct outcome, so it throws rather than warns — and it throws
 * where the palette is handed over rather than where a shader reads a partial matrix and draws a
 * rig folded in on itself.
 */
export function validateSkinPalette(palette: Float32Array): void {
  if (palette.length % 16 !== 0) {
    throw new Error(
      `skin palette: ${palette.length} floats is not a whole number of 4x4 matrices (16 each)`,
    );
  }
  const joints = palette.length / 16;
  if (joints < 1 || joints > MAX_JOINTS) {
    throw new Error(
      `skin palette: ${joints} joints, which is outside 1 to ${MAX_JOINTS}. See MAX_JOINTS.`,
    );
  }
}

/* --- Morph targets, on the same mechanism --- */

/**
 * The most morph targets one mesh can carry: the shapes it has, not the shapes it is wearing.
 *
 * **It was eight until 4.22, because the vertex stage held a weight for every target by its number.**
 * Eight weights are eight rows of a uniform block whatever they weigh, so a ninth target had nowhere
 * to put one, and it never applied. A face is fifty shapes of which a few lean at once, so a draw now
 * says which lean (`activeMorphs`) and the rest cost nothing to have but their deltas.
 *
 * Sixty-four is what an importer keeps and no arithmetic's limit: fifty-two is the largest set a face
 * capture writes. **What it costs** is memory in the delta texture, for each target of each vertex
 * sixteen bytes on WebGPU and twelve on WebGL2 — a head of ten thousand vertices with fifty-two is
 * 8 MB. What would make it wrong is a file with more that matter, and nothing here has to change but
 * this number.
 */
export const MAX_MORPH_TARGETS = 64;

/**
 * The most targets that lean in one draw.
 *
 * Two to a `vec4`, so sixteen of them take the eight rows eight weights alone took: the uniform block
 * of a morphed draw is the size it was. A draw asking for more wears the sixteen leaning furthest,
 * which is `activeMorphs`' choice. What it costs the vertex stage is a texture read for each one
 * leaning, and none for those that are not, where it used to read every target the mesh had.
 */
export const MAX_ACTIVE_MORPHS = 16;

/** Floats `activeMorphs` fills: a weight and a target for each, as `uMorphActive` holds them. */
export const ACTIVE_MORPH_FLOATS = MAX_ACTIVE_MORPHS * 2;

/**
 * The least a target leans before it is not worn at all.
 *
 * A weight of nothing ends the list, and a device reads nothing in any number under 1.2e-38, which a
 * processor still tells from zero. A weight eased out by a share of itself every frame gets there in
 * seconds, and every target after it was then dropped in one frame. This is far above that number, so
 * a fading weight stops costing a texture read as well. **What it gives up** is a target that moves a
 * vertex by a metre leaning under a thousandth of a millimetre; one whose deltas are in the thousands
 * is what would make it wrong.
 */
const LEAST_LEAN = 1e-6;

/** The targets no mesh goes round with. See `MeshData.morphArcs`. */
const NO_ARCS: readonly number[] = [];

/**
 * How much of the way round is worn with this much of the target it is of: none at either end and all of it half way. None past the ends
 * either, where a target goes on in a straight line.
 */
export function arcWeight(weight: number): number {
  return weight > 0 && weight < 1 ? 4 * weight * (1 - weight) : 0;
}

/**
 * Which of a mesh's targets lean, packed for the shader: pairs of a weight and the target's number,
 * ended by a weight of zero where fewer than all the places are taken.
 *
 * In the targets' own order, so a mesh of eight draws the sum it always drew, with the targets at
 * zero left out of it. Where more lean than there are places, the furthest leaning are kept, by how
 * far and not by which way: **what that gives up** is the slightest of them, and a target passing
 * another for the last place arrives in one frame, at the weight the other left at.
 *
 * The last targets are ways round, one for each of `arcs`, and lean by what those lean. A weight given for one is not read.
 *
 * Per draw and into an array the caller keeps, so nothing is allocated.
 */
export function activeMorphs(
  weights: Float32Array | null,
  targetCount: number,
  out: Float32Array,
  arcs: readonly number[] = NO_ARCS,
): void {
  const own = targetCount - arcs.length;
  let taken = 0;
  for (let target = 0; weights !== null && target < targetCount; target++) {
    const weight =
      target < own ? (weights[target] ?? 0) : arcWeight(weights[arcs[target - own] as number] ?? 0);
    /* Not a number leans nowhere either: added in, it would take the whole mesh with it. */
    if (Math.abs(weight) < LEAST_LEAN || Number.isNaN(weight)) continue;
    let place = taken;
    if (taken < MAX_ACTIVE_MORPHS) taken++;
    else {
      place = 0;
      for (let k = 1; k < MAX_ACTIVE_MORPHS; k++) {
        if (Math.abs(out[k * 2] ?? 0) < Math.abs(out[place * 2] ?? 0)) place = k;
      }
      if (Math.abs(weight) <= Math.abs(out[place * 2] ?? 0)) continue;
    }
    out[place * 2] = weight;
    out[place * 2 + 1] = target;
  }
  out.fill(0, taken * 2);
}

/**
 * Where one target's delta for one vertex sits in the delta texture.
 *
 * Interleaved by vertex rather than by target — every target of a vertex is adjacent — because the
 * shader reads the ones that lean for one vertex and nothing reads one target across many vertices.
 */
export function morphTexelIndex(vertex: number, target: number, targetCount: number): number {
  return vertex * targetCount + target;
}

/** Refuse a weight array that cannot drive the targets a mesh carries, naming both counts. */
export function validateMorph(weights: Float32Array, targetCount: number): void {
  if (targetCount < 1 || targetCount > MAX_MORPH_TARGETS) {
    throw new Error(
      `morph targets: ${targetCount} is outside 1 to ${MAX_MORPH_TARGETS}. See MAX_MORPH_TARGETS.`,
    );
  }
  if (weights.length < targetCount) {
    throw new Error(
      `morph targets: ${weights.length} weights for ${targetCount} targets. Every target needs ` +
        `one, or the ones past the end read as zero and that target silently never applies.`,
    );
  }
}

/** How wide the delta texture is for a mesh of this many vertices and targets. */
export function morphTextureWidth(vertexCount: number, targetCount: number): number {
  const texels = vertexCount * targetCount;
  if (texels < 1) throw new Error('morph targets: a mesh needs at least one vertex and one target');
  /*
   * One row while it fits, then as many rows as it takes. WebGL2 guarantees a texture width of
   * 2048 and nothing more, and a mesh times its targets passes that at 256 vertices with eight
   * targets — which is a small mesh, so unlike the palette this is the ordinary case rather than
   * the edge one.
   */
  return Math.min(texels, MORPH_TEXTURE_WIDTH);
}

/**
 * Rows the delta texture needs, given the width above, refused where the device has no texture that
 * tall: `maxRows` is its own limit. A texture past it is no error either backend raises where it
 * happens, only a mesh that never changes shape.
 */
export function morphTextureRows(
  vertexCount: number,
  targetCount: number,
  maxRows = Number.POSITIVE_INFINITY,
): number {
  const rows = Math.ceil((vertexCount * targetCount) / MORPH_TEXTURE_WIDTH);
  if (rows > maxRows) {
    throw new Error(
      `morph targets: ${targetCount} targets of ${vertexCount} vertices need ${rows} rows of ` +
        `${MORPH_TEXTURE_WIDTH} texels, and this device's textures have ${maxRows}. Carry fewer ` +
        `targets, or cut the mesh so the part that changes shape is a mesh of its own.`,
    );
  }
  return rows;
}

/** WebGL2's guaranteed `MAX_TEXTURE_SIZE`, which is the only width that is safe everywhere. */
const MORPH_TEXTURE_WIDTH = 2048;
