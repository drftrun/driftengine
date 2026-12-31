/**
 * The viewport, set and remembered.
 *
 * WebGL will say what it is, and asking costs a round trip to the process that owns the GPU, in the
 * middle of a frame. So whoever sets it goes through here, and whoever has to know, a pass that puts it
 * back or a shader that needs its pixel's place in it, reads what was set.
 */
const rects = new WeakMap<WebGL2RenderingContext, Int32Array>();

export function setViewport(
  gl: WebGL2RenderingContext,
  x: number,
  y: number,
  width: number,
  height: number,
): void {
  gl.viewport(x, y, width, height);
  const rect = viewportOf(gl);
  rect[0] = x;
  rect[1] = y;
  rect[2] = width;
  rect[3] = height;
}

/** The context was taken away, and what was set on it with it. */
export function forgetViewport(gl: WebGL2RenderingContext): void {
  rects.delete(gl);
}

/** `x, y, width, height` as last set. One array a context, rewritten in place. */
export function viewportOf(gl: WebGL2RenderingContext): Int32Array {
  let rect = rects.get(gl);
  if (rect === undefined) {
    rect = new Int32Array([0, 0, 1, 1]);
    rects.set(gl, rect);
  }
  return rect;
}
