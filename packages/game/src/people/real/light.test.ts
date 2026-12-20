/** What hair gives back of the light on it: the colour somebody chose, whichever it is. */
import { describe, expect, it } from 'vitest';

import { hairLight } from './light.ts';

describe('the light in hair', () => {
  it('SCATTERS MORE OF IT THE PALER IT IS, so silver is not slate, and black against the sun is not blonde', () => {
    const black = hairLight('#17110e');
    const brown = hairLight('#6b4226');
    const blonde = hairLight('#b08040');
    const silver = hairLight('#e6e0d2');
    expect(black.scatter).toBeLessThan(0.15);
    expect(brown.scatter).toBeGreaterThan(black.scatter);
    expect(blonde.scatter).toBeGreaterThan(brown.scatter);
    expect(silver.scatter).toBeGreaterThan(0.8);
    for (const one of [black, brown, blonde, silver]) {
      expect(one.scatter).toBeLessThanOrEqual(1);
      expect(one.backlit).toBeLessThanOrEqual(0.7);
    }
  });
});
