import { expect, test } from 'vitest';
import type { Pose } from '../pose.ts';
import { DEG, JOINTS, PARTS, about, of, standing, turned } from './fixture.ts';
import type { Q } from './fixture.ts';
import { FigureWatch } from './figureWatch.ts';
import { HumanLegs, LEG_ROOM } from './humanLegs.ts';
import type { LegStands } from './humanLegs.ts';
import { places, standIn } from './standing.ts';

const legs = new HumanLegs(JOINTS, PARTS, standing());
const none = (): LegStands => ({ turned: 0, spread: 0, lifted: 0, bent: 0, sideways: 0, foot: 0 });
const reads = (pose: Pose, which: 0 | 1 = 0): LegStands => legs.reads(pose, which, none());
const placeOf = (pose: Pose, joint: string): readonly number[] => {
  standIn(JOINTS, pose);
  return [0, 1, 2].map((c) => places[of(joint) * 3 + c]!);
};
const apart = (a: readonly number[], b: readonly number[]): number =>
  Math.hypot(...a.map((x, c) => x - b[c]!));

test('A LEG IS READ IN A PERSON’S OWN TERMS, the same for both', () => {
  const still = reads(standing());
  for (const value of [still.turned, still.spread, still.sideways, still.foot])
    expect(Math.abs(value)).toBeLessThan(3.5);
  /* A thigh brought forty degrees up ahead, its shin hanging from it as it was built. */
  const pose = turned(standing(), 'leftThigh', about([1, 0, 0], -40 / DEG));
  expect(reads(pose).lifted - still.lifted).toBeCloseTo(40, 0);
  for (const [name, which, sign] of [
    ['leftThigh', 0, 1],
    ['rightThigh', 1, -1],
  ] as const) {
    expect(
      reads(turned(standing(), name, about([0, 0, 1], (20 / DEG) * sign)), which).spread -
        reads(standing(), which).spread,
    ).toBeCloseTo(20, 0);
    expect(
      reads(turned(standing(), name, about([0, 1, 0], (15 / DEG) * sign)), which).turned,
    ).toBeCloseTo(15, -1);
  }
});

test('ONE THAT IS A PERSON’S STAYS AS IT IS, a deep bend as well: bones that were built out of line are no fault of it', () => {
  for (const [lift, bend] of [
    [0, 0],
    [35, 50],
    [70, 95],
    [95, 120],
  ] as const) {
    const pose = turned(
      turned(standing(), 'leftThigh', about([1, 0, 0], -lift / DEG)),
      'leftShin',
      about([1, 0, 0], bend / DEG),
    );
    const [knee, ankle] = [placeOf(pose, 'leftShin'), placeOf(pose, 'leftFoot')];
    legs.apply(pose);
    expect(apart(placeOf(pose, 'leftFoot'), ankle)).toBeLessThan(0.002);
    expect(apart(placeOf(pose, 'leftShin'), knee)).toBeLessThan(0.012);
  }
});

test('A KNEE THAT POINTS WHERE NOBODY’S DOES GOES ROUND, AND THE FOOT STAYS WHERE IT STANDS', () => {
  let roll = 7;
  const dice = (): number => ((roll = (roll * 16807) % 2147483647) / 2147483647) * 2 - 1;
  let kept = 0;
  let count = 0;
  for (let i = 0; i < 300; i += 1) {
    const pose = standing();
    turned(
      pose,
      'leftThigh',
      about(
        [0.6 * dice() - 0.7, dice(), 0.35 * dice()].map((x, _, all) => x / Math.hypot(...all)) as [
          number,
          number,
          number,
        ],
        (55 / DEG) * (0.4 + 0.6 * Math.abs(dice())),
      ),
    );
    turned(pose, 'leftShin', about([1, 0, 0], (70 / DEG) * (0.5 + 0.5 * dice())));
    turned(pose, 'leftFoot', about([0, 1, 0], (40 / DEG) * dice()));
    const ankle = placeOf(pose, 'leftFoot');
    legs.apply(pose);
    const is = reads(pose);
    expect(legs.pastOf(pose, 0)).toBeLessThan(1.5);
    expect(Math.abs(is.sideways)).toBeLessThan(5);
    expect(is.bent).toBeGreaterThan(LEG_ROOM.knee[0] - 2);
    count += 1;
    if (apart(placeOf(pose, 'leftFoot'), ankle) < 0.004) kept += 1;
  }
  /* The rest are thighs that were farther out or across than a hip goes. */
  expect(kept / count).toBeGreaterThan(0.75);
});

test('it goes evenly: what moves a little is moved a little, limits or not', () => {
  let was: readonly number[] | null = null;
  let most = 0;
  for (let k = 0; k <= 120; k += 1) {
    const pose = turned(
      turned(
        turned(standing(), 'hips', about([0, 1, 0], 0.4)),
        'leftThigh',
        about([-0.62, 0.62, 0.48], (k / 120) * 1.3),
      ),
      'leftShin',
      about([1, 0, 0], 0.3 + (k / 120) * 0.9),
    );
    legs.apply(pose);
    const knee = placeOf(pose, 'leftShin');
    if (was !== null) most = Math.max(most, apart(knee, was));
    was = knee;
  }
  expect(most).toBeLessThan(0.02);
});

test('THE WATCH TELLS OF A LEG THAT IS NOBODY’S, AND OF A THING THAT IS NOT IN ITS HAND', () => {
  const here = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
  const watch = new FigureWatch(JOINTS, PARTS, standing(), { legs });
  const pose = turned(
    turned(standing(), 'leftThigh', about([0, 1, 0], -50 / DEG)),
    'leftShin',
    about([1, 0, 0], 40 / DEG),
  );
  const hand = placeOf(pose, 'rightHand');
  const holds = [
    { name: 'the lamp', joint: 'rightHand', grip: [hand[0]!, hand[1]! + 0.05, hand[2]!] },
    {
      name: 'the rail',
      joint: 'rightHand',
      grip: [hand[0]!, hand[1]!, hand[2]! + 0.09],
      along: [0, 0, 1],
      slides: 0.1,
    },
  ];
  for (let i = 0; i < 6; i += 1) watch.see(pose, here, 1 / 60, { stands: false, holds });
  const says = watch.found().map((one) => one.says);
  expect(says.find((one) => one.includes('for a person'))).toMatch(
    /"leftThigh, for a person's leg" past: \d+\.\d degrees/,
  );
  expect(says.find((one) => one.includes('the lamp'))).toMatch(
    /drops: 50(\.0)? mm beside the hand that has it/,
  );
  expect(says.some((one) => one.includes('the rail'))).toBe(false);
});

test('A LEG THAT IS THROWN UP ALONG ITS OWN TRUNK STAYS UP, and is not behind them in the picture it is straight up', () => {
  const lifts = [100, 140, 168, 174, 180, 187, 194, 200];
  const knees = lifts.map((lift) => {
    const pose = turned(standing(), 'leftThigh', about([1, 0, 0], -lift / DEG));
    /* Read as it goes on, and not from the other side of them: 187 is seven past straight up and not 173 behind. */
    expect(Math.abs(reads(pose).lifted - reads(standing()).lifted - lift)).toBeLessThan(1);
    legs.apply(pose);
    const { lifted } = reads(pose);
    expect(lifted, `${lift}`).toBeLessThan(LEG_ROOM.lifted[0] + 0.5);
    /* Past straight up it is on its way back to where a leg is, since by the time it would be behind them it has to be. */
    expect(lifted, `${lift}`).toBeGreaterThan(lift <= 187 ? 95 : 55);
    return placeOf(pose, 'leftShin');
  });
  /* Its knee was more than a metre away in one of them. */
  for (let i = 2; i < knees.length; i += 1)
    expect(apart(knees[i]!, knees[i - 1]!)).toBeLessThan(0.13);
  /* And one behind them is behind them. */
  const back = turned(standing(), 'leftThigh', about([1, 0, 0], 80 / DEG));
  legs.apply(back);
  expect(reads(back).lifted).toBeLessThan(-20);
});

test('A FOOT IS COUNTED FROM STRAIGHT AHEAD, and not from how a boot was modelled', () => {
  /* Boots nineteen degrees out, as they stood when they were built. */
  const boots = standing();
  for (const [name, s] of [
    ['leftToe', 1],
    ['rightToe', -1],
  ] as const) {
    const o = of(name) * 3;
    const long = Math.hypot(boots.translation[o]!, boots.translation[o + 2]!);
    boots.translation[o] = Math.sin((19 / DEG) * s) * long;
    boots.translation[o + 2] = Math.cos(19 / DEG) * long;
  }
  const worn = new HumanLegs(JOINTS, PARTS, boots);
  for (const [name, which, s] of [
    ['leftFoot', 0, 1],
    ['rightFoot', 1, -1],
  ] as const) {
    expect(worn.reads(boots, which, none()).foot).toBeCloseTo(19, 0);
    /* Brought straight ahead they are nought, and nobody's fault. */
    const straight = turned(
      { ...boots, rotation: boots.rotation.slice() },
      name,
      about([0, 1, 0], (-19 / DEG) * s),
    );
    expect(Math.abs(worn.reads(straight, which, none()).foot)).toBeLessThan(1);
    expect(worn.pastOf(straight, which)).toBeLessThan(0.01);
    const was = straight.rotation.slice(of(name) * 4, of(name) * 4 + 4);
    worn.apply(straight);
    straight.rotation
      .subarray(of(name) * 4, of(name) * 4 + 4)
      .forEach((x, c) => expect(x).toBeCloseTo(was[c]!, 1));
    /* And thirty out of straight is four past, which is eleven more than how they were built. */
    const out = turned(
      { ...boots, rotation: boots.rotation.slice() },
      name,
      about([0, 1, 0], (11 / DEG) * s),
    );
    expect(worn.pastOf(out, which)).toBeCloseTo(4, 0);
  }
});

/** One turn and then another before it. */
const after = ([ax, ay, az, aw]: Q, [bx, by, bz, bw]: Q): Q => [
  aw * bx + ax * bw + ay * bz - az * by,
  aw * by - ax * bz + ay * bw + az * bx,
  aw * bz + ax * by - ay * bx + az * bw,
  aw * bw - ax * bx - ay * by - az * bz,
];
/** A leg whose thigh is lifted and spread by so many degrees, turned about itself, and its knee bent. */
const pointed = (lifted: number, spread: number, about_: number, bent: number): Pose => {
  const [l, s] = [lifted / DEG, spread / DEG];
  const [x, y, z] = [Math.sin(s), -Math.cos(l) * Math.cos(s), Math.sin(l) * Math.cos(s)];
  /* The shortest way there from straight down. */
  const long = Math.hypot(z, x, 1 - y) || 1;
  const goes: Q = 1 - y < 1e-6 ? [1, 0, 0, 0] : [-z / long, 0, x / long, (1 - y) / long];
  return turned(
    turned(standing(), 'leftThigh', after(goes, about([0, 1, 0], about_ / DEG))),
    'leftShin',
    about([1, 0, 0], bent / DEG),
  );
};
/** How far the knee or the ankle goes from the one to the other, as they are and as `legs` has them, in metres. */
const goes = (one: Pose, two: Pose): readonly [before: number, then: number] => {
  const far = (): number => {
    const [a, b] = [one, two].map((pose) => [placeOf(pose, 'leftShin'), placeOf(pose, 'leftFoot')]);
    return Math.max(apart(a![0]!, b![0]!), apart(a![1]!, b![1]!));
  };
  const before = far();
  legs.apply(one);
  legs.apply(two);
  return [before, far()];
};

test('A THIGH THAT PASSES STRAIGHT OUT TO THE SIDE GOES THERE AS EVENLY AS IT CAME: how far it is lifted means nothing there', () => {
  /* Seventy degrees of it, and two hundred, for a hand's breadth of knee: it was nineteen centimetres and forty-six. */
  for (const bent of [30, 70]) {
    for (const [from, to] of [
      [pointed(53, 80, 0, bent), pointed(123, 80, 0, bent)],
      [pointed(198, 79, 0, bent), pointed(-40, 82, 0, bent)],
      /* And straight up, where nothing says how it is turned. */
      [pointed(187, 4, 0, bent), pointed(180, 4, 0, bent)],
    ] as const) {
      const [before, then] = goes(from, to);
      expect(then).toBeLessThan(before * 2);
    }
  }
  /* A circle of twelve degrees round straight out, a hundredth of it at a time. */
  const round = (k: number): Pose => {
    const a = (k / 100) * 2 * Math.PI;
    const [y, z] = [Math.sin(12 / DEG) * Math.cos(a), Math.sin(12 / DEG) * Math.sin(a)];
    return pointed(Math.atan2(z, -y) * DEG, Math.asin(Math.cos(12 / DEG)) * DEG, 0, 45);
  };
  let [own, all] = [0, 0];
  for (let k = 0; k < 100; k += 1) {
    const [before, then] = goes(round(k), round(k + 1));
    own += before;
    all += then;
    /* Three times as fast for a stretch, where a hip that is drawn up opens by fifteen degrees. */
    expect(then, `${k}`).toBeLessThan(before * 3);
  }
  expect(all).toBeLessThan(own * 1.3);
});

test('THERE IS NO PLACE ON ALL OF THE BALL ROUND A HIP WHERE A LEG LEAPS, however it is turned and bent', () => {
  let [seen, most] = [0, 0];
  let where = '';
  for (const bent of [20, 60, 110])
    for (let about_ = -180; about_ < 180; about_ += 60)
      for (let lifted = -180; lifted < 180; lifted += 12)
        for (let spread = -80; spread <= 80; spread += 16)
          for (const [l, s, t] of [
            [1 / Math.cos(spread / DEG), 0, 0],
            [0, 1, 0],
            [0, 0, 1],
          ] as const) {
            const [before, then] = goes(
              pointed(lifted, spread, about_, bent),
              pointed(lifted + l, spread + s, about_ + t, bent),
            );
            /* The pose itself is told by the shortest way from straight down, and has a pole of its own straight up. */
            if (before > 0.03) continue;
            seen += 1;
            if (then <= most) continue;
            most = then;
            where = `lifted ${lifted}, spread ${spread}, turned ${about_}, bent ${bent}`;
          }
  expect(seen).toBeGreaterThan(15_000);
  /* A degree is seven millimetres of a knee. It was a metre and a half in the worst, and three quarters of one in one of a hundred. */
  expect(most, where).toBeLessThan(0.09);
});
