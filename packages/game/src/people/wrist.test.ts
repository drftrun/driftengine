import { describe, expect, it } from 'vitest';

import { bodyOf } from './body.ts';
import { rigOfLook } from './figure.ts';
import { personLook } from './look.ts';
import { indexOf } from './rig.ts';

/** How thick somebody's arm is so far past the wrist, in metres, looked at from the ways all round it: the skin that is outermost there. */
function thick(look: ReturnType<typeof personLook>): (past: number, way: number) => number {
  const rig = rigOfLook(look);
  const skins = bodyOf(rig, look).layers.filter((layer) => layer.skin === true);
  const elbow = rig.at[indexOf('leftLowerArm')]!;
  const wrist = rig.at[indexOf('leftHand')]!;
  const d = wrist.map((x, c) => x - elbow[c]!);
  const long = Math.hypot(...d);
  const [ax, ay] = [d[0]! / long, d[1]! / long];
  return (past, way) => {
    const [c, s] = [Math.cos(way), Math.sin(way)];
    const from = [wrist[0] + ax * past, wrist[1] + ay * past, wrist[2]];
    for (let r = 0.05; r > 0.01; r -= 0.0001)
      if (
        skins.some(({ field, low, high }) => {
          const p = [from[0]! - ay * c * r, from[1]! + ax * c * r, from[2]! + s * r] as const;
          return p.every((x, k) => x > low[k]! && x < high[k]!) && field(...p) < 0;
        })
      )
        return r;
    return 0;
  };
}

describe('a wrist', () => {
  for (const build of [0, 1])
    it(`HAS NO RIM ROUND IT where the hand begins and the forearm ends, ${build === 0 ? 'thin' : 'broad'} as they are`, () => {
      const at = thick(personLook({ muscle: build, build }));
      for (let way = 0; way < Math.PI * 2; way += Math.PI / 6)
        for (let past = -0.07; past < 0.004; past += 0.001) {
          const step = at(past + 0.001, way) - at(past, way);
          expect(Math.abs(step), `${(past * 1000).toFixed(0)} mm, ${way.toFixed(1)}`).toBeLessThan(
            0.001,
          );
        }
    });
});
