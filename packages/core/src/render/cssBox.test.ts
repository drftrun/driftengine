import { afterEach, expect, test, vi } from 'vitest';
import { CssBox } from './cssBox.ts';

afterEach(() => vi.unstubAllGlobals());

/** A canvas that counts how often its size is asked for, and the observer's notice for it. */
function watched(): { canvas: HTMLCanvasElement; reads: () => number; notice: () => void } {
  let reads = 0;
  let notice = (): void => undefined;
  class FakeElement {
    width = 640;
    get clientWidth(): number {
      reads += 1;
      return this.width;
    }
    get clientHeight(): number {
      reads += 1;
      return 360;
    }
  }
  vi.stubGlobal('Element', FakeElement);
  vi.stubGlobal(
    'ResizeObserver',
    class {
      constructor(told: () => void) {
        notice = told;
      }
      observe(): void {}
    },
  );
  const canvas = new FakeElement() as unknown as HTMLCanvasElement;
  return { canvas, reads: () => reads, notice: () => notice() };
}

test('A FRAME THAT ASKS FOR THE SIZE LAYS NOTHING OUT once the browser has said what it is', () => {
  const { canvas, reads, notice } = watched();
  const box = new CssBox(canvas);
  expect(box.width, 'before the first notice, the canvas is asked').toBe(640);
  notice();
  const before = reads();
  for (let frame = 0; frame < 100; frame++) expect([box.width, box.height]).toEqual([640, 360]);
  expect(reads()).toBe(before);
});

test('a size set and measured in one breath is the one set', () => {
  const { canvas, notice } = watched();
  const box = new CssBox(canvas);
  notice();
  (canvas as unknown as { width: number }).width = 800;
  expect(box.width).toBe(640);
  box.measure();
  expect(box.width).toBe(800);
});

test('a host with no observer is asked every time', () => {
  const canvas = { clientWidth: 320, clientHeight: 200 } as HTMLCanvasElement;
  const box = new CssBox(canvas);
  (canvas as { clientWidth: number }).clientWidth = 400;
  expect(box.width).toBe(400);
});
