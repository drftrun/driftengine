import { expect, test } from 'vitest';
import { presentOnFirstFrame } from './createRenderer.ts';

class Renderer {
  drawn = 0;
  endFrame(): void {
    this.drawn += 1;
  }
}

test('THE BADGE GOES WITH THE FIRST PICTURE, and what runs from then on is the renderer’s own', () => {
  const renderer = new Renderer();
  let gone = 0;
  presentOnFirstFrame(renderer, { present: () => (gone += 1) });
  expect(Object.hasOwn(renderer, 'endFrame')).toBe(true);
  for (let i = 0; i < 3; i++) renderer.endFrame();
  expect([renderer.drawn, gone]).toEqual([3, 1]);
  expect(Object.hasOwn(renderer, 'endFrame')).toBe(false);
});

test('WHOEVER WATCHES FROM OUTSIDE GOES ON WATCHING AFTER IT, whether they came before the badge or after', () => {
  for (const isBefore of [true, false]) {
    const renderer = new Renderer();
    let seen = 0;
    let gone = 0;
    const watch = (): void => {
      const end = renderer.endFrame.bind(renderer);
      renderer.endFrame = () => {
        seen += 1;
        end();
      };
    };
    if (isBefore) watch();
    presentOnFirstFrame(renderer, { present: () => (gone += 1) });
    if (!isBefore) watch();
    for (let i = 0; i < 4; i++) renderer.endFrame();
    expect([renderer.drawn, seen, gone]).toEqual([4, 4, 1]);
  }
});
