import { expect, test } from 'vitest';
import { CarryGoal } from './carryGoal.ts';
import { unevenPictures } from './checkShown.ts';

const FRAME = 1 / 60;
const far = (a: ArrayLike<number>, b: ArrayLike<number>): number =>
  Math.hypot(a[0]! - b[0]!, a[1]! - b[1]!, a[2]! - b[2]!);
/** How far off the way it was going each place is at most, in millimetres. */
function jerk(places: readonly (readonly number[])[]): number {
  let most = 0;
  for (let i = 2; i < places.length; i += 1)
    most = Math.max(
      most,
      Math.hypot(
        ...[0, 1, 2].map((c) => places[i]![c]! - 2 * places[i - 1]![c]! + places[i - 2]![c]!),
      ),
    );
  return most * 1000;
}

test('A HAND THAT IS TOLD ANOTHER GOAL GOES ON FROM WHERE IT IS, with the speed it had, and is there soon', () => {
  /* Along a line at two metres a second, and then forty centimetres aside and at rest. */
  const goal = (k: number): number[] => (k < 60 ? [k * FRAME * 2, 1, 0] : [2, 1.4, 0.1]);
  const hand = new CarryGoal();
  const [told, shown]: number[][][] = [[], []];
  for (let k = 0; k < 120; k += 1) {
    hand.see(goal(k), FRAME);
    told!.push(goal(k));
    shown!.push([...hand.at]);
  }
  expect(jerk(told!)).toBeGreaterThan(380);
  /* Four tenths of a metre at seventeen a second begin with 32 mm in the first picture. */
  expect(jerk(shown!)).toBeLessThan(36);
  expect(far(shown![59 + 20]!, [2, 1.4, 0.1])).toBeLessThan(0.02);
  expect(hand.isGoing).toBe(false);
});

test('A GOAL THAT ONLY MOVES IS FOLLOWED TO THE HAIR, fast, round a bend, and in pictures that are not as long as each other', () => {
  const hand = new CarryGoal();
  const next = unevenPictures(45);
  for (let k = 0, t = 0; k < 400; k += 1) {
    const dt = next();
    t += dt;
    const to = [Math.sin(t * 6) * 0.6, 1 + Math.cos(t * 5) * 0.4, t * 3];
    hand.see(to, dt, { turn: [Math.sin(t), 0, 0, Math.cos(t)] });
    expect(far(hand.at, to)).toBeLessThan(1e-9);
    expect(Math.abs(hand.turn[0]! * Math.sin(t) + hand.turn[3]! * Math.cos(t))).toBeCloseTo(1, 9);
  }
});

test('how it is turned goes on as well, the short way', () => {
  const hand = new CarryGoal();
  const degrees = (q: ArrayLike<number>): number =>
    2 * Math.acos(Math.min(1, Math.abs(q[3]!))) * (180 / Math.PI);
  hand.see([0, 1, 0], FRAME, { turn: [0, 0, 0, 1] });
  let [was, most] = [0, 0];
  for (let k = 0; k < 40; k += 1) {
    /* A hundred degrees round, told as the other of the two quaternions that say it. */
    hand.see([0, 1, 0], FRAME, { turn: [0, -Math.sin(0.8727), 0, -Math.cos(0.8727)] });
    const now = degrees(hand.turn);
    most = Math.max(most, Math.abs(now - was));
    was = now;
  }
  expect(was).toBeCloseTo(100, 0);
  expect(most).toBeLessThan(12);
});

test('AN ELBOW THAT IS TOLD THE OTHER SIDE GOES ROUND THE LIMB, and is not there in one picture', () => {
  const hand = new CarryGoal();
  const [root, to] = [
    [0, 1.4, 0],
    [0, 1.4, 0.5],
  ];
  let [was, most, last]: [number | null, number, number] = [null, 0, 0];
  for (let k = 0; k < 90; k += 1) {
    hand.see(to, FRAME, { root, pole: k < 30 ? [0, 0.4, 0.2] : [0.05, 2.4, 0.2] });
    const now = Math.atan2(hand.pole[0]!, hand.pole[1]! - 1.4);
    if (was !== null) {
      const by = Math.abs(now - was);
      most = Math.max(most, Math.min(by, Math.PI * 2 - by));
    }
    was = last = now;
  }
  expect(most * (180 / Math.PI)).toBeLessThan(16);
  expect(last).toBeCloseTo(Math.atan2(0.05, 1), 2);
  /* It is as far out as the limb is long at least, or a target that comes nearer runs past it. */
  expect(far(hand.pole, [0, 1.4, 0.25])).toBeGreaterThan(0.5);
});

test('what was not told for a while begins where it is told', () => {
  const hand = new CarryGoal();
  hand.see([0, 1, 0], FRAME);
  hand.see([0, 1, 0], FRAME);
  hand.see([1, 1, 0], 0.2, { turn: [1, 0, 0, 0] });
  expect([...hand.turn]).toEqual([1, 0, 0, 0]);
  hand.see([1, 1, 0], 0.2, { turn: [0, 1, 0, 0] });
  expect([...hand.turn]).toEqual([0, 1, 0, 0]);
  expect([...hand.at]).toEqual([1, 1, 0]);
  hand.see([1, 1, 0], FRAME);
  hand.see([3, 1, 0], FRAME);
  expect(hand.at[0]).toBeLessThan(1.2);
  hand.forget();
  hand.see([5, 1, 0], FRAME);
  expect([...hand.at]).toEqual([5, 1, 0]);
});
