/** One picture packed beforehand, for one kind of card: read, brought to whole blocks, packed with its chain and written beside the one it is of. */
import { readFileSync } from 'node:fs';
import path from 'node:path';
import * as zlib from 'node:zlib';
import {
  cappedSize,
  describeImage,
  downscaleRgba,
  packPicture,
  writeKtx2,
} from '@driftengine/assets';
import { writeWhole } from '../cache.ts';
import { decodePicture } from '../pictures.ts';

export type PackedFor = 'desktop' | 'phone';
export interface PackJob {
  readonly file: string;
  readonly to: string;
  readonly for: PackedFor;
  readonly isColour: boolean;
  readonly mostSide: number;
}
export interface PackedPicture {
  readonly width: number;
  readonly height: number;
  /** Bytes to download, and on the card. */
  readonly file: number;
  readonly card: number;
}

/** Whether a picture's name says that what is in it are numbers: a normal, a roughness, a height. Averaged as light, those would be other numbers. */
export const isNumbers = (file: string): boolean =>
  /(?:^|[-_. ])(?:n|nrm|norm|normal|normals|bump|orm|arm|ao|occlusion|rough|roughness|metal|metallic|metalness|height|disp|displacement|mask|gloss|spec|specular)(?:[-_. ]?(?:gl|dx|map|\d+k?))?$/i.test(
    path.basename(file).replace(/\.\w+$/, ''),
  );

export async function packOne({
  file,
  to,
  for: card,
  isColour,
  mostSide,
}: PackJob): Promise<PackedPicture> {
  const bytes = new Uint8Array(readFileSync(file));
  const read = await decodePicture({ ...describeImage(bytes), bytes });
  const capped = cappedSize(read.width, read.height, mostSide);
  const [width, height] = [capped.width, capped.height].map((side) => Math.floor(side / 4) * 4) as [
    number,
    number,
  ];
  if (width < 4 || height < 4)
    throw new Error(`it is ${read.width} × ${read.height}, and a block is 4 × 4`);
  const isSame = width === read.width && height === read.height;
  const rgba = isSame
    ? read.rgba
    : downscaleRgba(read.rgba, read.width, read.height, width, height);
  const { format, levels } = packPicture(
    rgba,
    width,
    height,
    card === 'desktop' ? 'bc7' : 'etc2',
    isColour,
  );
  /* Node has had it since 22.15. Without it the file is larger and as good. */
  const { zstdCompressSync } = zlib as {
    zstdCompressSync?: (level: Uint8Array, options: object) => Uint8Array;
  };
  const out = writeKtx2(
    { format, width, height, levels },
    {
      srgb: isColour,
      ...(zstdCompressSync === undefined
        ? {}
        : {
            squeeze: (level) =>
              zstdCompressSync(level, { params: { [zlib.constants.ZSTD_c_compressionLevel]: 19 } }),
          }),
    },
  );
  writeWhole(to, out);
  return {
    width,
    height,
    file: out.length,
    card: levels.reduce((sum, level) => sum + level.length, 0),
  };
}
