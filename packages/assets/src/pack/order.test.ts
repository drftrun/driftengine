import { expect, test } from 'vitest';

import { followingOrder, outsideFirst } from './order.ts';

/** Two balls, one inside the other, the inner one written first. */
test('WHAT IS OUTSIDE IS DRAWN BEFORE WHAT IT HIDES, whichever was written first', () => {
  const positions: number[] = [];
  const indices: number[] = [];
  const [rings, round] = [24, 48];
  for (const radius of [0.5, 1]) {
    const first = positions.length / 3;
    for (let r = 0; r <= rings; r++) {
      for (let s = 0; s < round; s++) {
        const [up, turn] = [(r / rings) * Math.PI, (s / round) * 2 * Math.PI];
        positions.push(
          radius * Math.sin(up) * Math.cos(turn),
          radius * Math.cos(up),
          radius * Math.sin(up) * Math.sin(turn),
        );
        if (r === rings) continue;
        const a = first + r * round + s;
        const b = first + r * round + ((s + 1) % round);
        indices.push(a, b, a + round, b, b + round, a + round);
      }
    }
  }
  const inner = ((rings + 1) * round) | 0;
  const ordered = followingOrder(Uint32Array.from(indices), positions.length / 3);
  const out = outsideFirst(ordered, Float32Array.from(positions));
  const half = out.length / 2;
  expect(out.length).toBe(indices.length);
  /* A piece is hundreds of triangles, so the two balls part where one piece ends and not to a triangle. */
  const early = out.slice(0, half).filter((v) => v >= inner).length;
  expect(early / half).toBeGreaterThan(0.9);
});
