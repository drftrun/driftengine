import { expect, test } from 'vitest';
import { FRAME, JOINTS, about, at, standing, turned } from './alive/fixture.ts';
import { refuseClips } from './checkClip.ts';
import type { ShownBody, ShownPlay } from './checkShown.ts';
import { checkShown, checkShownMoves, unevenPictures } from './checkShown.ts';
import type { Pose } from './pose.ts';

/** An arm that swings, by so many seconds of it. */
const swings = (t: number): Pose =>
  turned(standing(), 'leftUpperArm', about([1, 0, 0], -0.7 + 0.7 * Math.cos(t * 5)));
/** Somebody who walks on at a metre and a half a second, counted in steps, and drawn between two of them or not. */
const walks = (isBetween: boolean) => (): ShownPlay => {
  let steps = 0;
  return {
    step: () => (steps += 1),
    show: (alpha) => ({
      pose: standing(),
      at: at(0, 1.5 * FRAME * (isBetween ? steps + alpha : steps), 0),
    }),
  };
};

test('WHAT IS COUNTED IN WHOLE STEPS IS FOUND, which an even sixty never shows', () => {
  expect(checkShown('walks', JOINTS, walks(true), { seconds: 2 })).toEqual([]);
  expect(
    checkShown('walks', JOINTS, walks(false), { seconds: 2, rates: [{ hz: 60, isUneven: false }] }),
  ).toEqual([]);
  const [worst] = checkShown('walks', JOINTS, walks(false), { seconds: 2 });
  expect(worst).toMatchObject({ kind: 'stands still', rate: { hz: 144 } });
  /* 60 steps a second in 144 pictures: in more than half of them nothing moves. */
  expect(worst!.much).toBeGreaterThan(150);
  expect(() => refuseClips([worst!])).toThrow(/walks: .* stands still in .* pictures/);
});

test('A MOVEMENT THAT IS EVEN IS EVEN AT EVERY RATE, however uneven its pictures are', () => {
  expect(
    checkShown('swings', JOINTS, () => ({ show: (_a, _dt, t) => ({ pose: swings(t) }) }), {
      seconds: 3,
      degrees: 2,
      millimetres: 6,
    }),
  ).toEqual([]);
});

test('a joint that is told something else in one picture is said by name, when and at which rate, once', () => {
  const found = checkShown(
    'drops it',
    JOINTS,
    () => ({
      show: (_a, _dt, t) => ({
        pose: turned(standing(), 'leftForearm', about([1, 0, 0], t < 1 ? 0 : -1.2)),
      }),
    }),
    { seconds: 2 },
  );
  const forearm = found.filter(({ name }) => name === 'leftForearm');
  expect(forearm.map(({ kind }) => kind)).toEqual(['turns']);
  /* 69 degrees, and up to a quarter more where the picture after it was the longer one. */
  expect(forearm[0]!.much).toBeGreaterThan(67);
  expect(forearm[0]!.much).toBeLessThan(90);
  expect(forearm[0]!.past).toBeCloseTo(forearm[0]!.much - 32, 5);
  expect(forearm[0]!.seconds).toBeCloseTo(1, 1);
  expect(found.some(({ name, kind }) => name === 'leftHand' && kind === 'goes')).toBe(true);
  /* Told to be a cut it is one, and what is left out is left out with all that hangs from it. */
  const cut = (): ShownPlay => {
    let was = 0;
    return {
      show: (_a, _dt, t) => {
        const isCut = was < 1 && t >= 1;
        was = t;
        return {
          pose: turned(standing(), 'leftForearm', about([1, 0, 0], t < 1 ? 0 : -1.2)),
          isCut,
        };
      },
    };
  };
  expect(checkShown('is cut', JOINTS, cut, { seconds: 2 })).toEqual([]);
  expect(
    checkShown(
      'is left',
      JOINTS,
      () => ({
        show: (_a, _dt, t) => ({
          pose: turned(standing(), 'leftForearm', about([1, 0, 0], t < 1 ? 0 : -1.2)),
        }),
      }),
      { seconds: 2, leaves: ['leftForearm'] },
    ),
  ).toEqual([]);
});

test('pictures are uneven as on a real screen, the same each time, and take as long as they should on the whole', () => {
  const [one, other] = [unevenPictures(45), unevenPictures(45)];
  const all = Array.from({ length: 4500 }, () => one());
  expect(all.slice(0, 50)).toEqual(Array.from({ length: 50 }, () => other()));
  expect(Math.max(...all) / Math.min(...all)).toBeGreaterThan(2.5);
  expect(all.reduce((a, b) => a + b, 0) / 100).toBeCloseTo(1.06, 1);
});

test('A CHECK THAT SAW NOTHING SAYS SO, and so does one that was shown what is no number', () => {
  expect(() => checkShown('nothing', JOINTS, walks(true), { seconds: -1 })).toThrow(
    /nothing was shown/,
  );
  const none = standing();
  none.rotation[4] = Number.NaN;
  expect(() =>
    checkShown('broken', JOINTS, () => ({ show: () => ({ pose: none }) }), { seconds: 1 }),
  ).toThrow(/no number/);
});

test('OF SOMEBODY WHO HOLDS STILL A TWITCH OF TWO MILLIMETRES IS FOUND, a hundred and sixty of which nobody is told while they move', () => {
  /* Their chest breathes by six millimetres, and whatever is off by less than two is left as it is: so it comes, and goes, all at once. */
  const breathes = (least: number) => (): ShownPlay => ({
    show: (_a, _dt, t) => {
      const by = 0.003 * (1 - Math.cos(t * 1.6));
      const pose = standing();
      const o = JOINTS.findIndex(({ name }) => name === 'chest') * 3 + 1;
      pose.translation[o] = (pose.translation[o] as number) + (by < least ? 0 : by);
      return { pose };
    },
  });
  const how = { seconds: 6, rates: [57, 110].map((hz) => ({ hz, isUneven: true })) };
  const still = { from: 1 };
  expect(checkShown('waits', JOINTS, breathes(0), { ...how, still })).toEqual([]);
  expect(checkShown('waits', JOINTS, breathes(0.002), how)).toEqual([]);
  const [worst] = checkShown('waits', JOINTS, breathes(0.002), { ...how, still });
  expect(worst).toMatchObject({ kind: 'stirs' });
  /* Two millimetres in a picture of up to a hundred and tenth of a second, which is nearly four in a sixtieth. */
  expect(worst!.much).toBeGreaterThan(2);
  expect(worst!.says).toMatch(/farther in a sixtieth of a second .* while they hold still/);
  /* Told to begin after its end nothing is asked, and that is no answer. */
  expect(() => checkShown('waits', JOINTS, breathes(0), { ...how, still: { from: 7 } })).toThrow(
    /hold still from 7 s on/,
  );
});

test('MOVEMENTS ARE PLAYED ONE AFTER ANOTHER ON ONE BODY, IN TWO ORDERS, and what is wrong only after another one is said with that order', () => {
  /* A slide whose arm begins from where the one before left it, and at once: after a climb that is a leap, and after itself or first of all it is none. */
  const bodies: string[][] = [];
  const body = (): ShownBody => {
    const played: string[] = [];
    bodies.push(played);
    let now = '';
    return {
      plays(name) {
        played.push(name);
        now = name;
      },
      show(_, _dt, seconds) {
        const goes = now === 'climb' ? -1.4 * Math.min(1, seconds / 0.7) : 0;
        return { pose: turned(standing(), 'leftForearm', about([1, 0, 0], goes)) };
      },
    };
  };
  const moves = [
    { name: 'slide', seconds: 1 },
    { name: 'climb', seconds: 1 },
  ];
  const how = { rates: [{ hz: 57, isUneven: false }] };
  const found = checkShownMoves(moves, JOINTS, body, how).filter(({ kind }) => kind === 'turns');
  expect(found.map(({ name }) => name)).toEqual(['leftForearm']);
  expect(found[0]!.says).toMatch(
    /^slide \(after climb, in the order climb, slide\): "leftForearm" turns \d+ degrees/,
  );
  expect(bodies).toEqual([
    ['slide', 'climb'],
    ['climb', 'slide'],
  ]);
  /* In the order it was told in alone nothing is found of it, and one that is alone is played twice. */
  expect(checkShownMoves(moves, JOINTS, body, { ...how, orders: [['slide', 'climb']] })).toEqual(
    [],
  );
  bodies.length = 0;
  checkShownMoves([moves[0]!], JOINTS, body, how);
  expect(bodies).toEqual([['slide'], ['slide', 'slide']]);
  expect(() => checkShownMoves(moves, JOINTS, body, { orders: [['jump']] })).toThrow(
    /an order has "jump", and the movements are slide, climb/,
  );
});
