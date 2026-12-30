/**
 * The picture worker's whole job, as a function: a picture's own file decoded at the size it is wanted, and packed for the card with its whole chain. Its own module, so it is tested without a worker.
 *
 * **Decoded in the worker as well**, from the bytes that were fetched: what goes over is the file, a tenth of its picture, and the picture itself is never on the main thread.
 */
import { encodeBc7 } from './bc7Encode.ts';
import { encodeEtc2Chain, halve } from './etc2Chain.ts';

/** What a picture is packed as: BC7 for a computer's card, ETC2 for a phone's. */
export type PackAs = 'bc7' | 'etc2';

export interface PictureRequest {
  readonly id: number;
  readonly bytes: ArrayBuffer;
  readonly type: string;
  /** The size to decode it at: whole blocks each way. */
  readonly width: number;
  readonly height: number;
  readonly packAs: PackAs;
  /** Whether it is colour, whose chain is averaged as light. */
  readonly srgb: boolean;
  /** The first row at the bottom. */
  readonly flipY?: boolean;
}
export interface PictureReply {
  readonly id: number;
  readonly format?: 'bc7' | 'etc2-rgb8' | 'etc2-rgba8';
  readonly levels?: ArrayBuffer[];
  readonly error?: string;
}

/** Pixels as a chain of blocks. */
export function packPicture(
  rgba: Uint8Array,
  width: number,
  height: number,
  packAs: PackAs,
  srgb: boolean,
): { readonly format: 'bc7' | 'etc2-rgb8' | 'etc2-rgba8'; readonly levels: Uint8Array[] } {
  const isSeeThrough = hasHoles(rgba);
  if (isSeeThrough) spreadColour(rgba, width, height);
  if (packAs === 'etc2') {
    const format = isSeeThrough ? 'etc2-rgba8' : 'etc2-rgb8';
    return { format, levels: encodeEtc2Chain(format, rgba, width, height, srgb) };
  }
  const levels: Uint8Array[] = [];
  let [level, w, h] = [rgba, width, height];
  for (;;) {
    levels.push(encodeBc7(level, w, h));
    if (w === 1 && h === 1) return { format: 'bc7', levels };
    level = halve(level, w, h, srgb);
    [w, h] = [Math.max(1, w >> 1), Math.max(1, h >> 1)];
  }
}

/** Whether any of it is less than whole: 254 is taken for whole, as `etc2FormatFor` takes it. */
export function hasHoles(rgba: Uint8Array): boolean {
  for (let at = 3; at < rgba.length; at += 4) if ((rgba[at] as number) < 254) return true;
  return false;
}

/**
 * Give what is wholly see-through the colour of what is beside it. A page's decoder has no colour there, only black, and a leaf that is made smaller takes some of it into its edge: the dark line round every leaf of a far tree.
 * Sixteen texels out, which is what the first five levels of a chain reach for; past that nothing of the leaf is left to be edged.
 */
export function spreadColour(rgba: Uint8Array, width: number, height: number): void {
  let edge: number[] = [];
  const isKnown = new Uint8Array(width * height);
  for (let i = 0; i < isKnown.length; i += 1) if ((rgba[i * 4 + 3] as number) > 0) isKnown[i] = 1;
  const around = (i: number, visit: (j: number) => void): void => {
    const x = i % width;
    if (x > 0) visit(i - 1);
    if (x < width - 1) visit(i + 1);
    if (i >= width) visit(i - width);
    if (i < width * (height - 1)) visit(i + width);
  };
  for (let i = 0; i < isKnown.length; i += 1)
    if (isKnown[i] === 1) {
      let isEdge = false;
      around(i, (j) => {
        isEdge ||= isKnown[j] === 0;
      });
      if (isEdge) edge.push(i);
    }
  for (let ring = 0; ring < 16 && edge.length > 0; ring += 1) {
    const out: number[] = [];
    for (const i of edge)
      around(i, (j) => {
        if (isKnown[j] === 1) return;
        isKnown[j] = 1;
        for (let c = 0; c < 3; c += 1) rgba[j * 4 + c] = rgba[i * 4 + c] as number;
        out.push(j);
      });
    edge = out;
  }
}

/** Decode and pack. Refuses in words, never by throwing, so one bad file fails alone. */
export async function answerPicture(request: PictureRequest): Promise<PictureReply> {
  const { id, bytes, type, width, height, packAs, srgb, flipY = false } = request;
  try {
    const bitmap = await createImageBitmap(new Blob([bytes], { type }), {
      imageOrientation: flipY ? 'flipY' : 'from-image',
      premultiplyAlpha: 'none',
      colorSpaceConversion: 'none',
      resizeWidth: width,
      resizeHeight: height,
      resizeQuality: 'high',
    });
    // platform: browser default — a worker of a page, which `SurfacePicturesOptions.worker` supplies
    const flat = new OffscreenCanvas(width, height).getContext('2d', { willReadFrequently: true });
    if (flat === null) throw new Error('no 2d context in a worker here');
    flat.drawImage(bitmap, 0, 0);
    bitmap.close();
    const { data } = flat.getImageData(0, 0, width, height);
    const packed = packPicture(new Uint8Array(data.buffer), width, height, packAs, srgb);
    return {
      id,
      format: packed.format,
      levels: packed.levels.map((level) => level.buffer as ArrayBuffer),
    };
  } catch (error) {
    return { id, error: error instanceof Error ? error.message : String(error) };
  }
}
