import { Skeleton, bindPose } from '@driftengine/animation';
import type { DrftSkin } from '@driftengine/drft';
import { expect, test } from 'vitest';
import type { Sheet } from './cut.ts';
import { skinned } from './fall.ts';
import { evenlyHeld } from './holds.ts';
import { lifted } from './lift.ts';
import { folded, meshOf } from './sew.ts';

/** A chest, an arm that hangs from it at the shoulder, and a forearm from its elbow, a quarter of a metre down. */
const HEADS = [
  [0, 1.2, 0],
  [0.18, 1.4, 0],
  [0.18, 1.15, 0],
] as const;
const skin: DrftSkin = {
  joints: [
    { name: 'chest', parent: -1 },
    { name: 'arm', parent: 0 },
    { name: 'forearm', parent: 1 },
  ],
  inverseBind: Float32Array.from(
    HEADS.flatMap(([x, y, z]) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, -x, -y, -z, 1]),
  ),
} as DrftSkin;

/** A strip of cloth two corners wide, across from the one end to the other at these places along it, and what each pair is held by. */
function strip(
  at: readonly number[],
  y: number,
  held: readonly (readonly [number, number][])[],
): Sheet {
  const sheet = { positions: [], normals: [], indices: [], held: [] } as unknown as Sheet;
  at.forEach((x, i) => {
    for (const z of [0, 0.01]) {
      sheet.positions.push(x, y, z);
      sheet.normals.push(0, 1, 0);
      sheet.held.push(new Map(held[i]!));
    }
    if (i > 0) sheet.indices.push(i * 2 - 2, i * 2, i * 2 - 1, i * 2, i * 2 + 1, i * 2 - 1);
  });
  return sheet;
}
/** How many times as long as it was the thread is that is drawn out most, with a joint turned. */
function drawn(sheet: Sheet, joint: number, degrees: number): number {
  const mesh = meshOf(sheet);
  const skeleton = new Skeleton(skin.joints, skin.inverseBind);
  const pose = bindPose(skin.joints, skin.inverseBind);
  const half = (degrees * Math.PI) / 360;
  pose.rotation.set([0, 0, Math.sin(half), Math.cos(half)], joint * 4);
  skeleton.applyPose(pose);
  const now = skinned(mesh.positions, mesh as Required<typeof mesh>, skeleton.palette);
  let most = 0;
  for (let v = 0; v + 2 < sheet.held.length; v += 1) {
    const long = (p: ArrayLike<number>): number =>
      Math.hypot(...[0, 1, 2].map((c) => p[v * 3 + c]! - p[v * 3 + 6 + c]!));
    most = Math.max(most, long(now) / long(mesh.positions));
  }
  return most;
}

test('CLOTH THAT IS GATHERED UNDER AN ARM IS NOT TORN WHEN IT COMES UP: half a millimetre is held as one', () => {
  /* From the ribs to the arm in a third of a metre, and in the middle of it four corners within two millimetres, each held as unlike the last as the ones that are far apart. */
  const at = [-0.12, -0.04, 0.04, 0.0405, 0.041, 0.0415, 0.12, 0.2];
  const held = at.map((_, i): [number, number][] => [
    [0, 1 - i / 7],
    [1, i / 7],
  ]);
  const [cut, even] = [strip(at, 1.2, held), strip(at, 1.2, held)];
  evenlyHeld(even, skin);
  /* By hand: a seventh of the way that the arm has at 0.2 m from its shoulder, turned by a right angle, is 4 cm to half a millimetre. */
  expect(drawn(cut, 1, 90)).toBeGreaterThan(60);
  expect(drawn(even, 1, 90)).toBeLessThan(4);
  /* Its ends are of the ribs and of the arm as before. */
  expect(even.held[0]!.get(0)!).toBeGreaterThan(0.75);
  expect(even.held.at(-1)!.get(1)!).toBeGreaterThan(0.75);
});

test('and a sleeve bends as sharply as it did at its own elbow, which is near', () => {
  const at = [0.1, 0.14, 0.18, 0.22, 0.26];
  const held: [number, number][][] = [
    [[1, 1]],
    [
      [1, 0.9],
      [2, 0.1],
    ],
    [
      [1, 0.5],
      [2, 0.5],
    ],
    [
      [1, 0.1],
      [2, 0.9],
    ],
    [[2, 1]],
  ];
  const sheet = strip(at, 1.15, held);
  evenlyHeld(sheet, skin);
  sheet.held.forEach((own, v) => {
    for (const [j, w] of held[v >> 1]!) expect(own.get(j) ?? 0).toBeCloseTo(w, 6);
  });
});

test('A CORNER GOES WITH AS MANY BONES AS HOLD IT, up to eight, and with four where that is all there are', () => {
  const six = [0, 1, 2, 3, 4, 5].map((j): [number, number] => [
    j,
    [0.3, 0.25, 0.2, 0.12, 0.08, 0.05][j]!,
  ]);
  const mesh = meshOf(strip([0, 0.1], 1, [six, [[0, 1]]]));
  const all = [0, 1, 2, 3].reduce((sum, q) => sum + mesh.weights![q]! + mesh.weights2![q]!, 0);
  expect(all).toBeCloseTo(1, 6);
  expect(mesh.joints2![0]).toBe(4);
  expect(mesh.weights2![1]).toBeCloseTo(0.05, 6);
  expect(meshOf(strip([0, 0.1], 1, [[[0, 1]], [[1, 1]]])).joints2).toBeUndefined();
});

test('CLOTH IS NO FARTHER FROM ITS SKIN THAN THERE IS ROOM, where an arm is in the ribs it hangs beside: it was drawn to the middle of a chest', () => {
  /* The inside of an arm, facing the ribs, two centimetres in them: all that is left of nought is ribs, and a way out along where it faces there is none. */
  const n = 7;
  const sheet = { positions: [], normals: [], indices: [], held: [] } as unknown as Sheet;
  for (let i = 0; i < n; i += 1)
    for (let k = 0; k < n; k += 1) {
      sheet.positions.push(-0.02, i * 0.01, k * 0.01);
      sheet.normals.push(-1, 0, 0);
      sheet.held.push(new Map([[1, 1]]));
      if (i === 0 || k === 0) continue;
      const v = i * n + k;
      sheet.indices.push(v, v - 1, v - n, v - 1, v - n - 1, v - n);
    }
  const least = new Float32Array(n * n).fill(0.008);
  lifted(
    sheet,
    (x) => x,
    least,
    () => 0.014,
    () => null,
  );
  for (let v = 0; v < n * n; v += 1) {
    expect(sheet.positions[v * 3]!).toBeGreaterThan(-0.02 - 0.0145);
    expect(sheet.positions[v * 3]!).toBeLessThan(-0.02);
  }
});

test('WHAT IS FOLDED IN STAYS BEHIND THE CLOTH where that is hollow: straight in from its edge it came out through a back', () => {
  /* A strip that hangs from its edge at the top and bends in toward the body as it goes down, as the small of a back does: a quarter of a circle of six centimetres. */
  const [rows, across] = [13, 9];
  const sheet = { positions: [], normals: [], indices: [], held: [] } as unknown as Sheet;
  for (let r = 0; r < rows; r += 1)
    for (let k = 0; k < across; k += 1) {
      const a = (r / (rows - 1)) * 0.9;
      sheet.positions.push(k * 0.01, -Math.sin(a) * 0.06, 0.06 * (Math.cos(a) - 1));
      /* Out is away from the body, which is behind it. */
      sheet.normals.push(0, -Math.sin(a), Math.cos(a));
      sheet.held.push(new Map([[0, 1]]));
      if (r === 0 || k === 0) continue;
      const v = r * across + k;
      sheet.indices.push(v, v - across, v - across - 1, v, v - across - 1, v - 1);
    }
  /* As it bends away from straight down, how far a place is out of the circle is how far it is before the cloth. */
  const before = (v: number): number =>
    Math.hypot(sheet.positions[v * 3 + 1]!, sheet.positions[v * 3 + 2]! + 0.06) - 0.06;
  const cut = sheet.held.length;
  /* Round it the way that has the garment on its left. */
  const edge = Array.from({ length: across }, (_, k) => across - 1 - k);
  folded(
    sheet,
    sheet.held.map(() => 0),
    [edge],
    0.02,
  );
  const inner = Array.from({ length: sheet.held.length - cut }, (_, k) => cut + k);
  expect(inner).toHaveLength(across * 3);
  for (const v of inner) {
    if (sheet.positions[v * 3]! < 0.015 || sheet.positions[v * 3]! > 0.065) continue;
    expect(before(v)).toBeLessThan(0);
  }
});
