import { describe, expect, it } from 'vitest';
import { lastStrike, strikePlace, strikeTime } from './lightning.ts';

describe('a storm’s lightning', () => {
  it('STRIKES ABOUT AS OFTEN AS ASKED, never two at once, and the same for every clock that asks', () => {
    /* Six a minute is one every ten seconds: an hour holds 360, give or take the one at each end. */
    expect(lastStrike(3600, 6)).toBeGreaterThanOrEqual(358);
    expect(lastStrike(3600, 6)).toBeLessThanOrEqual(361);
    for (let n = 0; n < 500; n += 1)
      expect(strikeTime(n + 1, 6) - strikeTime(n, 6)).toBeGreaterThanOrEqual(2);
    /* The last one at a strike's own moment is that strike, and a hair before it the one before. */
    const at = strikeTime(42, 6);
    expect(lastStrike(at, 6)).toBe(42);
    expect(lastStrike(at - 1e-6, 6)).toBe(41);
  });

  it('strikes nowhere when asked for none, and far enough off to be weather', () => {
    expect(lastStrike(100, 0)).toBe(-1);
    for (let n = 0; n < 100; n += 1) {
      const { distance } = strikePlace(n);
      expect(distance).toBeGreaterThanOrEqual(45);
      expect(distance).toBeLessThanOrEqual(115);
    }
  });
});
