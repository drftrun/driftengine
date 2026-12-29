import type { AnimationClip } from '@driftengine/drft';
import { describe, expect, it } from 'vitest';

import { JOINTS, PARTS, about, of, standing, turned } from './alive/fixture.ts';
import type { Q, V } from './alive/fixture.ts';
import type { Pose } from './pose.ts';
import { createPose } from './pose.ts';
import { PoseRarity } from './poseRarity.ts';

const RAD = Math.PI / 180;
const X: V = [1, 0, 0];
const Y: V = [0, 1, 0];
const Z: V = [0, 0, 1];

/** A clip told ten times a second: which joints are turned about which line, and how far at a second of it, in degrees. */
function clipOf(
  name: string,
  durationSec: number,
  moves: Readonly<Record<string, readonly [V, (second: number) => number]>>,
): AnimationClip {
  const count = Math.round(durationSec * 10) + 1;
  const times = Float32Array.from({ length: count }, (_, k) => k / 10);
  return {
    name,
    durationSec,
    tracks: Object.entries(moves).map(([joint, [line, by]]) => ({
      joint: of(joint),
      path: 'rotation' as const,
      times,
      values: Float32Array.from(Array.from(times).flatMap((t) => about(line, by(t) * RAD))),
    })),
  };
}
const steady =
  (perSecond: number, from = 0) =>
  (t: number): number =>
    from + perSecond * t;
/** Somebody as they were built, with some joints turned. */
const posed = (...turns: readonly (readonly [string, V, number])[]): Pose =>
  turns.reduce((pose, [joint, line, by]) => turned(pose, joint, about(line, by * RAD)), standing());
const joined = ([ax, ay, az, aw]: Q, [bx, by, bz, bw]: Q): Q => [
  aw * bx + ax * bw + ay * bz - az * by,
  aw * by - ax * bz + ay * bw + az * bx,
  aw * bz + ax * by - ay * bx + az * bw,
  aw * bw - ax * bx - ay * by - az * bz,
];
/** A clip that is told once a second of time, and in which no pose is nearer than twenty degrees to one two seconds off: an arm raised by ten degrees a second. */
const raises = clipOf('raises', 12, { leftUpperArm: [X, steady(-10)] });

describe('how rare a pose is', () => {
  it('SAYS WHICH ARM IS WHERE NO CLIP EVER HAS ONE, and that the rest of them is as it always is', () => {
    const rarity = new PoseRarity(JOINTS, PARTS, standing(), [raises]);
    expect(rarity.count).toBe(121);
    const { leftArm, rightArm, leftLeg, rightLeg, trunk, whole } = rarity.of(
      posed(['leftUpperArm', X, -40], ['rightUpperArm', Z, -90]),
    );
    expect(leftArm).toEqual({ inAHundred: 100, far: expect.closeTo(0, 1) });
    for (const one of [leftLeg, rightLeg, trunk]) expect(one.inAHundred).toBe(100);
    /* A quarter turn out to the side from an arm that hangs, or as far from one that is raised a little: the chord of it, which is a hair less than the angle. */
    expect(rightArm.inAHundred).toBe(0);
    expect(rightArm.far).toBeGreaterThan(80);
    expect(rightArm.far).toBeLessThan(90);
    expect(whole.inAHundred).toBe(0);
  });

  it('ASKS OF EACH GATHERED POSE HOW FAR IT IS FROM ALL BUT THOSE BESIDE IT IN TIME, or a clip would find nothing in itself rare or common', () => {
    const rarity = new PoseRarity(JOINTS, PARTS, standing(), [raises]);
    /* The nearest that is two seconds off is twenty degrees off, for every one of them. */
    const arm = rarity.rarestIn(raises, 10).find(({ part }) => part === 'leftArm');
    expect(arm?.far).toBeCloseTo(20, 0);
    /*
     * Of 242 arms the 121 of the right hang all the while, each beside others that do. Of those of the left the first twenty are nearer than twenty degrees to one that hangs, and 101 are twenty off.
     */
    expect(arm?.inAHundred).toBeCloseTo((100 * 101) / 242, 4);
    /* So a pose that is fifteen off is as rare as those from a second and a half on, and one that is twenty-five off is where none of them is. */
    const back = (by: number): number =>
      rarity.of(posed(['leftUpperArm', X, by])).leftArm.inAHundred;
    expect(back(15)).toBeCloseTo((100 * 106) / 242, 4);
    expect(back(25)).toBe(0);
    /* Told that a second is far enough, it is ten. */
    const near = new PoseRarity(JOINTS, PARTS, standing(), [raises], { apart: 1 });
    expect(near.of(posed(['leftUpperArm', X, 15])).leftArm.inAHundred).toBe(0);
  });

  it('tells how rare by how many of them are as far off, of a hundred', () => {
    /* Nine tenths of it an arm is held and only trembles, and in the last seconds it goes up ten degrees a second. */
    const mostly = clipOf('mostly', 40, {
      leftUpperArm: [X, (t) => (t < 36 ? 0 : -10 * (t - 36))],
    });
    const rarity = new PoseRarity(JOINTS, PARTS, standing(), [mostly]);
    /* Of 401 poses twice, an arm of either side, those are fifteen off that are from 37.5 on: 26 of 802, or three in a hundred. */
    const { leftArm } = rarity.of(posed(['leftUpperArm', X, 15]));
    expect(leftArm.far).toBeCloseTo(15, 0);
    expect(leftArm.inAHundred).toBeGreaterThan(2.5);
    expect(leftArm.inAHundred).toBeLessThan(3.5);
  });

  it('KNOWS OF THE RIGHT WHAT THE LEFT WAS SEEN TO DO, mirrored and not merely copied', () => {
    const out = clipOf('out', 12, { leftUpperArm: [Z, steady(6)], leftThigh: [Z, steady(3)] });
    const rarity = new PoseRarity(JOINTS, PARTS, standing(), [out]);
    const across = rarity.of(posed(['rightUpperArm', Z, -60], ['rightThigh', Z, -30]));
    for (const part of ['rightArm', 'rightLeg', 'leftArm', 'whole'] as const)
      expect(across[part].far, part).toBeLessThan(0.3);
    /* The same turn on the right is an arm through the middle of them. */
    const through = rarity.of(posed(['rightUpperArm', Z, 60]));
    expect(through.rightArm.inAHundred).toBe(0);
    expect(through.rightArm.far).toBeGreaterThan(50);
  });

  it('counts a shoulder for more than a wrist, and does not ask which way anybody faces but how they lean', () => {
    const rarity = new PoseRarity(JOINTS, PARTS, standing(), [
      clipOf('stands', 4, { hips: [Y, () => 0] }),
      clipOf('stands on', 4, { hips: [Y, () => 0] }),
    ]);
    const shoulder = rarity.of(posed(['leftUpperArm', X, 30])).leftArm.far;
    const wrist = rarity.of(posed(['leftHand', X, 30])).leftArm.far;
    expect(shoulder).toBeCloseTo(30, 0);
    expect(wrist).toBeLessThan(shoulder / 2);
    expect(rarity.of(posed(['hips', Y, 130])).whole.far).toBeLessThan(0.1);
    expect(rarity.of(posed(['hips', X, 90])).trunk.far).toBeGreaterThan(80);
    /* Both at once: turned round first and then bent over, it is how they are bent that is told. */
    const round = standing();
    turned(round, 'hips', joined(about(Y, 2), about(X, 0.5)));
    expect(rarity.of(round).trunk.far).toBeCloseTo((0.5 / RAD) * 1, 0);
  });

  /** Somebody who does something everywhere at once, otherwise with each `seed`. */
  const restless = (name: string, seed: number): AnimationClip =>
    clipOf(
      name,
      15,
      Object.fromEntries(
        JOINTS.map(({ name: joint }, j) => {
          const line = ([X, Y, Z] as const)[(j + seed) % 3] as V;
          const pace = 0.5 + ((j * 7 + seed * 5) % 11) / 8;
          return [joint, [line, (t: number) => 50 * Math.sin(pace * t + j + seed * 1.7)]] as const;
        }),
      ),
    );
  const clips = [0, 1, 2, 3].map((seed) => restless(`restless ${seed}`, seed));

  it('FINDS THE SAME NEAREST ONE AS GOING OVER ALL OF THEM, though it looks at few', () => {
    const rarity = new PoseRarity(JOINTS, PARTS, standing(), clips);
    /* Every gathered left arm and every right one mirrored, laid beside the one that is asked after by hand. */
    const arm = [
      ['Collar', 0.6],
      ['UpperArm', 1],
      ['Forearm', 0.8],
      ['Hand', 0.35],
    ] as const;
    const turnOf = (pose: Pose, side: string, joint: string): Q => {
      const [x, y, z, w] = pose.rotation.subarray(
        of(`${side}${joint}`) * 4,
        of(`${side}${joint}`) * 4 + 4,
      ) as unknown as Q;
      return side === 'left' ? [x, y, z, w] : [x, -y, -z, w];
    };
    const poseAt = (clip: AnimationClip, k: number): Pose => {
      const pose = standing();
      for (const { joint, values } of clip.tracks)
        pose.rotation.set(values.subarray(k * 4, k * 4 + 4), joint * 4);
      return pose;
    };
    const gathered = clips.flatMap((clip) =>
      Array.from({ length: 151 }, (_, k) => poseAt(clip, k)).flatMap((pose) =>
        ['left', 'right'].map((side) => arm.map(([joint]) => turnOf(pose, side, joint))),
      ),
    );
    for (let seed = 4; seed < 12; seed += 1) {
      const asked = poseAt(restless('asked', seed), 20 + seed * 9);
      const own = arm.map(([joint]) => turnOf(asked, 'right', joint));
      const nearest = Math.min(
        ...gathered.map((one) =>
          Math.sqrt(
            one.reduce((sum, q, j) => {
              const dot = Math.abs(q.reduce((s, x, c) => s + x * ((own[j] as Q)[c] as number), 0));
              return sum + (2 - 2 * dot) * (arm[j] as (typeof arm)[number])[1] ** 2;
            }, 0),
          ),
        ),
      );
      expect(rarity.of(asked).rightArm.far, `${seed}`).toBeCloseTo((nearest * 360) / Math.PI, 1);
    }
  });

  it('is the same for a skeleton whose bones are laid some other way, as every rig’s are', () => {
    /* Each joint with axes of its own, no two alike, and the same person told by them. */
    const axes = JOINTS.map((_, j): Q => {
      const q: Q = [Math.sin(j * 3.1), Math.cos(j * 1.3), Math.sin(j * 0.7 + 1), 0.4];
      const long = Math.hypot(...q);
      return q.map((x) => x / long) as Q;
    });
    const back = ([x, y, z, w]: Q): Q => [-x, -y, -z, w];
    const over = (j: number, q: Q): Q => {
      const { parent } = JOINTS[j] as (typeof JOINTS)[number];
      const own = joined(q, axes[j] as Q);
      return parent < 0 ? own : joined(back(axes[parent] as Q), own);
    };
    const laid = (pose: Pose): Pose => {
      const out = createPose(JOINTS.length);
      JOINTS.forEach(({ parent }, j) => {
        const q = Array.from(pose.rotation.subarray(j * 4, j * 4 + 4)) as Q;
        out.rotation.set(over(j, q), j * 4);
        const [x, y, z] = pose.translation.subarray(j * 3, j * 3 + 3) as unknown as V;
        if (parent < 0) out.translation.set([x, y, z], j * 3);
        else {
          const up = axes[parent] as Q;
          const [a, b, c] = joined(joined(back(up), [x, y, z, 0]), up);
          out.translation.set([a, b, c], j * 3);
        }
      });
      return out;
    };
    const relaid = clips.map((clip) => ({
      ...clip,
      tracks: clip.tracks.map((track) => ({
        ...track,
        values: Float32Array.from(
          Array.from({ length: track.times.length }, (_, k) =>
            over(track.joint, Array.from(track.values.subarray(k * 4, k * 4 + 4)) as Q),
          ).flat(),
        ),
      })),
    }));
    const [plain, other] = [
      new PoseRarity(JOINTS, PARTS, standing(), clips),
      new PoseRarity(JOINTS, PARTS, laid(standing()), relaid),
    ];
    const asked = posed(['rightUpperArm', Z, -70], ['spine', X, 30], ['leftThigh', X, -50]);
    const [a, b] = [plain.of(asked), other.of(laid(asked))];
    for (const part of ['whole', 'trunk', 'leftArm', 'rightArm', 'leftLeg', 'rightLeg'] as const) {
      expect(b[part].far, part).toBeCloseTo(a[part].far, 1);
      expect(b[part].inAHundred, part).toBeCloseTo(a[part].inAHundred, 0);
    }
  });

  it('LOOKS A CLIP OVER AND SAYS IN A SENTENCE WHERE IT IS RAREST, the rarest part first', () => {
    const rarity = new PoseRarity(JOINTS, PARTS, standing(), [raises]);
    const odd = clipOf('odd', 2, {
      rightUpperArm: [Z, (t) => (t > 0.95 && t < 1.05 ? -120 : 0)],
    });
    const [first, ...rest] = rarity.rarestIn(odd);
    expect(first).toMatchObject({ part: 'rightArm', seconds: 1, inAHundred: 0 });
    expect(first?.says).toMatch(
      /^odd: their right arm is where none of them is at 1\.00 s, 1\d\d degrees from the nearest$/,
    );
    expect(rest.map(({ part }) => part)).toHaveLength(5);
    expect(rest.at(-1)?.says).toContain('is as rare as 100.0 in a hundred');
  });

  it('takes no more poses than it is told, from all of every clip, and refuses clips of which nothing could be said', () => {
    const { count } = new PoseRarity(JOINTS, PARTS, standing(), clips, { most: 120 });
    expect(count).toBeGreaterThan(115);
    expect(count).toBeLessThanOrEqual(124);
    const short = clipOf('short', 1, { hips: [Y, () => 0] });
    expect(() => new PoseRarity(JOINTS, PARTS, standing(), [short])).toThrow(/a second clip/);
    expect(
      new PoseRarity(JOINTS, PARTS, standing(), [short, clips[0] as AnimationClip]).count,
    ).toBe(11 + 151);
  });

  it('has a pose that is not a number be near nothing, and does not go round for ever over it', () => {
    const rarity = new PoseRarity(JOINTS, PARTS, standing(), [raises]);
    const lost = posed();
    lost.rotation[of('leftForearm') * 4] = Number.NaN;
    expect(rarity.of(lost).leftArm).toEqual({ inAHundred: 0, far: Infinity });
    expect(rarity.of(lost).rightArm.inAHundred).toBe(100);
  });
});
