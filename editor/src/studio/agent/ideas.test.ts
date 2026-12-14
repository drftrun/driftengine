/** Somebody's own prompts, in this browser and then with them. */
import { expect, it } from 'vitest';

import type { Library } from '../store/library.ts';
import { GENRES, idea, keepPrompts, keepPromptsOn, ownPrompts } from './ideas.ts';
import type { OwnPrompt } from './ideas.ts';

it('EVERY GENRE GIVES A WHOLE PROMPT, and not the same one twice', () => {
  for (const genre of GENRES) {
    const made = new Set(Array.from({ length: 12 }, () => idea(genre)));
    expect(made.size, genre.name).toBeGreaterThan(8);
    for (const one of made) expect(one).not.toMatch(/undefined|\s{3}|\.\./);
  }
});

it('TAKES THE PROMPTS OF THIS BROWSER ALONG THE FIRST TIME SOMEBODY SIGNS IN, and keeps them when it cannot', async () => {
  const held = new Map<string, unknown>();
  const library = {
    recall: async (key: string) => held.get(key),
    keep: async (key: string, value: unknown) => void held.set(key, value),
  } as unknown as Library;
  const [a, b, c] = ['a', 'b', 'c'].map((name) => ({ name, text: `make ${name}` })) as [
    OwnPrompt,
    OwnPrompt,
    OwnPrompt,
  ];
  await keepPrompts(library, [a, b]);
  expect(await ownPrompts(library)).toEqual([a, b]);

  let there: readonly OwnPrompt[] = [b, c];
  let reached = false;
  keepPromptsOn({
    load: async () => (reached ? there : Promise.reject(new Error('offline'))),
    save: async (next) => void (there = next),
  });
  expect(await ownPrompts(library)).toEqual([a, b]);
  reached = true;
  expect(await ownPrompts(library)).toEqual([b, c, a]);
  expect(await ownPrompts(library)).toEqual([b, c, a]);
  await keepPrompts(library, [c]);
  expect(await ownPrompts(library)).toEqual([c]);
});
