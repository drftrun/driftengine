/** The bounds a report states, tried over every direction and rotation rather than the ones a model has. */
import { expect, test } from 'vitest';

import { decodeMeshopt, encodeMeshopt } from '@driftengine/drft';
import { directionError, foldDirection, foldRotation, rotationError } from './lattice.ts';

/** Through the stream and the reader's own filter, which is what a packed file's numbers go through. */
function back(words: Int16Array, filter: 'OCTAHEDRAL' | 'QUATERNION'): Int16Array {
  const stream = { mode: 'ATTRIBUTES' as const, count: words.length / 4, byteStride: 8 };
  const packed = encodeMeshopt(new Uint8Array(words.buffer), stream);
  return new Int16Array(decodeMeshopt(packed, { ...stream, filter }).buffer);
}

test.each([8, 10, 12, 16])(
  'A DIRECTION OF %i BITS TURNS NO FURTHER THAN ITS BITS ALLOW, and nearly that far somewhere',
  (bits) => {
    const many = 60000;
    const words = new Int16Array(many * 4);
    const from = new Float64Array(many * 3);
    const folded = new Int32Array(2);
    for (let i = 0; i < many; i++) {
      /* A spiral over the sphere, so every fold and corner of the square is crossed. */
      const z = 1 - (2 * i + 1) / many;
      const round = Math.sqrt(1 - z * z);
      const turn = i * Math.PI * (3 - Math.sqrt(5));
      from.set([Math.cos(turn) * round, Math.sin(turn) * round, z], i * 3);
      foldDirection(from[i * 3] as number, from[i * 3 + 1] as number, z, bits, folded, 0);
      words.set([folded[0] as number, folded[1] as number, 2 ** (bits - 1) - 1, 0], i * 4);
    }
    const out = back(words, 'OCTAHEDRAL');
    let most = 0;
    for (let i = 0; i < many; i++) {
      const to = [0, 1, 2].map((k) => (out[i * 4 + k] as number) / 32767);
      const long = Math.hypot(...to);
      const chord = Math.hypot(...to.map((v, k) => v / long - (from[i * 3 + k] as number)));
      most = Math.max(most, 2 * Math.asin(chord / 2));
    }
    expect(most).toBeLessThanOrEqual(directionError(bits));
    expect(most).toBeGreaterThan(directionError(bits) * 0.6);
  },
);

test('A ROTATION COMES BACK AS ITSELF OR ITS NEGATION, within what its bits allow, whichever part is largest', () => {
  const many = 40000;
  const words = new Int16Array(many * 4);
  const from = new Float64Array(many * 4);
  for (let i = 0; i < many; i++) {
    const [a, b, c] = [i * 0.7548776662, i * 0.569840291, (i + 0.5) / many];
    const [u, v] = [Math.sqrt(1 - c), Math.sqrt(c)];
    const q = [
      u * Math.sin(a * 2 * Math.PI),
      u * Math.cos(a * 2 * Math.PI),
      v * Math.sin(b * 2 * Math.PI),
      v * Math.cos(b * 2 * Math.PI),
    ] as const;
    from.set(q, i * 4);
    foldRotation(...q, 12, words, i * 4);
  }
  const out = back(words, 'QUATERNION');
  let most = 0;
  for (let i = 0; i < many; i++) {
    const to = [0, 1, 2, 3].map((k) => (out[i * 4 + k] as number) / 32767);
    const dot = to.reduce((sum, v, k) => sum + v * (from[i * 4 + k] as number), 0);
    to.forEach((v, k) => {
      most = Math.max(most, Math.abs((dot < 0 ? -v : v) - (from[i * 4 + k] as number)));
    });
  }
  expect(most).toBeLessThanOrEqual(rotationError(12));
  expect(most).toBeGreaterThan(rotationError(12) * 0.6);
});
