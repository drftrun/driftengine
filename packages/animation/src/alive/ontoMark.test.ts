import { describe, expect, it } from 'vitest';

import type { Pose } from '../pose.ts';
import { Skeleton } from '../skeleton.ts';
import { ArmReach } from './armReach.ts';
import { FRAME, JOINTS, PARTS, about, at, far, seenAt, standing, turned } from './fixture.ts';
import type { V } from './fixture.ts';
import { OntoMark } from './ontoMark.ts';

const M = at(0, 0, 0);
const skeleton = (): Skeleton => new Skeleton([...JOINTS], new Float32Array(JOINTS.length * 16));
/** A blow that is out after a third of a second and back after two: how the arm is so many seconds into it. */
const LANDS = 1 / 3;
const blow = (sec: number): Pose => {
  const out = Math.sin(Math.PI * Math.min(1, sec / (2 * LANDS)));
  return turned(
    turned(standing(), 'leftUpperArm', about([1, 0, 0], -1.35 * out)),
    'leftForearm',
    about([1, 0, 0], -1.6 * (1 - out) - 0.1),
  );
};
const kick = (sec: number): Pose => {
  const out = Math.sin(Math.PI * Math.min(1, sec / (2 * LANDS)));
  return turned(standing(), 'leftThigh', about([1, 0, 0], -1.5 * out));
};
function strikes(
  one: OntoMark,
  does: (sec: number) => Pose,
  tip: string,
  mark: V | ((sec: number) => V),
): V[] {
  one.begin(seenAt(does(LANDS), M, tip));
  return Array.from({ length: 41 }, (_, k) => {
    const sec = k * FRAME;
    const pose = does(sec);
    one.step(pose, typeof mark === 'function' ? mark(sec) : mark, LANDS - sec, FRAME);
    return seenAt(pose, M, tip);
  });
}
const FIST = seenAt(blow(LANDS), M, 'leftHand');

describe('a blow bent onto its mark', () => {
  it('LANDS AT THE HEIGHT AND ON THE SIDE OF WHAT IT IS FOR, and goes no nearer to it than it was made to', () => {
    const higher: V = [FIST[0] - 0.12, FIST[1] + 0.13, FIST[2] + 0.3];
    const seen = strikes(
      new OntoMark({ arm: new ArmReach(skeleton(), PARTS, 'left', standing()) }),
      blow,
      'leftHand',
      higher,
    );
    const lands = seen[20]!;
    /* Beside where it would have gone by as much as the mark is, the way the arm points. */
    const way = [FIST[0] - 0.18, FIST[2]] as const;
    const beside = (p: V): number => ((p[0] - 0.18) * way[1] - p[2] * way[0]) / Math.hypot(...way);
    expect(beside(lands)).toBeCloseTo(beside(higher), 1);
    expect(Math.abs(beside(higher))).toBeGreaterThan(0.12);
    expect(Math.abs(lands[1] - higher[1])).toBeLessThan(0.02);
    expect(Math.abs(lands[2] - FIST[2])).toBeLessThan(0.05);
    /* Nor is it held back from one who is nearer, the way it goes. */
    const one = new OntoMark({ arm: new ArmReach(skeleton(), PARTS, 'left', standing()) });
    const near: V = [0.18 + way[0] * 0.6, FIST[1] + 0.05, way[1] * 0.6];
    expect(
      far(strikes(one, blow, 'leftHand', near)[20]!, [FIST[0], near[1], FIST[2]]),
    ).toBeLessThan(0.03);
    /* Before it is on its way and after it is back it is the blow it was made as. */
    expect(far(seen[2]!, seenAt(blow(2 * FRAME), M, 'leftHand'))).toBeLessThan(0.002);
    expect(far(seen[40]!, seenAt(blow(40 * FRAME), M, 'leftHand'))).toBeLessThan(0.002);
  });

  it('IS BENT ONLY SO FAR, so nobody strikes round a corner', () => {
    const away: V = [FIST[0] + 0.9, FIST[1] - 0.6, FIST[2]];
    const seen = strikes(
      new OntoMark({ arm: new ArmReach(skeleton(), PARTS, 'left', standing()), most: 0.2 }),
      blow,
      'leftHand',
      away,
    );
    expect(far(seen[20]!, FIST)).toBeLessThan(0.21);
    expect(far(seen[20]!, FIST)).toBeGreaterThan(0.12);
  });

  it('GOES AFTER A MARK THAT MOVES WITHOUT A LEAP, and holds to where it was once it has landed', () => {
    const one = new OntoMark({ arm: new ArmReach(skeleton(), PARTS, 'left', standing()) });
    const near: V = [FIST[0], FIST[1] + 0.1, FIST[2]];
    const seen = strikes(one, blow, 'leftHand', (sec) =>
      sec < 0.25 ? near : [near[0] - 0.15, near[1] - 0.2, near[2]],
    );
    const plain = Array.from({ length: 41 }, (_, k) => seenAt(blow(k * FRAME), M, 'leftHand'));
    for (let k = 1; k < 41; k += 1)
      expect(far(seen[k]!, seen[k - 1]!) - far(plain[k]!, plain[k - 1]!), `${k}`).toBeLessThan(
        0.05,
      );
  });

  it('BENDS A KICK BY ITS HIP AND ITS KNEE, with the foot held as it was', () => {
    const foot = seenAt(kick(LANDS), M, 'leftFoot');
    const mark: V = [foot[0] - 0.06, foot[1] - 0.16, foot[2]];
    const one = new OntoMark({
      skeleton: skeleton(),
      root: 'leftThigh',
      mid: 'leftShin',
      tip: 'leftFoot',
    });
    const seen = strikes(one, kick, 'leftFoot', mark);
    expect(far(seen[20]!, mark)).toBeLessThan(0.06);
    expect(far(seen[0]!, seenAt(standing(), M, 'leftFoot'))).toBeLessThan(0.001);
    const toes = (pose: Pose): V => {
      const [foot, toe] = [seenAt(pose, M, 'leftFoot'), seenAt(pose, M, 'leftToe')];
      return toe.map((x, c) => x - foot[c]!) as V;
    };
    const pose = kick(LANDS);
    one.begin(foot);
    one.step(pose, mark, 0, FRAME);
    expect(far(toes(pose), toes(kick(LANDS)))).toBeLessThan(0.002);
  });
});
