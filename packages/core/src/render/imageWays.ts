/**
 * How a surface's pictures reach the shader in a WebGL2 context, and which way is taken where the usual one reads wrong.
 *
 * **One phone's GPU showed a whole game at a third of its light**, and what fits the player's screenshots is every surface
 * map read at 0.70 of its values: colours dark, and normals turned out of the light. The screenshots cannot say whether the
 * picture is uploaded wrong or filtered wrong, and no such phone could be tried. So a context is asked (`imageCheck.ts`), and
 * where a known picture does not come back as itself the ways below are tried in turn until one is right.
 *
 * **What it gives up is in the ways themselves**, taken only where the usual one is wrong: as bytes a picture goes through a
 * canvas, which keeps no colour under an alpha of 0; without anisotropy a floor blurs toward the horizon; without a chain it
 * crawls; unsmoothed its texels show, which is the last thing tried, since a picture in squares is still one that is lit. **What would make it wrong** is a fault that a small flat picture does not show, and then nothing is changed.
 */
import { canvasOf } from './tileImage.ts';
import { sourceSize } from './textureSource.ts';

export interface ImageWay {
  /** Handed over as bytes read back from a canvas rather than as the picture it is. */
  readonly bytes: boolean;
  /** Filtered along the longer axis where the texture asks for it. */
  readonly anisotropy: boolean;
  /** With smaller levels where the texture asks for them. */
  readonly chain: boolean;
  /** Smoothed between texels where the texture asks for it. */
  readonly smooth: boolean;
}

export const AS_GIVEN: ImageWay = { bytes: false, anisotropy: true, chain: true, smooth: true };

/** In the order they are tried: what costs a picture least first. */
export const IMAGE_WAYS: readonly ImageWay[] = [
  AS_GIVEN,
  { ...AS_GIVEN, bytes: true },
  { ...AS_GIVEN, anisotropy: false },
  { ...AS_GIVEN, anisotropy: false, bytes: true },
  { ...AS_GIVEN, anisotropy: false, chain: false },
  { ...AS_GIVEN, anisotropy: false, chain: false, bytes: true },
  { bytes: false, anisotropy: false, chain: false, smooth: false },
  { bytes: true, anisotropy: false, chain: false, smooth: false },
];

/** How far of 255 a read may be from the picture and still be it: two roundings, one of them of a decoded colour. */
const APART = 3;

export interface ImageAnswer {
  readonly way: ImageWay;
  /** What was found and what was done about it, or '' where pictures read as they are. */
  readonly fault: string;
}

/** The first way whose reads are all what they should be, and what to say of the usual one where that is not it. */
export function chooseImageWay(
  read: (way: ImageWay) => readonly (readonly number[])[],
  want: readonly (readonly number[])[],
): ImageAnswer {
  let first: readonly (readonly number[])[] = [];
  for (const way of IMAGE_WAYS) {
    const seen = read(way);
    if (way === AS_GIVEN) first = seen;
    if (!isRight(seen, want)) continue;
    return way === AS_GIVEN
      ? { way, fault: '' }
      : { way, fault: `${shares(first, want)}; right ${said(way)}, which is how they go here` };
  }
  return { way: AS_GIVEN, fault: `${shares(first, want)}; no way of handing them over is right` };
}

function isRight(seen: readonly (readonly number[])[], want: readonly (readonly number[])[]) {
  return want.every((colour, i) =>
    colour.every((value, c) => Math.abs((seen[i]?.[c] ?? -APART) - value) <= APART),
  );
}

/** Each read's brightest channel beside what it should be, which is all a screenshot of this line has to carry. */
function shares(seen: readonly (readonly number[])[], want: readonly (readonly number[])[]) {
  const each = want.map((colour, i) => ((seen[i]?.[0] ?? 0) / (colour[0] ?? 1)).toFixed(2));
  return `surface pictures read at ${each.join(', ')} of what they are`;
}

function said(way: ImageWay): string {
  const parts = [
    way.bytes ? 'as bytes' : '',
    way.anisotropy ? '' : 'without anisotropy',
    way.chain ? '' : 'without smaller levels',
    way.smooth ? '' : 'without smoothing',
  ];
  return parts.filter((part) => part !== '').join(', ');
}

const ways = new WeakMap<WebGL2RenderingContext, ImageWay>();

/** Every surface texture made in this context from now on goes this way. */
export function imagesGo(gl: WebGL2RenderingContext, way: ImageWay): void {
  if (way === AS_GIVEN) ways.delete(gl);
  else ways.set(gl, way);
}

export function imageWayOf(gl: WebGL2RenderingContext): ImageWay {
  return ways.get(gl) ?? AS_GIVEN;
}

/** A picture as its bytes, or as it is on a host with no canvas to read it from. */
export function bytesOf(source: TexImageSource): TexImageSource | Uint8Array {
  if (typeof ImageData !== 'undefined' && source instanceof ImageData) return source;
  const { width, height } = sourceSize(source);
  const pen = canvasOf(width, height)?.getContext('2d', { willReadFrequently: true }) ?? null;
  if (pen === null) return source;
  pen.drawImage(source as CanvasImageSource, 0, 0);
  const { data } = pen.getImageData(0, 0, width, height);
  return new Uint8Array(data.buffer, data.byteOffset, data.byteLength);
}
