/**
 * An image at the size of the tile it goes into.
 *
 * **Neither device scales what it copies.** WebGPU takes the corner of a larger image that fits, and WebGL2 refuses the
 * copy, so a picture of any size but the tile's own was a quarter of itself on one backend and nothing on the other, with
 * one line on the console between them. Both call this first.
 *
 * It costs one canvas a picture that is another size, once, when the set is uploaded. What it gives up is the shape: a
 * picture that is not square is drawn to fill the square, as the tile is all a light can throw.
 */
import { sourceSize } from './textureSource.ts';

type Canvas2d = {
  getContext(
    kind: '2d',
    options?: CanvasRenderingContext2DSettings,
  ): OffscreenCanvasRenderingContext2D | CanvasRenderingContext2D | null;
} & (OffscreenCanvas | HTMLCanvasElement);

/** A canvas of a size, or null on a host with none: there a caller hands over images of the right size, as before. */
export function canvasOf(width: number, height: number): Canvas2d | null {
  if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(width, height) as Canvas2d;
  // platform: browser default — the page's own canvas, where there is none off it
  if (typeof document === 'undefined') return null;
  // platform: browser default — the same one
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas as Canvas2d;
}

export function atTileSize(image: TexImageSource, tile: number): TexImageSource {
  const { width, height } = sourceSize(image);
  if ((width === tile && height === tile) || width <= 0 || height <= 0) return image;
  const canvas = canvasOf(tile, tile);
  const pen = canvas?.getContext('2d') ?? null;
  if (canvas === null || pen === null) return image;
  pen.imageSmoothingEnabled = true;
  pen.imageSmoothingQuality = 'high';
  if (typeof ImageData !== 'undefined' && image instanceof ImageData) {
    /* Raw texels are not a thing a canvas draws, so they are laid on one of their own size first. */
    const own = canvasOf(width, height);
    own?.getContext('2d')?.putImageData(image, 0, 0);
    if (own === null) return image;
    pen.drawImage(own, 0, 0, tile, tile);
    return canvas;
  }
  pen.drawImage(image as CanvasImageSource, 0, 0, tile, tile);
  return canvas;
}
