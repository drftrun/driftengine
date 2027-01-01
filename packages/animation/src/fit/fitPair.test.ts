import type { AnimationClip } from '@driftengine/drft';
import { describe, expect, it, vi } from 'vitest';

import { JOINTS, PARTS, at, far, of, seenAt, standing } from '../alive/fixture.ts';
import type { V } from '../alive/fixture.ts';
import type { Pose } from '../pose.ts';
import { Skeleton } from '../skeleton.ts';
import { REST, bent, body, clipOf } from './fixture.ts';
import { fitPair } from './fitPair.ts';
import type { PairFitted, PairHold, PairSide } from './fitPair.ts';
import { sampled } from './search.ts';

/* Two people are fitted whole in most of these: fifteen seconds for the longest on a desktop with nothing else to do, and twice that on one that is busy. */
vi.setConfig({ testTimeout: 120_000 });

const X: V = [1, 0, 0];
const Y: V = [0, 1, 0];
const smooth = (t: number): number => {
  const u = Math.max(0, Math.min(1, t));
  return u * u * (3 - 2 * u);
};
/** Two seconds of somebody who stands, leans toward whom they look at and puts both arms out before them. */
const embraces = (lean: number, arms: number): AnimationClip =>
  clipOf(2, (t) => {
    const pose = standing();
    const much = smooth(t / 0.8);
    bent(pose, 'spine', X, lean * much);
    for (const [side, s] of [
      ['left', 1],
      ['right', -1],
    ] as const) {
      bent(pose, `${side}UpperArm`, X, -arms * much);
      bent(pose, `${side}Forearm`, Y, -s * 25 * much);
    }
    return pose;
  });
type Built = Parameters<typeof body>[0];
const sideOf = (clip: AnimationClip, how: Built): PairSide => ({
  clip,
  rest: REST,
  person: PARTS,
  ...body(how),
});
const HOLDS: readonly PairHold[] = (['left', 'right'] as const).map((hand) => ({
  by: 0,
  hand,
  on: 'chest',
  along: 0.3,
  from: [0, 0, -1],
  starts: 0.9,
  ends: 1.8,
}));
const PLACE = [0, 0.21, Math.PI] as const;
const BROAD = { hips: 0.19, chest: [0.18, 0.14], belly: 0.15 } as const;
/** Where a joint of the first or the second is in the world. */
const seen = (
  { clips }: Pick<PairFitted, 'clips'>,
  which: 0 | 1,
  seconds: number,
  name: string,
): V =>
  seenAt(
    sampled(clips[which], seconds, REST) as Pose,
    which === 0 ? at(0, 0, 0) : at(PLACE[0], PLACE[1], PLACE[2]),
    name,
  );

describe('two who hold each other', () => {
  const people: readonly (readonly [string, Built, Built])[] = [
    ['slim on slim', { isRound: true }, { isRound: true }],
    ['slim on broad', { isRound: true }, { ...BROAD, isRound: true }],
    ['broad on slim', { ...BROAD, isRound: true }, { isRound: true }],
  ];

  it.each(people)(
    'HAVE THEIR ARMS ROUND THE OTHER AND NOT THROUGH THEM, their hands on that back and their feet where they stood: %s',
    (_, mine, theirs) => {
      const fitted = fitPair(sideOf(embraces(8, 80), mine), sideOf(embraces(6, 20), theirs), {
        place: PLACE,
        holds: HOLDS,
        rate: 30,
      });
      /* It was nine to eleven centimetres of forearm, and nothing said so. */
      for (const { arm, hand } of fitted.inside) {
        /* An arm that is round somebody is pressed in by no more than flesh gives; a hand lies on them. */
        expect(arm).toBeLessThan(0.03);
        expect(hand).toBeLessThan(0.02);
      }
      for (const off of fitted.off) expect(off).toBeLessThan(0.02);
      /* On their back, which is behind the middle of them as the first one looks at them. */
      for (const hand of ['leftHand', 'rightHand'])
        expect(seen(fitted, 0, 1.3, hand)[2]).toBeGreaterThan(
          seen(fitted, 1, 1.3, 'chest')[2] + 0.05,
        );
      /* Both stand all the while, and are drawn apart by what is seen. */
      expect(fitted.before).toBeGreaterThan(0.045);
      expect(fitted.apart).toBeGreaterThan(0.01);
      for (const which of [0, 1] as const)
        for (const toe of ['leftToe', 'rightToe'])
          for (let t = 0.1; t < 1.95; t += 0.1) {
            const [p, q] = [seen(fitted, which, 0.05, toe), seen(fitted, which, t, toe)];
            expect(Math.hypot(q[0] - p[0], q[2] - p[2]), `${which} ${toe} ${t}`).toBeLessThan(
              0.002,
            );
          }
    },
  );

  /**
   * How near the drawn skin of a hand is to the drawn skin of the trunk it holds, less than nought in it, in metres. Worked out from the boxes both are drawn as
   * (`fixture.ts`), each told from the joint it hangs on, and not by what the fit itself asks.
   */
  const between = (
    { clips }: PairFitted,
    hand: 'left' | 'right',
    seconds: number,
    [wide, deep]: readonly [number, number],
    belly: number,
    /** Of the hand itself, or of the last two centimetres of its fingers. */
    which: 'hand' | 'tips' = 'hand',
  ): number => {
    const posed = clips.map((clip) => {
      const skeleton = new Skeleton(JOINTS, new Float32Array(JOINTS.length * 16));
      skeleton.applyPose(sampled(clip, seconds, REST) as Pose);
      return skeleton.world;
    }) as [Float32Array, Float32Array];
    const round = (x: number, y: number, z: number): V[] =>
      [15, 35, 55, 75].map((a) => [
        x * Math.cos((a * Math.PI) / 180) * 1.035,
        y,
        z * Math.sin((a * Math.PI) / 180) * 1.035,
      ]);
    const trunk = [
      ...round(wide, 0.1, deep).map((half) => ({ joint: 'chest', middle: [0, 0.09, 0], half })),
      ...round(0.14, 0.09, (belly + 0.1) / 2).map((half) => ({
        joint: 'spine',
        middle: [0, 0.05, (belly - 0.1) / 2],
        half,
      })),
    ];
    const [c, s] = [Math.cos(PLACE[2]), Math.sin(PLACE[2])];
    let near = Infinity;
    const isTips = which === 'tips';
    const m = posed[0].subarray(of(isTips ? `${hand}Fingers` : `${hand}Hand`) * 16);
    for (let i = -4; i <= 4; i += 1)
      for (let j = -4; j <= 4; j += 1)
        for (const k of [-1, 1]) {
          const [x, y, z] = isTips
            ? [0.009 * k, -0.07 + 0.0025 * i, 0.008 * j]
            : [0.015 * k, -0.04 + 0.01 * i, 0.01 + 0.01 * j];
          const at = [0, 1, 2].map((r) => m[r]! * x + m[4 + r]! * y + m[8 + r]! * z + m[12 + r]!);
          /* From the first one's to where the second stands. */
          const [dx, dz] = [at[0]! - PLACE[0], at[2]! - PLACE[1]];
          const there = [c * dx - s * dz, at[1]!, s * dx + c * dz];
          for (const { joint, middle, half } of trunk) {
            const t = posed[1].subarray(of(joint) * 16);
            const by = there.map((v, r) => v - t[12 + r]!);
            const q = [0, 1, 2].map(
              (n) =>
                Math.abs(
                  t[n * 4]! * by[0]! + t[n * 4 + 1]! * by[1]! + t[n * 4 + 2]! * by[2]! - middle[n]!,
                ) - half[n]!,
            );
            const out = Math.hypot(...q.map((v) => Math.max(0, v)));
            near = Math.min(near, out + Math.min(0, Math.max(...q)));
          }
        }
    return near;
  };

  it('A PLACE ON A THIGH IS ON THAT THIGH, though their chest is before it: come in from outside to the first of them there was it was on the chest, and in the air as the leg came down', () => {
    const folds = clipOf(2, (t) => {
      const pose = standing();
      bent(pose, 'rightThigh', X, -118 + 60 * smooth((t - 1.45) / 0.35));
      bent(pose, 'rightShin', X, 70);
      return pose;
    });
    const fitted = fitPair(
      sideOf(embraces(0, 60), { isRound: true }),
      sideOf(folds, { isRound: true }),
      {
        place: [0, 0.42, Math.PI],
        holds: [
          {
            by: 0,
            hand: 'left',
            on: 'rightThigh',
            along: 0.6,
            from: [0, 0, 1],
            starts: 0.9,
            ends: 1.9,
          },
        ],
      },
    );
    for (const t of [1, 1.2, 1.4, 1.6, 1.85]) {
      const [hip, knee] = ['rightThigh', 'rightShin'].map((name) =>
        seenAt(sampled(fitted.clips[1], t, REST) as Pose, at(0, 0.42, Math.PI), name),
      ) as [V, V];
      const hand = seen(fitted, 0, t, 'leftHand');
      const bone = knee.map((x, c) => x - hip[c]!);
      const long = bone.reduce((sum, x) => sum + x * x, 0);
      const on = Math.max(
        0,
        Math.min(1, bone.reduce((sum, x, c) => sum + x * (hand[c]! - hip[c]!), 0) / long),
      );
      const off = Math.hypot(...hip.map((x, c) => x + bone[c]! * on - hand[c]!));
      /* A thigh is some 8 cm thick from its bone, and a wrist some 7 over what its palm lies on. */
      expect(off, `${t}`).toBeLessThan(0.17);
    }
    expect(fitted.off[0]).toBeLessThan(0.03);
  });

  /** Who is held bends their back in and out of it, by the joint under the one that is held. */
  const sways = (): AnimationClip =>
    clipOf(2, (t) => {
      const pose = standing();
      bent(pose, 'spine', X, 6 * smooth(t / 0.8));
      bent(pose, 'chest', X, -14 * smooth((t - 1) / 0.4));
      return pose;
    });

  it.each(people)(
    'HAVE THEIR HANDS ON THAT BACK, SKIN TO SKIN, pressed in by a few millimetres in every picture and never over it: %s',
    (_, mine, theirs) => {
      const fitted = fitPair(sideOf(embraces(8, 80), mine), sideOf(sways(), theirs), {
        place: PLACE,
        holds: HOLDS,
        rate: 30,
      });
      const { chest = [0.15, 0.11], belly = 0.11 } = theirs ?? {};
      for (const hand of ['left', 'right'] as const)
        for (let t = 0.9; t <= 1.8; t += 0.1) {
          const near = between(fitted, hand, t, chest, belly) * 1000;
          expect(near, `${hand} at ${t.toFixed(1)}`).toBeLessThan(-1);
          expect(near, `${hand} at ${t.toFixed(1)}`).toBeGreaterThan(-7);
        }
    },
  );

  it('LAYS A PALM ON THEM WHATEVER ITS FINGERS DID, and the fingers after it: a hand that was recorded closed hung in the air by as much as its fist', () => {
    /* Both hands shut to a fist, which is what somebody has who was recorded holding a jacket. */
    const shut = clipOf(2, (t) => {
      const pose = sampled(embraces(8, 80), t, REST) as Pose;
      bent(pose, 'leftFingers', [0, 0, 1], -85);
      bent(pose, 'rightFingers', [0, 0, 1], 85);
      return pose;
    });
    const mine = { isRound: true, hasFingers: true };
    const fitted = fitPair(sideOf(shut, mine), sideOf(sways(), { isRound: true }), {
      place: PLACE,
      holds: HOLDS,
      rate: 30,
    });
    for (const hand of ['left', 'right'] as const) {
      for (let t = 1; t <= 1.7; t += 0.1) {
        const near = between(fitted, hand, t, [0.15, 0.11], 0.11) * 1000;
        expect(near, `${hand} at ${t.toFixed(1)}`).toBeLessThan(0);
        expect(near, `${hand} at ${t.toFixed(1)}`).toBeGreaterThan(-9);
      }
      for (const t of [1.1, 1.3, 1.5]) {
        const tips = between(fitted, hand, t, [0.15, 0.11], 0.11, 'tips') * 1000;
        expect(tips, `the fingers of ${hand} at ${t}`).toBeGreaterThan(-12);
        expect(tips, `the fingers of ${hand} at ${t}`).toBeLessThan(6);
      }
      /* As they were recorded where it holds nobody. */
      const q = (sampled(fitted.clips[0], 0.1, REST) as Pose).rotation.subarray(
        of(`${hand}Fingers`) * 4,
      );
      expect((2 * Math.acos(Math.abs(q[3] as number)) * 180) / Math.PI, hand).toBeCloseTo(85, 0);
    }
    for (const off of fitted.off) expect(off).toBeLessThan(0.005);
  });

  it('A HAND STAYS ON SOMEBODY WHO MOVES UNDER IT, and off says so: a place goes along with one joint, and what they are there may hang from another', () => {
    /* A plate hangs from their hips before a thigh, and that thigh goes out to its side from behind it. */
    const spreads = (): AnimationClip =>
      clipOf(2, (t) => bent(standing(), 'rightThigh', [0, 0, 1], -75 * smooth((t - 1.25) / 0.4)));
    const fitted = fitPair(
      sideOf(embraces(30, 45), {}),
      sideOf(spreads(), {
        wears: [{ joint: 'hips', at: [-0.1, -0.2, 0.17], half: [0.09, 0.16, 0.012] }],
      }),
      {
        place: [0.05, 0.5, Math.PI],
        holds: [
          {
            by: 0,
            hand: 'left',
            on: 'rightThigh',
            along: 0.6,
            from: [0, 0, 1],
            starts: 0.6,
            ends: 1.8,
          },
        ],
        rate: 30,
      },
    );
    expect(fitted.off[0]).toBeLessThan(0.015);
  });

  it('A HAND THAT IS TO HOLD ELSEWHERE NEXT HOLDS ON UNTIL THEN: it was drawn off by the hold to come while it still had this one', () => {
    const first: PairHold = { ...HOLDS[0]!, ends: 1.3 };
    const next: PairHold = {
      ...first,
      on: 'hips',
      along: 0,
      from: [0.7, 0, -0.7],
      starts: 1.36,
      ends: 1.9,
    };
    const fitted = fitPair(
      sideOf(embraces(8, 80), { isRound: true }),
      sideOf(embraces(6, 20), { isRound: true }),
      { place: PLACE, holds: [first, next], rate: 60 },
    );
    /* Where it is on their back, who stand still by then. */
    const on = (t: number): V => {
      const [hand, chest] = [seen(fitted, 0, t, 'leftHand'), seen(fitted, 1, t, 'chest')];
      return hand.map((x, c) => x - chest[c]!) as V;
    };
    for (const t of [1.15, 1.22, 1.29]) expect(far(on(t), on(1.05)), `${t}`).toBeLessThan(0.02);
    expect(fitted.off[1]).toBeLessThan(0.02);
  });

  it('SAYS HOW DEEP AN ARM IS WHERE THERE IS NO WAY ROUND, though its hand arrived', () => {
    /* A hand on the back of somebody three times as broad as an arm is long to go round. */
    const { inside } = fitPair(
      sideOf(embraces(8, 80), {}),
      sideOf(embraces(0, 0), { hips: 0.3, chest: [0.42, 0.3], belly: 0.3 }),
      { place: [0, 0.5, Math.PI], holds: HOLDS.slice(0, 1), rate: 30 },
    );
    expect(Math.max(inside[0]!.arm, inside[0]!.hand)).toBeGreaterThan(0.03);
  });

  /** A knee brought up before them, or a leg swung out ahead of them, by so many degrees at the hip and the knee, and down again. */
  const lifts = (hip: number, knee: number): AnimationClip =>
    clipOf(1.2, (t) => {
      const pose = standing();
      const much = smooth((t - 0.1) / 0.3) * (1 - smooth((t - 0.8) / 0.3));
      bent(pose, 'rightThigh', X, -hip * much);
      bent(pose, 'rightShin', X, knee * much);
      return pose;
    });
  /** A boot to the body: the knee comes up first, and then the shin goes out, and back the same way. */
  const kicks = (): AnimationClip =>
    clipOf(1.4, (t) => {
      const pose = standing();
      const up = smooth((t - 0.1) / 0.3) * (1 - smooth((t - 1) / 0.3));
      const out = smooth((t - 0.4) / 0.2) * (1 - smooth((t - 0.75) / 0.2));
      bent(pose, 'rightThigh', X, -100 * up);
      bent(pose, 'rightShin', X, (130 - 125 * out) * up);
      return pose;
    });
  const told = ({ legs }: PairFitted) => legs.map(({ by, leg }) => `${by} ${leg}`);

  it('SAYS HOW DEEP A LEG IS IN THE OTHER, before and after, and which of it: a knee in a belly was told by nobody', () => {
    const them = sideOf(embraces(0, 0), {});
    const knee = fitPair(sideOf(lifts(95, 140), {}), them, { place: [0, 0.42, Math.PI], rate: 30 });
    expect(told(knee)).toEqual(['0 left', '0 right', '1 left', '1 right']);
    const [still, up, met, other] = knee.legs;
    /*
     * Their belly ends 0.11 before their middle, which is 0.42 off, and the thigh is a box that reaches from the hip to the knee, 0.39 long and on by as
     * much as the shin is deep: some eight to fourteen centimetres of it are in them.
     */
    expect(up!.before).toBeGreaterThan(0.07);
    expect(up!.before).toBeLessThan(0.15);
    expect(up!.joint).toMatch(/^right(Thigh|Shin)$/);
    expect(up!.after).toBeLessThanOrEqual(up!.before + 1e-3);
    /* On its way up the shin goes through the thigh that is before it, and that is told of both. The other two meet nothing. */
    expect(met!.before).toBeGreaterThan(0.02);
    for (const one of [still, other]) expect([one!.before, one!.after]).toEqual([0, 0]);
    /* Out of reach of each other nobody's is in anybody. */
    const far = fitPair(sideOf(lifts(95, 140), {}), them, { place: [0, 1.4, Math.PI], rate: 30 });
    for (const { before, after } of far.legs) expect([before, after]).toEqual([0, 0]);
  });

  it('A KNEE OR A BOOT LANDS ON THEM AND NOT IN THEM: the two stand farther apart in time, and it still lands', () => {
    for (const [name, lift, place] of [
      ['knee', lifts(95, 140), 0.42],
      ['boot', kicks(), 0.78],
    ] as const) {
      const { legs, clips } = fitPair(sideOf(lift, {}), sideOf(embraces(0, 0), {}), {
        place: [0, place, Math.PI],
        rate: 30,
      });
      const [, struck] = legs;
      expect(struck!.before, name).toBeGreaterThan(0.06);
      expect(struck!.after, name).toBeLessThan(0.03);
      /* It lands: some of it is on them, and nobody backed away from it. */
      expect(struck!.after, name).toBeGreaterThan(0.002);
      /* Whoever stands goes on standing where they stood. */
      const toe = (t: number): V => seen({ clips }, 0, t, 'leftToe');
      for (let t = 0.1; t < 1.1; t += 0.1)
        expect(Math.hypot(toe(t)[0] - toe(0)[0], toe(t)[2] - toe(0)[2]), name).toBeLessThan(0.002);
    }
  });

  it('WHAT HOLDS COMES BEFORE A LEG: with a boot in somebody they go out of each other as far as the hands on that back let them', () => {
    /* A boot deep in them, and both hands on their back, which takes all of an arm. */
    const throws = clipOf(2, (t) => {
      const pose = standing();
      const much = smooth(t / 0.8);
      bent(pose, 'spine', X, 8 * much);
      for (const side of ['left', 'right'] as const) bent(pose, `${side}UpperArm`, X, -80 * much);
      bent(pose, 'rightThigh', X, -88 * much);
      bent(pose, 'rightShin', X, 5 * much);
      return pose;
    });
    const them = sideOf(embraces(0, 0), { ...BROAD, isRound: true });
    const place = [0, 0.66, Math.PI] as const;
    const held = fitPair(sideOf(throws, { isRound: true }), them, {
      place,
      holds: HOLDS,
      rate: 30,
    });
    const free = fitPair(sideOf(throws, { isRound: true }), them, { place, rate: 30 });
    /* Nine and eight centimetres off before, as far apart as the boot asked for. */
    for (const off of held.off) expect(off).toBeLessThan(0.045);
    /* And nobody stays in it for want of trying: with hands on them or without, they go. */
    for (const { apart } of [held, free]) expect(apart).toBeGreaterThan(0.05);
  });

  /** The right leg ahead and in behind the left leg of whom they stand before, whose left is on that side: its knee is through that leg, and its foot in the calf. */
  const hooks = (): AnimationClip =>
    clipOf(1.6, (t) => {
      const pose = standing();
      const much = smooth((t - 0.2) / 0.4) * (1 - smooth((t - 1) / 0.4));
      bent(pose, 'rightThigh', Y, 25 * much);
      bent(pose, 'rightThigh', X, -50 * much);
      bent(pose, 'rightThigh', [0, 0, 1], -15 * much);
      bent(pose, 'rightShin', X, 60 * much);
      return pose;
    });

  it('A LEG THAT IS HOOKED BEHIND A LEG GOES ROUND IT AND NOT THROUGH IT, knee first, and nobody who stands is moved for it', () => {
    const [one, two] = [sideOf(hooks(), {}), sideOf(embraces(0, 0), {})];
    const { legs, clips, apart } = fitPair(one, two, { place: [0, 0.4, Math.PI], rate: 30 });
    const [, hooked, met] = legs;
    expect(hooked!.before).toBeGreaterThan(0.045);
    expect(hooked!.after).toBeLessThan(0.02);
    expect(met!.after).toBeLessThan(0.02);
    /* They are not drawn apart for a leg in a leg. */
    expect(apart).toBeLessThan(0.01);
    const was = { clips: [hooks(), embraces(0, 0)] as const };
    const off = (which: 0 | 1, name: string, t: number): V => {
      const [p, q] = [seen({ clips }, which, t, name), seen(was, which, t, name)];
      return [p[0] - q[0], p[1] - q[1], p[2] - q[2]];
    };
    let [foot, knee, jump] = [0, 0, 0];
    for (let t = 0; t < 1.6; t += 1 / 30) {
      foot = Math.max(foot, Math.hypot(...off(0, 'rightFoot', t)));
      knee = Math.max(knee, Math.hypot(...off(0, 'rightShin', t)));
      for (const name of ['rightShin', 'rightFoot'])
        jump = Math.max(jump, far(off(0, name, t), off(0, name, t + 1 / 30)));
      /* Three feet stand, and stand where they did. */
      for (const [which, name] of [
        [0, 'leftFoot'],
        [1, 'leftFoot'],
        [1, 'rightFoot'],
      ] as const)
        expect(Math.hypot(...off(which, name, t)), `${which} ${name}`).toBeLessThan(0.002);
    }
    expect(knee).toBeGreaterThan(0.03);
    expect(foot).toBeLessThan(0.1);
    /* It comes and goes over a fifth of a second, six pictures here, and eased: half as fast again in the middle as evenly. */
    expect(jump).toBeLessThan((1.6 * Math.max(foot, knee)) / 6);
  });

  it('TWO WHOSE LEGS ARE STUCK IN EACH OTHER GO FARTHER APART, where no knee goes round: one who had fallen lay with a shin in the shin of whoever stood there', () => {
    /* Straight before them from the hip, all four side by side: a straight leg has no knee to go round with. */
    const sits = (): AnimationClip =>
      clipOf(1.2, () => {
        const pose = standing();
        for (const side of ['left', 'right']) bent(pose, `${side}Thigh`, X, -55);
        return pose;
      });
    const { legs, before, apart } = fitPair(sideOf(sits(), {}), sideOf(sits(), {}), {
      place: [0.04, 0.75, Math.PI],
      rate: 30,
    });
    /* The rest of them is in each other by less than two who lean, so it is for their legs alone. */
    expect(before).toBeLessThan(0.035);
    for (const one of legs) {
      expect(one.before, `${one.by} ${one.leg}`).toBeGreaterThan(0.035);
      expect(one.after, `${one.by} ${one.leg}`).toBeLessThan(0.025);
    }
    expect(apart).toBeLessThan(0.3);
  });

  it('two whose legs do not meet are left as they were, to the last number', () => {
    const [one, two] = [sideOf(hooks(), {}), sideOf(embraces(0, 0), {})];
    const { clips, legs } = fitPair(one, two, { place: [0, 1.2, Math.PI], rate: 30 });
    for (const { after } of legs) expect(after).toBe(0);
    for (let t = 0; t < 1.6; t += 0.1)
      for (const name of ['rightShin', 'rightFoot'])
        expect(
          far(seen({ clips }, 0, t, name), seen({ clips: [hooks(), hooks()] }, 0, t, name)),
        ).toBeLessThan(1e-5);
  });

  it('A BLOW LANDS WHERE IT DID, on two who had to go out of each other: a fist that hit a chest was a hand\u2019s breadth from it', () => {
    /* The first runs into the other, and a quarter of a second later has a fist on their chest. */
    const strikes = clipOf(2, (t) => {
      const pose = standing();
      const much = smooth((t - 0.6) / 0.4) * (1 - smooth((t - 1.05) / 0.4));
      bent(pose, 'rightUpperArm', X, -78 * much);
      pose.translation[2] =
        (pose.translation[2] as number) +
        0.3 * smooth((t - 0.4) / 0.3) * (1 - smooth((t - 0.75) / 0.25));
      return pose;
    });
    const stands = clipOf(2, () => standing());
    const sides = (): [PairSide, PairSide] => [
      sideOf(strikes, { isRound: true }),
      sideOf(stands, { ...BROAD, isRound: true }),
    ];
    const lands = [{ by: 0, joint: 'rightHand', at: 1 }] as const;
    const place = [-0.2, 0.44, Math.PI] as const;
    const fitted = fitPair(...sides(), { place, lands });
    const plain = fitPair(...sides(), { place });
    expect(plain.landed).toEqual([]);
    expect(fitted.landed).toHaveLength(1);
    /* How far that fist is from the other one, in the room, beside how far it was as they were recorded: their own ways are taken off it. */
    const apart = (clips: PairFitted['clips']): V => {
      const [mine, theirs] = [0, 1].map((which) =>
        seenAt(
          sampled(clips[which as 0 | 1], 1, REST) as Pose,
          which === 0 ? at(0, 0, 0) : at(...place),
          which === 0 ? 'rightHand' : 'chest',
        ),
      ) as [V, V];
      return mine.map((x, c) => x - theirs[c]!) as unknown as V;
    };
    const was = apart([strikes, stands]);
    const [off, without] = [far(apart(fitted.clips), was), far(apart(plain.clips), was)];
    expect(off).toBeLessThan(0.03);
    expect(without).toBeGreaterThan(0.2);
    expect(fitted.landed[0]).toBeLessThan(0.04);
    /* A moment that is far from it is as it was without. */
    const early = (of: PairFitted): V =>
      seenAt(sampled(of.clips[0], 0.3, REST) as Pose, at(0, 0, 0), 'rightHand');
    expect(far(early(fitted), early(plain))).toBeLessThan(0.05);
    /* One that missed as it was recorded has no place on them, and is told so. */
    const missed = fitPair(...sides(), { place, lands: [{ by: 0, joint: 'leftFoot', at: 1 }] });
    expect(missed.landed[0]).toBeNaN();
    /* Told how far it may be, it lands on the nearest of them all the same: somebody who stands a hand's breadth farther off than whoever it was recorded with. */
    const farther = [-0.2, 0.76, Math.PI] as const;
    const reaches = fitPair(...sides(), { place: farther, lands: [{ ...lands[0], reach: 0.15 }] });
    expect(reaches.landed[0]).toBeLessThan(0.06);
  });
});
