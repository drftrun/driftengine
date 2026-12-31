import type { MeshData } from '@driftengine/drft';
import { beforeAll, expect, test } from 'vitest';
import { personIn } from '../../motion/who.ts';
import { done } from '../steps.ts';
import type { Model } from '../step.ts';
import { measured } from './body.ts';
import type { Measured } from './body.ts';
import { sheetOf } from './cut.ts';
import { nearestOn } from './holds.ts';
import { gatheredOver, seamsOf } from './seams.ts';
import { tucked } from './tucked.ts';

let who: Measured;
let shirt: MeshData;
let trousers: MeshData;
beforeAll(async () => {
  const hands = { png: () => new Uint8Array([1]) };
  let model: Model = await done(
    { meshes: [] },
    { do: 'person', look: { body: 'real', top: 'none', bottoms: 'none', shoes: 'none' } },
    hands,
  );
  model = await done(model, { do: 'wear', kind: 'trousers', long: 0.9, name: 'trousers' }, hands);
  model = await done(
    model,
    { do: 'wear', kind: 'top', long: 0.5, sleeves: 0.45, name: 'shirt' },
    hands,
  );
  const { skin, person } = personIn(model, 'it');
  who = measured(skin, person);
  const of = (name: string): MeshData =>
    model.meshes[model.materials!.findIndex((one) => one.name === name)] as MeshData;
  [shirt, trousers] = [of('shirt'), of('trousers')];
}, 60_000);

const armOf = (own: ReadonlyMap<number, number>): number =>
  [...own].reduce((sum, [j, w]) => sum + (who.limbs.some((limb) => limb.own[j]) ? w : 0), 0);

/** Heights of the places where a line runs through a garment, on the one side of somebody and on the other. */
function runs(
  mesh: MeshData,
  line: Float32Array,
): { readonly left: number[]; readonly right: number[] } {
  const out = { left: [] as number[], right: [] as number[] };
  for (let i = 0; i < mesh.indices.length; i += 1) {
    const [a, b] = [mesh.indices[i]!, mesh.indices[i % 3 === 2 ? i - 2 : i + 1]!];
    if (line[a]! > 0 === line[b]! > 0 || Math.abs(line[a]!) > 0.1 || Math.abs(line[b]!) > 0.1)
      continue;
    const side = mesh.positions[a * 3]! > 0 ? out.left : out.right;
    side.push(mesh.positions[a * 3 + 1]!);
  }
  return out;
}
const span = (all: readonly number[]): number => Math.max(...all) - Math.min(...all);

test('A SHIRT IS SEWN DOWN BOTH SIDES AND ROUND EACH ARMHOLE, and trousers down each leg and through the fork', () => {
  const [sides, left, right] = seamsOf(shirt, who);
  const down = runs(shirt, sides!);
  /* From its hem to its shoulder on either side. */
  expect(span(down.left)).toBeGreaterThan(0.4);
  expect(span(down.right)).toBeGreaterThan(0.4);
  /* Round a shoulder and nowhere else: an armhole is a hand's breadth or two high, and on its own side. */
  for (const [line, own, other] of [
    [left!, 'left', 'right'],
    [right!, 'right', 'left'],
  ] as const) {
    const hole = runs(shirt, line);
    expect(hole[own].length).toBeGreaterThan(10);
    expect(span(hole[own])).toBeGreaterThan(0.06);
    expect(span(hole[own])).toBeLessThan(0.3);
    expect(hole[other]).toEqual([]);
  }
  const [legs, fork] = seamsOf(trousers, who);
  expect(span(runs(trousers, legs!).left)).toBeGreaterThan(0.8);
  const through = runs(trousers, fork!);
  expect(span([...through.left, ...through.right])).toBeLessThan(0.3);
  expect(through.left.length + through.right.length).toBeGreaterThan(8);
});

test('IT IS GATHERED OVER ITS CUFFS AND NOT AT ITS SHOULDER, along the arm', () => {
  const over = gatheredOver(shirt, who, 0.4);
  const [shoulder, elbow, wrist] = who.limbs[0]!.line;
  const at = (a: readonly number[], b: readonly number[], t: number) =>
    a.map((x, c) => x + (b[c]! - x) * t) as [number, number, number];
  expect(over(...at(shoulder, elbow, 0.3))).toBeNull();
  const near = over(...at(elbow, wrist, 0.6))!;
  expect(near.much).toBeCloseTo(0.4, 2);
  const way = wrist.map((x, c) => x - elbow[c]!);
  const long = Math.hypot(...way);
  expect(near.along.reduce((sum, x, c) => sum + (x * way[c]!) / long, 0)).toBeCloseTo(1, 5);
  /* The chest beside it is not a sleeve, and trousers are gathered at the ankle. */
  expect(over(0, 1.2, 0.1)).toBeNull();
  const legs = gatheredOver(trousers, who, 0.4);
  const low = Math.min(...Array.from(trousers.indices, (v) => trousers.positions[v * 3 + 1]!));
  expect(legs(0.1, low + 0.05, 0)?.much).toBeCloseTo(0.4, 2);
  expect(legs(0.1, low + 0.4, 0)).toBeNull();
});

test('A JUMPER THAT IS TUCKED IN GOES WITH THE WAISTBAND IT IS IN, and is its own farther up', () => {
  /* The shirt was put on over the trousers there: here it is the trousers that hold it. */
  const top = Math.max(...Array.from(trousers.indices, (v) => trousers.positions[v * 3 + 1]!));
  const inner = tucked(
    shirt,
    [trousers],
    (_, y) => top - y,
    () => 0,
  );
  const cloth = nearestOn(sheetOf(trousers), 0.04);
  const [mine, was] = [sheetOf(inner, false), sheetOf(shirt, false)];
  let [there, above] = [0, 0];
  for (const v of new Set(shirt.indices)) {
    const [x, y, z] = [0, 1, 2].map((c) => shirt.positions[v * 3 + c]!) as [number, number, number];
    const unlike = (other: ReadonlyMap<number, number>): number =>
      [...mine.held[v]!].reduce((sum, [j, w]) => sum + Math.abs(w - (other.get(j) ?? 0)), 0);
    if (y > top + 0.061) {
      above += 1;
      expect(unlike(was.held[v]!)).toBeLessThan(0.02);
    }
    const band = y < top - 0.001 ? (cloth(x, y, z)?.held ?? null) : null;
    if (band === null) continue;
    there += 1;
    expect(unlike(band)).toBeLessThan(0.02);
  }
  expect(there).toBeGreaterThan(30);
  expect(above).toBeGreaterThan(1000);

  /* Nor does a cuff that hangs beside a hip: an arm goes with nothing but itself, however near. */
  const wrist = who.limbs[0]!.line[2];
  /* Trousers so far aside that their hip is where that wrist is. */
  const beside = {
    ...trousers,
    positions: trousers.positions.map(
      (x, i) => x + [wrist[0], wrist[1] - top + 0.1, wrist[2]][i % 3]!,
    ),
  } as MeshData;
  const cuff = tucked(shirt, [beside], () => 1, armOf);
  const arm = sheetOf(cuff, false);
  let sleeves = 0;
  for (const v of new Set(shirt.indices)) {
    if (armOf(was.held[v]!) < 0.25) continue;
    sleeves += 1;
    for (const [j, w] of was.held[v]!) expect(arm.held[v]!.get(j) ?? 0).toBeCloseTo(w, 5);
  }
  expect(sleeves).toBeGreaterThan(300);
  /* Told that nothing of it is an arm, the same sleeve does go with them. */
  const caught = sheetOf(
    tucked(
      shirt,
      [beside],
      () => 1,
      () => 0,
    ),
    false,
  );
  const gone = [...new Set(shirt.indices)].filter(
    (v) => armOf(was.held[v]!) > 0.9 && armOf(caught.held[v]!) < 0.1,
  );
  expect(gone.length).toBeGreaterThan(30);
});

test('AND A PATTERN RUNS ROUND THEM: across is how far round and down is how far down, with no break at a side', () => {
  /* Every triangle of it is about as large on its picture as it is, and none of it is laid on from the side. */
  let [worst, many] = [0, 0];
  const { indices, positions: p, uvs } = shirt;
  for (let i = 0; i < indices.length; i += 3) {
    const [a, b, c] = [indices[i]!, indices[i + 1]!, indices[i + 2]!];
    const long = (q: number, r: number): number =>
      Math.hypot(...[0, 1, 2].map((k) => p[q * 3 + k]! - p[r * 3 + k]!));
    const on = (q: number, r: number): number =>
      Math.hypot(uvs![q * 2]! - uvs![r * 2]!, uvs![q * 2 + 1]! - uvs![r * 2 + 1]!);
    for (const [q, r] of [
      [a, b],
      [b, c],
      [c, a],
    ] as const) {
      many += 1;
      if (on(q, r) > long(q, r) * 2.2 + 0.004) worst += 1;
    }
  }
  expect(worst / many).toBeLessThan(0.01);
});
