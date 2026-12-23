import type { MeshData } from '@driftengine/drft';
import { MORPH_TURN_STEPS, morphTexels } from '../../morphTexels.ts';
import type { MorphTexels } from '../../morphTexels.ts';

/**
 * A mesh's morph deltas as an `RGB32F` texture, on WebGL2.
 *
 * **Owned by the mesh rather than set per draw**, which is the difference between this and the
 * joint palette beside it. A palette changes every frame and belongs to a *pose*; deltas are
 * geometry and never change, so they are uploaded once with the vertex buffers and bound by the
 * draw that uses them. Only the weights are per-draw state.
 *
 * `RGB32F` where its targets turn nothing, since a delta is then three floats and the fourth would be a quarter of
 * the texture holding nothing; `RGBA32F` where they do, with the turn in it. Both are colour-renderable-optional in WebGL2
 * core and neither is filtered here.
 */
export class MorphTexture {
  private texture: WebGLTexture | null = null;
  readonly width: number;
  readonly targetCount: number;
  /** The targets that are a way round, and what each goes round with. See `MeshData.morphArcs`. */
  readonly arcs: readonly number[];
  /** How far one step of a turn is: see `uMorphTurnStep`. */
  readonly turnStep: number;

  constructor(gl: WebGL2RenderingContext, made: MorphTexels) {
    const { width, rows, lanes, texels } = made;
    this.targetCount = made.targetCount;
    this.arcs = made.arcs;
    this.width = width;
    this.turnStep = made.normalScale / MORPH_TURN_STEPS;

    const created = gl.createTexture();
    if (created === null) throw new Error('morph targets: failed to create the delta texture');
    this.texture = created;
    gl.bindTexture(gl.TEXTURE_2D, created);
    gl.texStorage2D(gl.TEXTURE_2D, 1, lanes === 4 ? gl.RGBA32F : gl.RGB32F, width, rows);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const format = lanes === 4 ? gl.RGBA : gl.RGB;
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, width, rows, format, gl.FLOAT, texels);
  }

  /** A mesh's, or null for one that has none. */
  static of(gl: WebGL2RenderingContext, data: MeshData): MorphTexture | null {
    if (data.morphTargets === undefined) return null;
    const made = morphTexels(data, 3, gl.getParameter(gl.MAX_TEXTURE_SIZE) as number);
    return made === null ? null : new MorphTexture(gl, made);
  }

  bind(gl: WebGL2RenderingContext, unit: number): void {
    if (this.texture === null) return;
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, this.texture);
  }

  dispose(gl: WebGL2RenderingContext): void {
    if (this.texture !== null) gl.deleteTexture(this.texture);
    this.texture = null;
  }
}
