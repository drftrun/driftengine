import { describe, expect, it } from 'vitest';
import { dragged, numberAt } from './base.ts';

const at = (line: string): string | null => {
  const place = line.indexOf('|');
  return numberAt(line.replace('|', ''), place)?.text ?? null;
};

describe('a number dragged in code', () => {
  it('is a number, and not the digits of a name, of a colour or of a path', () => {
    expect(at('speed: 12|.5,')).toBe('12.5');
    expect(at('x = -|3;')).toBe('-3');
    expect(at('a - |1')).toBe('1');
    expect(at('a[0] -|1')).toBe('1');
    expect(at('[|-2, 4]')).toBe('-2');
    expect(at('1e-|3')).toBe('1e-3');
    for (const none of ['vec|3', '#ff0|044', 'a.b2|', 'x_1|2', 'pla|in'])
      expect([none, at(none)]).toEqual([none, null]);
  });

  it('keeps the places it was written with, and goes by a step of its own size', () => {
    expect(dragged('0.50', 3)).toBe('0.53');
    expect(dragged('2', 1)).toBe('3');
    expect(dragged('240', -2)).toBe('220');
    expect(dragged('0', 5)).toBe('5');
    expect(dragged('-1.5', 2)).toBe('-1.3');
  });
});
