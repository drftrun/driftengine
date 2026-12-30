import { expect, test } from 'vitest';
import { GlyphAtlas } from './glyphAtlas.ts';
import { createPixelPainter } from './glyphPainters.ts';
import { InterfaceCanvas } from './interfaceCanvas.ts';
import { drawUiBox } from './uiBatch.ts';

/** A context that says yes to everything, and counts what is drawn. */
function stub() {
  const calls: Record<string, number> = {};
  const gl = new Proxy({} as Record<string, unknown>, {
    get: (_, name: string) =>
      /^[A-Z_0-9]+$/.test(name)
        ? name.length
        : (..._args: unknown[]) => {
            calls[name] = (calls[name] ?? 0) + 1;
            return name.startsWith('get') ? true : {};
          },
  });
  const canvas = {
    width: 0,
    height: 0,
    getContext: () => gl,
    remove: () => {},
  } as unknown as HTMLCanvasElement;
  const under = {
    clientWidth: 640,
    clientHeight: 360,
    width: 200,
    height: 110,
  } as unknown as HTMLCanvasElement;
  return { calls, canvas, under };
}

test('IT HAS THE SCREEN’S OWN PIXELS, however many the game’s canvas has, and is drawn on only when something is another', () => {
  const { calls, canvas, under } = stub();
  const over = new InterfaceCanvas(under, new GlyphAtlas(createPixelPainter()), { canvas });
  const frame = (x: number): void => {
    drawUiBox(over.begin(), x, 10, 50, 20, [1, 1, 1, 1]);
    over.end();
  };
  frame(10);
  expect([canvas.width, canvas.height]).toEqual([640, 360]);
  frame(10);
  frame(10);
  expect(over.draws).toBe(1);
  frame(11);
  expect(over.draws).toBe(2);
  /* Nothing on it any more is something else on it. */
  over.begin();
  over.end();
  over.begin();
  over.end();
  expect([over.draws, calls['drawArraysInstanced']]).toEqual([3, 2]);
  expect(calls['clear']).toBe(3);
  /* Another screen is drawn anew whatever is on it. */
  (under as { clientWidth: number }).clientWidth = 700;
  over.begin();
  over.end();
  expect(over.draws).toBe(4);
});
