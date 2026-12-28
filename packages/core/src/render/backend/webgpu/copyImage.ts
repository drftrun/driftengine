/**
 * An image copied into a texture, a canvas nobody has drawn on and pixels held as bytes among them.
 *
 * **The two backends disagree about that canvas, and quietly until it is tried**: WebGL2 uploads it as
 * the transparent black it shows, and WebGPU throws `OperationError`, so a page that makes its textures
 * first and paints them later worked on one and not the other. Blank is the honest answer, so blank is
 * what is written here. Asking the canvas for a context instead would make the copy work and take from
 * its owner the choice of which context it has.
 *
 * The copy itself is the plain call, so an image that is ready costs nothing more. Anything else the
 * call refuses, a picture from another origin for one, is thrown on as it was.
 */
export function copyImageToTexture(
  device: GPUDevice,
  source: GPUCopyExternalImageSourceInfo,
  destination: GPUCopyExternalImageDestInfo,
  size: { readonly width: number; readonly height: number },
  /** How wide a texel of `destination` is, for a blank one: four bytes unless it is a float's. */
  bytesPerTexel = 4,
): void {
  const pixels = pixelsOf(source.source);
  if (pixels !== null && EIGHT_BIT_RGBA.has(destination.texture.format)) {
    writePixels(device, pixels, source, destination, size);
    return;
  }
  try {
    device.queue.copyExternalImageToTexture(source, destination, size);
  } catch (error) {
    if (!isUndrawnCanvas(source.source, error)) throw error;
    device.queue.writeTexture(
      { texture: destination.texture, origin: destination.origin },
      new Uint8Array(size.width * size.height * bytesPerTexel),
      { bytesPerRow: size.width * bytesPerTexel, rowsPerImage: size.height },
      size,
    );
  }
}

/** Whether a copy was refused because its canvas has no context yet, by either name it goes by. */
function isUndrawnCanvas(source: unknown, error: unknown): boolean {
  const canvas =
    (typeof HTMLCanvasElement !== 'undefined' && source instanceof HTMLCanvasElement) ||
    (typeof OffscreenCanvas !== 'undefined' && source instanceof OffscreenCanvas);
  const name = (error as { name?: unknown } | null)?.name;
  return canvas && (name === 'OperationError' || name === 'InvalidStateError');
}

/**
 * **Pixels held as bytes are written as they are**, an `ImageData` or the same shape from a host without one. Firefox's copy
 * takes images, bitmaps and canvases and throws a `TypeError` for an `ImageData`, which Chrome takes, so a game that made a
 * texture of pixels at load never finished loading there. For an eight-bit RGBA texture the bytes written are the ones the
 * copy stores unasked, sRGB-encoded and not premultiplied, and a copy of them is made only for a flip or a premultiply asked
 * for. **What it gives up** is any other format, which the copy still takes and Firefox still refuses for pixels.
 */
interface Pixels {
  readonly width: number;
  readonly height: number;
  readonly data: Uint8ClampedArray | Uint8Array;
}

const EIGHT_BIT_RGBA: ReadonlySet<string> = new Set(['rgba8unorm', 'rgba8unorm-srgb']);

function pixelsOf(source: unknown): Pixels | null {
  if (typeof source !== 'object' || source === null) return null;
  const { width, height, data, close } = source as Partial<Pixels> & { readonly close?: unknown };
  /* A picture somebody decoded and may let go of, which pixels are not. A host without a browser keeps its bytes in sight too, and
     holds them as a browser would: premultiplied, for the copy to divide back. */
  if (typeof close === 'function') return null;
  const bytes = data instanceof Uint8ClampedArray || data instanceof Uint8Array;
  return typeof width === 'number' && typeof height === 'number' && bytes
    ? (source as Pixels)
    : null;
}

function writePixels(
  device: GPUDevice,
  pixels: Pixels,
  source: GPUCopyExternalImageSourceInfo,
  destination: GPUCopyExternalImageDestInfo,
  size: { readonly width: number; readonly height: number },
): void {
  const origin = source.origin as readonly number[] | { x?: number; y?: number } | undefined;
  const x = Array.isArray(origin)
    ? (origin[0] ?? 0)
    : ((origin as { x?: number } | undefined)?.x ?? 0);
  const y = Array.isArray(origin)
    ? (origin[1] ?? 0)
    : ((origin as { y?: number } | undefined)?.y ?? 0);
  const row = pixels.width * 4;
  const flip = source.flipY === true;
  const premultiply = destination.premultipliedAlpha === true;
  if (!flip && !premultiply) {
    device.queue.writeTexture(
      destination,
      pixels.data,
      { offset: (y * pixels.width + x) * 4, bytesPerRow: row, rowsPerImage: size.height },
      size,
    );
    return;
  }
  /* The image flipped and then the rectangle taken, as the copy does with `flipY`. */
  const out = new Uint8Array(size.width * size.height * 4);
  for (let r = 0; r < size.height; r++) {
    const from = ((flip ? pixels.height - 1 - (y + r) : y + r) * pixels.width + x) * 4;
    for (let i = 0; i < size.width * 4; i += 4) {
      const at = r * size.width * 4 + i;
      const alpha = pixels.data[from + i + 3] as number;
      for (let c = 0; c < 3; c++) {
        const value = pixels.data[from + i + c] as number;
        out[at + c] = premultiply ? Math.round((value * alpha) / 255) : value;
      }
      out[at + 3] = alpha;
    }
  }
  device.queue.writeTexture(
    destination,
    out,
    { bytesPerRow: size.width * 4, rowsPerImage: size.height },
    size,
  );
}
