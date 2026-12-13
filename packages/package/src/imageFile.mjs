/**
 * What an image file says about itself before anybody decodes it.
 *
 * Re-encoding keeps the pixels and drops everything written beside them, and three of those things are
 * the picture: which way up a phone held the camera, which colours the numbers mean, and that there is
 * more than one frame. So each is read here first, and `imageWorker.mjs` either carries it out or leaves
 * the file as it was.
 *
 * JavaScript and not TypeScript because the worker that reads it is started by Node on its own.
 */

/** The format by its first bytes, or null for anything this does not re-encode. The name is not asked. */
export function formatOf(bytes) {
  if (bytes.length < 16) return null;
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'jpeg';
  if (bytes[0] === 0x89 && bytes.toString('latin1', 1, 4) === 'PNG') return 'png';
  if (bytes.toString('latin1', 0, 4) === 'RIFF' && bytes.toString('latin1', 8, 12) === 'WEBP') {
    return 'webp';
  }
  return null;
}

/** The chunks of a WebP or a PNG file, as `[name, its bytes]`. */
function* chunksOf(bytes, format) {
  const png = format === 'png';
  let at = png ? 8 : 12;
  while (at + 8 <= bytes.length) {
    const length = png ? bytes.readUInt32BE(at) : bytes.readUInt32LE(at + 4);
    const name = bytes.toString('latin1', png ? at + 4 : at, png ? at + 8 : at + 4);
    yield [name, bytes.subarray(at + 8, at + 8 + length)];
    at += png ? 12 + length : 8 + length + (length & 1);
  }
}

/** A JPEG's application segments, as `[marker, its bytes]`, up to the picture itself. */
function* segmentsOf(bytes) {
  let at = 2;
  while (at + 4 <= bytes.length && bytes[at] === 0xff) {
    const marker = bytes[at + 1];
    if (marker === 0xda || marker === 0xd9) return;
    const length = bytes.readUInt16BE(at + 2);
    yield [marker, bytes.subarray(at + 4, at + 2 + length)];
    at += 2 + length;
  }
}

/** The orientation tag of an EXIF block, 1 to 8; 1, the right way up, where it names none. */
export function exifOrientation(exif) {
  const tiff = exif.toString('latin1', 0, 4) === 'Exif' ? exif.subarray(6) : exif;
  if (tiff.length < 8) return 1;
  const little = tiff.toString('latin1', 0, 2) === 'II';
  const u16 = (at) => (little ? tiff.readUInt16LE(at) : tiff.readUInt16BE(at));
  const u32 = (at) => (little ? tiff.readUInt32LE(at) : tiff.readUInt32BE(at));
  const directory = u32(4);
  if (directory + 2 > tiff.length) return 1;
  for (let i = 0; i < u16(directory); i += 1) {
    const entry = directory + 2 + i * 12;
    if (entry + 12 > tiff.length) return 1;
    if (u16(entry) !== 0x0112) continue;
    const value = u16(entry + 8);
    return value >= 1 && value <= 8 ? value : 1;
  }
  return 1;
}

/** Whether a colour profile says what no profile says: that the numbers are sRGB. */
const meansSrgb = (profile) =>
  profile.includes('sRGB') || profile.includes(Buffer.from('sRGB', 'utf16le').swap16());

/**
 * What has to survive a re-encoding of `bytes`: its orientation, and why it should be left alone, if it
 * should: `animated`, `profile` for colours that are not sRGB, or `turned` for a WebP or a PNG that
 * carries an orientation, which browsers do not agree on and turning would decide.
 */
export function readImage(bytes) {
  const format = formatOf(bytes);
  let orientation = 1;
  let leave = null;
  const profile = (block) => {
    if (!meansSrgb(block)) leave ??= 'profile';
  };
  if (format === 'jpeg') {
    for (const [marker, block] of segmentsOf(bytes)) {
      if (marker === 0xe1 && block.toString('latin1', 0, 4) === 'Exif') {
        orientation = exifOrientation(block);
      }
      /* A profile over 64 KB is in several segments, and the first one names it. */
      const icc = marker === 0xe2 && block.toString('latin1', 0, 11) === 'ICC_PROFILE';
      if (icc && block[12] === 1) profile(block);
    }
  } else if (format !== null) {
    for (const [name, block] of chunksOf(bytes, format)) {
      if (name === 'ANIM' || name === 'acTL') leave = 'animated';
      /* A PNG's profile is deflated and its name is not, and the name is what says. */
      if (name === 'ICCP' || name === 'iCCP') profile(block);
      if ((name === 'EXIF' || name === 'eXIf') && exifOrientation(block) !== 1) leave ??= 'turned';
    }
  }
  return { format, orientation, leave };
}

/** A picture turned the way its orientation tag says it should be seen. */
export function turned(image, orientation) {
  if (orientation === 1) return image;
  const { width, height } = image;
  const from = new Uint32Array(image.data.buffer, image.data.byteOffset, width * height);
  const across = orientation >= 5;
  const out = new Uint32Array(width * height);
  const wide = across ? height : width;
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const mirroredX = width - 1 - x;
      const mirroredY = height - 1 - y;
      const [toX, toY] = {
        2: [mirroredX, y],
        3: [mirroredX, mirroredY],
        4: [x, mirroredY],
        5: [y, x],
        6: [mirroredY, x],
        7: [mirroredY, mirroredX],
        8: [y, mirroredX],
      }[orientation];
      out[toY * wide + toX] = from[y * width + x];
    }
  }
  return {
    data: new Uint8ClampedArray(out.buffer),
    width: wide,
    height: across ? width : height,
  };
}
