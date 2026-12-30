import { expect, test } from 'vitest';
import { subtitlePages } from './subtitleText.ts';

const texts = (text: string, room?: Parameters<typeof subtitlePages>[1]): string[] =>
  subtitlePages(text, room).map((page) => page.text);

test('WHAT FITS ON ONE LINE IS ONE, and two lines are about as long as each other and broken where the words are', () => {
  expect(texts('Who is there?')).toEqual(['Who is there?']);
  expect(texts('I told you not to come back here, and you came back.')).toEqual([
    'I told you not to come back here,\nand you came back.',
  ]);
  const [page] = texts('The water has been rising since the morning and nobody told us');
  const [a, b] = page!.split('\n') as [string, string];
  expect(Math.abs(a.length - b.length)).toBeLessThan(10);
  expect(Math.max(a.length, b.length)).toBeLessThanOrEqual(42);
});

test('MORE THAN TWO LINES ARE ANOTHER PAGE, begun with a sentence where there is one', () => {
  const said =
    'The keeper left at nightfall. He took the lamp and the boat, and he said that he would be back before the tide. That was nine days ago.';
  const pages = subtitlePages(said);
  expect(pages.map((page) => page.text.replaceAll('\n', ' '))).toEqual([
    'The keeper left at nightfall.',
    'He took the lamp and the boat, and he said that he would be back before the tide.',
    'That was nine days ago.',
  ]);
  /* Each stands for its share of the words, and the last until the end. */
  expect(pages[0]!.from).toBe(0);
  expect(pages[1]!.from).toBeCloseTo(29 / 133, 1);
  expect(pages.at(-1)!.to).toBe(1);
});

test('no word is lost and no line is longer than it may be, whatever is said', () => {
  const words =
    'a man of the sea does not count days, he counts tides; and tides do not wait'.split(' ');
  let seed = 5;
  const roll = (): number => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 200; i += 1) {
    const said = Array.from(
      { length: 1 + Math.floor(roll() * 60) },
      () => words[Math.floor(roll() * words.length)],
    ).join(' ');
    const pages = texts(said, { line: 30, lines: 2 });
    expect(pages.join(' ').replaceAll('\n', ' ')).toBe(said);
    for (const page of pages) {
      expect(page.split('\n').length).toBeLessThanOrEqual(2);
      for (const line of page.split('\n')) expect(line.length).toBeLessThanOrEqual(30);
    }
  }
});

test('signs are broken between them and never before a mark that closes', () => {
  const pages = texts(
    '彼は九日前に灯りと舟を持って出て行った。潮が変わる前に戻ると言っていたのに、まだ帰って来ない。',
  );
  expect(pages.join('').replaceAll('\n', '')).toBe(
    '彼は九日前に灯りと舟を持って出て行った。潮が変わる前に戻ると言っていたのに、まだ帰って来ない。',
  );
  for (const line of pages.flatMap((page) => page.split('\n')))
    expect(line).not.toMatch(/^[。、」]/);
});

test('a word that is longer than a line stands by itself, and a line of its own that somebody wrote stays one', () => {
  expect(texts('x'.repeat(50), { line: 20, lines: 2 })).toEqual(['x'.repeat(50)]);
  expect(texts('- Go.\n- No.')).toEqual(['- Go.\n- No.']);
});
