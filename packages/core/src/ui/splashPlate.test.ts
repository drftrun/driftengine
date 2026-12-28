import { expect, test } from 'vitest';

import { plateInside, splashPlate, writeSplash } from './splashPlate.ts';

/** As much of an element as a plate is written with. */
class Piece {
  readonly attributes = new Map<string, string>();
  readonly properties = new Map<string, string>();
  textContent = '';
  readonly style = {
    setProperty: (name: string, value: string): void => void this.properties.set(name, value),
  };
  constructor(private readonly inside: Record<string, Piece> = {}) {}
  setAttribute(name: string, value: string): void {
    this.attributes.set(name, value);
  }
  removeAttribute(name: string): void {
    this.attributes.delete(name);
  }
  hasAttribute(name: string): boolean {
    return this.attributes.has(name);
  }
  querySelector(name: string): Piece | null {
    return this.inside[name] ?? null;
  }
}

const plate = () => {
  const line = new Piece();
  const words = new Piece();
  const whole = new Piece({ '.drift-splash-line': line, '.drift-splash-words': words });
  return { line, words, whole: whole as unknown as HTMLElement, piece: whole };
};

test('A PAGE THAT DRAWS THE BADGE ITSELF DRAWS THE SAME ONE, and its words are words', () => {
  const html = splashPlate('Tom & Jerry <3');
  expect(html).toContain(plateInside().slice(0, 4000));
  expect(html).toContain('data-drift-plate');
  expect(html).toContain('>Tom &#38; Jerry &#60;3<');
  /* A lockup that said `:root` would set the colour of the page it is written into. */
  expect(html).not.toContain(':root');
});

test('what is said is written, and what is not said stays', () => {
  const { line, words, whole } = plate();
  writeSplash(whole, { words: 'Downloading', done: 0.254 });
  expect([words.textContent, line.attributes.get('aria-valuenow')]).toEqual(['Downloading', '25']);
  expect(line.properties.get('--drift-splash-done')).toBe('0.254');
  writeSplash(whole, { done: 7 });
  expect([words.textContent, line.attributes.get('aria-valuenow')]).toEqual(['Downloading', '100']);
  /* Nobody can say how long, so it sweeps. */
  writeSplash(whole, { words: 'Starting', done: null });
  expect([words.textContent, line.attributes.has('aria-valuenow')]).toEqual(['Starting', false]);
});

test('THE BAR LOOKS AS IT IS TOLD, a part of it at a time', () => {
  const { whole, piece } = plate();
  writeSplash(whole, { bar: { color: '#f5a524', width: 'min(420px, 60vw)' } });
  writeSplash(whole, { bar: { height: '6px' } });
  expect(Object.fromEntries(piece.properties)).toEqual({
    '--drift-splash-bar': '#f5a524',
    '--drift-splash-width': 'min(420px, 60vw)',
    '--drift-splash-height': '6px',
  });
});

test('A REASON STAYS SAID: files that were still on their way do not write over it', () => {
  const { words, whole } = plate();
  writeSplash(whole, { words: 'cover.png did not load', failed: true });
  writeSplash(whole, { words: 'Downloading 44 of 48 MB', done: 0.9 });
  expect(words.textContent).toBe('cover.png did not load');
  expect(words.attributes.get('role')).toBe('alert');
  writeSplash(whole, { words: 'and there is no room for it', failed: true });
  expect(words.textContent).toBe('and there is no room for it');
});
