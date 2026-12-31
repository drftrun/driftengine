import { expect, it } from 'vitest';

import { FigureWatch } from './figureWatch.ts';
import { FRAME, JOINTS, PARTS, at, standing } from './fixture.ts';
import type { Aimed } from './watchAim.ts';

/** What is found of somebody who stands, with a barrel that is turned round from whom it is aimed at. */
const found = (count: number, aims: (f: number) => Aimed): string[] => {
  const watch = new FigureWatch(JOINTS, PARTS, standing());
  for (let f = 0; f < count; f += 1)
    watch.see(standing(), at(0, 0, 0), FRAME, { stands: true, aims: [aims(f)] });
  return watch.found().map(({ says }) => says);
};
const round = (degrees: number): readonly [number, number, number] => {
  const a = (degrees * Math.PI) / 180;
  return [Math.sin(a), 0, Math.cos(a)];
};
const rifle = (degrees: number, shots = 0, target: Aimed['at'] = [0, 1.4, 10]): Aimed => ({
  name: 'rifle',
  from: [0, 1.4, 0],
  way: round(degrees),
  at: target,
  shots,
});

it('A SHOT THAT GOES OFF WITH THE GUN BESIDE A LEG IS TOLD, by how far it was off, and one that is on them is not', () => {
  /* It comes round to them in a third of a second, and the shot goes at once. */
  const comes = (f: number): number => Math.max(0, 125 - f * 6.25);
  const [said, more] = found(40, (f) => rifle(comes(f), f >= 4 ? 1 : 0));
  expect(said).toMatch(
    /^"rifle" strays: 100(\.0)? degrees beside what it is aimed at, as a shot leaves it/,
  );
  expect(more).toBeUndefined();
  expect(found(40, (f) => rifle(comes(f), f >= 25 ? 1 : 0))).toEqual([]);
  /* Shots that were fired before anybody looked are none of these. */
  expect(found(40, () => rifle(0, 7))).toEqual([]);
});

it('A BARREL THAT IS HELD ON SOMETHING AND POINTS BESIDE IT IS TOLD, once both are at rest, and not while it is on its way', () => {
  const [said] = found(60, () => rifle(9));
  expect(said).toMatch(/^"rifle" points: 9(\.0)? degrees beside what it is held on/);
  /* On its way there for all of a second. */
  expect(found(60, (f) => rifle(60 - f))).toEqual([]);
  /* On somebody who walks by, behind whom a barrel may be. */
  expect(found(60, (f) => rifle(20, 0, [Math.sin(f * 0.01) * 10, 1.4, 10]))).toEqual([]);
  /* And at nothing it points anywhere. */
  expect(found(60, () => rifle(90, 0, null))).toEqual([]);
});
