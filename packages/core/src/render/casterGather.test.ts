import { expect, test } from 'vitest';

import { CasterGather } from './casterGather.ts';
import { cutoutOf } from './cutoutCaster.ts';
import { INSTANCE_FLOATS } from './instances.ts';

const at = (x: number): Float32Array =>
  new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, 0, 0, 1]);

/** What was drained, each kind as its mesh and where its casters stand, in order. */
function drained<Mesh extends object, Texture>(casters: CasterGather<Mesh, Texture>) {
  const out: { mesh: Mesh | null; twoSided: boolean; cutoff: number; x: number[] }[] = [];
  const model = new Float32Array(16);
  casters.drain(({ mesh, twoSided, cutout, count, first }) => {
    const x: number[] = [];
    let caster = first;
    for (let i = 0; i < count; i++) {
      caster = casters.modelOf(caster, model);
      expect([model[3], model[7], model[11], model[15]], 'a matrix again').toEqual([0, 0, 0, 1]);
      x.push(model[12] as number);
    }
    out.push({ mesh, twoSided, cutoff: cutout?.cutoff ?? 0, x });
  });
  return out;
}

test('CASTERS ARE PUT WITH THEIR KIND however they are offered, each in the order it came', () => {
  const casters = new CasterGather<{ name: string }, string>();
  const rail = { name: 'rail' };
  const post = { name: 'post' };
  casters.begin();
  for (let i = 0; i < 4; i++) {
    expect(casters.add(i % 2 === 0 ? rail : post, at(i), false, null)).toBe(true);
  }
  casters.add(rail, at(9), true, null);
  casters.add(rail, at(4), false, null);
  expect(drained(casters)).toEqual([
    { mesh: rail, twoSided: false, cutoff: 0, x: [0, 2, 4] },
    { mesh: post, twoSided: false, cutoff: 0, x: [1, 3] },
    { mesh: rail, twoSided: true, cutoff: 0, x: [9] },
  ]);
  /* And nothing of it is there for the next map. */
  casters.begin();
  casters.add(post, at(7), false, null);
  expect(drained(casters)).toEqual([{ mesh: post, twoSided: false, cutoff: 0, x: [7] }]);
});

test('WHAT A CALLER CHANGES AFTER OFFERING IT CHANGES NOTHING, its matrix or its material', () => {
  const casters = new CasterGather<object, string>();
  const card = {};
  const model = at(1);
  const material = { albedo: 'leaf', cutout: 0.5, uOffset: 0 };
  casters.begin();
  casters.add(card, model, true, cutoutOf(material));
  model[12] = 2;
  material.uOffset = 0.25;
  casters.add(card, model, true, cutoutOf(material));
  model[12] = 3;
  material.uOffset = 0;
  casters.add(card, model, true, cutoutOf(material));
  material.cutout = 0.9;
  const kinds: [number, number, number][] = [];
  casters.drain(({ cutout, count }) =>
    kinds.push([cutout?.cutoff ?? 0, cutout?.uOffset ?? 0, count]),
  );
  expect(kinds, 'two corners of one picture, the first of them twice').toEqual([
    [0.5, 0, 2],
    [0.5, 0.25, 1],
  ]);
});

test('A PLACEMENT AN INSTANCE CANNOT CARRY IS REFUSED, and the rest hold past the first room', () => {
  const casters = new CasterGather<object, string>();
  const mesh = {};
  casters.begin();
  const leaning = at(0);
  leaning[3] = 0.1;
  expect(casters.add(mesh, leaning, false, null)).toBe(false);
  for (let i = 0; i < 1000; i++) casters.add(mesh, at(i), false, null);
  casters.drain(({ count, first }) => {
    expect(count).toBe(1000);
    /* In two pieces, as a kind longer than one buffer goes up. */
    const out = new Float32Array(1000 * INSTANCE_FLOATS);
    const next = casters.copy(first, 600, out, 0);
    casters.copy(next, 400, out, 600);
    const placed = Array.from({ length: 1000 }, (_, i) => out[i * INSTANCE_FLOATS + 12]);
    expect(placed).toEqual(Array.from({ length: 1000 }, (_, i) => i));
  });
});

test('EVERY KIND WORTH IT IS LAID END TO END, and each knows where its own begin', () => {
  const casters = new CasterGather<object, string>();
  const [rail, post, gate] = [{}, {}, {}];
  casters.begin();
  for (let i = 0; i < 300; i++) {
    casters.add(rail, at(i), false, null);
    if (i < 2) casters.add(gate, at(1000 + i), false, null);
    casters.add(post, at(-i), false, null);
  }
  const { instances, count } = casters.pack(8);
  expect(count, 'and not the two that are drawn on their own').toBe(600);
  const placed = (from: number, of: number) =>
    Array.from({ length: of }, (_, i) => instances[(from + i) * INSTANCE_FLOATS + 12]);
  const starts: number[] = [];
  casters.drain(({ mesh, at: from, count: of }) => {
    if (of < 8) return;
    starts.push(from);
    const sign = mesh === rail ? 1 : -1;
    expect(placed(from, of)).toEqual(Array.from({ length: 300 }, (_, i) => sign * i));
  });
  expect(starts).toEqual([0, 300]);
});
