import { expect, test } from 'vitest';
import { MemoryStore } from '../core/storage.ts';
import { MemoryCare, pictureBudgetOf } from './memoryCare.ts';

const MB = 1024 * 1024;
const open = (store: MemoryStore): MemoryCare => new MemoryCare({ store, budget: 200 * MB });

test('A RUN THAT WAS GONE WHILE IT HELD A LOT GIVES THE NEXT ONE HALF, and one that was gone again half of that', () => {
  const store = new MemoryStore();
  const first = open(store);
  expect([first.budget / MB, first.hasFailed]).toEqual([200, false]);
  first.note(150 * MB);
  const second = open(store);
  expect([second.budget / MB, second.hasFailed]).toEqual([100, true]);
  second.note(90 * MB);
  expect(open(store).budget / MB).toBe(50);
});

test('one that ended in order, one gone before it held anything, and one gone while nobody looked are not counted', () => {
  const store = new MemoryStore();
  const first = open(store);
  first.note(150 * MB);
  first.leave();
  expect(open(store).budget / MB).toBe(200);
  /* That one is gone too, with nothing held. */
  expect(open(store).budget / MB).toBe(200);
});

test('a card that had no more is one, though the run went on and ended in order', () => {
  const store = new MemoryStore();
  const first = open(store);
  first.ranOut();
  first.leave();
  expect(open(store).share).toBe(0.5);
});

test('FIVE RUNS IN ORDER GIVE IT BACK, and after a second failure it takes ten', () => {
  const store = new MemoryStore();
  const fails = (): void => open(store).note(190 * MB);
  const runs = (many: number): void => {
    for (let i = 0; i < many; i += 1) open(store).leave();
  };
  fails();
  runs(5);
  expect(open(store).share).toBe(1);
  open(store).leave();
  fails();
  expect(open(store).share).toBe(0.5);
  open(store).note(190 * MB);
  runs(9);
  expect(open(store).share).toBe(0.25);
  runs(1);
  expect(open(store).share).toBe(0.5);
});

test('it is written down as it grows and not in every frame, and what cannot be read is as nothing', () => {
  let writes = 0;
  const store = new MemoryStore();
  const { write } = store;
  store.write = (key, value) => {
    writes += 1;
    write.call(store, key, value);
  };
  const care = open(store);
  for (let i = 0; i < 1000; i += 1) care.note(i * 0.1 * MB);
  /* The first, and at 16, 32, 48, 64, 80 and 96 of the hundred. */
  expect(writes).toBe(7);
  store.write('driftengine.memory', '{"share":"lots"');
  expect(open(store).share).toBe(1);
});

test('a phone is given less than a tablet and a tablet less than a computer, and one with little memory least', () => {
  const of = (kind: 'phone' | 'tablet' | 'computer', memoryGb: number | null = null): number =>
    pictureBudgetOf({ kind, memoryGb });
  expect(of('phone')).toBeLessThan(of('tablet'));
  expect(of('tablet')).toBeLessThan(of('computer', 4));
  expect(of('phone', 2)).toBeLessThan(of('phone'));
});

test('A PAGE THAT IS CLOSED WITHOUT HAVING BEEN HIDDEN FIRST ENDED IN ORDER: a frame that is taken away says `pagehide` and nothing else', () => {
  const store = new MemoryStore();
  const page = Object.assign(new EventTarget(), {
    visibilityState: 'visible' as DocumentVisibilityState,
    defaultView: new EventTarget(),
  });
  const isOpen = (): boolean =>
    (JSON.parse(store.read('driftengine.memory') ?? '{}') as { isOpen: boolean }).isOpen;
  const care = open(store);
  const stops = care.watch(page as unknown as Document);
  expect(isOpen()).toBe(true);
  page.defaultView.dispatchEvent(new Event('pagehide'));
  expect(isOpen()).toBe(false);
  /* Back out of the browser's own memory of it, as it was. */
  page.defaultView.dispatchEvent(new Event('pageshow'));
  expect(isOpen()).toBe(true);
  stops();
  page.defaultView.dispatchEvent(new Event('pagehide'));
  expect(isOpen()).toBe(true);
});
