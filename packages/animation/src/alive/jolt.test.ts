import { describe, expect, it } from 'vitest';

import type { Pose } from '../pose.ts';
import { DEG, JOINTS, PARTS, apart, at, far, of, seenAt, standing } from './fixture.ts';
import type { Q, V } from './fixture.ts';
import { Jolt } from './jolt.ts';
import { standIn, turns } from './standing.ts';

const M = at(0, 0, 0);
const jolt = (): Jolt => {
  const one = new Jolt(JOINTS, PARTS);
  one.apply(standing(), M);
  return one;
};
const turn = (pose: Pose, name: string): Q => {
  standIn(JOINTS, pose);
  return Array.from(turns.subarray(of(name) * 4, of(name) * 4 + 4)) as Q;
};
/** What is seen of it for so long, a picture after the other. */
function after(one: Jolt, seconds: number, rate = 60, m = M): Pose[] {
  return Array.from({ length: Math.round(seconds * rate) }, () => {
    const pose = standing();
    one.step(1 / rate);
    one.apply(pose, m);
    return pose;
  });
}
const headOff = (pose: Pose): number =>
  seenAt(pose, M, 'head')[2] - seenAt(standing(), M, 'head')[2];
const most = (all: readonly number[]): number =>
  all.reduce((a, b) => (Math.abs(b) > Math.abs(a) ? b : a), 0);
const FACE: V = [0, 1.56, 0.1];
const BELLY: V = [0, 1.12, 0.11];

describe('a blow that runs through somebody', () => {
  it('THROWS A HEAD BACK THAT IS STRUCK IN THE FACE, soon, and lets it come back by itself', () => {
    const one = jolt();
    one.hit(FACE, [0, 0, -1]);
    const seen = after(one, 1.5);
    const offs = seen.map(headOff);
    const peak = most(offs);
    expect(peak).toBeLessThan(-0.05);
    expect(offs.indexOf(peak) / 60).toBeLessThan(0.16);
    expect(
      apart(turn(seen[offs.indexOf(peak)]!, 'head'), turn(standing(), 'head')),
    ).toBeGreaterThan(20);
    expect(Math.abs(offs.at(-1)!)).toBeLessThan(0.002);
    expect(one.isMoving).toBe(false);
  });

  it('FOLDS SOMEBODY OVER A BLOW TO THE BELLY, and their knees give, with their feet where they were', () => {
    const one = jolt();
    one.hit(BELLY, [0, 0, -1]);
    const seen = after(one, 0.3);
    /* And over one to the small of the back the other way, so it is the blow and not only their knees. */
    const behind = jolt();
    behind.hit([0, 1.12, -0.11], [0, 0, 1]);
    expect(most(seen.map(headOff)) - most(after(behind, 0.3).map(headOff))).toBeGreaterThan(0.08);
    expect(Math.min(...seen.map((pose) => seenAt(pose, M, 'hips')[1]))).toBeLessThan(0.885);
    for (const pose of seen)
      for (const foot of ['leftToe', 'rightToe', 'leftFoot'])
        expect(far(seenAt(pose, M, foot), seenAt(standing(), M, foot))).toBeLessThan(0.002);
  });

  it('TURNS THEM THE WAY A BLOW FROM A SIDE WAS GOING', () => {
    for (const side of [1, -1]) {
      const one = jolt();
      /* A hook to the jaw: from their left to their right, at the front of the head. */
      one.hit([0.05 * side, 1.52, 0.1], [-side, 0, 0]);
      const [x, y, z, w] = turn(after(one, 0.1).at(-1)!, 'head');
      const ahead = [2 * (x * z + w * y), 2 * (y * z - w * x), 1 - 2 * (x * x + y * y)];
      expect(Math.atan2(ahead[0]!, ahead[2]!) * DEG * side).toBeLessThan(-8);
    }
  });

  it('GOES INTO AN ARM THAT IS STRUCK FIRST, and through it into the rest of them', () => {
    const one = jolt();
    one.hit([0.3, 1.0, 0.06], [0, 0, -1]);
    const seen = after(one, 0.12).at(-1)!;
    const moved = (name: string) => far(seenAt(seen, M, name), seenAt(standing(), M, name));
    expect(moved('leftHand')).toBeGreaterThan(0.08);
    expect(moved('leftHand')).toBeGreaterThan(moved('rightHand') * 2);
    expect(moved('head')).toBeGreaterThan(0.004);
    expect(moved('head')).toBeLessThan(0.05);
  });

  it('DOES NOT ADD UP: ten blows at once bend nobody farther than the heaviest does', () => {
    const [one, ten] = [jolt(), jolt()];
    one.hit(FACE, [0, 0, -9]);
    for (let k = 0; k < 10; k += 1) ten.hit(FACE, [0, 0, -1.5]);
    const single = most(after(one, 0.5).map(headOff));
    expect(most(after(ten, 0.5).map(headOff)) / single).toBeLessThan(1.05);
    /* Nor one after another, which finds them bent already. */
    const row = jolt();
    const offs = Array.from({ length: 40 }, (_, k) => {
      if (k % 3 === 0) row.hit(FACE, [0, 0, -1.5]);
      return headOff(after(row, 1 / 60)[0]!);
    });
    expect(most(offs) / single).toBeLessThan(1.15);
  });

  it('IS THE SAME AT THIRTY PICTURES A SECOND AND AT A HUNDRED AND FORTY FOUR', () => {
    const [slow, fast] = [30, 120].map((rate) => {
      const one = jolt();
      one.hit(FACE, [0.4, 0, -0.9]);
      return after(one, 0.5, rate).map(headOff);
    });
    slow!.forEach((x, k) => expect(x).toBeCloseTo(fast![k * 4 + 3]!, 4));
  });

  it('GIVES AT THE KNEES WHERE THEY COME DOWN FROM A HEIGHT, by how fast, and stands up out of it', () => {
    const drop = (speed: number): number => {
      const one = jolt();
      one.land(speed);
      return Math.min(...after(one, 1.5).map((pose) => seenAt(pose, M, 'hips')[1])) - 0.9;
    };
    expect(drop(1)).toBeGreaterThan(-0.05);
    expect(drop(4)).toBeLessThan(-0.1);
    expect(drop(20)).toBeGreaterThan(-0.3);
  });

  it('GOES THE WAY IT WENT IN THE WORLD, whichever way they look, and along the floor for who lies on it', () => {
    const turned = at(2, 3, 1.2);
    const one = new Jolt(JOINTS, PARTS);
    one.apply(standing(), turned);
    one.hit([2, 1.55, 3], [1, 0, 0]);
    const was = seenAt(standing(), turned, 'head');
    const now = seenAt(after(one, 0.1, 60, turned).at(-1)!, turned, 'head');
    expect(now[0] - was[0]).toBeGreaterThan(0.03);
    expect(Math.abs(now[2] - was[2])).toBeLessThan(0.02);
    /* On their back with their head to −z. */
    const lying = [1, 0, 0, 0, 0, 0, -1, 0, 0, 1, 0, 0, 0, 0.1, 0, 1];
    const down = new Jolt(JOINTS, PARTS);
    down.apply(standing(), lying);
    down.hit([0, 0.1, -1.5], [1, 0, 0]);
    const lay = seenAt(standing(), lying, 'head');
    const lies = seenAt(after(down, 0.1, 60, lying).at(-1)!, lying, 'head');
    expect(lies[0] - lay[0]).toBeGreaterThan(0.02);
    expect(Math.abs(lies[1] - lay[1])).toBeLessThan(0.01);
  });

  it('LEAVES A POSE TO THE LAST BIT WHERE THERE IS NOTHING OF ONE', () => {
    const pose = standing();
    jolt().apply(pose, M);
    expect([...pose.rotation]).toEqual([...standing().rotation]);
    expect([...pose.translation]).toEqual([...standing().translation]);
  });
});
