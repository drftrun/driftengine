import { expect, test, vi } from 'vitest';

import { depthCompareOf, setDepthCompare } from './depthCompare.ts';

/* `import.meta.glob` is declared in `build/shaderComments.test.ts`, which says why. */
const SOURCES = Object.entries({
  ...import.meta.glob('./**/*.ts', { query: '?raw', import: 'default', eager: true }),
}).filter(([id]) => !id.endsWith('.test.ts')) as [string, string][];

/** The questions a browser passes on to the card, each of which waits for all it was given: measured, 45 to 60 us each. */
const ASKED_OF_THE_CARD =
  /getParameter\(\s*(?:this\.)?gl\.(DEPTH_FUNC|BLEND|DEPTH_TEST|CULL_FACE)\b/;

test('the compare in force is the one set last, and the context is not asked for it', () => {
  const gl = {
    DEPTH_FUNC: 0x0b74,
    depthFunc: vi.fn(),
    getParameter: vi.fn(() => 0x0201),
  } as unknown as WebGL2RenderingContext;
  expect(depthCompareOf(gl), 'before anything was set').toBe(0x0201);
  expect(gl.getParameter).toHaveBeenCalledTimes(1);
  setDepthCompare(gl, 0x0206);
  expect(gl.depthFunc).toHaveBeenCalledWith(0x0206);
  expect(depthCompareOf(gl)).toBe(0x0206);
  expect(gl.getParameter).toHaveBeenCalledTimes(1);
});

test('EVERY COMPARE IS SET WHERE IT IS REMEMBERED, and nothing in the renderer asks the card for its state', () => {
  const past = SOURCES.filter(([id]) => id !== './depthCompare.ts');
  expect(past.length).toBeGreaterThan(100);
  const code = (text: string): string => text.replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '');
  expect(past.filter(([, text]) => /\.depthFunc\(/.test(code(text))).map(([id]) => id)).toEqual([]);
  expect(past.filter(([, text]) => ASKED_OF_THE_CARD.test(code(text))).map(([id]) => id)).toEqual(
    [],
  );
});
