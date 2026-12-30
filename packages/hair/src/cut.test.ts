import { expect, test } from 'vitest';
import { combed } from './combed.ts';
import type { Haircut } from './cut.ts';
import { growCut } from './cut.ts';

/** A head as a ball ten centimetres round its middle, whose face is where a face is: the bridge of its nose in front, its chin below that. */
const R = 0.1;
const middle = [0, 1.678, -0.108 + 0.1] as const;
function ball(): {
  readonly positions: Float32Array;
  readonly normals: Float32Array;
  readonly indices: Uint32Array;
} {
  const [rows, round] = [36, 48];
  const [positions, normals, indices]: number[][] = [[], [], []];
  for (let r = 0; r <= rows; r += 1)
    for (let k = 0; k <= round; k += 1) {
      const [a, b] = [(r / rows) * Math.PI, (k / round) * Math.PI * 2];
      const n = [Math.sin(a) * Math.sin(b), Math.cos(a), Math.sin(a) * Math.cos(b)];
      normals!.push(...n);
      positions!.push(...n.map((x, c) => middle[c]! + x * R));
      if (r < rows && k < round) {
        const at = r * (round + 1) + k;
        indices!.push(at, at + round + 1, at + 1, at + 1, at + round + 1, at + round + 2);
      }
    }
  return {
    positions: Float32Array.from(positions!),
    normals: Float32Array.from(normals!),
    indices: Uint32Array.from(indices!),
  };
}
const off = (x: number, y: number, z: number): number =>
  Math.hypot(x - middle[0], y - middle[1], z - middle[2]) - R;
const head = {
  ...ball(),
  bridge: [0, 1.66, 0.1] as const,
  underChin: [0, 1.523, 0.09] as const,
  off,
};
const lengths = (
  cut: Haircut,
): { readonly root: readonly number[]; readonly long: number; readonly line: Float32Array }[] => {
  const { line, steps, wide } = growCut(head, cut);
  return Array.from({ length: wide.length / 2 }, (_, k) => {
    const own = line.subarray(k * steps * 3, (k + 1) * steps * 3);
    let long = 0;
    for (let s = 1; s < steps; s += 1)
      long += Math.hypot(...[0, 1, 2].map((c) => own[s * 3 + c]! - own[(s - 1) * 3 + c]!));
    return { root: [...own.subarray(0, 3)], long, line: own };
  });
};
const middleOf = (all: number[]): number => all.sort((a, b) => a - b)[all.length >> 1]!;

test('A CUT IS AS LONG AS WAS SAID, on top and at the sides', () => {
  const all = lengths({ top: 0.08, fringe: 0.08, sides: 0.03, back: 0.03, curl: 0 });
  expect(all.length).toBeGreaterThan(250);
  expect(
    middleOf(all.filter(({ root }) => root[1]! > middle[1] + 0.085).map(({ long }) => long)),
  ).toBeCloseTo(0.08, 2);
  expect(
    middleOf(all.filter(({ root }) => root[1]! < middle[1]).map(({ long }) => long)),
  ).toBeLessThan(0.036);
});

test('NONE OF IT IS IN THE HEAD, however long it is and however flat it lies', () => {
  for (const cut of [
    { top: 0.3, sides: 0.3, back: 0.3, lift: 0 },
    { top: 0.02, sides: 0.004, back: 0.004 },
    { top: 0.1, curl: 1 },
  ]) {
    let least = Infinity;
    for (const { line } of lengths(cut))
      for (let i = 3; i < line.length; i += 3)
        least = Math.min(least, off(line[i]!, line[i + 1]!, line[i + 2]!));
    expect(least, JSON.stringify(cut)).toBeGreaterThan(-0.0006);
  }
});

test('long hair falls beside a face and not over it', () => {
  let over = 0;
  for (const { line } of lengths({
    top: 0.3,
    fringe: 0.3,
    sides: 0.3,
    back: 0.3,
    parting: 'middle',
  }))
    for (let i = 0; i < line.length; i += 3)
      if (
        line[i + 1]! < 1.64 &&
        line[i + 1]! > 1.55 &&
        line[i + 2]! > 0.05 &&
        Math.abs(line[i]!) < 0.035
      )
        over += 1;
  expect(over).toBe(0);
});

test('the same number gives the same hair, and another number other hair', () => {
  expect(growCut(head, { seed: 4 }).line).toEqual(growCut(head, { seed: 4 }).line);
  expect(growCut(head, { seed: 5 }).line.slice(0, 300)).not.toEqual(
    growCut(head, { seed: 4 }).line.slice(0, 300),
  );
});

test('combed into ribbons it reads its own column of the picture and hangs on what it was told to', () => {
  const locks = growCut(head, { top: 0.3, back: 0.3 });
  const { uvs, joints, weights, positions, indices } = combed(locks, {
    color: [0.1, 0.05, 0.03],
    cards: 2,
    joints: { head: 7, swing: 8, end: 9 },
  });
  expect(positions.length / 3).toBe((locks.wide.length / 2) * 2 * locks.steps * 2);
  expect(Math.max(...indices)).toBe(positions.length / 3 - 1);
  for (let v = 0; v < uvs!.length; v += 4)
    expect(Math.floor(uvs![v]! * 4)).toBe(Math.floor(uvs![v + 2]! * 4));
  for (let v = 0; v < weights!.length; v += 4)
    expect(weights![v]! + weights![v + 1]! + weights![v + 2]!).toBeCloseTo(1, 5);
  expect([...new Set(joints!)].sort()).toEqual([0, 7, 8, 9]);
});
