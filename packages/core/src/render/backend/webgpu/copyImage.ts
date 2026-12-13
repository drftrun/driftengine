/**
 * An image copied into a texture, a canvas nobody has drawn on among them.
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
