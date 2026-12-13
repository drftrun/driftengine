import { compileProgram, uniformLocations } from './shader.ts';
import { LINE_FRAG, LINE_VERT } from './shaders/line.ts';
import { CANDIDATE_TEXELS, STROKE_TEXELS_WIDE, StrokeTexels } from './lineStroke.ts';
import type { LineSegments } from './linePoints.ts';
import { blendCovering, blendKeeping, endBlend } from './sceneCoverage.ts';

/** The unit the stroke's texels are read from: the one a pass may bind over freely. */
const STROKE_UNIT = 0;

/**
 * One draw call for a polyline with a real width: an audio waveform, a trail, a plotted
 * curve, a route on a map, anything that is a stroke rather than a surface.
 *
 * Six vertices a segment and no vertex buffer: both stages read the segments out of one texture,
 * because a fragment has to know its neighbours and not only itself. `lineStroke.ts` writes it, for
 * this backend and the other, and `shaders/line.ts` says what is made of it.
 *
 * **Alpha blended, depth tested, depth write off — not additive.** An arc is light arriving
 * and adds to what is behind it; a line is a surface-ish thing that occludes in colour but
 * must not cut a hole in the depth buffer from its own soft antialiased edge. That is the
 * rule the SDF text renderer follows for the same reason, and `drawTo` leaves depth
 * *testing* alone the way that renderer does, on the assumption that the mesh pass already
 * has it enabled with `LEQUAL` — this is world geometry, not a screen overlay recovering
 * state from whatever ran before it.
 */
export class LineBatch {
  readonly program: WebGLProgram;
  readonly uniforms: Record<string, WebGLUniformLocation>;
  /** The segments as the shader reads them, and what is known of the strokes they make. */
  readonly texels: StrokeTexels;

  /** Empty, and required: WebGL2 draws nothing without one bound. */
  private readonly vao: WebGLVertexArrayObject;
  private readonly texture: WebGLTexture;
  private segmentsStale = false;

  constructor(gl: WebGL2RenderingContext, capacity: number, label: string) {
    this.program = compileProgram(gl, LINE_VERT, LINE_FRAG, label);
    this.uniforms = uniformLocations(gl, this.program, 'lineBatch');
    this.texels = new StrokeTexels(capacity);
    const vao = gl.createVertexArray();
    if (vao === null) throw new Error(`${label}: createVertexArray failed`);
    const texture = gl.createTexture();
    if (texture === null) throw new Error(`${label}: createTexture failed`);
    this.vao = vao;
    this.texture = texture;
    gl.activeTexture(gl.TEXTURE0 + STROKE_UNIT);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32UI, STROKE_TEXELS_WIDE, this.texels.height);
    /* An integer texture filters nothing, and is incomplete while it says it might. */
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.bindTexture(gl.TEXTURE_2D, null);
  }

  /** Take this frame's segments: how many are live. Uploaded by `bind`, once their lists are made. */
  take(data: LineSegments): number {
    if (this.texels.update(data)) this.segmentsStale = true;
    return this.texels.count;
  }

  /** Upload what changed and bind the texels for the draw. `listed` says the candidates did. */
  bind(gl: WebGL2RenderingContext, listed: boolean): void {
    const { texels, uniforms } = this;
    gl.activeTexture(gl.TEXTURE0 + STROKE_UNIT);
    gl.bindTexture(gl.TEXTURE_2D, this.texture);
    /* A list's length is on its segment, so making lists writes the segments' rows again too. */
    if (this.segmentsStale || listed) this.upload(gl, 0, texels.segmentRows);
    if (listed) {
      const first = texels.listsAt / STROKE_TEXELS_WIDE;
      const rows = Math.ceil((texels.count * CANDIDATE_TEXELS) / STROKE_TEXELS_WIDE);
      this.upload(gl, first, rows);
    }
    this.segmentsStale = false;
    gl.uniform1i(uniforms['uStroke'] ?? null, STROKE_UNIT);
    gl.uniform1i(uniforms['uListsAt'] ?? null, texels.listsAt);
  }

  private upload(gl: WebGL2RenderingContext, row: number, rows: number): void {
    gl.texSubImage2D(
      gl.TEXTURE_2D,
      0,
      0,
      row,
      STROKE_TEXELS_WIDE,
      rows,
      gl.RGBA_INTEGER,
      gl.UNSIGNED_INT,
      this.texels.words,
      row * STROKE_TEXELS_WIDE * 4,
    );
  }

  /**
   * @param additive Whether this stroke is *light arriving* rather than a thing in the world.
   *
   * **It states what the stroke is; it does not turn a line into a bolt.** `AGENTS.md` forbids a
   * mode flag on one verb to get the other, and this is not one: a bolt jitters along its own path
   * because it is lightning, and that is a fact about its *geometry* which nothing here changes. A
   * line asked to be additive still follows the path it was given, still has a clean edge, and is
   * still fogged. What changes is that it adds to what is behind it instead of covering it.
   *
   * Reported by a consumer drawing a glowing block outline: the only additive stroke was
   * `drawBolts`, which jitters, so they drew two alpha-blended passes at different softness and
   * measured what it cost — against a bright surface it tints toward the glow colour instead of
   * adding light to it, which is visible on sand at noon and indistinguishable in a cave.
   */
  drawTo(gl: WebGL2RenderingContext, segmentCount: number, additive = false): void {
    if (segmentCount === 0) return;
    gl.enable(gl.BLEND);
    if (additive) blendKeeping(gl, gl.SRC_ALPHA, gl.ONE);
    else blendCovering(gl, gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.depthMask(false);
    /* The quad turns to the viewer, so its winding flips with the camera and culling it would drop
       the line from half the angles it is seen from. */
    gl.disable(gl.CULL_FACE);

    gl.bindVertexArray(this.vao);
    gl.drawArrays(gl.TRIANGLES, 0, segmentCount * 6);
    gl.bindVertexArray(null);
    /* Unbound, or the next program to sample this unit finds integers where it wants colours. */
    gl.bindTexture(gl.TEXTURE_2D, null);

    gl.enable(gl.CULL_FACE);
    gl.depthMask(true);
    endBlend(gl);
  }

  dispose(gl: WebGL2RenderingContext): void {
    gl.deleteTexture(this.texture);
    gl.deleteVertexArray(this.vao);
    gl.deleteProgram(this.program);
  }
}
