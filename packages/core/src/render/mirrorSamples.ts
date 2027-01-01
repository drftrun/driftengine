/**
 * Several samples a pixel for the mirror on WebGL2. One responsibility: the pair of buffers it is drawn into where the frame has more than one, and
 * bringing them down into its texture.
 *
 * WebGPU draws the mirror with the frame's own pipelines and so with its samples, and here it had one: a bar before a bright sky,
 * thinner than a pixel of a mirror that is half as wide as the picture, was a row of dashes on this backend and a soft line on the other.
 * What it gives up is their memory, and time on a card without tiles; a device that refuses them draws with one as before.
 */
export class MirrorSamples {
  private made: {
    readonly framebuffer: WebGLFramebuffer;
    readonly color: WebGLRenderbuffer;
    readonly depth: WebGLRenderbuffer;
  } | null = null;

  /** Buffers of that size and format, or none where one sample is asked for or this device has no more. */
  fit(
    gl: WebGL2RenderingContext,
    samples: number,
    format: number,
    width: number,
    height: number,
  ): void {
    this.dispose(gl);
    if (!(samples > 1)) return;
    const most = gl.getParameter(gl.MAX_SAMPLES) as number;
    const count = Math.min(Math.round(samples), Number.isFinite(most) ? most : 1);
    if (!(count > 1)) return;
    const framebuffer = gl.createFramebuffer();
    const color = gl.createRenderbuffer();
    const depth = gl.createRenderbuffer();
    if (framebuffer === null || color === null || depth === null) return;
    gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
    for (const [buffer, of, at] of [
      [color, format, gl.COLOR_ATTACHMENT0],
      [depth, gl.DEPTH_COMPONENT24, gl.DEPTH_ATTACHMENT],
    ] as const) {
      gl.bindRenderbuffer(gl.RENDERBUFFER, buffer);
      gl.renderbufferStorageMultisample(gl.RENDERBUFFER, count, of, width, height);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, at, gl.RENDERBUFFER, buffer);
    }
    this.made = { framebuffer, color, depth };
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) this.dispose(gl);
    gl.bindRenderbuffer(gl.RENDERBUFFER, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }

  /** What to draw into, or null for the mirror's own. */
  get framebuffer(): WebGLFramebuffer | null {
    return this.made?.framebuffer ?? null;
  }

  /** The samples brought down into `target`, which is bound when this returns. `throwsAway` says that nobody reads them after. */
  bringDown(
    gl: WebGL2RenderingContext,
    target: WebGLFramebuffer,
    width: number,
    height: number,
    throwsAway: boolean,
  ): void {
    if (this.made === null) return;
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, this.made.framebuffer);
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, target);
    gl.blitFramebuffer(0, 0, width, height, 0, 0, width, height, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    if (throwsAway)
      gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER, [gl.COLOR_ATTACHMENT0, gl.DEPTH_ATTACHMENT]);
    gl.bindFramebuffer(gl.FRAMEBUFFER, target);
  }

  dispose(gl: WebGL2RenderingContext): void {
    if (this.made === null) return;
    gl.deleteFramebuffer(this.made.framebuffer);
    gl.deleteRenderbuffer(this.made.color);
    gl.deleteRenderbuffer(this.made.depth);
    this.made = null;
  }
}
