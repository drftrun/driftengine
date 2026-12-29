import { describe, expect, it } from 'vitest';

import { posed, somebody } from './fixture.ts';
import type { ApartBody } from './keptApart.ts';
import { KeptApart } from './keptApart.ts';

/** Two of them side by side in each other's coats, and how far each is drawn from where they stand once it has come. */
function drawn(weights: readonly [number, number], gap = 0.2): [number, number] {
  const both = weights.map((weight, i): ApartBody => {
    const { touch, skeleton } = somebody();
    skeleton.applyPose(posed({}));
    return {
      touch,
      at: new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, i * gap, 0, 0, 1]),
      weight,
    };
  }) as [ApartBody, ApartBody];
  const apart = new KeptApart();
  for (let k = 0; k < 30; k += 1) {
    both.forEach((one, i) => (one.at[12] = i * gap));
    apart.step(both[0], both[1], 1 / 60);
  }
  return [-(both[0].at[12] as number), (both[1].at[12] as number) - gap];
}

describe('two who stand in one place', () => {
  it('ARE DRAWN OUT OF EACH OTHER, the lighter of them farther, and who weighs nothing here not at all', () => {
    const [one, two] = drawn([1, 1]);
    expect(one).toBeGreaterThan(0.03);
    expect(two).toBeCloseTo(one, 3);
    const [heavy, light] = drawn([3, 1]);
    expect(light / heavy).toBeCloseTo(3, 1);
    expect(heavy + light).toBeCloseTo(one + two, 2);
    const [wall, all] = drawn([0, 1]);
    expect(wall).toBeCloseTo(0, 6);
    expect(all).toBeCloseTo(one + two, 2);
  });

  it('and not where nothing of either is in the other', () => {
    for (const by of drawn([1, 1], 1.2)) expect(by).toBeCloseTo(0, 6);
  });
});
