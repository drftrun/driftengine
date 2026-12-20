/**
 * The meshopt decoder against streams its own encoder wrote (`scripts/fixtures/gltf/meshopt-streams.json`),
 * each of data made by a formula, so what is expected is worked out here and not by another decoder.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

import { decodeMeshopt, type MeshoptView } from './meshopt.ts';

type Stream = MeshoptView & { readonly what: string; readonly data: string };
const STREAMS = JSON.parse(
  readFileSync(
    new URL('../../../scripts/fixtures/gltf/meshopt-streams.json', import.meta.url),
    'utf8',
  ),
) as Stream[];
const bytesOf = (data: string): Uint8Array => Uint8Array.from(atob(data), (c) => c.charCodeAt(0));

/** The grid the index streams are of: nine squares a side, two triangles each. */
const GRID = Array.from({ length: 81 }, (_, i) => {
  const a = Math.trunc(i / 9) * 10 + (i % 9);
  return [a, a + 1, a + 10, a + 1, a + 11, a + 10];
}).flat();
/** A triangle from its lowest corner, since which one comes first is the encoder's to choose. */
const turned = ([a = 0, b = 0, c = 0]: readonly number[]): string =>
  (a < b && a < c ? [a, b, c] : b < c ? [b, c, a] : [c, a, b]).join(' ');

/** What each formula gives for element `i`, and how far off a filter's rounding may be. */
const EXPECTED: Record<string, (i: number) => number[]> = {
  shorts: (i) => [i * 3, -i * 7, Math.round(1000 * Math.sin(i / 20)), (i * i) % 1000],
  floats: (i) => [i / 8, Math.fround(1 / (i + 1))],
  numbers: (i) => [i / 8, 1 / (i + 1)],
  directions: (i) => {
    const [a, b] = [i * 0.7, i * 0.31 - 1.5];
    return [
      Math.cos(a) * Math.cos(b),
      Math.sin(b),
      Math.sin(a) * Math.cos(b),
      i % 2 === 1 ? 1 : -1,
    ];
  },
  rotations: (i) => {
    const [a, h] = [i * 0.7, i * 0.11];
    const s = Math.sin(h);
    return [s * Math.cos(a), s * Math.sin(a) * 0.6, s * Math.sin(a) * 0.8, Math.cos(h)];
  },
  colours: (i) => [i / 40, 1 - i / 40, (i % 5) / 5, (i % 3) / 2],
};

function numbersOf(out: Uint8Array, { what, byteStride }: Stream): number[] {
  const all = { buffer: out.buffer as ArrayBuffer };
  if (what === 'floats' || what === 'numbers') return [...new Float32Array(all.buffer)];
  if (what === 'shorts') return [...new Int16Array(all.buffer)];
  if (what === 'colours') {
    return byteStride === 4
      ? [...out].map((v) => v / 255)
      : [...new Uint16Array(all.buffer)].map((v) => v / 65535);
  }
  return byteStride === 4
    ? [...new Int8Array(all.buffer)].map((v) => v / 127)
    : [...new Int16Array(all.buffer)].map((v) => v / 32767);
}

describe('a stream', () => {
  it.each(
    STREAMS.filter(({ mode }) => mode === 'ATTRIBUTES').map(
      (s) => [s.what, s.filter, s.byteStride, s] as const,
    ),
  )('OF %s (%s, %i bytes) IS THE NUMBERS IT WAS MADE OF', (what, filter, byteStride, stream) => {
    const got = numbersOf(decodeMeshopt(bytesOf(stream.data), stream), stream);
    /* Exact but where a filter rounded on the way in, and then by the bits it kept. */
    const within =
      filter === undefined ? 0 : filter === 'EXPONENTIAL' ? 2e-3 : byteStride === 4 ? 0.02 : 1e-3;
    for (let i = 0; i < stream.count; i++) {
      const wanted = (EXPECTED[what] as (i: number) => number[])(i);
      const part = got.slice(i * wanted.length, (i + 1) * wanted.length);
      /* A rotation and its negation are one rotation. */
      const same = what === 'rotations' && part[3]! * wanted[3]! < 0 ? part.map((v) => -v) : part;
      wanted.forEach((v, k) => {
        expect(Math.abs((same[k] as number) - v), `${what} ${i}.${k}`).toBeLessThanOrEqual(within);
      });
    }
  });

  it('OF TRIANGLES IS THE SAME TRIANGLES, facing the same way, in either index size', () => {
    const [stream] = STREAMS.filter(({ mode }) => mode === 'TRIANGLES') as [Stream];
    const indices = new Uint16Array(decodeMeshopt(bytesOf(stream.data), stream).buffer);
    const threes = (all: ArrayLike<number>): string[] =>
      Array.from({ length: all.length / 3 }, (_, t) =>
        turned([all[t * 3]!, all[t * 3 + 1]!, all[t * 3 + 2]!]),
      );
    expect(threes(indices)).toEqual(threes(GRID));
    const wide = new Uint32Array(
      decodeMeshopt(bytesOf(stream.data), { ...stream, byteStride: 4 }).buffer,
    );
    expect([...wide]).toEqual([...indices]);
  });

  it('of indices in any order is those indices', () => {
    const [stream] = STREAMS.filter(({ mode }) => mode === 'INDICES') as [Stream];
    expect([...new Uint32Array(decodeMeshopt(bytesOf(stream.data), stream).buffer)]).toEqual(GRID);
  });

  it('CUT SHORT, OR OF ANOTHER KIND, IS REFUSED RATHER THAN READ PAST ITS END', () => {
    for (const stream of STREAMS) {
      const whole = bytesOf(stream.data);
      /* Asked for far more than it holds, which is what a cut one is to a file that says how many. */
      const cut = { ...stream, count: stream.count * 300 };
      expect(() => decodeMeshopt(whole, cut), stream.what).toThrow(/meshopt: /);
      const other = stream.mode === 'ATTRIBUTES' ? 'INDICES' : 'ATTRIBUTES';
      expect(() => decodeMeshopt(whole, { ...stream, byteStride: 4, mode: other })).toThrow(
        /meshopt: /,
      );
    }
  });
});
