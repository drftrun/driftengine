/**
 * Light volumes marched at half the frame's size and added back by a depth-aware upsample:
 * `RenderQuality.lightVolumeHalfResolution` on WebGL2.
 *
 * **A volume is a march along every pixel it covers**, and a beam is soft by nature, so a quarter of the pixels carries
 * nearly all of it. Consecutive volumes march into one target of half the frame's size, cleared to "nothing added, all let
 * through", and the run is added to the frame in one pass by the global medium's own upsample (`MEDIUM_UPSAMPLE_FRAG`), which
 * keeps a beam from bleeding across a silhouette in front of it. The renderer composites a run where the next thing that is
 * not a volume is drawn, so what is drawn after a beam lies over it as before.
 *
 * **What it gives up** is a beam's own sharp edge, which is soft by a pixel more, and where a thin thing stands in front of
 * a beam it takes the nearest of four by depth. **What would make it wrong** is a volume drawn to be sharp, a light ray
 * through a slit; such a game leaves this off. Each volume's light is graded once, by the composite, rather than as it is
 * drawn, which is the same where the frame grades at its resolve and the medium's choice where each pass grades itself.
 */
import { mat4 } from 'gl-matrix';
import type { ReadonlyMat4 } from 'gl-matrix';
import { setViewport, viewportOf } from './glViewport.ts';
import { mediumTargetSize } from './globalMedium.ts';
import { compileProgram, uniformLocations } from './shader.ts';
import { FULLSCREEN_VERT } from './shaders/fullscreen.ts';
import { MEDIUM_UPSAMPLE_FRAG } from './shaders/globalMedium.ts';
import { blendCovering, blendTransmitting, endBlend } from './sceneCoverage.ts';
import { emptyRect, rectPixels, volumeScreenRect, widenRect } from './volumeRect.ts';
import type { Bounds } from '../math/bounds.ts';

/** Nothing added and everything let through: what the run's target holds before its first volume. */
const EMPTY = new Float32Array([0, 0, 0, 1]);
/** Pixels the composite's rectangle is widened by: the upsample reads the half-size texels around a pixel. */
const PAD = 4;

export class HalfVolumes {
  private target: WebGLTexture | null = null;
  private framebuffer: WebGLFramebuffer | null = null;
  private width = 0;
  private height = 0;
  private frameWidth = 0;
  private frameHeight = 0;
  private unavailable = false;
  private readonly program: WebGLProgram;
  private readonly uniforms: Record<string, WebGLUniformLocation>;
  private readonly vao: WebGLVertexArrayObject;
  private readonly depthToViewZ = new Float32Array(4);
  private readonly invProjection = new Float32Array(16);
  private readonly texel = new Float32Array(2);
  private readonly before = new Int32Array(4);
  private boundBefore: WebGLFramebuffer | null = null;
  /** Whether volumes were marched since the last composite. */
  held = false;
  /** What the run covers on screen (see `volumeRect.ts`), or the whole screen where a hull stands around the eye. */
  private readonly run = new Float32Array(4);
  private readonly rect = new Float32Array(4);
  private readonly pixels = new Int32Array(4);
  private whole = false;

  constructor(
    private readonly gl: WebGL2RenderingContext,
    private readonly floatColor: boolean,
  ) {
    this.program = compileProgram(gl, FULLSCREEN_VERT, MEDIUM_UPSAMPLE_FRAG, 'lightVolumeUpsample');
    this.uniforms = uniformLocations(gl, this.program, 'lightVolumeUpsample');
    const vao = gl.createVertexArray();
    if (vao === null) throw new Error('HalfVolumes: createVertexArray failed');
    this.vao = vao;
  }

  /**
   * Draw the next volume into the run's target: the first of a run clears it. Returns the target's size, for the volume's
   * own reading of the frame's depth, or null where this driver cannot draw into it, and the volume is then drawn whole.
   */
  begin(
    frameWidth: number,
    frameHeight: number,
    projection: ReadonlyMat4,
    bounds: Bounds,
    model: ReadonlyMat4,
    viewProjection: ReadonlyMat4,
  ): { readonly width: number; readonly height: number } | null {
    if (!this.ensureSize(frameWidth, frameHeight)) return null;
    const { gl } = this;
    this.boundBefore = gl.getParameter(gl.FRAMEBUFFER_BINDING) as WebGLFramebuffer | null;
    /* As the renderer last set it, without asking the context, which would hand back a new array each time. */
    this.before.set(viewportOf(gl));
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.framebuffer);
    setViewport(gl, 0, 0, this.width, this.height);
    if (!this.held) {
      gl.clearBufferfv(gl.COLOR, 0, EMPTY);
      this.held = true;
      emptyRect(this.run);
      this.whole = false;
      /* The same four terms the medium's upsample reads: see `MEDIUM_UPSAMPLE_FRAG`. */
      mat4.invert(this.invProjection, projection);
      this.depthToViewZ[0] = this.invProjection[10] ?? 0;
      this.depthToViewZ[1] = this.invProjection[14] ?? 0;
      this.depthToViewZ[2] = this.invProjection[11] ?? 0;
      this.depthToViewZ[3] = this.invProjection[15] ?? 1;
    }
    if (!this.whole) {
      if (volumeScreenRect(bounds, model, viewProjection, this.rect))
        widenRect(this.run, this.rect);
      else this.whole = true;
    }
    return { width: this.width, height: this.height };
  }

  /** Back to whatever was being drawn into before the volume. */
  end(): void {
    const { gl } = this;
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.boundBefore);
    setViewport(
      gl,
      this.before[0] ?? 0,
      this.before[1] ?? 0,
      this.before[2] ?? 0,
      this.before[3] ?? 0,
    );
  }

  /** Add the run to what is bound, by the frame's full-size depth, and begin the next run empty. */
  composite(
    depth: WebGLTexture,
    frameWidth: number,
    frameHeight: number,
    outputTransform: number,
    outputExposure: number,
  ): void {
    this.held = false;
    if (this.target === null || this.unavailable) return;
    /* Over what the run's hulls cover, so a small beam does not pay for the whole frame. */
    const scissored = !this.whole;
    if (scissored && !rectPixels(this.run, frameWidth, frameHeight, false, PAD, this.pixels))
      return;
    const { gl } = this;
    const u = this.uniforms;
    this.before.set(viewportOf(gl));
    setViewport(gl, 0, 0, frameWidth, frameHeight);
    if (scissored) {
      gl.enable(gl.SCISSOR_TEST);
      gl.scissor(
        this.pixels[0] ?? 0,
        this.pixels[1] ?? 0,
        this.pixels[2] ?? 0,
        this.pixels[3] ?? 0,
      );
    }
    gl.disable(gl.DEPTH_TEST);
    gl.depthMask(false);
    gl.disable(gl.CULL_FACE);
    gl.enable(gl.BLEND);
    blendTransmitting(gl, gl.ONE, gl.SRC_ALPHA);
    gl.useProgram(this.program);
    gl.bindVertexArray(this.vao);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.target);
    gl.uniform1i(u['uMedium'] ?? null, 0);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, depth);
    gl.uniform1i(u['uDepth'] ?? null, 1);
    this.texel[0] = 1 / Math.max(1, this.width);
    this.texel[1] = 1 / Math.max(1, this.height);
    gl.uniform2fv(u['uMediumTexel'] ?? null, this.texel);
    gl.uniform4fv(u['uDepthToViewZ'] ?? null, this.depthToViewZ);
    gl.uniform1i(u['uOutputTransform'] ?? null, outputTransform);
    gl.uniform1f(u['uOutputExposure'] ?? null, outputExposure);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (scissored) gl.disable(gl.SCISSOR_TEST);
    gl.bindVertexArray(null);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, null);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, null);
    blendCovering(gl, gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    endBlend(gl);
    gl.depthMask(true);
    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.CULL_FACE);
    setViewport(
      gl,
      this.before[0] ?? 0,
      this.before[1] ?? 0,
      this.before[2] ?? 0,
      this.before[3] ?? 0,
    );
  }

  private ensureSize(frameWidth: number, frameHeight: number): boolean {
    if (this.unavailable) return false;
    if (this.frameWidth === frameWidth && this.frameHeight === frameHeight && this.target !== null)
      return true;
    const { gl } = this;
    const size = mediumTargetSize(frameWidth, frameHeight, true);
    this.frameWidth = frameWidth;
    this.frameHeight = frameHeight;
    this.width = size.width;
    this.height = size.height;
    gl.activeTexture(gl.TEXTURE0);
    if (this.target === null) this.target = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, this.target);
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      this.floatColor ? gl.RGBA16F : gl.RGBA8,
      size.width,
      size.height,
      0,
      gl.RGBA,
      this.floatColor ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE,
      null,
    );
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const bound = gl.getParameter(gl.FRAMEBUFFER_BINDING) as WebGLFramebuffer | null;
    if (this.framebuffer === null) this.framebuffer = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.framebuffer);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.target, 0);
    const ready = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
    gl.bindFramebuffer(gl.FRAMEBUFFER, bound);
    gl.bindTexture(gl.TEXTURE_2D, null);
    if (!ready) {
      this.unavailable = true;
      console.warn(
        'HalfVolumes: this driver will not render to a half-size target, so light volumes are drawn at full size. ' +
          'The frame is otherwise unaffected.',
      );
      return false;
    }
    return true;
  }

  dispose(): void {
    const { gl } = this;
    if (this.framebuffer !== null) gl.deleteFramebuffer(this.framebuffer);
    if (this.target !== null) gl.deleteTexture(this.target);
    gl.deleteProgram(this.program);
    gl.deleteVertexArray(this.vao);
    this.framebuffer = null;
    this.target = null;
  }
}
