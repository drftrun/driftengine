import { deflateSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { halfToFloat, readExr } from './exr.ts';

const ONE = 0x3c00;
const HALF = 0x3800;
const TWO = 0x4000;
const QUARTER = 0x3400;
const MINUS_ONE = 0xbc00;

/** An EXR of halves in the channels given, each a row of values; written here, as its format says, to be read back. */
function exr(
  channels: Readonly<Record<string, readonly number[]>>,
  compression: 0 | 2 | 3,
  height = 1,
): Uint8Array {
  const names = Object.keys(channels).sort();
  const width = (channels[names[0] as string] as readonly number[]).length / height;
  const out: number[] = [];
  const i32 = (v: number) => out.push(v & 255, (v >> 8) & 255, (v >> 16) & 255, (v >>> 24) & 255);
  const str = (s: string) => out.push(...new TextEncoder().encode(s), 0);
  const attr = (name: string, type: string, body: number[]) => {
    str(name);
    str(type);
    i32(body.length);
    out.push(...body);
  };
  i32(20000630);
  i32(2);
  const list: number[] = [];
  for (const name of names) {
    list.push(...new TextEncoder().encode(name), 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0);
  }
  attr('channels', 'chlist', [...list, 0]);
  attr('compression', 'compression', [compression]);
  const box = [0, 0, width - 1, height - 1].flatMap((v) => [v & 255, (v >> 8) & 255, 0, 0]);
  attr('dataWindow', 'box2i', box);
  attr('displayWindow', 'box2i', box);
  out.push(0);
  const lines = compression === 3 ? 16 : 1;
  const blocks: Uint8Array[] = [];
  for (let first = 0; first < height; first += lines) {
    const raw: number[] = [];
    for (let y = first; y < Math.min(height, first + lines); y += 1)
      for (const name of names)
        for (let x = 0; x < width; x += 1) {
          const v = (channels[name] as readonly number[])[y * width + x] as number;
          raw.push(v & 255, v >> 8);
        }
    let stored = Uint8Array.from(raw);
    if (compression !== 0) {
      const half = (raw.length + 1) >> 1;
      const split = new Uint8Array(raw.length);
      for (let i = 0; i < raw.length; i += 1)
        split[(i & 1) === 0 ? i >> 1 : half + (i >> 1)] = raw[i] as number;
      const steps = split.map((v, i) => (i === 0 ? v : (v - (split[i - 1] as number) + 384) & 255));
      stored = new Uint8Array(deflateSync(steps));
      /* The format stores a block that would not shrink as it is; these tests are about the ones that do. */
      if (stored.length >= raw.length) throw new Error('This block does not shrink.');
    }
    const head = new Uint8Array(8);
    new DataView(head.buffer).setInt32(0, first, true);
    new DataView(head.buffer).setInt32(4, stored.length, true);
    blocks.push(new Uint8Array([...head, ...stored]));
  }
  let offset = out.length + blocks.length * 8;
  for (const block of blocks) {
    i32(offset);
    i32(0);
    offset += block.length;
  }
  for (const block of blocks) out.push(...block);
  return Uint8Array.from(out);
}

const texels = (data: Float32Array): number[][] => {
  const all: number[][] = [];
  for (let i = 0; i < data.length; i += 4) all.push([...data.subarray(i, i + 4)]);
  return all;
};

describe('an EXR image', () => {
  it('reads a half as its value: one, a half, the smallest, and none', () => {
    expect([ONE, HALF, MINUS_ONE, 0x0001, 0].map(halfToFloat)).toEqual([1, 0.5, -1, 2 ** -24, 0]);
  });

  it('IS READ AS IT IS STORED, the channels by their names, alpha one where there is none', async () => {
    const image = await readExr(exr({ R: [ONE, 0], G: [HALF, QUARTER], B: [TWO, MINUS_ONE] }, 0));
    expect([image.width, image.height]).toEqual([2, 1]);
    expect(texels(image.data)).toEqual([
      [1, 0.5, 2, 1],
      [0, 0.25, -1, 1],
    ]);
  });

  it('IS READ THE SAME DEFLATED, a line or sixteen at a time, and grey becomes three', async () => {
    /* Sixteen across and two down: red one everywhere, green a half then a quarter, blue two. */
    const across = 16;
    const values = {
      R: Array<number>(across * 2).fill(ONE),
      G: Array.from({ length: across * 2 }, (_, i) => (i % 2 === 0 ? HALF : QUARTER)),
      B: Array<number>(across * 2).fill(TWO),
    };
    const expected = Array.from({ length: across * 2 }, (_, i) => [
      1,
      i % 2 === 0 ? 0.5 : 0.25,
      2,
      1,
    ]);
    expect(texels((await readExr(exr(values, 2, 2))).data)).toEqual(expected);
    expect(texels((await readExr(exr(values, 3, 2))).data)).toEqual(expected);
    const grey = Array.from({ length: across }, (_, i) => (i < 8 ? HALF : TWO));
    expect(texels((await readExr(exr({ Y: grey }, 3))).data)).toEqual(
      grey.map((one) => (one === HALF ? [0.5, 0.5, 0.5, 1] : [2, 2, 2, 1])),
    );
  });

  it('says which compression it cannot read', async () => {
    const named = exr({ R: [ONE] }, 0);
    const at = new TextDecoder().decode(named).indexOf('compression\0compression\0') + 24 + 4;
    named[at] = 4;
    await expect(readExr(named)).rejects.toThrow(/PIZ; save it with ZIP/);
  });
});
