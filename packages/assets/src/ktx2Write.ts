/**
 * Blocks written as a KTX2 file, the other way of `readKtx2`: what a picture packed beforehand is kept in. The format's own, whole, with its description of what a block holds, so any other tool that reads KTX2 reads these.
 *
 * `squeeze` packs each level once more, as Zstandard: Node has it (`zlib.zstdCompressSync`) and no browser does, so it is handed in. It takes a fifth to a half off the download of a wall and nothing off its size on the card.
 */
import type { BlockFormat, CompressedTextureSource } from '@driftengine/core';

/** Vulkan's number for a format, plain and as colour; the format's model; and what its blocks hold: which channel, from which bit, how many. */
const FORMATS: Partial<
  Record<
    BlockFormat,
    readonly [
      plain: number,
      srgb: number,
      model: number,
      samples: readonly (readonly [channel: number, from: number, bits: number])[],
    ]
  >
> = {
  bc7: [145, 146, 134, [[0, 0, 128]]],
  'etc2-rgb8': [147, 148, 161, [[2, 0, 64]]],
  'etc2-rgba8': [
    151,
    152,
    161,
    [
      [15, 0, 64],
      [2, 64, 64],
    ],
  ],
};
const IDENTIFIER = [0xab, 0x4b, 0x54, 0x58, 0x20, 0x32, 0x30, 0xbb, 0x0d, 0x0a, 0x1a, 0x0a];

/** A picture packed for a card, with its smaller levels, as an ordinary KTX2 file. */
export function writeKtx2(
  { format, width, height, levels }: CompressedTextureSource,
  {
    srgb = false,
    squeeze,
  }: { readonly srgb?: boolean; readonly squeeze?: (level: Uint8Array) => Uint8Array } = {},
): Uint8Array {
  const known = FORMATS[format];
  if (known === undefined)
    throw new Error(
      `writeKtx2: ${format} is not written here; ${Object.keys(FORMATS).join(', ')} are`,
    );
  const [plain, asColour, model, samples] = known;
  const blockBytes = samples.reduce((sum, [, , bits]) => sum + bits / 8, 0);
  const held = levels.map((level) => squeeze?.(level) ?? level);
  const description = 4 + 24 + samples.length * 16;
  let end = 80 + levels.length * 24 + description;
  /* The smallest first, so what comes down first is a whole picture already. */
  const at = new Array<number>(levels.length);
  for (let i = levels.length - 1; i >= 0; i -= 1) {
    if (squeeze === undefined) end = Math.ceil(end / blockBytes) * blockBytes;
    at[i] = end;
    end += (held[i] as Uint8Array).length;
  }
  const out = new Uint8Array(end);
  const view = new DataView(out.buffer);
  const u32 = (to: number, value: number): void => view.setUint32(to, value, true);
  out.set(IDENTIFIER);
  [
    srgb ? asColour : plain,
    1,
    width,
    height,
    0,
    0,
    1,
    levels.length,
    squeeze === undefined ? 0 : 2,
    80 + levels.length * 24,
    description,
  ].forEach((value, i) => u32(12 + i * 4, value));
  levels.forEach((level, i) => {
    u32(80 + i * 24, at[i] as number);
    u32(88 + i * 24, (held[i] as Uint8Array).length);
    u32(96 + i * 24, level.length);
    out.set(held[i] as Uint8Array, at[i]);
  });
  const of = 80 + levels.length * 24;
  u32(of, description);
  /* The basic description, second version: its model, the primaries every screen has, and whether its numbers are a screen's or light's. */
  u32(of + 8, 2 | ((description - 4) << 16));
  out.set([model, 1, srgb ? 2 : 1, 0, 3, 3, 0, 0, squeeze === undefined ? blockBytes : 0], of + 12);
  samples.forEach(([channel, from, bits], i) => {
    const to = of + 28 + i * 16;
    /* A see-through channel is never a screen's numbers. */
    const isLinear = channel === 15 && srgb ? 0x10 : 0;
    u32(to, from | ((bits - 1) << 16) | ((channel | isLinear) << 24));
    u32(to + 12, 0xffffffff);
  });
  return out;
}
