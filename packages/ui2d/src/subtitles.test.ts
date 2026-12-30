import { Dialogue } from '@driftengine/core';
import { expect, test } from 'vitest';
import { GlyphAtlas } from './glyphAtlas.ts';
import type { GlyphPainter } from './glyphAtlas.ts';
import { Subtitles } from './subtitles.ts';
import type { SubtitleOptions } from './subtitles.ts';
import { UI_FLOATS, createUiBatch, resetUiBatch } from './uiBatch.ts';

/** Every letter is half an em wide and a full square of ink. */
const painter: GlyphPainter = {
  paint(piece, _face, size, margin) {
    const [width, height] = [(size / 2) * piece.length + margin * 2, size + margin * 2];
    const coverage = new Uint8Array(width * height);
    if (piece !== ' ')
      for (let y = margin; y < margin + size; y += 1)
        coverage.fill(255, y * width + margin, (y + 1) * width - margin);
    return {
      width,
      height,
      left: -margin,
      top: -size - margin,
      advance: (size / 2) * piece.length,
      coverage,
      color: null,
    };
  },
  line: () => ({ ascent: 1, descent: 0 }),
};
const SAYS = new Dialogue({
  languages: ['en'],
  speakers: { a: { name: 'Keeper', color: '#ff0000' }, b: { name: 'Radio' }, c: {} },
  lines: {
    long: {
      who: 'a',
      text: 'He took the lamp and the boat, and he said that he would be back before the tide. That was nine days ago.',
    },
    short: { who: 'b', text: 'Come in.' },
    bare: { who: 'c', text: 'Hm.' },
  },
});
/** What a batch has: where each letter is, how dark and how far it is grown. */
function drawn(subtitles: Subtitles, width: number, height: number) {
  const batch = createUiBatch();
  resetUiBatch(batch);
  const high = subtitles.draw(batch, width, height);
  const letters = Array.from({ length: batch.count }, (_, i) => {
    const f = batch.instances.subarray(i * UI_FLOATS, (i + 1) * UI_FLOATS);
    return {
      x: f[0]!,
      y: f[1]!,
      right: f[0]! + f[7]!,
      bottom: f[1]! + f[11]!,
      red: f[16]!,
      green: f[17]!,
      opacity: f[19]!,
      grow: f[29]!,
    };
  });
  return { high, letters };
}
const make = (options: SubtitleOptions = {}): Subtitles =>
  new Subtitles(new GlyphAtlas(painter, { side: 1024 }), options);

test('NO LETTER IS PAST THE SAFE EDGES, on any screen and at any size', () => {
  for (const [width, height] of [
    [1920, 1080],
    [390, 844],
    [844, 390],
    [3440, 1440],
    [320, 480],
  ] as const)
    for (const size of [0.7, 1, 1.8]) {
      const subtitles = make({ size, safe: 0.05 });
      subtitles.say(SAYS.said('long'));
      subtitles.say(SAYS.said('short'));
      subtitles.step(0.5);
      const { letters } = drawn(subtitles, width, height);
      expect(letters.length).toBeGreaterThan(20);
      /* A letter's own box is a seventh of it larger than its ink all round: that is what its outline is drawn in. */
      const ink = (Math.max(15, Math.min(height / 22, (width * 0.9) / 21)) * size) / 5.5;
      for (const { x, right, bottom, y } of letters) {
        expect(x).toBeGreaterThan(width * 0.05 - ink);
        expect(right).toBeLessThan(width * 0.95 + ink);
        expect(bottom).toBeLessThan(height * 0.95 + ink);
        expect(y).toBeGreaterThan(height * 0.2);
      }
    }
});

test('ALL OF THE OUTLINE IS UNDER ALL OF THE LETTERS, and a name has its own colour', () => {
  const subtitles = make();
  subtitles.say(SAYS.said('short'));
  subtitles.say(SAYS.said('long'));
  subtitles.step(0.5);
  const { letters } = drawn(subtitles, 1280, 720);
  /* One speaker after another: once its letters have begun there is no dark of its own any more. */
  const turns = letters.filter(
    ({ grow }, k) => k > 0 && grow > 0 && letters[k - 1]!.grow === 0,
  ).length;
  expect(turns).toBe(1);
  const own = letters.filter(({ grow }) => grow === 0);
  expect(own.length).toBeGreaterThan(0);
  /* The keeper's name is red, and what is said is not. */
  expect(letters.some(({ red, green, grow }) => grow === 0 && red === 1 && green === 0)).toBe(true);
});

test('a long line is a page after another, each for its time, and then it is gone', () => {
  const subtitles = make({ outline: 0 });
  const said = SAYS.said('long');
  subtitles.say(said, 6);
  subtitles.step(0.5);
  const first = drawn(subtitles, 1280, 720).letters.length;
  subtitles.step(5);
  const last = drawn(subtitles, 1280, 720).letters.length;
  expect(last).toBeLessThan(first / 2);
  subtitles.step(0.7);
  expect(subtitles.isShown).toBe(false);
});

test('who speaks again has one line, and who speaks as well stands under who began', () => {
  const subtitles = make({ outline: 0, speaker: 'none' });
  subtitles.say(SAYS.said('short'));
  subtitles.step(0.5);
  const alone = drawn(subtitles, 1280, 720);
  subtitles.say(SAYS.said('bare'));
  subtitles.step(0.5);
  const both = drawn(subtitles, 1280, 720);
  expect(both.high).toBeGreaterThan(alone.high + 20);
  /* The later one is lower. */
  const rows = [...new Set(both.letters.map(({ y }) => Math.round(y)))].sort((a, b) => a - b);
  expect(rows).toHaveLength(2);
  expect(both.letters.filter(({ y }) => Math.round(y) === rows[1])).toHaveLength(3);
  subtitles.say(SAYS.said('short'));
  subtitles.step(0.5);
  expect(drawn(subtitles, 1280, 720).letters).toHaveLength(both.letters.length);
  subtitles.hush('c');
  subtitles.hush();
  expect(subtitles.isShown).toBe(false);
});

test('a notch and what a game shows at the bottom are kept clear of', () => {
  const subtitles = make({ outline: 0 });
  subtitles.say(SAYS.said('short'));
  subtitles.step(0.5);
  const low = Math.max(...drawn(subtitles, 844, 390).letters.map(({ bottom }) => bottom));
  subtitles.lift = 60;
  expect(Math.max(...drawn(subtitles, 844, 390).letters.map(({ bottom }) => bottom))).toBeCloseTo(
    low - 60,
    0,
  );
});
