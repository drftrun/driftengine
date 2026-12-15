/**
 * Pictures no browser decodes, as eight-bit RGBA with row 0 at the top: TGA, DDS, EXR and KTX2, which models from shops
 * and tools name for their textures and which people drop into a game as they have them.
 *
 * An EXR is light rather than colour, so it is written as colour: clamped to one and encoded as sRGB, which is right for a
 * picture and a colour map and wrong for a normal map kept in floats. A KTX2 of ETC2 or ASTC blocks has no decoder here and
 * is refused by name; one of BC blocks or Basis is decoded from its largest level.
 */
import { BC_BLOCK_BYTES } from '@driftengine/drft';
import type { BcFormat } from '@driftengine/drft';
import { isKtx2 } from './basis/index.ts';
import { decodeBc } from './bcDecode.ts';
import { ddsToRgba, isDds } from './dds.ts';
import { looksLikeExr, readExr } from './exr.ts';
import type { FloatImage } from './exr.ts';
import type { AsyncInflate } from './fbxInflate.ts';
import { readKtx2 } from './ktx2.ts';
import { looksLikeTga, readTga } from './tga.ts';
import type { RgbaImage } from './tga.ts';

/** Which of these a file is, by its own first bytes, or by its name for a TGA, which has none. */
export function otherPictureKind(
  name: string,
  bytes: Uint8Array,
): 'tga' | 'dds' | 'exr' | 'ktx2' | null {
  if (isDds(bytes)) return 'dds';
  if (looksLikeExr(bytes)) return 'exr';
  if (isKtx2(bytes)) return 'ktx2';
  if (/\.tga$/i.test(name) && looksLikeTga(bytes)) return 'tga';
  return null;
}

/** A picture of any of the four, decoded. It throws, saying why, on one that cannot be. */
export async function decodeOtherPicture(
  name: string,
  bytes: Uint8Array,
  inflate?: AsyncInflate,
): Promise<RgbaImage> {
  switch (otherPictureKind(name, bytes)) {
    case 'tga':
      return readTga(bytes);
    case 'dds': {
      const { width, height, rgba } = ddsToRgba(bytes);
      return {
        width,
        height,
        data: new Uint8ClampedArray(rgba.buffer, rgba.byteOffset, rgba.length),
      };
    }
    case 'exr':
      return colourOf(await readExr(bytes, inflate));
    case 'ktx2': {
      const { source } = readKtx2(bytes);
      const { format, width, height, levels } = source;
      const [largest] = levels;
      if (!(format in BC_BLOCK_BYTES) || largest === undefined)
        throw new Error(`a KTX2 of ${format} blocks cannot be shown here; make it Basis or BC`);
      const rgba = decodeBc(format as BcFormat, width, height, largest);
      return {
        width,
        height,
        data: new Uint8ClampedArray(rgba.buffer, rgba.byteOffset, rgba.length),
      };
    }
    default:
      throw new Error('it is not a TGA, DDS, EXR or KTX2 picture');
  }
}

/** Linear light as colour: clamped, and encoded as sRGB so that a picture looks as it did. Alpha stays as it is. */
export function colourOf({ width, height, data }: FloatImage): RgbaImage {
  const out = new Uint8ClampedArray(width * height * 4);
  for (let i = 0; i < out.length; i += 1) {
    const v = Math.max(0, Math.min(1, data[i] as number));
    out[i] = Math.round(
      255 * ((i & 3) === 3 ? v : v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055),
    );
  }
  return { width, height, data: out };
}
