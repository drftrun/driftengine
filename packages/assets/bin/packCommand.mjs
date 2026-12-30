/**
 * The command around `packModel`: files in, files out, what was done in words, and the one thing packing
 * needs of Node, a picture decoded and made smaller.
 *
 * Plain JavaScript beside the package rather than in its `src`, which is typed for a page and knows no file
 * system. `npm run pack:model` in the engine's own repository runs this over the source.
 */
import { existsSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { decodePng, encodePng, rgbaOf } from '@driftengine/core/scripts/png.mjs';

const USAGE = `usage: driftengine-pack <model.glb|model.gltf> [more models] [-o file.glb | -o folder]
  --position-error <n>  the furthest a point may move, in the model's units (a 131,072nd of its size)
  --uv-error <n>        the furthest a texture coordinate may move (0.000015)
  --normal-bits <n>     bits in each half of a normal, 8 to 16 (12)
  --tangent-bits <n>    the same for a tangent (12)
  --max-texture <px>    make every picture over this smaller, by halves
  --keep-unread         keep what the engine's reader never looks at
  --drop-unplaced       leave out sets of coordinates no picture lies by, a lightmap's among them
  --keep-order          leave triangles in the order they are in
  --exact               no rounding, no joining, no new order: only packed`;

/** Flags that take a value, and what they are called in `PackOptions`. */
const VALUES = {
  '--position-error': 'positionError',
  '--uv-error': 'uvError',
  '--normal-bits': 'normalBits',
  '--tangent-bits': 'tangentBits',
  '--max-texture': 'maxTexture',
};
const SWITCHES = {
  '--drop-unplaced': 'dropUnplaced',
  '--keep-unread': 'keepUnread',
  '--keep-order': 'keepOrder',
  '--exact': 'exact',
};

/** Runs the command and answers what the process should exit with. */
export async function main(args, assets, say = console) {
  const options = {};
  const inputs = [];
  let out = null;
  for (let i = 0; i < args.length; i += 1) {
    const arg = args[i];
    if (arg === '-o') out = args[(i += 1)] ?? null;
    else if (arg in VALUES) {
      const value = Number(args[(i += 1)]);
      if (!(value > 0)) {
        say.error(`${arg} wants a number above nought, got "${args[i] ?? ''}"`);
        return 1;
      }
      options[VALUES[arg]] = value;
    } else if (arg in SWITCHES) options[SWITCHES[arg]] = true;
    else if (arg.startsWith('-')) {
      say.error(`${arg} is not a flag this has\n\n${USAGE}`);
      return 1;
    } else inputs.push(arg);
  }
  const folder =
    out !== null && (out.endsWith('/') || (existsSync(out) && statSync(out).isDirectory()));
  if (inputs.length === 0 || (inputs.length > 1 && !folder)) {
    say.error(inputs.length === 0 ? USAGE : 'several models want a folder after -o');
    return 1;
  }
  const { maxTexture, ...rest } = options;
  for (const input of inputs) {
    const stem = path.basename(input, path.extname(input));
    const to = folder ? path.join(out, `${stem}.glb`) : (out ?? `${stem}.packed.glb`);
    try {
      const notes = [];
      const { glb, report } = await assets.packModel(
        {
          name: path.basename(input),
          bytes: new Uint8Array(readFileSync(input)),
          beside: async (name) => {
            const full = path.join(path.dirname(input), name);
            return existsSync(full) ? new Uint8Array(readFileSync(full)) : null;
          },
        },
        {
          ...rest,
          ...(maxTexture === undefined
            ? {}
            : { picture: (picture) => smaller(picture, maxTexture, assets, notes) }),
        },
      );
      writeFileSync(to, glb);
      tell(report, notes, input, to, say);
    } catch (error) {
      say.error(`${input}: ${error instanceof Error ? error.message : String(error)}`);
      return 1;
    }
  }
  return 0;
}

function tell({ bytes, parts, within, left, kept }, notes, from, to, say) {
  const sum = (of) => parts.reduce((all, part) => all + of(part), 0);
  const size = (count) =>
    count < 1024 * 1024
      ? `${(count / 1024).toFixed(1)} KB`
      : `${(count / 1024 / 1024).toFixed(2)} MB`;
  const [before, after] = [sum((p) => p.vertices.before), sum((p) => p.vertices.after)];
  const drawn = sum((p) => p.triangles.after);
  const shaded = (when) =>
    sum((p) => p.shaded[when] * p.triangles[when]) / sum((p) => p.triangles[when]);
  say.log(
    `${from} → ${to}: ${size(bytes.before)} to ${size(bytes.after)}, ` +
      `${((bytes.after / bytes.before) * 100).toFixed(0)}%`,
  );
  say.log(
    `  ${parts.length} mesh${parts.length === 1 ? '' : 'es'}, ${drawn} triangles; ${before} vertices` +
      (after === before ? '' : ` to ${after}`) +
      `; ${shaded('before').toFixed(2)} of them shaded a triangle, now ${shaded('after').toFixed(2)}`,
  );
  if (within.position > 0) {
    const degrees = (angle) => ((angle * 180) / Math.PI).toFixed(3);
    say.log(
      `  nothing moved further than ${within.position.toPrecision(2)} in place, ` +
        `${within.uv.toPrecision(2)} on its picture, ${degrees(within.normal)}° in a normal`,
    );
  }
  for (const line of [...left, ...notes]) say.log(`  left: ${line}`);
  for (const line of kept) say.log(`  kept: ${line}. --drop-unplaced leaves it out`);
  if (bytes.after >= bytes.before) {
    say.log(
      '  no smaller: a file this short is mostly its own description, so keep the one you had',
    );
  }
}

/**
 * A picture halved until its longer side fits, in the format it came in. A PNG is read and written by the
 * engine's own code. A JPEG or a WebP wants a codec, and the project's own copy of `@jsquash/jpeg` or
 * `@jsquash/webp` is used where it has one: this package brings none, since most files need none.
 */
async function smaller(picture, most, { cappedSize, downscaleRgba }, notes) {
  const kind = picture.mimeType.replace('image/', '');
  try {
    const codec = kind === 'png' ? PNG : await codecFor(kind);
    if (codec === null) {
      notes.push(
        `${picture.name}, ${kind}, at its size: npm i -D @jsquash/${kind} to have it made smaller`,
      );
      return null;
    }
    const image = await codec.decode(picture.bytes);
    const { width, height } = cappedSize(image.width, image.height, most);
    if (width === image.width && height === image.height) return null;
    const pixels = downscaleRgba(image.rgba, image.width, image.height, width, height);
    return { ...picture, bytes: new Uint8Array(await codec.encode(pixels, width, height)) };
  } catch (error) {
    notes.push(
      `${picture.name} as it was: ${error instanceof Error ? error.message : String(error)}`,
    );
    return null;
  }
}

const PNG = {
  decode: (bytes) => {
    const image = decodePng(Buffer.from(bytes));
    return { width: image.width, height: image.height, rgba: rgbaOf(image) };
  },
  encode: (pixels, width, height) => encodePng(width, height, pixels),
};

const CODECS = {
  jpeg: ['codec/dec/mozjpeg_dec.wasm', 'codec/enc/mozjpeg_enc.wasm'],
  webp: ['codec/dec/webp_dec.wasm', 'codec/enc/webp_enc_simd.wasm'],
};
/** One lossy pass over another costs detail, and 90 keeps that under what halving the picture took. */
const QUALITY = 90;

async function codecFor(kind) {
  if (!(kind in CODECS)) return null;
  const require = createRequire(path.join(process.cwd(), 'package.json'));
  let found;
  try {
    found = ['decode.js', 'encode.js', ...CODECS[kind]].map((file) =>
      require.resolve(`@jsquash/${kind}/${file}`),
    );
  } catch {
    return null;
  }
  const [decode, encode] = await Promise.all(
    found.slice(0, 2).map((file) => import(pathToFileURL(file).href)),
  );
  const [unpacks, packs] = await Promise.all(
    found.slice(2).map((file) => WebAssembly.compile(readFileSync(file))),
  );
  await decode.init(unpacks);
  await encode.init(packs);
  /* What the decoders make one of, which Node has none of. */
  globalThis.ImageData ??= class ImageData {
    constructor(data, width, height) {
      Object.assign(this, { data, width, height });
    }
  };
  return {
    decode: async (bytes) => {
      const { data, width, height } = await decode.default(bytes.slice().buffer);
      return { width, height, rgba: new Uint8Array(data.buffer, data.byteOffset, data.length) };
    },
    encode: (pixels, width, height) =>
      encode.default(
        {
          data: new Uint8ClampedArray(pixels.buffer, pixels.byteOffset, pixels.length),
          width,
          height,
        },
        { quality: QUALITY },
      ),
  };
}
