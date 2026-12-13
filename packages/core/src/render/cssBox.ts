/**
 * The canvas's size in CSS pixels, kept rather than asked for.
 *
 * **Reading `clientWidth` makes the browser lay the page out first**, whole, if anything on it has
 * changed since it last did. In a page that is only a canvas that is nothing; in one where the canvas
 * sits in a document being scrolled it was measured by a consumer at more than the frame's own draw
 * calls, once a frame, because an overlay asks for `cssWidth` every frame. So the browser is left to
 * say when the size changes: an observer is told right after a layout, when the answer costs nothing.
 *
 * What it gives up: between a change of the canvas's style and the next layout, this is the size
 * before it. `measure` is the way to ask now, and a renderer's `resize` does, so a caller that sizes
 * its canvas and resizes in one breath reads what it set. A host with no observer, and a canvas that
 * is no element, are asked every time as they always were.
 */
export class CssBox {
  private measuredWidth = 0;
  private measuredHeight = 0;
  /** Whether the two above are the browser's word, which they are from its first notice on. */
  private told = false;

  constructor(private readonly canvas: HTMLCanvasElement) {
    if (typeof ResizeObserver === 'undefined' || typeof Element === 'undefined') return;
    if (!(canvas instanceof Element)) return;
    new ResizeObserver(() => {
      this.told = true;
      this.measure();
    }).observe(canvas);
  }

  get width(): number {
    return this.told ? this.measuredWidth : this.canvas.clientWidth;
  }

  get height(): number {
    return this.told ? this.measuredHeight : this.canvas.clientHeight;
  }

  /** Ask the canvas now, laying the page out if it has to be. */
  measure(): void {
    this.measuredWidth = this.canvas.clientWidth;
    this.measuredHeight = this.canvas.clientHeight;
  }
}
