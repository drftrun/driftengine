import { describe, expect, it } from 'vitest';

import { personHands } from '../touch/personHands.ts';
import { FRAME, JOINTS, PARTS, at, seenAt, standing, turnOf } from './fixture.ts';
import type { V } from './fixture.ts';
import { HandTurn } from './handTurn.ts';
import { turnInto } from './standing.ts';
import { PersonBody } from '../personBody.ts';
import { Skeleton } from '../skeleton.ts';

const by = (turn: ArrayLike<number>, v: readonly number[]): V => {
  const out = new Float64Array(3);
  turnInto(out, 0, turn, 0, v[0]!, v[1]!, v[2]!);
  return [out[0]!, out[1]!, out[2]!];
};
/** A direction of the body as it was built, in a joint's own frame. */
const own = (joint: string, v: readonly number[]): V => {
  const [x, y, z, w] = turnOf(standing(), joint);
  return by([-x, -y, -z, w], v);
};

describe('a hand that is turned', () => {
  for (const side of ['left', 'right'] as const) {
    const hand = new HandTurn(JOINTS, standing(), PARTS, side);
    const looks = Array.from(personHands(JOINTS, standing(), PARTS)[side].palm!);
    const wrist = seenAt(standing(), at(0, 0, 0), `${side}Hand`);
    const root = seenAt(standing(), at(0, 0, 0), `${side}Fingers`);
    const points = root.map((x, c) => x - wrist[c]!) as unknown as V;

    it(`LOOKS WITH ITS PALM WHERE IT IS TOLD AND POINTS WITH ITS FINGERS THE OTHER WAY SAID, the ${side} one`, () => {
      const turn = hand.turn(
        [0, -1, 0],
        [side === 'left' ? 0.4 : -0.4, 0.3, 1],
        new Float64Array(4),
      );
      const palm = by(turn, own(`${side}Hand`, looks));
      expect(palm[1]).toBeCloseTo(-1, 2);
      const fingers = by(turn, own(`${side}Hand`, points));
      /* Along what was said, as far as that is square to the palm. */
      expect(fingers[2]).toBeGreaterThan(0.06);
      expect(Math.abs(fingers[1])).toBeLessThan(0.02);
    });

    it(`and has a rail in its palm and not at its wrist, the ${side} one`, () => {
      const palm = [0, -1, 0];
      const turn = hand.turn(palm, [0, 0, 1], new Float64Array(4));
      const rail = [0.3, 0.9, 0.2];
      const at0 = hand.wrist(rail, palm, 0.02, turn, new Float64Array(3));
      const middle = by(turn, own(`${side}Hand`, points)).map((x, c) => at0[c]! + x * 0.8);
      /* Over it by half of what it is thick and the flesh of a palm, and right over it. */
      expect(middle[1] - rail[1]!).toBeGreaterThan(0.02);
      expect(middle[1] - rail[1]!).toBeLessThan(0.05);
      expect(Math.hypot(middle[0]! - rail[0]!, middle[2]! - rail[2]!)).toBeLessThan(0.012);
    });
  }

  it('IS WHAT A PERSON IS SENT WITH: their palm is on the rail, whichever way they stand', () => {
    const skeleton = new Skeleton([...JOINTS], new Float32Array(JOINTS.length * 16));
    const person = new PersonBody(skeleton, { person: PARTS, rest: standing() });
    for (const yaw of [0, 2.2]) {
      const m = at(4, -3, yaw);
      const [c, s] = [Math.cos(yaw), Math.sin(yaw)];
      const rail = [4 + 0.3 * c + 0.25 * s, 0.95, -3 - 0.3 * s + 0.25 * c];
      const ahead = [s, 0, c];
      person.placed();
      for (let k = 0; k < 40; k += 1) {
        person.pose.rotation.set(standing().rotation);
        person.pose.translation.set(standing().translation);
        person.reach('left', rail, { palm: [0, -1, 0], fingers: ahead, thick: 0.018 });
        person.show(m, FRAME, { stands: true });
      }
      const drawn = person.shown;
      const wrist = seenAt(drawn, m, 'leftHand');
      const fingers = seenAt(drawn, m, 'leftFingers');
      const middle = wrist.map((x, i) => x + (fingers[i]! - x) * 0.8);
      expect(Math.hypot(...middle.map((x, i) => x - rail[i]!)), `${yaw}`).toBeLessThan(0.06);
      expect(wrist[1]).toBeGreaterThan(rail[1]! + 0.01);
      /* And its fingers are round it: bent down over the far side from how they were built. */
      const bent = turnOf(drawn, 'leftFingers');
      const flat = turnOf(standing(), 'leftFingers');
      expect(Math.abs(bent.reduce((sum, x, i) => sum + x * flat[i]!, 0)), `${yaw}`).toBeLessThan(
        0.995,
      );
    }
  });
});
