/**
 * Re-encodes one image at a time, on a thread of its own. See `images.ts`.
 *
 * The codecs are libwebp, MozJPEG and a PNG coder compiled to WebAssembly (`@jsquash/*`, Apache-2.0), so
 * a build needs no image tool installed and gives the same bytes on every machine.
 */
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { parentPort, workerData } from 'node:worker_threads';

import { readImage, turned } from './imageFile.mjs';

/** Changes with anything that changes what comes out, so an older build's answers are not used. */
const VERSION = 1;

/* The codecs make one of these, which Node has none of. */
globalThis.ImageData ??= class ImageData {
  constructor(data, width, height) {
    this.data = data;
    this.width = width;
    this.height = height;
  }
};

const require = createRequire(import.meta.url);
const compiled = (file) => WebAssembly.compile(readFileSync(require.resolve(file)));
const once = (make) => {
  let made = null;
  return () => (made ??= make());
};

const codecs = {
  webp: once(async () => {
    const [decode, encode] = await Promise.all([
      import('@jsquash/webp/decode.js'),
      import('@jsquash/webp/encode.js'),
    ]);
    await decode.init(await compiled('@jsquash/webp/codec/dec/webp_dec.wasm'));
    await encode.init(await compiled('@jsquash/webp/codec/enc/webp_enc_simd.wasm'));
    return {
      decode: decode.default,
      encode: (image, quality) => encode.default(image, { quality }),
    };
  }),
  jpeg: once(async () => {
    const [decode, encode] = await Promise.all([
      import('@jsquash/jpeg/decode.js'),
      import('@jsquash/jpeg/encode.js'),
    ]);
    await decode.init(await compiled('@jsquash/jpeg/codec/dec/mozjpeg_dec.wasm'));
    await encode.init(await compiled('@jsquash/jpeg/codec/enc/mozjpeg_enc.wasm'));
    return {
      decode: decode.default,
      encode: (image, quality) => encode.default(image, { quality }),
    };
  }),
  png: once(async () => {
    const [decode, encode] = await Promise.all([
      import('@jsquash/png/decode.js'),
      import('@jsquash/png/encode.js'),
    ]);
    const wasm = await compiled('@jsquash/png/codec/pkg/squoosh_png_bg.wasm');
    await decode.init(wasm);
    await encode.init(wasm);
    /* Lossless, so there is no quality to it and only a smaller picture is a smaller file. */
    return { decode: decode.default, encode: (image) => encode.default(image) };
  }),
  resize: once(async () => {
    const { default: resize, initResize } = await import('@jsquash/resize');
    await initResize(await compiled('@jsquash/resize/lib/resize/pkg/squoosh_resize_bg.wasm'));
    return resize;
  }),
};

/** `[bytes, null]` re-encoded, or `[null, why]` where the file is better left as it is. */
async function shrink(bytes, { quality, maxSize }) {
  const { format, orientation, leave } = readImage(bytes);
  if (format === null) return [null, 'unknown'];
  if (leave !== null) return [null, leave];
  const codec = await codecs[format]();
  let image = await codec.decode(
    bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength),
  );
  const scale = maxSize === null ? 1 : Math.min(1, maxSize / Math.max(image.width, image.height));
  if (format === 'png' && scale === 1) return [null, 'whole'];
  image = turned(image, orientation);
  if (scale < 1) {
    const resize = await codecs.resize();
    image = await resize(image, {
      width: Math.max(1, Math.round(image.width * scale)),
      height: Math.max(1, Math.round(image.height * scale)),
      method: 'lanczos3',
      premultiply: true,
      linearRGB: true,
    });
  }
  const out = Buffer.from(await codec.encode(image, quality));
  /* Turned and no smaller is still turned: the original without its tag would be on its side, and the
     original with it is right, so it is kept. */
  return out.length < bytes.length ? [out, null] : [null, 'smaller'];
}

const { options, cache } = workerData;

parentPort.on('message', async (file) => {
  try {
    const bytes = readFileSync(file);
    const key = createHash('sha256')
      .update(`${VERSION}:${options.quality}:${options.maxSize}:`)
      .update(bytes)
      .digest('hex');
    const kept = path.join(cache, key);
    let answer;
    try {
      const held = readFileSync(kept);
      /* A file left alone is remembered as the word for why, which is shorter than any image. */
      answer = held.length < 16 ? [null, held.toString('latin1')] : [held, null];
    } catch {
      answer = await shrink(bytes, options);
      mkdirSync(cache, { recursive: true });
      writeFileSync(kept, answer[0] ?? answer[1]);
    }
    const [out, why] = answer;
    if (out !== null) writeFileSync(file, out);
    parentPort.postMessage({ before: bytes.length, after: (out ?? bytes).length, why });
  } catch (error) {
    parentPort.postMessage({ before: 0, after: 0, why: 'failed', file, error: String(error) });
  }
});
