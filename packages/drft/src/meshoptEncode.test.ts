/**
 * Streams written here against the ones meshoptimizer's own encoder wrote of the same numbers
 * (`scripts/fixtures/gltf/meshopt-streams.json`), and read back by the reader those hold to the format.
 */
import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';

import { decodeMeshopt, type MeshoptView } from './meshopt.ts';
import { encodeMeshopt } from './meshoptEncode.ts';

type Stream = MeshoptView & { readonly what: string; readonly data: string };
const STREAMS = JSON.parse(
  readFileSync(
    new URL('../../../scripts/fixtures/gltf/meshopt-streams.json', import.meta.url),
    'utf8',
  ),
) as Stream[];
const bytesOf = (data: string): Uint8Array => Uint8Array.from(atob(data), (c) => c.charCodeAt(0));

test("VERTICES AND PLAIN INDICES ARE BYTE FOR BYTE WHAT THE FORMAT'S OWN ENCODER WRITES", () => {
  const same = STREAMS.filter(
    ({ mode, data }) => mode !== 'TRIANGLES' && [0xa0, 0xd1].includes(bytesOf(data)[0] as number),
  );
  expect(same.map(({ what }) => what)).toEqual(['shorts', 'floats', 'grid']);
  for (const stream of same) {
    const theirs = bytesOf(stream.data);
    expect([...encodeMeshopt(decodeMeshopt(theirs, stream), stream)], stream.what).toEqual([
      ...theirs,
    ]);
  }
});

test("TRIANGLES COME BACK THE SAME WAY ROUND, in no more bytes than the format's own encoder spends", () => {
  const [stream] = STREAMS.filter(({ mode }) => mode === 'TRIANGLES') as [Stream];
  const source = decodeMeshopt(bytesOf(stream.data), stream);
  const packed = encodeMeshopt(source, stream);
  expect(turned(new Uint16Array(decodeMeshopt(packed, stream).buffer))).toEqual(
    turned(new Uint16Array(source.buffer)),
  );
  expect(packed.length).toBeLessThanOrEqual(bytesOf(stream.data).length);
});

/** Triangles that share nothing, share an edge with one long gone, and jump about: every way a code is written. */
test('A SCATTER OF TRIANGLES COMES BACK, whatever each one has to do with the last', () => {
  let seed = 7;
  const any = (most: number): number => {
    seed = (Math.imul(seed, 1103515245) + 12345) >>> 0;
    return (seed >>> 8) % most;
  };
  for (const byteStride of [2, 4]) {
    const all = byteStride === 2 ? 60000 : 5_000_000;
    const indices: number[] = [];
    for (let t = 0; t < 4000; t++) {
      const near = any(4) === 0 ? any(all) : Math.trunc(t / 2);
      indices.push(near, near + 1 + any(3), near + 4 + any(40));
    }
    const list = byteStride === 2 ? Uint16Array.from(indices) : Uint32Array.from(indices);
    for (const mode of ['TRIANGLES', 'INDICES'] as const) {
      const stream = { mode, count: indices.length, byteStride };
      const packed = encodeMeshopt(new Uint8Array(list.buffer), stream);
      const out = decodeMeshopt(packed, stream).buffer;
      const back = byteStride === 2 ? new Uint16Array(out) : new Uint32Array(out);
      if (mode === 'INDICES') expect([...back]).toEqual(indices);
      else expect(turned(back)).toEqual(turned(indices));
    }
  }
});

test("VERTICES OF ANY STRIDE AND NUMBER COME BACK TO THE BIT, a block's end and a lone one among them", () => {
  for (const byteStride of [4, 20, 256]) {
    for (const count of [0, 1, 15, 17, 256, 257]) {
      const source = Uint8Array.from(
        { length: byteStride * count },
        (_, i) => (i % byteStride) * 3 + Math.trunc(i / byteStride) * ((i % byteStride) % 5) * 7,
      );
      const stream = { mode: 'ATTRIBUTES' as const, count, byteStride };
      const back = decodeMeshopt(encodeMeshopt(source, stream), stream);
      expect(back, `${count} of ${byteStride}`).toEqual(source);
    }
  }
});

/** Each triangle from its lowest corner, since which one comes first is the stream's to choose. */
function turned(all: ArrayLike<number>): string[] {
  return Array.from({ length: all.length / 3 }, (_, t) => {
    const [a, b, c] = [all[t * 3], all[t * 3 + 1], all[t * 3 + 2]] as [number, number, number];
    return (a <= b && a <= c ? [a, b, c] : b <= c ? [b, c, a] : [c, a, b]).join(' ');
  });
}
