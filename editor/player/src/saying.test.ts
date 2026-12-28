import { expect, it } from 'vitest';

import { downloading, sharesOf, wentWrong } from './saying.ts';

const MB = 1024 * 1024;

it('says how much of a large game is here, in whole megabytes, and of a small one in tenths', () => {
  expect(downloading('Harbour', 12 * MB, 48 * MB)).toBe('Downloading Harbour · 12 of 48 MB');
  expect(downloading('Harbour', 1.5 * MB, 6 * MB)).toBe('Downloading Harbour · 1.5 of 6.0 MB');
  /* Here before anybody could read it. */
  expect(downloading('Dot', 0, 900)).toBe('Downloading Dot');
});

it('gives a large game most of the bar for its files, a small one for its start, and a program all of it', () => {
  const share = (all: number, isProgram = false): number => {
    const { files, start } = sharesOf(all, isProgram);
    return files / (files + start);
  };
  expect(share(200 * MB)).toBeGreaterThan(0.9);
  expect(share(2 * MB)).toBeLessThan(0.2);
  expect(share(2 * MB, true)).toBe(1);
});

it('says why a game did not start, and blames the device where its graphics had stopped', () => {
  expect(wentWrong(new Error('cover.png did not load.'), false)).toBe(
    'It could not start here. cover.png did not load. Load the page again to try once more.',
  );
  expect(wentWrong(new Error('shader 12 does not compile'), true)).not.toContain('shader');
});
