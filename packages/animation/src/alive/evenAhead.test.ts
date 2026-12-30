import { expect, test } from 'vitest';
import type { Pose } from '../pose.ts';
import { Skeleton } from '../skeleton.ts';
import { solveTwoBone } from '../ik.ts';
import { EvenAhead } from './evenAhead.ts';
import { JOINTS, PARTS, at, copy, far, of, seenAt, standing } from './fixture.ts';
import type { V } from './fixture.ts';

const NONE = new Float32Array(JOINTS.length * 16).map((_, i) => ((i % 16) % 5 === 0 ? 1 : 0));
const HERE = at(0, 0, 0);
const smooth = (t: number): number => {
  const x = Math.max(0, Math.min(1, t));
  return x * x * (3 - 2 * x);
};
const LONG = 1.1;
/**
 * Somebody who climbs onto something a metre high: the left foot goes up close past its own hip and stands there, the right one stands until then and follows. Out of a few places that are gone between, as such a movement is worked out in a game.
 */
function climbs(t: number, out: Pose): void {
  const rest = standing();
  out.translation.set(rest.translation);
  out.rotation.set(rest.rotation);
  out.scale.set(rest.scale);
  const up = smooth((t - 0.45) / 0.55);
  out.translation[1] = 0.9 - 0.12 * smooth(t / 0.35) * (1 - up) + up * 1.0;
  out.translation[2] = up * 0.45;
  const skeleton = new Skeleton(JOINTS, NONE);
  const line = (points: readonly (readonly [at: number, V])[]): V => {
    const next = Math.max(
      1,
      points.findIndex(([when]) => when >= t),
    );
    const [a, b] = [points[next - 1]!, points[next] ?? points.at(-1)!];
    const f = smooth((t - a[0]) / Math.max(1e-6, b[0] - a[0]));
    return [0, 1, 2].map((c) => a[1][c]! + (b[1][c]! - a[1][c]!) * f) as V;
  };
  const left = line([
    [0, [0.11, 0.08, 0]],
    [0.1, [0.11, 0.08, 0]],
    [0.26, [0.11, 0.55, 0.12]],
    [0.45, [0.11, 1.08, 0.42]],
    [LONG, [0.11, 1.08, 0.42]],
  ]);
  const right = line([
    [0, [-0.11, 0.08, 0]],
    [0.55, [-0.11, 0.08, 0]],
    [0.77, [-0.11, 0.85, 0.2]],
    [0.98, [-0.11, 1.08, 0.45]],
    [LONG, [-0.11, 1.08, 0.45]],
  ]);
  for (const [side, target] of [
    ['left', left],
    ['right', right],
  ] as const)
    solveTwoBone(
      skeleton,
      out,
      of(`${side}Thigh`),
      of(`${side}Shin`),
      of(`${side}Foot`),
      target,
      [target[0], target[1] + 2.6, target[2] + 1.5],
      { tipTurn: [0, 0, 0, 1] },
    );
}
const STANDS = [
  { foot: 'right', from: 0, to: 0.55 },
  { foot: 'left', from: 0.45, to: LONG },
  { foot: 'right', from: 0.98, to: LONG },
] as const;
/** Where a joint is in sixty pictures a second of it, as it is told and evened. */
function seen(isEven: boolean): (name: string) => V[] {
  const poses: Pose[] = [];
  const evens = new EvenAhead(new Skeleton(JOINTS, NONE), PARTS);
  if (isEven) evens.begin(LONG, climbs, STANDS);
  const pose = standing();
  for (let k = 0; k <= Math.round(LONG * 60); k += 1) {
    climbs(k / 60, pose);
    evens.apply(pose, k / 60);
    poses.push(copy(pose));
  }
  return (name) => poses.map((one) => seenAt(one, HERE, name));
}
/** How far a place is off the way it was going at most, in millimetres. */
const jerk = (line: readonly V[]): number =>
  Math.max(
    ...line
      .slice(2)
      .map(
        (p, i) => Math.hypot(...p.map((x, c) => x - 2 * line[i + 1]![c]! + line[i]![c]!)) * 1000,
      ),
  );
const [told, even] = [seen(false), seen(true)];

test('A KNEE WHOSE FOOT PASSES CLOSE TO ITS OWN HIP IS EVENED, and comes neither early nor late', () => {
  const [was, is] = [jerk(told('leftShin')), jerk(even('leftShin'))];
  expect(was).toBeGreaterThan(40);
  expect(is).toBeLessThan(was * 0.55);
  /* The other leg is pulled straight before it leaves the ground, which is in the movement itself. */
  expect(jerk(even('rightShin'))).toBeLessThan(jerk(told('rightShin')) * 1.2);
  /* Of all the ways to lay the one over the other in time, the best is none. */
  const off = (by: number): number => {
    const [a, b] = [told('leftShin'), even('leftShin')];
    let sum = 0;
    for (let k = 6; k < a.length - 6; k += 1) sum += far(a[k]!, b[k + by]!);
    return sum;
  };
  for (const by of [-2, -1, 1, 2]) expect(off(0), `${by}`).toBeLessThan(off(by));
});

test('WHAT STANDS IS WHERE IT WAS TOLD TO STAND, and both ends are as they were told', () => {
  const [a, b] = [told('leftFoot'), even('leftFoot')];
  for (let k = 27; k < a.length; k += 1) expect(far(a[k]!, b[k]!), `${k}`).toBeLessThan(1e-4);
  const [c, d] = [told('rightFoot'), even('rightFoot')];
  for (let k = 0; k <= 33; k += 1) expect(far(c[k]!, d[k]!), `${k}`).toBeLessThan(1e-4);
  for (const name of ['leftShin', 'rightShin', 'leftHand', 'rightToe'])
    for (const k of [0, a.length - 1])
      expect(far(told(name)[k]!, even(name)[k]!), name).toBeLessThan(1e-3);
});

test('a second one that is longer has room, and one that was broken off is not laid over anything', () => {
  const evens = new EvenAhead(new Skeleton(JOINTS, NONE), PARTS);
  expect(evens.isKnown).toBe(false);
  evens.begin(0.2, climbs);
  evens.begin(LONG, climbs, STANDS);
  const pose = standing();
  climbs(0.3, pose);
  const was = copy(pose);
  evens.apply(pose, 0.3);
  expect(far(seenAt(pose, HERE, 'leftShin'), seenAt(was, HERE, 'leftShin'))).toBeGreaterThan(1e-3);
  evens.forget();
  const left = copy(was);
  evens.apply(left, 0.3);
  expect([...left.rotation]).toEqual([...was.rotation]);
  expect(() => evens.begin(0, climbs)).toThrow(/is none/);
});

test('a turn that is told as its other four numbers from one moment to the next is the same turn', () => {
  const [one, other] = [
    new EvenAhead(new Skeleton(JOINTS, NONE), PARTS),
    new EvenAhead(new Skeleton(JOINTS, NONE), PARTS),
  ];
  let n = 0;
  one.begin(LONG, climbs);
  other.begin(LONG, (t, out) => {
    climbs(t, out);
    n += 1;
    for (const j of [of('leftThigh'), of('rightShin')])
      if (n % 2 === 0) for (let c = 0; c < 4; c += 1) out.rotation[j * 4 + c]! *= -1;
  });
  for (const t of [0.2, 0.33, 0.6, 0.85]) {
    const [a, b] = [standing(), standing()];
    climbs(t, a);
    climbs(t, b);
    one.apply(a, t);
    other.apply(b, t);
    for (const name of ['leftFoot', 'rightFoot'])
      expect(far(seenAt(a, HERE, name), seenAt(b, HERE, name))).toBeLessThan(1e-5);
  }
});
