/** Pictures a browser cannot show by itself, TGA, DDS, EXR and KTX2, made into one it can, for whatever shows them here. */

/** Whether a browser shows a picture of this name as it is. */
export const showsAsItIs = (path: string): boolean => !/\.(tga|dds|exr|ktx2)$/i.test(path);

/** The picture as a PNG no larger than `longest` on its longer side: decoded where no browser can, given back where one can. */
export async function viewable(path: string, blob: Blob, longest = 1024): Promise<Blob> {
  if (showsAsItIs(path)) return blob;
  /* The decoders come with the engine's reader of models, which only a page that meets such a file fetches. */
  const { decodeOtherPicture } = await import('@driftengine/assets');
  const { width, height, data } = await decodeOtherPicture(
    path,
    new Uint8Array(await blob.arrayBuffer()),
  );
  const whole = new OffscreenCanvas(width, height);
  whole
    .getContext('2d')
    ?.putImageData(new ImageData(new Uint8ClampedArray(data), width, height), 0, 0);
  const scale = Math.min(1, longest / Math.max(width, height));
  const canvas = new OffscreenCanvas(
    Math.max(1, Math.round(width * scale)),
    Math.max(1, Math.round(height * scale)),
  );
  canvas.getContext('2d')?.drawImage(whole, 0, 0, canvas.width, canvas.height);
  return canvas.convertToBlob({ type: 'image/png' });
}
