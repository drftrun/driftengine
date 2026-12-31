import { describe, expect, it } from 'vitest';

import { JointLimits } from '../limits.ts';
import { personLimits } from '../personLimits.ts';
import type { Pose } from '../pose.ts';
import { Skeleton } from '../skeleton.ts';
import { FRAME, JOINTS, PARTS, about, at, copy, far, seenAt, standing, turned } from './fixture.ts';
import type { V } from './fixture.ts';
import { body } from '../fit/fixture.ts';
import { OnEdge } from './onEdge.ts';
import type { Edge } from './onEdge.ts';

const skeleton = (): Skeleton => new Skeleton([...JOINTS], new Float32Array(JOINTS.length * 16));
const climber = (): OnEdge => new OnEdge(skeleton(), PARTS, standing());
/* A ledge two metres up, its lip at z = 3, that is climbed along +z. */
const EDGE: Edge = { at: [1, 2, 3], out: [0, 0, -1] };
/** Where a game has a body that hangs there, and one that stands on it. */
const under = (one: OnEdge, x = 1): number[] => at(x, 3 - one.clear, 0, 2 - one.hangs);
/** How high an ankle is over a sole that is down. */
const SOLE = seenAt(standing(), at(0, 0, 0), 'leftFoot')[1];
/** How far in over the edge a place is and how high over it. */
const told = ([, y, z]: V): readonly [d: number, h: number] => [z - 3, y - 2];

/** How far the joint that is farthest past where a body goes is past it, in degrees. */
const limits = new JointLimits(
  [...JOINTS],
  standing(),
  personLimits([...JOINTS], standing(), PARTS),
);
const past = (pose: Pose): readonly [number, string] => {
  limits.apply(copy(pose));
  const most = Math.max(...limits.past);
  return [most, `${JOINTS[limits.past.indexOf(most)]?.name} by ${most.toFixed(0)}`];
};

/** How near two bones come to each other. */
const between = (a: V, b: V, c: V, d: V): number => {
  const on = (p: V, q: V, t: number): V => p.map((x, i) => x + (q[i]! - x) * t) as unknown as V;
  let near = Infinity;
  for (let i = 0; i <= 8; i += 1)
    for (let j = 0; j <= 8; j += 1) near = Math.min(near, far(on(a, b, i / 8), on(c, d, j / 8)));
  return near;
};

describe('somebody at an edge', () => {
  it('HANGS BY BOTH HANDS, ON IT AND NOT NEAR IT, with nothing of them in the wall', () => {
    const one = climber();
    let pose = standing();
    for (let k = 0; k < 40; k += 1)
      one.hang((pose = standing()), under(one), EDGE, FRAME, { weight: 1, hasWall: true });
    const m = under(one);
    expect(...past(pose)).toBeLessThan(2);
    for (const side of ['left', 'right']) {
      const [d, h] = told(seenAt(pose, m, `${side}Hand`));
      expect(Math.abs(d + 0.05), side).toBeLessThan(0.03);
      expect(h).toBeGreaterThan(-0.14);
      expect(h).toBeLessThan(0);
      for (const joint of ['Shin', 'Foot', 'Toe', 'Forearm'])
        expect(told(seenAt(pose, m, side + joint))[0], joint).toBeLessThan(-0.02);
      /* Its feet are against the wall. */
      expect(told(seenAt(pose, m, `${side}Toe`))[0]).toBeGreaterThan(-0.12);
    }
    expect(seenAt(pose, m, 'leftHand')[0]).toBeGreaterThan(seenAt(pose, m, 'rightHand')[0] + 0.25);
  });

  it('GOES ALONG IT HAND OVER HAND: one holds while the other goes, and none slides', () => {
    const one = climber();
    let was: V[] | null = null;
    let both = 0;
    let moved = 0;
    for (let k = 0; k < 180; k += 1) {
      const m = under(one, 1 + 0.5 * k * FRAME);
      const pose = standing();
      one.hang(pose, m, EDGE, FRAME, { weight: 1, hasWall: false });
      const now = [seenAt(pose, m, 'leftHand'), seenAt(pose, m, 'rightHand')];
      if (was !== null && k > 2) {
        const [l, r] = now.map((p, i) => far(p, was![i]!)) as [number, number];
        if (l > 0.002 && r > 0.002) both += 1;
        moved += l + r;
        expect(Math.max(l, r)).toBeLessThan(0.05);
      }
      was = now;
    }
    expect(both).toBe(0);
    expect(moved).toBeGreaterThan(2);
  });

  it('GETS UP ON TO IT, with a hand that holds and a foot that is down where they are, whatever the game does with the body', () => {
    const one = climber();
    let pose = standing();
    for (let k = 0; k < 20; k += 1)
      one.hang((pose = standing()), under(one), EDGE, FRAME, { weight: 1, hasWall: true });
    /* Over the edge with its fingers, and not up in the air beside it. */
    const [hung, fingers] = ['leftHand', 'leftFingers'].map((name) =>
      told(seenAt(pose, under(one), name)),
    );
    expect(fingers![1] - hung![1]).toBeGreaterThan(0.04);
    one.begin(under(one), EDGE);
    const seen: { t: number; m: number[]; pose: Pose }[] = [];
    for (let k = 0; k <= 90; k += 1) {
      const t = k / 90;
      /* The body goes from under it to upon it in a way of its own, up first. */
      const up = Math.min(1, t * 1.5);
      const over = Math.max(0, t * 2 - 1);
      const m = at(1, 3 - one.clear + (one.clear + one.stands) * over, 0, 2 - one.hangs * (1 - up));
      const now = standing();
      one.climb(now, m, EDGE, t);
      seen.push({ t, m, pose: copy(now) });
    }
    const place = (k: number, name: string): V => seenAt(seen[k]!.pose, seen[k]!.m, name);
    /* From where it hung. */
    expect(far(place(0, 'leftHand'), seenAt(pose, under(one), 'leftHand'))).toBeLessThan(0.01);
    /* Both hands hold until that foot is down. They go in between their legs before it comes up, on the stone, and stay there. */
    for (const hand of ['leftHand', 'rightHand']) {
      for (let k = 1; k <= 51; k += 1)
        expect(far(place(k, hand), place(k - 1, hand)), `${hand} ${k}`).toBeLessThan(
          k > 30 && k < 42 ? 0.045 : 0.025,
        );
      for (let k = 42; k <= 51; k += 1) {
        expect(far(place(k, hand), place(51, hand)), `${hand} ${k}`).toBeLessThan(0.02);
        /* A wrist over a palm that is on the stone, and not one in the air. */
        expect(Math.abs(told(place(k, hand))[1] - 0.04), `${hand} ${k}`).toBeLessThan(0.012);
      }
    }
    /* A foot that is on top stays where it was put, all the way and not from one picture to the next. */
    const lead = one.lead;
    for (let k = 53; k < 90; k += 1)
      expect(far(place(k, `${lead}Foot`), place(90, `${lead}Foot`)), `${k}`).toBeLessThan(0.008);
    for (let k = 1; k <= 90; k += 1) {
      /* By no joint farther than a body goes. */
      const [much, which] = past(seen[k]!.pose);
      expect(much, `${k}: ${which}`).toBeLessThan(2);
      for (const { name } of JOINTS)
        expect(far(place(k, name), place(k - 1, name)), `${name} ${k}`).toBeLessThan(0.12);
      /* Nothing of them is in the stone. */
      for (const name of [
        'hips',
        'chest',
        'head',
        'leftShin',
        'rightShin',
        'leftFoot',
        'rightFoot',
        'leftToe',
        'rightToe',
      ]) {
        const [d, h] = told(place(k, name));
        expect(Math.min(d, -h), `${name} ${k}`).toBeLessThan(0.015);
      }
    }
    /* And stands there as they stand. */
    for (const name of ['hips', 'head', 'leftFoot', 'rightToe'])
      expect(
        far(place(90, name), seenAt(standing(), at(1, 3 + one.stands, 0, 2), name)),
        name,
      ).toBeLessThan(0.01);
  });

  it('GETS UP AS A PERSON DOES: arms between their legs and not in them, the second foot down while they are low, and up over both of them', () => {
    const one = climber();
    for (let k = 0; k < 20; k += 1)
      one.hang(standing(), under(one), EDGE, FRAME, { weight: 1, hasWall: true });
    one.begin(under(one), EDGE);
    const other = one.lead === 'left' ? 'right' : 'left';
    for (let k = 0; k <= 90; k += 1) {
      const t = k / 90;
      const pose = standing();
      const m = at(1, 3 - one.clear + (one.clear + one.stands) * t, 0, 2 - one.hangs * (1 - t));
      one.climb(pose, m, EDGE, t);
      const place = (name: string): V => seenAt(pose, m, name);
      if (t > 0.4 && t < 0.9)
        for (const arm of ['left', 'right'])
          for (const leg of ['left', 'right'])
            for (const [a, b] of [
              ['UpperArm', 'Forearm'],
              ['Forearm', 'Hand'],
            ] as const)
              for (const [c, d] of [
                ['Thigh', 'Shin'],
                ['Shin', 'Foot'],
              ] as const)
                expect(
                  between(place(arm + a), place(arm + b), place(leg + c), place(leg + d)),
                  `${arm}${b} ${leg}${c} ${t.toFixed(2)}`,
                ).toBeGreaterThan(0.075);
      const [hips, neck] = [place('hips'), place('neck')];
      const lean = Math.atan2(neck[2] - hips[2], neck[1] - hips[1]) * (180 / Math.PI);
      if (t < 0.6) continue;
      /* Nobody is upright on one leg with the other still in the air. */
      if (lean < 35) expect(told(place(`${other}Foot`))[1], t.toFixed(2)).toBeLessThan(SOLE + 0.01);
      if (t < 0.75) continue;
      /* Over their feet, and knees that point ahead by the time they are half up. */
      const feet = (place('leftFoot')[2] + place('rightFoot')[2]) / 2 + 0.05;
      expect(Math.abs(hips[2] * 0.55 + neck[2] * 0.45 - feet), t.toFixed(2)).toBeLessThan(0.15);
      if (told(hips)[1] > 0.75)
        for (const side of ['left', 'right'])
          expect(Math.abs(place(`${side}Shin`)[0] - place(`${side}Foot`)[0]), side).toBeLessThan(
            0.12,
          );
    }
  });

  it('PUTS EACH FOOT WHERE THEY WILL STAND, however far apart that is, with no sole in the stone', () => {
    const one = climber();
    const wide = (): Pose =>
      turned(
        turned(standing(), 'leftThigh', about([0, 0, 1], 0.16)),
        'rightThigh',
        about([0, 0, 1], -0.16),
      );
    for (let k = 0; k < 20; k += 1)
      one.hang(wide(), under(one), EDGE, FRAME, { weight: 1, hasWall: true });
    one.begin(under(one), EDGE);
    const end = at(1, 3 + one.stands, 0, 2);
    for (let k = 0; k <= 90; k += 1) {
      const t = k / 90;
      const pose = wide();
      const m = at(1, 3 - one.clear + (one.clear + one.stands) * t, 0, 2 - one.hangs * (1 - t));
      one.climb(pose, m, EDGE, t);
      for (const side of ['left', 'right']) {
        const foot = seenAt(pose, m, `${side}Foot`);
        const [d, h] = told(foot);
        if (d > 0.02) expect(h, `${side} ${k}`).toBeGreaterThan(SOLE - 0.008);
        if (k >= (side === one.lead ? 53 : 69))
          expect(far(foot, seenAt(wide(), end, `${side}Foot`)), `${side} ${k}`).toBeLessThan(0.008);
      }
    }
  });

  it('GETS UP FROM THE GROUND ON TO ONE AS HIGH AS THEIR BELT, by the hands on it and a foot after them', () => {
    const low: Edge = { at: [0, 0.95, 1], out: [0, 0, -1] };
    const one = climber();
    const m0 = at(0, 1 - 0.4, 0);
    one.skeleton.applyPose(standing());
    one.begin(m0, low);
    let last: V[] | null = null;
    for (let k = 0; k <= 75; k += 1) {
      const t = k / 75;
      const m = at(0, 0.6 + (0.4 + one.stands) * t, 0, 0.95 * Math.min(1, t * 1.6));
      const pose = standing();
      one.climb(pose, m, low, t);
      const now = JOINTS.map(({ name }) => seenAt(pose, m, name));
      if (last !== null)
        now.forEach((p, j) =>
          expect(far(p, last![j]!), `${JOINTS[j]!.name} ${k}`).toBeLessThan(0.14),
        );
      last = now;
    }
    expect(seenAt(standing(), at(0, 1 + one.stands, 0, 0.95), 'head')[1]).toBeCloseTo(
      last![4]![1],
      2,
    );
  });

  it('ENDS WITH BOTH FEET TURNED AS THEY STAND, so that nothing goes in the picture after the last', () => {
    const one = climber();
    /* Toes out by a third of a right angle, as people stand. */
    const stands = (): Pose =>
      turned(
        turned(standing(), 'leftFoot', about([0, 1, 0], 0.5)),
        'rightFoot',
        about([0, 1, 0], -0.5),
      );
    for (let k = 0; k < 20; k += 1)
      one.hang(stands(), under(one), EDGE, FRAME, { weight: 1, hasWall: true });
    one.begin(under(one), EDGE);
    const m = at(1, 3 + one.stands, 0, 2);
    const last = stands();
    one.climb(last, m, EDGE, 1);
    const landed = stands();
    one.climb(landed, m, EDGE, 0.8);
    for (const name of ['leftToe', 'rightToe']) {
      expect(far(seenAt(last, m, name), seenAt(stands(), m, name)), name).toBeLessThan(0.004);
      expect(
        far(seenAt(landed, m, name), seenAt(last, m, name)),
        'and from when it came down',
      ).toBeLessThan(0.004);
    }
  });

  it('HAS NO ARM IN A LEG ALL THE WAY UP, slim or broad, from a belt or from hanging: asked of all of them and not of their bones', () => {
    for (const build of [{}, { hips: 0.18, belly: 0.15 }])
      for (const [high, isHung] of [
        [0.95, false],
        [1.35, false],
        [2, true],
      ] as const) {
        const { skeleton: bones, touch } = body(build);
        const one = new OnEdge(bones, PARTS, standing());
        const edge: Edge = { at: [0, high, 1], out: [0, 0, -1] };
        const [z, y] = isHung ? [1 - one.clear, high - one.hangs] : [0.6, 0];
        bones.applyPose(standing());
        for (let k = 0; isHung && k < 20; k += 1)
          one.hang(standing(), at(0, z, 0, y), edge, FRAME, { weight: 1, hasWall: true });
        one.begin(at(0, z, 0, y), edge);
        let deepest = 0;
        for (let k = 0; k <= 90; k += 1) {
          const t = k / 90;
          const pose = standing();
          const up = y + (high - y) * Math.min(1, t * 1.6);
          one.climb(pose, at(0, z + (1 + one.stands - z) * t, 0, up), edge, t);
          touch.settle(pose, FRAME);
          bones.applyPose(pose);
          for (const arm of ['left', 'right'] as const)
            deepest = Math.max(deepest, touch.deepest(arm).depth);
        }
        expect(deepest, `${JSON.stringify(build)} ${high}`).toBeLessThan(0.01);
      }
  });
});
