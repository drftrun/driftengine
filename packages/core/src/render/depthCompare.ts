/**
 * The compare a WebGL2 context tests depth with, remembered where it is set.
 *
 * A pass that borrows it has to put it back, and which it was depends on the way the frame draws: `depthFunc(LESS)` at the
 * end of a lamp's shadow once turned the rest of a reversed frame round. So those passes asked the context, and that is one
 * of the questions a browser does not answer from memory: it waits for the card, tens of microseconds on a desktop and far
 * more on a phone, for every text and every face of a lamp. What was set last is known to whoever sets it.
 *
 * **Every `depthFunc` of this engine goes through here**, which `depthCompare.test.ts` holds. A caller's own pass that sets
 * another and does not put it back is read wrongly here, and would have broken the frame's own draws after it anyway.
 */
const compares = new WeakMap<WebGL2RenderingContext, number>();

export function setDepthCompare(gl: WebGL2RenderingContext, compare: number): void {
  compares.set(gl, compare);
  gl.depthFunc(compare);
}

/** The context was taken away, and what was set on it with it. */
export function forgetDepthCompare(gl: WebGL2RenderingContext): void {
  compares.delete(gl);
}

/** The compare in force: asked of the context only where nothing here has set one yet. */
export function depthCompareOf(gl: WebGL2RenderingContext): number {
  return compares.get(gl) ?? (gl.getParameter(gl.DEPTH_FUNC) as number);
}
