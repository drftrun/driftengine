/** Pictures as texels, in Node: every codec a `.drft` holds, and the two a sky comes in. */
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { decodeBcImage, readExr, readRadianceHdr } from '@driftengine/assets';
import { decodePng, rgbaOf } from '@driftengine/core/scripts/png.mjs';
import {
  CODEC_BC,
  CODEC_JPEG,
  CODEC_PNG,
  CODEC_RAW,
  CODEC_WEBP,
  codecName,
  readBcPayload,
} from '@driftengine/drft';
import decodeJpeg, { init as initJpeg } from '@jsquash/jpeg/decode.js';
import decodeWebp, { init as initWebp } from '@jsquash/webp/decode.js';

export interface Texels {
  readonly rgba: Uint8Array;
  readonly width: number;
  readonly height: number;
}

/**
 * A codec's module, compiled once from the file its package ships.
 *
 * The packages' declarations type `init`'s argument as module options, while their code takes a compiled module first, which is how
 * `packages/native-host/src/images.ts` calls it too.
 */
const ready = new Map<string, Promise<unknown>>();
function readied(file: string, init: (module: never) => Promise<unknown>): Promise<unknown> {
  let one = ready.get(file);
  if (one === undefined) {
    const at = createRequire(import.meta.url).resolve(file);
    one = WebAssembly.compile(readFileSync(at)).then((module) => init(module as never));
    ready.set(file, one);
  }
  return one;
}

/** A texture's texels, four bytes each. */
export async function decodePicture(texture: {
  readonly codec: number;
  readonly width: number;
  readonly height: number;
  readonly bytes: Uint8Array;
}): Promise<Texels> {
  const { codec, bytes, width, height } = texture;
  /*
   * Copied into a buffer of its own. A `Buffer`'s `slice` is a view, so `.buffer` on one hands the decoder every byte of whatever the
   * image was cut from, and MozJPEG exits the process.
   */
  const alone = (): ArrayBuffer => new Uint8Array(bytes).buffer;
  const plain = ({
    data,
    width: w,
    height: h,
  }: {
    data: Uint8ClampedArray;
    width: number;
    height: number;
  }): Texels => ({
    rgba: new Uint8Array(data.buffer, data.byteOffset, data.length),
    width: w,
    height: h,
  });
  if (codec === CODEC_BC) {
    const image = readBcPayload(width, height, bytes);
    return {
      rgba: decodeBcImage(image.format, image.width, image.height, image.levels[0] as Uint8Array),
      width: image.width,
      height: image.height,
    };
  }
  if (codec === CODEC_PNG) {
    const decoded = rgbaOf(decodePng(Buffer.from(bytes)));
    return { rgba: decoded.rgba, width: decoded.width, height: decoded.height };
  }
  if (codec === CODEC_JPEG) {
    await readied('@jsquash/jpeg/codec/dec/mozjpeg_dec.wasm', initJpeg as never);
    return plain(await decodeJpeg(alone()));
  }
  if (codec === CODEC_WEBP) {
    await readied('@jsquash/webp/codec/dec/webp_dec.wasm', initWebp as never);
    return plain(await decodeWebp(alone()));
  }
  if (codec === CODEC_RAW) return { rgba: bytes, width, height };
  throw new Error(`a texture in ${codecName(codec)} is not read here`);
}

/** A picture of light, `.hdr` or `.exr`, three numbers a texel. */
export async function readLight(
  file: string,
): Promise<{ readonly width: number; readonly height: number; readonly light: Float32Array }> {
  const bytes = new Uint8Array(readFileSync(file));
  if (/\.exr$/i.test(file)) {
    const { width, height, data } = await readExr(bytes);
    const wide = data.length / (width * height);
    return {
      width,
      height,
      light:
        wide === 3
          ? data
          : Float32Array.from(
              { length: width * height * 3 },
              (_, i) => data[Math.floor(i / 3) * wide + (i % 3)] as number,
            ),
    };
  }
  const { width, height, data } = readRadianceHdr(bytes);
  return { width, height, light: data };
}
