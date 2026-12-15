/**
 * Truevision TGA, decoded to eight-bit RGBA with row 0 at the top.
 *
 * Asset-store models still name their textures `.tga`, and no browser decodes one, so the file is read here: true colour
 * at 16, 24 and 32 bits, greyscale, colour-mapped, each plain or run-length encoded, and either corner as its origin.
 * What it gives up: a 15- or 16-bit pixel's single alpha bit is taken as written, which some exporters leave at zero for an
 * opaque image; a header that says it has no alpha bits keeps every pixel opaque, which is what those files mean.
 */

/** An image as four bytes a pixel, row-major from the top. */
export interface RgbaImage {
  readonly width: number;
  readonly height: number;
  readonly data: Uint8ClampedArray;
}

const HEADER = 18;

/** Whether these bytes are probably a TGA: it has no magic number, so the header is asked whether it makes sense. */
export function looksLikeTga(bytes: Uint8Array): boolean {
  if (bytes.length < HEADER) return false;
  const type = bytes[2] as number;
  const depth = bytes[16] as number;
  const width = (bytes[12] as number) | ((bytes[13] as number) << 8);
  const height = (bytes[14] as number) | ((bytes[15] as number) << 8);
  return (
    [1, 2, 3, 9, 10, 11].includes(type) &&
    [8, 15, 16, 24, 32].includes(depth) &&
    width > 0 &&
    height > 0
  );
}

/** Read a TGA file. It throws, saying why, on one it cannot read. */
export function readTga(bytes: Uint8Array): RgbaImage {
  if (!looksLikeTga(bytes)) throw new Error('This is not a TGA image this engine can read.');
  const idLength = bytes[0] as number;
  const mapped = (bytes[1] as number) === 1;
  const type = bytes[2] as number;
  const mapFirst = (bytes[3] as number) | ((bytes[4] as number) << 8);
  const mapLength = (bytes[5] as number) | ((bytes[6] as number) << 8);
  const mapDepth = bytes[7] as number;
  const width = (bytes[12] as number) | ((bytes[13] as number) << 8);
  const height = (bytes[14] as number) | ((bytes[15] as number) << 8);
  const depth = bytes[16] as number;
  const descriptor = bytes[17] as number;
  const alphaBits = descriptor & 0x0f;
  const fromRight = (descriptor & 0x10) !== 0;
  const fromTop = (descriptor & 0x20) !== 0;

  let at = HEADER + idLength;
  /* The colour map, read as colours once, whatever its own depth. */
  const palette = new Uint8Array(mapped ? mapLength * 4 : 0);
  if (mapped) {
    const step = Math.ceil(mapDepth / 8);
    for (let i = 0; i < mapLength; i += 1)
      colourAt(bytes, at + i * step, mapDepth, true, palette, i * 4);
    at += mapLength * step;
  }

  const base = type & 7;
  const step = Math.ceil(depth / 8);
  const count = width * height;
  const pixels = new Uint8Array(count * 4);
  const one = new Uint8Array(4);
  /* A pixel as it is written, made a colour: through the map, as grey, or as it is. */
  const read = (offset: number, out: Uint8Array, outAt: number): void => {
    if (offset + step > bytes.length) throw new Error('This TGA ends before its picture does.');
    if (base === 1) {
      const index = (step === 2 ? readU16(bytes, offset) : (bytes[offset] as number)) - mapFirst;
      const from = Math.max(0, Math.min(mapLength - 1, index)) * 4;
      out.set(palette.subarray(from, from + 4), outAt);
    } else if (base === 3) {
      const grey = bytes[offset] as number;
      out[outAt] = out[outAt + 1] = out[outAt + 2] = grey;
      out[outAt + 3] = step === 2 && alphaBits > 0 ? (bytes[offset + 1] as number) : 255;
    } else colourAt(bytes, offset, depth, alphaBits > 0, out, outAt);
  };

  if (type < 8) {
    for (let i = 0; i < count; i += 1) read(at + i * step, pixels, i * 4);
  } else {
    let i = 0;
    while (i < count) {
      if (at >= bytes.length) throw new Error('This TGA ends before its picture does.');
      const head = bytes[at] as number;
      at += 1;
      const run = (head & 0x7f) + 1;
      if (i + run > count) throw new Error('A run in this TGA goes past the end of its picture.');
      if ((head & 0x80) !== 0) {
        read(at, one, 0);
        at += step;
        for (let k = 0; k < run; k += 1) pixels.set(one, (i + k) * 4);
      } else {
        for (let k = 0; k < run; k += 1) read(at + k * step, pixels, (i + k) * 4);
        at += run * step;
      }
      i += run;
    }
  }

  /* Rows from the top and pixels from the left, whichever corner the file began in. */
  const data = new Uint8ClampedArray(count * 4);
  for (let y = 0; y < height; y += 1) {
    const sourceRow = fromTop ? y : height - 1 - y;
    for (let x = 0; x < width; x += 1) {
      const sourceX = fromRight ? width - 1 - x : x;
      const from = (sourceRow * width + sourceX) * 4;
      data.set(pixels.subarray(from, from + 4), (y * width + x) * 4);
    }
  }
  return { width, height, data };
}

const readU16 = (bytes: Uint8Array, at: number): number =>
  (bytes[at] as number) | ((bytes[at + 1] as number) << 8);

/** One true-colour pixel, stored blue first, into `out` as red, green, blue and alpha. */
function colourAt(
  bytes: Uint8Array,
  at: number,
  depth: number,
  alpha: boolean,
  out: Uint8Array,
  outAt: number,
): void {
  if (depth === 15 || depth === 16) {
    const v = readU16(bytes, at);
    const five = (n: number): number => (n << 3) | (n >> 2);
    out[outAt] = five((v >> 10) & 31);
    out[outAt + 1] = five((v >> 5) & 31);
    out[outAt + 2] = five(v & 31);
    out[outAt + 3] = depth === 16 && alpha ? ((v & 0x8000) !== 0 ? 255 : 0) : 255;
    return;
  }
  out[outAt] = bytes[at + 2] as number;
  out[outAt + 1] = bytes[at + 1] as number;
  out[outAt + 2] = bytes[at] as number;
  out[outAt + 3] = depth === 32 && alpha ? (bytes[at + 3] as number) : 255;
}
