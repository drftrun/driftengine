import { describe, expect, it } from 'vitest';

import { Skeleton } from '../skeleton.ts';
import type { Pose } from '../pose.ts';
import { JOINTS, PARTS, about, at, of, seenAt, standing, turned } from './fixture.ts';
import { OverGround, bodyOutline } from './overGround.ts';
import type { Outline } from './overGround.ts';
import { places, standIn, turnInto, turns } from './standing.ts';

const M = at(0, 0, 0);
/** Flesh round each joint: seven centimetres of it every way, nine round the trunk, three round a hand, and a sole under each foot. */
const FLESH: Outline = JOINTS.map(({ name }) => {
  const by = /hips|spine|chest|head/i.test(name)
    ? 0.09
    : /Hand|Fingers/.test(name)
      ? 0.03
      : /Foot|Toe/.test(name)
        ? 0.025
        : 0.07;
  if (name.endsWith('Foot')) return new Float32Array([0, -0.08, -0.05, 0, 0.05, 0]);
  return new Float32Array([by, 0, 0, -by, 0, 0, 0, by, 0, 0, -by, 0, 0, 0, by, 0, 0, -by]);
});
const over = (): OverGround =>
  new OverGround(new Skeleton([...JOINTS], new Float32Array(JOINTS.length * 16)), PARTS, FLESH);

/** How far under a floor at nought the lowest of some joints' flesh is, in metres. */
function under(pose: Pose, like: RegExp): number {
  standIn(JOINTS, pose);
  let low = Infinity;
  const p = new Float64Array(3);
  JOINTS.forEach(({ name }, j) => {
    if (!like.test(name)) return;
    const points = FLESH[j]!;
    for (let i = 0; i < points.length; i += 3) {
      turnInto(p, 0, turns, j * 4, points[i]!, points[i + 1]!, points[i + 2]!);
      low = Math.min(low, places[j * 3 + 1]! + p[1]!);
    }
  });
  return -low;
}

describe('a body over the ground, by its flesh and not by its joints', () => {
  it('IS LEFT TO THE LAST BIT WHERE NOTHING OF IT IS UNDER', () => {
    const pose = standing();
    expect(over().hold(pose, M)).toBe(false);
    expect([...pose.rotation]).toEqual([...standing().rotation]);
    expect([...pose.translation]).toEqual([...standing().translation]);
  });

  it('COMES UP WHOLE WHERE ITS TRUNK IS UNDER, as somebody lying does', () => {
    const pose = turned(standing(), 'hips', about([1, 0, 0], -Math.PI / 2));
    pose.translation.set([0, 0.03, 0], of('hips') * 3);
    expect(under(pose, /hips|spine|chest|head/)).toBeGreaterThan(0.05);
    over().hold(pose, M);
    expect(under(pose, /./), 'and presses in no farther than flesh gives').toBeLessThan(0.0135);
  });

  it('RAISES A HAND BY ITS OWN ARM, and nothing else of the body', () => {
    const pose = standing();
    /* Down on its haunches with one hand reaching for the floor, and through it. */
    pose.translation[of('hips') * 3 + 1] = 0.9;
    turned(pose, 'chest', about([1, 0, 0], 1.7));
    pose.translation[of('spine') * 3 + 1] = -0.49;
    turned(pose, 'leftUpperArm', about([1, 0, 0], -1.7));
    expect(under(pose, /leftHand|leftFingers/)).toBeGreaterThan(0.02);
    const hips = [...seenAt(pose, M, 'hips')];
    over().hold(pose, M);
    expect(under(pose, /leftHand|leftFingers|leftForearm/)).toBeLessThan(0.0135);
    expect(seenAt(pose, M, 'hips')).toEqual(hips);
  });

  it('KEEPS THE FEET THAT STAND WHERE THEY STOOD WHEN A KNEE BRINGS THE BODY UP', () => {
    const pose = standing();
    /* On one knee, that knee four centimetres into the floor. */
    pose.translation[of('hips') * 3 + 1] = 0.47;
    turned(pose, 'rightThigh', about([1, 0, 0], 0.15));
    turned(pose, 'rightShin', about([1, 0, 0], 1.4));
    turned(pose, 'leftThigh', about([1, 0, 0], -1.55));
    turned(pose, 'leftShin', about([1, 0, 0], 1.5));
    turned(pose, 'leftFoot', about([1, 0, 0], 0.05));
    const foot = seenAt(pose, M, 'leftFoot');
    expect(under(pose, /leftFoot|leftToe/), 'a foot that stands').toBeLessThan(0.0125);
    expect(under(pose, /rightShin/)).toBeGreaterThan(0.02);
    over().hold(pose, M);
    expect(under(pose, /Shin/)).toBeLessThan(0.0135);
    const now = seenAt(pose, M, 'leftFoot');
    for (let c = 0; c < 3; c += 1) expect(now[c]).toBeCloseTo(foot[c]!, 2);
  });

  it('TIPS UP TOES THAT POINT INTO THE FLOOR BEFORE IT LIFTS THE LEG', () => {
    const pose = turned(standing(), 'leftFoot', about([1, 0, 0], 0.3));
    expect(under(pose, /leftToe/)).toBeGreaterThan(0.03);
    const knee = seenAt(pose, M, 'leftShin');
    over().hold(pose, M);
    expect(under(pose, /leftToe|leftFoot/)).toBeLessThan(0.0135);
    const now = seenAt(pose, M, 'leftShin');
    expect(Math.hypot(now[0] - knee[0], now[1] - knee[1], now[2] - knee[2])).toBeLessThan(0.012);
  });

  it('goes by the ground as it is where that is said', () => {
    const pose = standing();
    const high = seenAt(pose, M, 'hips')[1];
    over().hold(pose, M, () => high - 0.05);
    expect(seenAt(pose, M, 'hips')[1]).toBeGreaterThan(high + 0.02);
  });
});

it('AN OUTLINE IS WHAT STICKS OUT FARTHEST OF EACH JOINT’S FLESH, every way, told from the joint', () => {
  /* A box about one joint a metre up, and a point within it that nobody sees. */
  const corners = [-1, 1].flatMap((x) =>
    [-1, 1].flatMap((y) => [-1, 1].map((z) => [x * 0.1, 1 + y * 0.2, z * 0.05])),
  );
  const positions = new Float32Array([...corners.flat(), 0.01, 1, 0]);
  const count = positions.length / 3;
  const joints = new Float32Array(count * 4);
  const weights = new Float32Array(count * 4);
  for (let v = 0; v < count; v += 1) weights[v * 4] = 1;
  const inverseBind = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, -1, 0, 1]);
  const outline = bodyOutline([{ positions, joints, weights }], inverseBind);
  const points = Array.from(outline[0]!);
  expect(points.length / 3).toBe(8);
  expect(Math.max(...points)).toBeCloseTo(0.2, 6);
});
