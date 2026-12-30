import { expect, test } from 'vitest';
import { MemoryStore } from '../core/storage.ts';
import { AutoLevel, firstLevel } from './autoLevel.ts';

const LIMITS = { windowFrames: 2, badWindows: 1, roomWindows: 1, settleFrames: 0 };
const begin = (
  store: MemoryStore,
  rendererName = 'amd rdna-4',
  applied: number[] = [],
): AutoLevel =>
  new AutoLevel({
    levels: 4,
    store,
    rendererName,
    first: 2,
    limits: LIMITS,
    apply: (level) => void applied.push(level),
  });
const frames = (auto: AutoLevel, ms: number, gpuMs: number | null = null): void => {
  for (let i = 0; i < 2; i += 1) auto.observe(ms / 1000, gpuMs);
};

test('A LEVEL THAT WAS TOO MUCH ONCE IS NOT TRIED AGAIN, the next time either; on another card it is', () => {
  const store = new MemoryStore();
  const applied: number[] = [];
  const first = begin(store, undefined, applied);
  frames(first, 10, 4);
  expect(first.level).toBe(3);
  frames(first, 40);
  expect([first.level, applied]).toEqual([2, [3, 2]]);
  const second = begin(store);
  for (let i = 0; i < 20; i += 1) frames(second, 10, 1);
  expect(second.level).toBe(2);
  const other = begin(store, 'apple m9');
  frames(other, 10, 4);
  expect(other.level).toBe(3);
});

test('what a player chose stays, on the next start and on another card, and nothing moves it', () => {
  const store = new MemoryStore();
  const applied: number[] = [];
  const auto = begin(store, undefined, applied);
  auto.choose(0);
  frames(auto, 10, 1);
  expect([auto.level, applied]).toEqual([0, [0]]);
  expect([begin(store).level, begin(store, 'apple m9').level]).toEqual([0, 0]);
  const again = begin(store);
  again.choose('auto');
  expect(again.level).toBe(2);
});

test('it can be begun again, and what cannot be read is as nothing', () => {
  const store = new MemoryStore();
  const auto = begin(store);
  frames(auto, 40);
  expect(auto.level).toBe(1);
  auto.forget();
  frames(auto, 10, 1);
  expect(auto.level).toBe(3);
  store.write('driftengine.level', '{"levels":4,"level":9}');
  expect(begin(store).level).toBe(2);
});

test('THE FIRST GUESS GOES BY WHAT IT IS PLAYED ON', () => {
  const at = (kind: 'phone' | 'tablet' | 'computer', name = 'amd rdna-4'): number =>
    firstLevel(4, name, { kind, memoryGb: null });
  expect([at('phone'), at('tablet'), at('computer')]).toEqual([1, 1, 2]);
  expect(at('computer', 'Intel(R) UHD Graphics 630')).toBe(0);
  expect(firstLevel(1, 'any', { kind: 'computer', memoryGb: null })).toBe(0);
});
