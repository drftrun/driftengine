import { describe, expect, it } from 'vitest';

import { Skeleton } from '../skeleton.ts';
import type { Pose } from '../pose.ts';
import { JOINTS, PARTS, about, at, far, of, seenAt, standing, turned } from './fixture.ts';
import type { V } from './fixture.ts';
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

  it('IS NOT LIFTED FOR A SHIN THAT TOUCHES THE EDGE OF THE STEP BEHIND, whose knee is high over the ground', () => {
    /* A leg left behind as they go down a stair: the thigh a little ahead, the shin back from it by sixty degrees. */
    const pose = standing();
    turned(pose, 'leftThigh', about([1, 0, 0], -0.35));
    turned(pose, 'leftShin', about([1, 0, 0], 1.4));
    const [knee, foot] = [seenAt(pose, M, 'leftShin'), seenAt(pose, M, 'leftFoot')];
    expect(knee[1]).toBeGreaterThan(0.3);
    /* A step whose edge is in the flesh of that shin, a third of its way down from the knee, and under its foot as well. Under the other one is none of it. */
    const edge = knee[2] + (foot[2] - knee[2]) / 3;
    const high = knee[1] + (foot[1] - knee[1]) / 3 - 0.02;
    const ground = (x: number, z: number): number => (x > 0 && z < edge ? high : 0);
    /* Flesh all the way down that shin, four centimetres before and behind it. */
    const long = Math.hypot(...foot.map((x, c) => x - knee[c]!));
    const shin = [0.2, 0.35, 0.5].flatMap((part) => [
      0,
      -part * long,
      -0.04,
      0,
      -part * long,
      0.04,
    ]);
    const flesh = FLESH.map((one, j) => (j === of('leftShin') ? new Float32Array(shin) : one));
    const hips = [...seenAt(pose, M, 'hips')];
    new OverGround(
      new Skeleton([...JOINTS], new Float32Array(JOINTS.length * 16)),
      PARTS,
      flesh,
    ).hold(pose, M, ground);
    expect(seenAt(pose, M, 'hips')).toEqual(hips);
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

  it('COMES OUT OF IT SLOWLY AND TO THE SAME PLACE, whatever it is that comes up, and nothing of it leaps as it arrives', () => {
    const lies = turned(standing(), 'hips', about([1, 0, 0], -Math.PI / 2));
    lies.translation.set([0, 0.03, 0], of('hips') * 3);
    const toes = turned(standing(), 'leftFoot', about([1, 0, 0], 0.5));
    const reaches = turned(standing(), 'leftUpperArm', about([1, 0, 0], -0.4));
    reaches.translation.set([0, 0.62, 0], of('hips') * 3);
    for (const [what, told] of Object.entries({ toes, lies, reaches })) {
      const copyOf = (pose: Pose): Pose => ({
        translation: pose.translation.slice(),
        rotation: pose.rotation.slice(),
        scale: pose.scale.slice(),
      });
      const whole = copyOf(told);
      expect(over().hold(whole, M), what).toBe(true);
      const one = over();
      const names = JOINTS.map(({ name }) => name);
      const seen: V[][] = [];
      let shown = copyOf(told);
      for (let k = 0; k < 220; k += 1) {
        shown = copyOf(told);
        one.hold(shown, M, undefined, 1 / 110);
        seen.push(names.map((name) => seenAt(shown, M, name)));
      }
      names.forEach((name, j) => {
        expect(
          far(seenAt(shown, M, name), seenAt(whole, M, name)),
          `${what}: ${name}`,
        ).toBeLessThan(0.002);
        let most = 0;
        for (let k = 2; k < seen.length; k += 1)
          most = Math.max(
            most,
            ...[0, 1, 2].map((c) =>
              Math.abs(seen[k]![j]![c]! - 2 * seen[k - 1]![j]![c]! + seen[k - 2]![j]![c]!),
            ),
          );
        /* From rest over a twentieth of a second. It was four centimetres in the picture it arrived in. */
        expect(most, `${what}: ${name}`).toBeLessThan(0.006);
      });
    }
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
