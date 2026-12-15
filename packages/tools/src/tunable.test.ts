import { describe, expect, it } from 'vitest';
import { tunable, untunable } from './tunable.ts';

/* The studio's part of the page finds them by this and by nothing else, so the name and the shape are a contract. */
const found = (): Map<string, { values: object; about?: object; file?: string }> =>
  (globalThis as unknown as Record<symbol, never>)[Symbol.for('driftengine.tunable')];

describe('values a game lets somebody turn', () => {
  it('are the game’s own object, found by its name, and the newest under it', () => {
    const jump = { height: 2, air: [0, 1, 0] as const };
    expect(tunable('Jump', jump, { about: { height: { max: 8 } }, file: 'a.json' })).toBe(jump);
    expect(found().get('Jump')).toEqual({
      values: jump,
      about: { height: { max: 8 } },
      file: 'a.json',
    });
    expect(found().get('Jump')?.values).toBe(jump);
    const newer = tunable('Jump', { height: 3 });
    expect(found().get('Jump')?.values).toBe(newer);
    expect(untunable('Jump')).toBe(true);
    expect(found().has('Jump')).toBe(false);
  });
});
