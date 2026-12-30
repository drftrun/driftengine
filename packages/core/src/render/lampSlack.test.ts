import { expect, test } from 'vitest';

import { LAMP_SLACK_SHIFT, LAMP_SLACK_STEP, lampSlackBits } from './lampSlack.ts';
import { OCTAHEDRAL_EDGE } from './pointShadowArray.ts';
import { octDecode, octEncode } from './shaders/octahedral.ts';

/*
 * What a lamp's map is asked and what it answers about are a texel's corner apart, twice: in the map it is kept in and in the face it was drawn in. The shader
 * lets a surface be off by that and no more, so a number too small is a surface dotted with its own shadow, and one too big a foot without one.
 */
test("A LAMP'S MAP IS NEVER ASKED ABOUT A PLACE FARTHER OFF THAN ITS SLACK SAYS, nor by much nearer", () => {
  /* The same places every time. */
  let seed = 7;
  const next = (): number => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (const face of [256, 512, 1024]) {
    const slack = (lampSlackBits(face) >> LAMP_SLACK_SHIFT) * LAMP_SLACK_STEP;
    let worst = 0;
    for (let k = 0; k < 40_000; k += 1) {
      const asked = [next() * 2 - 1, next() * 2 - 1, next() * 2 - 1] as [number, number, number];
      const long = Math.hypot(...asked);
      if (long < 0.1) continue;
      const uv = octEncode(...asked, [0, 0]);
      const kept = octDecode(
        (Math.floor((uv[0] as number) * OCTAHEDRAL_EDGE) + 0.5) / OCTAHEDRAL_EDGE,
        (Math.floor((uv[1] as number) * OCTAHEDRAL_EDGE) + 0.5) / OCTAHEDRAL_EDGE,
        [0, 0, 0],
      );
      /* The face it was drawn in: the way it points most, and the middle of the texel it falls in there. */
      const most = Math.max(...[0, 1, 2].map((q) => Math.abs(kept[q] as number)));
      const drawn = [0, 1, 2].map((q) => {
        const at = (kept[q] as number) / most;
        return Math.abs(at) >= 1 ? at : ((Math.floor(((at + 1) / 2) * face) + 0.5) / face) * 2 - 1;
      });
      const dot = [0, 1, 2].reduce(
        (sum, q) => sum + (asked[q] as number) * (drawn[q] as number),
        0,
      );
      worst = Math.max(worst, Math.acos(Math.min(1, dot / (long * Math.hypot(...drawn)))));
    }
    expect(worst, `faces of ${face}`).toBeLessThan(slack);
    expect(worst, `faces of ${face}, and the slack is no guess`).toBeGreaterThan(slack * 0.6);
  }
});
