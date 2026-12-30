import { expect, test } from 'vitest';

import type { Pose } from '../pose.ts';
import { JOINTS, PARTS, about, far, seenAt, standing, turned, at } from './fixture.ts';
import type { V } from './fixture.ts';
import { ankle, ball, bendLeg, legOf } from './legBend.ts';
import { places, standIn } from './standing.ts';

const LEG = legOf(JOINTS, PARTS.left);
const M = at(0, 0, 0);
/** A leg folded by so many degrees at its knee, its thigh lifted by half of that, and its foot turned out by thirty as anybody's is. */
const folded = (degrees: number): Pose =>
  turned(
    turned(
      turned(standing(), 'leftThigh', about([1, 0, 0], (-degrees * Math.PI) / 360)),
      'leftShin',
      about([1, 0, 0], (degrees * Math.PI) / 180),
    ),
    'leftFoot',
    about([0, 1, 0], Math.PI / 6),
  );
/** That leg bent to where its foot is already, and `up` higher: where its knee is then. */
function knee(degrees: number, up: number): { was: V; is: V } {
  const pose = folded(degrees);
  standIn(JOINTS, pose);
  for (let c = 0; c < 3; c += 1) {
    ball[c] = places[LEG.toe * 3 + c]! + (c === 1 ? up : 0);
    ankle[c] = places[LEG.foot * 3 + c]! + (c === 1 ? up : 0);
  }
  const was = seenAt(pose, M, 'leftShin');
  bendLeg(LEG, pose, 0);
  return { was, is: seenAt(pose, M, 'leftShin') };
}

test('A LEG THAT IS BENT TO WHERE IT IS ALREADY IS LEFT AS IT IS: its knee goes as far as its foot does and not by a hair of where that points', () => {
  for (const degrees of [35, 60, 90]) {
    const { was, is } = knee(degrees, 0);
    expect(far(was, is), `${degrees} degrees`).toBeLessThan(1e-4);
  }
});

test('and one that is nearly straight has its knee ahead for that, more and more, and never all at once', () => {
  let last: number | null = null;
  for (let degrees = 0; degrees <= 40; degrees += 1) {
    const { is, was } = knee(degrees, 0.0005);
    /* Ahead of the line from hip to ankle, which goes straight down here. */
    expect(is[2], `${degrees} degrees`).toBeGreaterThan(was[2] - 0.002);
    const moved = is[2] - was[2];
    if (last !== null && degrees > 4)
      expect(Math.abs(moved - last), `${degrees} degrees`).toBeLessThan(0.002);
    last = moved;
  }
});
