import { zstdCompressSync } from 'node:zlib';
import { expect, test } from 'vitest';
import { readKtx2 } from './ktx2.ts';
import { writeKtx2 } from './ktx2Write.ts';
import { packPicture } from './pictureAnswer.ts';

const rgba = Uint8Array.from({ length: 32 * 16 * 4 }, (_, i) =>
  i % 4 === 3 ? 255 : (i * 7) % 256,
);

test('WHAT IS WRITTEN IS READ BACK AS IT WAS, every level, for a desktop and for a phone, squeezed or not', () => {
  for (const packAs of ['bc7', 'etc2'] as const)
    for (const squeeze of [
      undefined,
      (level: Uint8Array) => new Uint8Array(zstdCompressSync(level)),
    ]) {
      const { format, levels } = packPicture(rgba.slice(), 32, 16, packAs, true);
      const file = writeKtx2(
        { format, width: 32, height: 16, levels },
        { srgb: true, ...(squeeze === undefined ? {} : { squeeze }) },
      );
      const { source, srgb } = readKtx2(file);
      expect([source.format, source.width, source.height, srgb, source.levels.length]).toEqual([
        format,
        32,
        16,
        true,
        6,
      ]);
      source.levels.forEach((level, i) => expect(level).toEqual(levels[i]));
    }
});

test('its description is the format’s own, so other tools read it: the model, the size of a block and what is in one', () => {
  const { format, levels } = packPicture(rgba.slice(), 32, 16, 'bc7', false);
  const file = writeKtx2({ format, width: 32, height: 16, levels });
  const view = new DataView(file.buffer);
  const at = view.getUint32(48, true);
  /* One block of 24 bytes and one sample of 16, after its own length. */
  expect([view.getUint32(52, true), view.getUint32(at, true)]).toEqual([44, 44]);
  expect([...file.subarray(at + 12, at + 21)]).toEqual([134, 1, 1, 0, 3, 3, 0, 0, 16]);
  expect(view.getUint32(at + 28, true)).toBe(127 << 16);
  /* Each level begins at whole blocks, the smallest first. */
  expect(view.getUint32(80, true) % 16).toBe(0);
  expect(view.getUint32(80, true)).toBeGreaterThan(view.getUint32(80 + 24 * 5, true));
});

test('a format nobody packs here is refused by name', () => {
  expect(() =>
    writeKtx2({ format: 'astc-4x4', width: 4, height: 4, levels: [new Uint8Array(16)] }),
  ).toThrow('astc-4x4');
});
