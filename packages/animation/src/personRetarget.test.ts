import type { AnimationClip, Joint } from '@driftengine/drft';
import { describe, expect, it } from 'vitest';

import { DEG, JOINTS, PARTS, about, copy, far, of, standing, turned } from './alive/fixture.ts';
import type { Q, V } from './alive/fixture.ts';
import { places, standIn, turnInto, turns } from './alive/standing.ts';
import type { PersonJoints } from './alive/standing.ts';
import { sampleHeld } from './clip.ts';
import { PersonRetarget, retargetPersonClip } from './personRetarget.ts';
import type { Pose } from './pose.ts';
import { createPose } from './pose.ts';

/* Somebody else: a head smaller, longer in the leg, three joints in the back, no collar bones, bound with their arms straight out, and every bone turned in a way of its own. */
const OTHER: readonly (readonly [string, string | null, V])[] = [
  ['pelvis', null, [0, 0.84, 0]],
  ['back1', 'pelvis', [0, 0.95, 0]],
  ['back2', 'back1', [0, 1.05, 0]],
  ['back3', 'back2', [0, 1.14, 0]],
  ['nape', 'back3', [0, 1.29, 0]],
  ['skull', 'nape', [0, 1.38, 0.01]],
  ...([1, -1] as const).flatMap((s): [string, string, V][] => {
    const o = s === 1 ? 'L' : 'R';
    return [
      [`arm${o}`, 'back3', [0.16 * s, 1.25, 0]],
      [`fore${o}`, `arm${o}`, [0.39 * s, 1.25, 0]],
      [`hand${o}`, `fore${o}`, [0.6 * s, 1.25, 0.01]],
      [`leg${o}`, 'pelvis', [0.09 * s, 0.8, 0]],
      [`calf${o}`, `leg${o}`, [0.09 * s, 0.48, 0.01]],
      [`foot${o}`, `calf${o}`, [0.09 * s, 0.07, 0]],
      [`ball${o}`, `foot${o}`, [0.09 * s, 0.02, 0.12]],
    ];
  }),
];
const NAMES = OTHER.map(([name]) => name);
const THEIRS: readonly Joint[] = OTHER.map(([name, up]) => ({
  name,
  parent: up === null ? -1 : NAMES.indexOf(up),
}));
const side = (o: string) => ({
  upperArm: `arm${o}`,
  forearm: `fore${o}`,
  hand: `hand${o}`,
  thigh: `leg${o}`,
  shin: `calf${o}`,
  foot: `foot${o}`,
  toe: `ball${o}`,
});
const PERSON: PersonJoints = { neck: 'nape', head: 'skull', left: side('L'), right: side('R') };
const mul = (a: Q, b: Q): Q => [
  a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1],
  a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
  a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3],
  a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2],
];
const back = ([x, y, z, w]: Q): Q => [-x, -y, -z, w];
function bound(): Pose {
  const pose = createPose(THEIRS.length);
  const own = THEIRS.map((_, j): Q =>
    about([Math.sin(j), Math.cos(j), 0].map((v, _k, all) => v / Math.hypot(...all)) as V, 0.7 * j),
  );
  OTHER.forEach(([, up, at], j) => {
    const p = up === null ? -1 : NAMES.indexOf(up);
    const from = p < 0 ? [0, 0, 0] : OTHER[p]![2];
    const over: Q = p < 0 ? [0, 0, 0, 1] : own[p]!;
    const out = new Float64Array(3);
    turnInto(out, 0, back(over), 0, at[0] - from[0]!, at[1] - from[1]!, at[2] - from[2]!);
    pose.translation.set(out, j * 3);
    pose.rotation.set(mul(back(over), own[j]!), j * 4);
  });
  return pose;
}
const place = (joints: readonly Joint[], pose: Pose, name: string): V => {
  standIn(joints, pose);
  const j = joints.findIndex((one) => one.name === name);
  return [...places.slice(j * 3, j * 3 + 3)] as V;
};
const way = (joints: readonly Joint[], pose: Pose, a: string, b: string): V => {
  const [p, q] = [place(joints, pose, a), place(joints, pose, b)];
  const v = q.map((x, c) => x - p[c]!) as V;
  return v.map((x) => x / Math.hypot(...v)) as V;
};
const angle = (a: V, b: V): number =>
  Math.acos(
    Math.min(
      1,
      a.reduce((s, x, c) => s + x * b[c]!, 0),
    ),
  ) * DEG;
/** Somebody in the middle of a stride with one arm up and round. */
function doing(): Pose {
  const pose = standing();
  turned(pose, 'hips', about([0, 1, 0], 0.3));
  turned(pose, 'spine', about([1, 0, 0], 0.2));
  turned(pose, 'chest', about([0, 1, 0], -0.5));
  turned(pose, 'leftUpperArm', mul(about([0, 0, 1], 1.4), about([1, 0, 0], -0.5)));
  turned(pose, 'leftForearm', about([1, 0, 0], -1.1));
  turned(pose, 'rightUpperArm', about([1, 0, 0], 0.6));
  turned(pose, 'leftThigh', about([1, 0, 0], -0.7));
  turned(pose, 'leftShin', about([1, 0, 0], 0.5));
  turned(pose, 'rightThigh', about([1, 0, 0], 0.4));
  turned(pose, 'rightShin', about([1, 0, 0], 0.6));
  pose.translation.set([0.05, 0.86, 0.2], 0);
  return pose;
}
const LIMBS = [
  ['leftUpperArm', 'leftForearm', 'armL', 'foreL'],
  ['leftForearm', 'leftHand', 'foreL', 'handL'],
  ['rightUpperArm', 'rightForearm', 'armR', 'foreR'],
  ['leftThigh', 'leftShin', 'legL', 'calfL'],
  ['rightShin', 'rightFoot', 'calfR', 'footR'],
] as const;
const FROM = { joints: JOINTS, rest: standing(), person: PARTS };
const TO = { joints: THEIRS, rest: bound(), person: PERSON };

describe('a movement of one person on another', () => {
  it('POINTS EVERY LIMB THE WAY IT POINTED, however either was bound and however many joints their backs have', () => {
    const out = createPose(THEIRS.length);
    new PersonRetarget(FROM, TO, { feet: false }).apply(doing(), out);
    for (const [a, b, c, d] of LIMBS)
      expect(angle(way(JOINTS, doing(), a, b), way(THEIRS, out, c, d)), a).toBeLessThan(1);
    /* The back bends and turns by as much, over all of it. */
    const chest = (joints: readonly Joint[], pose: Pose, name: string, rest: Pose): V => {
      const j = joints.findIndex((one) => one.name === name);
      standIn(joints, rest);
      const built = Array.from(turns.slice(j * 4, j * 4 + 4)) as Q;
      standIn(joints, pose);
      const now = Array.from(turns.slice(j * 4, j * 4 + 4)) as Q;
      const v = new Float64Array(3);
      turnInto(v, 0, mul(now, back(built)), 0, 0, 0, 1);
      return [...v] as V;
    };
    expect(
      angle(chest(JOINTS, doing(), 'chest', standing()), chest(THEIRS, out, 'back3', bound())),
    ).toBeLessThan(1);
    expect(
      angle(chest(JOINTS, doing(), 'head', standing()), chest(THEIRS, out, 'skull', bound())),
    ).toBeLessThan(1);
    const row = ['pelvis', 'back1', 'back2', 'back3'].map((name) =>
      chest(THEIRS, out, name, bound()),
    );
    const all = angle(row[0]!, row[3]!);
    for (let i = 1; i < 4; i += 1)
      expect(angle(row[i - 1]!, row[i]!), `${i}`).toBeLessThan(all * 0.72);
  });

  it('AND HAS THEM STAND WHERE THEY STOOD, as much nearer as their legs are shorter, with feet that stay where they are put', () => {
    const one = new PersonRetarget(FROM, TO);
    const long = (0.32016 + 0.41012) / (0.3933 + 0.3932);
    const out = createPose(THEIRS.length);
    /* As they stand they stand. */
    one.apply(standing(), out);
    for (const o of ['L', 'R'])
      expect(
        far(place(THEIRS, out, `ball${o}`), OTHER.find(([name]) => name === `ball${o}`)![2]),
      ).toBeLessThan(0.03);
    let was: V | null = null;
    for (let k = 0; k < 20; k += 1) {
      /* Their hips go over a left foot that stands. */
      const pose = standing();
      pose.translation.set([0, 0.88, 0.01 * k], 0);
      const by = Math.asin((0.01 * k) / 0.8);
      turned(pose, 'leftThigh', about([1, 0, 0], by));
      turned(pose, 'leftFoot', about([1, 0, 0], -by));
      const foot = place(JOINTS, pose, 'leftFoot');
      one.apply(pose, out);
      const now = place(THEIRS, out, 'footL');
      expect(place(THEIRS, out, 'pelvis')[2]).toBeCloseTo(0.01 * k * long, 3);
      expect(Math.abs(now[2] - foot[2] * long)).toBeLessThan(0.002);
      if (was !== null) expect(Math.abs(now[1] - was[1])).toBeLessThan(0.004);
      was = now;
    }
  });

  it('IS THE OTHER WAY ROUND WHERE IT IS MIRRORED: what the left did the right does', () => {
    const out = createPose(THEIRS.length);
    new PersonRetarget(FROM, TO, { isMirrored: true, feet: false }).apply(doing(), out);
    const flipped = ([x, y, z]: V): V => [-x, y, z];
    expect(
      angle(
        flipped(way(JOINTS, doing(), 'leftUpperArm', 'leftForearm')),
        way(THEIRS, out, 'armR', 'foreR'),
      ),
    ).toBeLessThan(1);
    expect(
      angle(
        flipped(way(JOINTS, doing(), 'rightThigh', 'rightShin')),
        way(THEIRS, out, 'legL', 'calfL'),
      ),
    ).toBeLessThan(1);
    expect(place(THEIRS, out, 'pelvis')[0]).toBeLessThan(-0.03);
    /* On themselves twice over it is what it was. */
    const mine = createPose(JOINTS.length);
    const twice = createPose(JOINTS.length);
    const mirror = new PersonRetarget(FROM, FROM, { isMirrored: true, feet: false });
    mirror.apply(doing(), mine);
    mirror.apply(copy(mine), twice);
    for (const [a, b] of LIMBS)
      expect(angle(way(JOINTS, twice, a, b), way(JOINTS, doing(), a, b)), a).toBeLessThan(0.2);
  });

  it('LIFTS A COLLAR BONE WITH AN ARM WHERE THE MOVEMENT KNOWS OF NONE', () => {
    const high = bound();
    /* Both arms straight up, from straight out. */
    for (const [name, s] of [
      ['armL', 1],
      ['armR', -1],
    ] as const) {
      const j = NAMES.indexOf(name);
      standIn(THEIRS, bound());
      const parent = Array.from(turns.slice(THEIRS[j]!.parent * 4, THEIRS[j]!.parent * 4 + 4)) as Q;
      const own = Array.from(turns.slice(j * 4, j * 4 + 4)) as Q;
      high.rotation.set(mul(back(parent), mul(about([0, 0, 1], 1.5 * s), own)), j * 4);
    }
    const out = createPose(JOINTS.length);
    new PersonRetarget(TO, FROM, { feet: false }).apply(high, out);
    expect(place(JOINTS, out, 'leftUpperArm')[1]).toBeGreaterThan(
      place(JOINTS, standing(), 'leftUpperArm')[1] + 0.025,
    );
    expect(
      angle(way(JOINTS, out, 'leftUpperArm', 'leftForearm'), way(THEIRS, high, 'armL', 'foreL')),
    ).toBeLessThan(1);
    const low = createPose(JOINTS.length);
    new PersonRetarget(TO, FROM, { feet: false }).apply(bound(), low);
    expect(of('leftCollar')).toBeGreaterThan(0);
  });

  it('AND A WHOLE CLIP AT ONCE, which is played as any other', () => {
    const clip: AnimationClip = {
      name: 'nod',
      durationSec: 1,
      tracks: [
        {
          joint: of('head'),
          path: 'rotation',
          times: new Float32Array([0, 1]),
          values: new Float32Array([0, 0, 0, 1, ...about([1, 0, 0], 0.6)]),
        },
      ],
    };
    const made = retargetPersonClip(clip, new PersonRetarget(FROM, TO));
    expect(made.durationSec).toBe(1);
    const out = bound();
    sampleHeld(made, 1, out);
    const plain = createPose(THEIRS.length);
    const pose = turned(standing(), 'head', about([1, 0, 0], 0.6));
    new PersonRetarget(FROM, TO).apply(pose, plain);
    for (const name of ['skull', 'handL', 'ballR'])
      expect(far(place(THEIRS, out, name), place(THEIRS, plain, name)), name).toBeLessThan(0.002);
  });
});

describe('two skeletons that were built standing otherwise', () => {
  /** The same person, built with their legs apart and their feet as flat as before, their hips lower for it. */
  const apart = (() => {
    const pose = createPose(THEIRS.length);
    const places2 = OTHER.map(([name, , [x, y, z]]): V => {
      const s = Math.sign(x);
      if (/^(calf|foot|ball)/.test(name)) return [x + 0.2 * s, y, z];
      /* The hips and all over them come down by what the legs lose. */
      return [x, y - 0.06, z];
    });
    THEIRS.forEach(({ parent }, j) => {
      const up = parent < 0 ? [0, 0, 0] : places2[parent]!;
      for (let c = 0; c < 3; c += 1) pose.translation[j * 3 + c] = places2[j]![c]! - up[c]!;
    });
    return pose;
  })();

  it('STAND ON THE FLOOR ALL THE SAME: how high hips are is told by the legs and not by the pose of whoever built them', () => {
    const mine = { joints: JOINTS, rest: standing(), person: PARTS };
    const one = new PersonRetarget({ joints: THEIRS, rest: apart, person: PERSON }, mine);
    /* Standing up straight, with their hips where straight legs put them. */
    const stands = createPose(THEIRS.length);
    THEIRS.forEach(({ parent }, j) => {
      const at = OTHER[j]![2];
      const up = parent < 0 ? [0, 0, 0] : OTHER[parent]![2];
      for (let c = 0; c < 3; c += 1) stands.translation[j * 3 + c] = at[c]! - up[c]!;
    });
    const out = createPose(JOINTS.length);
    one.apply(stands, out);
    standIn(JOINTS, out);
    expect(places[of('leftFoot') * 3 + 1]).toBeCloseTo(0.08, 2);
    expect(places[of('hips') * 3 + 1]).toBeGreaterThan(0.88);
    expect(places[of('hips') * 3 + 1]).toBeLessThan(0.925);
  });
});

describe('an arm whose recording had it turned wrongly about itself', () => {
  it('IS TURNED TO WHERE ITS ELBOW FOLDS, and its hand is where it was', () => {
    const rest = standing();
    const same = { joints: JOINTS, rest, person: PARTS };
    const one = new PersonRetarget(same, same);
    /* The forearm folded by eighty degrees; then the upper arm turned about its own bone by fifty, and the forearm back by as much, so that nothing but the sleeve is otherwise. */
    const right = turned(standing(), 'leftForearm', about([-1, 0, 0], 80 / DEG));
    const [upper, fore] = [of('leftUpperArm'), of('leftForearm')];
    standIn(JOINTS, rest);
    const bone = [0, 1, 2].map((c) => places[fore * 3 + c]! - places[upper * 3 + c]!) as V;
    const long = Math.hypot(...bone);
    const axis = bone.map((x) => x / long) as V;
    const wrung = turned(standing(), 'leftUpperArm', about(axis, 30 / DEG));
    const back = about(axis, -30 / DEG);
    const [bx, by, bz, bw] = [0, 1, 2, 3].map((c) => right.rotation[fore * 4 + c]!) as Q;
    const [ax, ay, az, aw] = back;
    wrung.rotation.set(
      [
        aw * bx + ax * bw + ay * bz - az * by,
        aw * by - ax * bz + ay * bw + az * bx,
        aw * bz + ax * by - ay * bx + az * bw,
        aw * bw - ax * bx - ay * by - az * bz,
      ],
      fore * 4,
    );
    const [a, b] = [createPose(JOINTS.length), createPose(JOINTS.length)];
    one.apply(right, a);
    one.apply(wrung, b);
    const handOf = (pose: Pose): readonly number[] => {
      standIn(JOINTS, pose);
      return [0, 1, 2].map((c) => places[of('leftHand') * 3 + c]!);
    };
    handOf(a).forEach((x, c) => expect(handOf(b)[c]).toBeCloseTo(x, 4));
    const off = Math.abs(
      [0, 1, 2, 3].reduce(
        (sum, c) => sum + a.rotation[upper * 4 + c]! * b.rotation[upper * 4 + c]!,
        0,
      ),
    );
    expect(2 * Math.acos(Math.min(1, off)) * DEG).toBeLessThan(3);
  });
});
