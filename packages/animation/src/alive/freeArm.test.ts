import { describe, expect, it } from 'vitest';

import type { Pose } from '../pose.ts';
import { DEG, JOINTS, PARTS, about, at, seenAt, standing, turned } from './fixture.ts';
import type { V } from './fixture.ts';
import { FreeArm } from './freeArm.ts';
import { HandTurn } from './handTurn.ts';

const HERE = at(0, 0, 0);
const free = (side: 'left' | 'right'): FreeArm =>
  new FreeArm(
    [...JOINTS],
    PARTS,
    side,
    standing(),
    new HandTurn([...JOINTS], standing(), PARTS, side),
  );
/** How far ahead of straight down a bone goes and how far out from the body, in degrees. */
const goes = (pose: Pose, side: 'left' | 'right', from: string, to: string): [number, number] => {
  const [a, b] = [seenAt(pose, HERE, side + from), seenAt(pose, HERE, side + to)] as [V, V];
  const [x, y, z] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  return [Math.atan2(z, -y) * DEG, Math.atan2(side === 'left' ? x : -x, -y) * DEG];
};

describe('an arm that is left over', () => {
  it('HANGS AS THE ARMS OF PEOPLE DO WHO ONLY STAND, wherever the movement had it and however their trunk leans', () => {
    for (const side of ['left', 'right'] as const) {
      const pose = standing();
      turned(pose, `${side}UpperArm`, about([1, 0, 0], -1.4));
      turned(pose, `${side}Forearm`, about([1, 0, 0], -0.9));
      turned(pose, 'spine', about([1, 0, 0], 0.6));
      free(side).hangs(pose, 1);
      const [ahead, out] = goes(pose, side, 'UpperArm', 'Forearm');
      expect(ahead).toBeCloseTo(-6, 0);
      expect(out).toBeCloseTo(7, 0);
      const [fore, wide] = goes(pose, side, 'Forearm', 'Hand');
      expect(fore).toBeCloseTo(22, 0);
      expect(wide).toBeCloseTo(9, 0);
      expect(goes(pose, side, 'Hand', 'Fingers')[0]).toBeCloseTo(16, 0);
    }
  });

  it('is left to the last bit by none of it, and goes half of the way by half', () => {
    const pose = turned(standing(), 'leftUpperArm', about([1, 0, 0], -1.4));
    const was = Array.from(pose.rotation);
    free('left').hangs(pose, 0);
    expect(Array.from(pose.rotation)).toEqual(was);
    free('left').hangs(pose, 0.5);
    const [ahead] = goes(pose, 'left', 'UpperArm', 'Forearm');
    expect(ahead).toBeGreaterThan(15);
    expect(ahead).toBeLessThan(65);
  });

  it('LIES ON A THIGH THAT IS LEVEL, over it and by its palm, and on none that hangs', () => {
    const [place, turn] = [new Float64Array(3), new Float64Array(4)];
    expect(free('left').lies(standing(), place, turn)).toBeLessThan(0.01);
    const sits = standing();
    for (const side of ['left', 'right']) {
      turned(sits, `${side}Thigh`, about([1, 0, 0], -1.5));
      turned(sits, `${side}Shin`, about([1, 0, 0], 1.5));
    }
    expect(free('left').lies(sits, place, turn)).toBeGreaterThan(0.99);
    const [hip, knee] = [seenAt(sits, HERE, 'leftThigh'), seenAt(sits, HERE, 'leftShin')];
    expect(place[1]! - (hip[1] + knee[1]) / 2).toBeGreaterThan(0.05);
    expect(place[1]! - (hip[1] + knee[1]) / 2).toBeLessThan(0.14);
    expect(place[2]!).toBeGreaterThan(hip[2] + 0.05);
    expect(place[2]!).toBeLessThan(knee[2]);
  });
});
