import { expect, it } from 'vitest';
import { joined, rimsOf } from './lining.ts';

const ring = (n: number, radius: number, z: number, from = 0, way = 1) =>
  Array.from({ length: n }, (_, i) => {
    const a = from + (way * i * Math.PI * 2) / n;
    return [Math.cos(a) * radius, Math.sin(a) * radius, z] as const;
  });

it('TWO RIMS OF DIFFERENT COUNTS ARE JOINED WITHOUT A GAP, whichever way round the second goes and wherever it begins', () => {
  const [a, b] = [ring(74, 1, 0), ring(17, 1.1, -0.2, 2.2, -1)];
  const { second, triangles } = joined(
    [...a.keys()],
    [...b.keys()],
    (i) => a[i]!,
    (i) => b[i]!,
  );
  /* A triangle for each edge of either rim, and each edge of both on one of them alone. */
  expect(triangles.length / 3).toBe(74 + 17);
  const rims = rimsOf(triangles);
  expect(rims.map(({ length }) => length).sort((x, y) => x - y)).toEqual([17, 74]);
  /* None of it goes across the opening. */
  const at = (i: number) => (i < 74 ? a[i]! : b[second[i - 74]!]!);
  for (let t = 0; t < triangles.length; t += 3)
    for (let k = 0; k < 3; k += 1) {
      const [p, q] = [at(triangles[t + k]!), at(triangles[t + ((k + 1) % 3)]!)];
      expect(Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2])).toBeLessThan(0.7);
    }
});

it('A SHEET WITH A HOLE HAS TWO RIMS, each in its order', () => {
  /* Eight squares round one that is missing. */
  const indices: number[] = [];
  for (let y = 0; y < 3; y += 1)
    for (let x = 0; x < 3; x += 1) {
      if (x === 1 && y === 1) continue;
      const i = y * 4 + x;
      indices.push(i, i + 1, i + 5, i, i + 5, i + 4);
    }
  const rims = rimsOf(indices);
  expect(rims.map(({ length }) => length).sort((x, y) => x - y)).toEqual([4, 12]);
  expect([...(rims.find(({ length }) => length === 4) ?? [])].sort((x, y) => x - y)).toEqual([
    5, 6, 9, 10,
  ]);
});
