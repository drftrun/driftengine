import { expect, test } from 'vitest';

import { resolveConditionals } from './conditionals.ts';

const cut = (source: string, on: boolean): string =>
  resolveConditionals(source, { LAMPS: on }, 'test');

test('a condition keeps its lines, and its opposite keeps them where the name is off', () => {
  const plain = 'a\n#if LAMPS\nb\n#else\nc\n#endif\nd';
  expect(cut(plain, true)).toBe('a\nb\nd');
  expect(cut(plain, false)).toBe('a\nc\nd');
  const opposite = 'a\n#if !LAMPS\nb\n#else\nc\n#endif\nd';
  expect(cut(opposite, true)).toBe('a\nc\nd');
  expect(cut(opposite, false)).toBe('a\nb\nd');
});

test('A NAME NOBODY DEFINED IS AN ERROR AND NOT FALSE, its opposite too', () => {
  expect(() => cut('#if LAMSP\nb\n#endif', true)).toThrow('unknown condition LAMSP');
  expect(() => cut('#if !LAMSP\nb\n#endif', true)).toThrow('unknown condition LAMSP');
});
