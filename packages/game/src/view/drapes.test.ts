/** Whose clothes hang as cloth in a frame, on what floor and among what, and that what was made for them is given back. */
import { CLOTHS, clothFloor } from '@driftengine/physics';
import type { RendererApi, SkinnedClothSolver } from '@driftengine/core';
import { expect, it, vi } from 'vitest';
import type { Drape } from '../people/drape.ts';
import { JOINTS } from '../people/rig.ts';
import { CLOTH_NAMES } from '../project/componentTable.ts';
import { Drapes } from './drapes.ts';
import type { Hung } from './drapes.ts';

const EMPTY = {
  triangles: new Uint32Array(0),
  coordinates: new Float32Array(0),
  offsets: new Float32Array(0),
  weights: new Float32Array(0),
  rest: new Float32Array(3),
};
const drapeOf = (): Drape =>
  ({
    setup: { colliders: [{ joint: 0, radius: 0.1 }, clothFloor(-1000)] },
    whole: EMPTY,
    rest: EMPTY,
    piece: null,
    zone: 'top',
    shade: null,
  }) as unknown as Drape;

const scene = (backend: 'webgpu' | 'webgl2' = 'webgpu') => {
  const solvers: (SkinnedClothSolver & {
    setup: { obstacles?: number; colliders: { frame?: Float32Array }[] };
  })[] = [];
  const renderer = {
    backend,
    createClothBinding: vi.fn(() => ({})),
    disposeClothBinding: vi.fn(),
    prepareMesh: vi.fn(),
  };
  const make = vi.fn((_: unknown, setup: never) => {
    const solver = {
      setup,
      particles: {},
      step: vi.fn(),
      setWind: vi.fn(),
      setObstacles: vi.fn(),
      setMaxDistanceScale: vi.fn(),
      dispose: vi.fn(),
    };
    solvers.push(solver as never);
    return solver;
  });
  return {
    renderer,
    solvers,
    drapes: new Drapes(renderer as unknown as RendererApi, make as never),
  };
};
const joints = new Float32Array(JOINTS.length * 16);
const somebody = (x: number, extra: Partial<Hung> = {}): Hung => ({
  who: {},
  drape: drapeOf(),
  meshes: { whole: {} as never },
  at: Float32Array.from([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, 0, 0, 1]),
  joints,
  floor: 0.5,
  round: () => {},
  ...extra,
});
const EYE = [0, 0, 0];

it('HANGS THE NEAREST, as many as the machine is good for, and lets those go who walk far off', () => {
  for (const [backend, most] of [
    ['webgpu', 5],
    ['webgl2', 2],
  ] as const) {
    const { drapes, solvers } = scene(backend);
    const crowd = Array.from({ length: 7 }, (_, i) => somebody(7 - i));
    drapes.update(crowd, EYE, 1 / 60, [0, 0]);
    expect(solvers.length).toBe(most);
    expect(crowd.map(({ who }) => drapes.over(who, 'whole') !== null)).toEqual(
      crowd.map((_, i) => i >= 7 - most),
    );
  }
  const { drapes, solvers } = scene();
  const one = somebody(13);
  drapes.update([one], EYE, 1 / 60, [0, 0]);
  expect(drapes.over(one.who, 'whole')).not.toBeNull();
  /* Out of where one begins and still within where one ends, so nobody's comes and goes on a line. */
  one.at[12] = 16;
  drapes.update([one], EYE, 1 / 60, [0, 0]);
  expect(drapes.over(one.who, 'whole')).not.toBeNull();
  one.at[12] = 18;
  drapes.update([one], EYE, 1 / 60, [0, 0]);
  expect(drapes.over(one.who, 'whole')).toBeNull();
  drapes.update([], EYE, 9, [0, 0]);
  expect(solvers[0]?.dispose).toHaveBeenCalledTimes(1);
});

it('stands everybody on a floor of their own, among what is round them, before it moves what they wear', () => {
  const { drapes, solvers } = scene();
  const drape = drapeOf();
  const order: string[] = [];
  const two = [0.5, 2].map((floor) =>
    somebody(1, { drape, floor, round: () => void order.push(`round ${floor}`) }),
  );
  drapes.update(two, EYE, 1 / 60, [1, 2]);
  expect(solvers.map(({ setup }) => setup.colliders.at(-1)?.frame?.[13])).toEqual([0.5, 2]);
  expect(drape.setup.colliders?.at(-1)?.frame?.[13]).toBe(-1000);
  expect(order).toEqual(['round 0.5', 'round 2']);
  for (const solver of solvers) {
    expect(solver.setup.obstacles).toBeGreaterThan(0);
    const [near, step] = [solver.setObstacles, solver.step].map(
      (one) => vi.mocked(one).mock.invocationCallOrder[0] as number,
    ) as [number, number];
    expect(near).toBeLessThan(step);
    expect(solver.setWind).toHaveBeenCalledWith(1, 0, 2);
  }
});

it('gives back what was made for a look', () => {
  const { drapes, solvers, renderer } = scene();
  const one = somebody(1);
  drapes.update([one], EYE, 1 / 60, [0, 0]);
  expect(renderer.createClothBinding).toHaveBeenCalledTimes(1);
  expect(renderer.prepareMesh).toHaveBeenCalledWith(one.meshes.whole, null, { cloth: true });
  drapes.forget(one.drape);
  expect(renderer.disposeClothBinding).toHaveBeenCalledTimes(1);
  expect(solvers[0]?.dispose).toHaveBeenCalledTimes(1);
  expect(drapes.over(one.who, 'whole')).toBeNull();
});

it('names in the editor every cloth there is', () => {
  expect(Object.keys(CLOTH_NAMES).sort()).toEqual(Object.keys(CLOTHS).sort());
});
