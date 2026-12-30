import { expect, test, vi } from 'vitest';
import type { DrftNode } from '@driftengine/drft';
import { Thing, jointProps, jointsOf } from './thing.ts';

const node = (name: string, more: Partial<DrftNode> = {}): DrftNode => ({
  name,
  parent: -1,
  mesh: -1,
  translation: [0, 0, 0],
  rotation: [0, 0, 0, 1],
  scale: [1, 1, 1],
  ...more,
});
/** Where a matrix takes a place. */
const taken = (m: ArrayLike<number>, [x, y, z]: readonly [number, number, number]): number[] =>
  [0, 1, 2].map(
    (r) => Math.round((m[r]! * x + m[4 + r]! * y + m[8 + r]! * z + m[12 + r]!) * 1e4) / 1e4 + 0,
  );
/** A frame, a door hung on it at x = 1, z = 2, a handle on the door, and a bolt that slides in it. */
const door = (): DrftNode[] => [
  node('frame', { mesh: 0 }),
  node('door', {
    parent: 0,
    mesh: 1,
    translation: [1, 0, 2],
    props: jointProps({ kind: 'hinge', axis: [0, 2, 0], from: 0, to: 110 }),
  }),
  node('handle', { parent: 1, translation: [0.8, 1, 0.05], props: { spot: 'handle' } }),
  node('bolt', {
    parent: 1,
    mesh: 2,
    translation: [0.7, 1.5, 0],
    scale: [2, 2, 2],
    props: jointProps({ kind: 'slide', axis: [1, 0, 0], from: 0, to: 0.1 }),
  }),
];

test('A DOOR TURNS ABOUT ITS HINGE, with its handle and its bolt, and the frame stays', () => {
  const thing = new Thing(door());
  /* At rest nothing is moved at all. */
  for (const mesh of [0, 1, 2])
    for (const [i, x] of [...thing.matrixOf(mesh)].entries())
      expect(x).toBeCloseTo(i % 5 === 0 ? 1 : 0, 6);
  expect(taken(thing.spot('handle'), [0, 0, 0])).toEqual([1.8, 1, 2.05]);
  expect(thing.set('door', 90)).toBe(90);
  /* A quarter turn about the upright takes x to -z. */
  expect(taken(thing.matrixOf(1), [1.8, 0, 2])).toEqual([1, 0, 1.2]);
  expect(taken(thing.matrixOf(1), [1, 0.5, 2])).toEqual([1, 0.5, 2]);
  expect(taken(thing.spot('handle'), [0, 0, 0])).toEqual([1.05, 1, 1.2]);
  expect(taken(thing.matrixOf(0), [3, 3, 3])).toEqual([3, 3, 3]);
  /* The bolt goes out by metres of the model's, along the door as it now stands, though it is drawn at twice its size. */
  thing.set('bolt', 0.1);
  expect(taken(thing.matrixOf(2), [1.7, 1.5, 2])).toEqual([1, 1.5, 1.2]);
});

test('IT GOES AS FAR AS IT GOES, and says where that was; one with no limits goes round', () => {
  const thing = new Thing(door());
  expect([thing.set('door', 400), thing.set('door', -3), thing.get('door')]).toEqual([110, 0, 0]);
  const wheel = new Thing([node('wheel', { props: { hinge: '[0, 0, 1]' } })]);
  expect(wheel.set('wheel', 7200)).toBe(7200);
});

test('one that was drawn open rests open: shut is minus what it was open by', () => {
  const lid = new Thing([
    node('lid', { mesh: 0, props: { hinge: '1 0 0', limits: '0 90', rests: '30' } }),
  ]);
  expect(lid.get('lid')).toBe(30);
  expect(taken(lid.matrixOf(0), [0, 0, 1])).toEqual([0, 0, 1]);
  lid.set('lid', 0);
  const [, y, z] = taken(lid.matrixOf(0), [0, 0, 1]) as [number, number, number];
  expect([y, z]).toEqual([0.5, 0.866]);
});

test('a hinge can be handed to a body: where it is and which way, in the model’s space', () => {
  const nodes = door();
  nodes[0] = node('frame', {
    mesh: 0,
    translation: [0, 0, 1],
    rotation: [Math.SQRT1_2, 0, 0, Math.SQRT1_2],
  });
  const { at, axis, to } = new Thing(nodes).jointOf('door');
  expect(at.map((x) => Math.round(x * 1e4) / 1e4 + 0)).toEqual([1, -2, 1]);
  expect(axis.map((x) => Math.round(x * 1e4) / 1e4 + 0)).toEqual([0, 0, 1]);
  expect(to).toBe(110);
});

test('what is said wrongly is named and left out, and an unknown name is answered with those there are', () => {
  const said = vi.fn();
  expect(
    jointsOf(
      [
        node('gate', { props: { hinge: 'up' } }),
        node('hatch', { props: { slide: '0 1 0', limits: 'far' } }),
      ],
      said,
    ).map(({ name, to }) => [name, to]),
  ).toEqual([['hatch', Infinity]]);
  expect(said.mock.calls.map(([line]) => line as string)).toEqual([
    '"gate" says hinge = "up", and that is three numbers, one way: "0 1 0"',
    '"hatch" says limits = "far", and those are two numbers: "0 110"',
  ]);
  const thing = new Thing(door());
  expect(() => thing.set('window', 1)).toThrow('there is door, bolt');
  expect(() => thing.spot('lock')).toThrow('there is handle');
});
