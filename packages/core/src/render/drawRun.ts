/**
 * A run of draws that could have been one: the same mesh in the same material, one after another.
 *
 * **A thousand crates drawn with a thousand `drawMesh` calls cost a thousand draws, and the calls were
 * never the expensive part.** Each one took a uniform slot, a bind group with four offsets and a draw of
 * its own, so ten thousand boxes cost 18 ms a frame on a desktop, nearly all of it bookkeeping for
 * boxes that differed by a matrix. An instanced draw says the same thing once. So both renderers watch
 * for a run and draw it as instances: the caller goes on placing one object at a time, which is how a
 * game thinks of them, and pays what `drawInstanced` costs.
 *
 * **The picture is the same picture.** Instances rasterise in the order they are in, the fragment stage
 * is the same program, and the vertex stage places by the same arithmetic. What an instance cannot
 * carry ends a run or never starts one: a skin, morph weights, a per-vertex channel, and a placement
 * that is not affine, whose bottom row the instanced stage uses for something else.
 *
 * `RUN_WORTH` is what it gives up. Up to that many draws are made separately before they are gathered,
 * so a scene of pairs is drawn as it always was and never builds the instanced pipeline it would not
 * earn; and a run whose instanced pipeline is still compiling is drawn separately until it lands.
 */
import { INSTANCE_FLOATS } from './instances.ts';

/**
 * How many like draws in a row are gathered into one. Under it the second pipeline and the copy cost
 * more than they save, and a mesh drawn twice is the common case in any scene.
 */
export const RUN_WORTH = 8;

/**
 * The most WebGL2 holds back before it draws them: a run longer than this is drawn in pieces. Its
 * renderer issues a draw where it is asked for one, so a run is held in memory and made in one go.
 */
export const RUN_HELD = 4096;

/**
 * How long a run has to be before WebGL2 compiles the instanced program for it, and the frames that
 * program is given on a context that cannot say when it is done. Its draws one at a time are cheap once
 * the state between them is not set again, so a second lit program is for a run that is really long.
 */
export const RUN_COMPILES = 64;
export const RUN_COMPILE_FRAMES = 60;

/**
 * One draw's placement and tint as an instance of a run, at `at` in `out`. False, and nothing to
 * draw, where the placement is not affine.
 *
 * The layout is `packInstances`'s: the four columns with the whole of the mesh's own texture cell in
 * the row an affine matrix leaves free, and the tint with no transparency.
 */
export function packRunInstance(
  out: Float32Array,
  at: number,
  model: ArrayLike<number>,
  tint: ArrayLike<number> | null,
): boolean {
  if (model[3] !== 0 || model[7] !== 0 || model[11] !== 0 || model[15] !== 1) return false;
  out[at] = model[0] as number;
  out[at + 1] = model[1] as number;
  out[at + 2] = model[2] as number;
  out[at + 3] = 1;
  out[at + 4] = model[4] as number;
  out[at + 5] = model[5] as number;
  out[at + 6] = model[6] as number;
  out[at + 7] = 1;
  out[at + 8] = model[8] as number;
  out[at + 9] = model[9] as number;
  out[at + 10] = model[10] as number;
  out[at + 11] = 0;
  out[at + 12] = model[12] as number;
  out[at + 13] = model[13] as number;
  out[at + 14] = model[14] as number;
  out[at + 15] = 0;
  out[at + 16] = tint === null ? 1 : (tint[0] as number);
  out[at + 17] = tint === null ? 1 : (tint[1] as number);
  out[at + 18] = tint === null ? 1 : (tint[2] as number);
  out[at + 19] = 1;
  return true;
}

/** Room for the draws of a run before it is gathered. */
export function createRunLead(): Float32Array {
  return new Float32Array(RUN_WORTH * INSTANCE_FLOATS);
}

/**
 * Whether a shading model shades an instance as it shades a draw of its own. An eye's axis is written
 * for each draw's placement; a skin may be drawn in halves; and a lightmapped material reads the tint
 * an instance carries as its place on the page.
 */
export function runsShare(model: string | null): boolean {
  return model !== 'eye' && model !== 'skin' && model !== 'lightmap';
}
