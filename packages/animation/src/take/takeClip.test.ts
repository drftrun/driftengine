import type { AnimationClip } from '@driftengine/drft';
import { expect, test } from 'vitest';
import { JOINTS, PARTS, of, standing } from '../alive/fixture.ts';
import { ankle, ball, bendLeg, foldOf, legOf } from '../alive/legBend.ts';
import { places, standIn } from '../alive/standing.ts';
import { sampleHeld } from '../clip.ts';
import type { Pose } from '../pose.ts';
import { metresAt, secondsAt } from './byDistance.ts';
import { clipOf } from './frames.ts';
import type { Frames } from './frames.ts';
import { calmed, withoutBuilt } from './recorded.ts';
import { takeClip } from './takeClip.ts';

/* A walk nobody recorded: a second for both feet, 0.6 of it on the ground each, at 1.2 metres a second. */
const RATE = 60;
const ROUND = 1;
const SPEED = 1.2;
const CARRIES = 0.6;
const REST = standing();
const BODY = { joints: JOINTS, rest: REST, person: PARTS };

/** Three rounds and a bit of it, `heading` to the left of ahead, on a floor that rises by `rises` a metre; `onSpot` as on a belt. */
function walk({ heading = 0, rises = 0, onSpot = false, seconds = 3.3 } = {}): AnimationClip {
  const count = Math.round(seconds * RATE) + 1;
  const n = JOINTS.length;
  const frames: Frames = {
    rate: RATE,
    count,
    joints: n,
    turns: new Float32Array(count * n * 4),
    moves: new Float32Array(count * n * 3),
  };
  const hips = of('hips');
  standIn(JOINTS, REST);
  const legs = (['left', 'right'] as const).map((side, i) => {
    const leg = legOf(JOINTS, PARTS[side]);
    const at = (j: number): number[] => [0, 1, 2].map((c) => places[j * 3 + c]!);
    return {
      leg: { ...leg, fold: foldOf(leg.thigh) },
      foot: at(leg.foot),
      toe: at(leg.toe),
      off: i * 0.5,
    };
  });
  const [cos, sin] = [Math.cos(heading), Math.sin(heading)];
  for (let f = 0; f < count; f += 1) {
    const t = f / RATE;
    const pose = standing();
    const z = SPEED * t;
    pose.translation[hips * 3 + 1] = 0.8 + 0.015 * Math.cos(4 * Math.PI * t) + rises * z;
    pose.translation[hips * 3 + 2] = z;
    for (const { leg, foot, toe, off } of legs) {
      const phase = (((t / ROUND + off) % 1) + 1) % 1;
      const step = Math.floor(t / ROUND + off) - off;
      /* Where it stands is under the hips in the middle of its standing. */
      const stood = SPEED * ROUND * (step + CARRIES / 2);
      const swing = phase < CARRIES ? 0 : (phase - CARRIES) / (1 - CARRIES);
      const far = stood + SPEED * ROUND * swing * swing * (3 - 2 * swing);
      const up = 0.11 * Math.sin(Math.PI * swing) + rises * far;
      standIn(JOINTS, pose);
      foot.forEach((x, c) => (ankle[c] = x + [0, up, far][c]!));
      toe.forEach((x, c) => (ball[c] = x + [0, up, far][c]!));
      bendLeg(leg, pose, 0);
    }
    if (onSpot) pose.translation[hips * 3 + 2] = 0;
    /* All of it about where it begins. */
    const [x, zz] = [pose.translation[hips * 3]!, pose.translation[hips * 3 + 2]!];
    pose.translation[hips * 3] = cos * x + sin * zz;
    pose.translation[hips * 3 + 2] = cos * zz - sin * x;
    pose.rotation.set([0, Math.sin(heading / 2), 0, Math.cos(heading / 2)], hips * 4);
    frames.turns.set(pose.rotation, f * n * 4);
    frames.moves.set(pose.translation, f * n * 3);
  }
  return clipOf(frames, 'walk', REST);
}

const posed = (clip: AnimationClip, at: number): Pose => {
  const pose = standing();
  sampleHeld(clip, at, pose);
  return pose;
};
const placeIn = (
  clip: AnimationClip,
  at: number,
  joint: string,
): readonly [number, number, number] => {
  standIn(JOINTS, posed(clip, at));
  const j = of(joint) * 3;
  return [places[j]!, places[j + 1]!, places[j + 2]!];
};

test('ONE ROUND OF A WALK IS FOUND, and begins on the foot that was asked for', () => {
  const { clip, notes } = takeClip(walk({ heading: 0.7 }), BODY, {
    loops: 'find',
    begins: 'right',
  });
  expect(notes.seconds).toBeCloseTo(ROUND, 1);
  expect(notes.metres).toBeCloseTo(SPEED * ROUND, 1);
  expect(notes.speed).toBeCloseTo(SPEED, 1);
  expect(notes.footfalls.map(({ side }) => side)).toEqual(['right', 'left']);
  expect(notes.footfalls[0]?.at).toBeLessThan(0.02);
  expect(notes.footfalls[1]?.at).toBeCloseTo(ROUND / 2, 1);
  /* Whatever way it was recorded, it goes ahead. */
  expect(Math.abs(notes.path.at(-3)!)).toBeLessThan(0.01);
  expect(notes.path.at(-2)).toBeCloseTo(notes.metres, 2);
  /* Its last picture is its first, on the spot. */
  const [first, last] = [posed(clip, 0), posed(clip, clip.durationSec)];
  first.rotation.forEach((x, i) => expect(last.rotation[i]).toBeCloseTo(x, 4));
  first.translation.forEach((x, i) => expect(last.translation[i]).toBeCloseTo(x, 4));
});

test('NO FOOT SLIDES WHILE IT STANDS where the walk is played by how far somebody has come', () => {
  const { clip, notes } = takeClip(walk(), BODY, { loops: 'find', begins: 'left' });
  const stands = notes.footfalls.find(({ side }) => side === 'left')!;
  const where: number[] = [];
  for (let metres = 0.03; metres < SPEED * (stands.until - 0.05); metres += 0.02) {
    const at = secondsAt(notes, metres);
    expect(metresAt(notes, at)).toBeCloseTo(metres, 3);
    where.push(placeIn(clip, at, 'leftToe')[2] + metres);
  }
  expect(where.length).toBeGreaterThan(20);
  expect(Math.max(...where) - Math.min(...where)).toBeLessThan(0.004);
  /* And round again, as far as it goes. */
  expect(secondsAt(notes, notes.metres * 2.5)).toBeCloseTo(
    notes.seconds * 2 + secondsAt(notes, notes.metres / 2),
    3,
  );
});

test('SOMEBODY ON A BELT WALKED AS FAR AS THE BELT WENT', () => {
  const { notes } = takeClip(walk({ onSpot: true }), BODY, { loops: 'find' });
  expect(notes.metres).toBeCloseTo(SPEED * ROUND, 1);
});

test('A FLOOR THAT WAS NOT LEVEL IS MADE SO, and one that is steps is left', () => {
  const low = (options: object): number[] => {
    const { clip, notes } = takeClip(walk({ rises: 0.03 }), BODY, options);
    return notes.footfalls
      .filter(({ at, until }) => until - at > 0.3)
      .map(
        ({ at, until }) => placeIn(clip, (at + Math.min(until, notes.seconds)) / 2, 'leftToe')[1],
      );
  };
  const { clip, notes } = takeClip(walk({ rises: 0.03 }), BODY, {});
  for (const { side, at, until } of notes.footfalls.filter((one) => one.until - one.at > 0.3))
    expect(placeIn(clip, (at + until) / 2, `${side}Toe`)[1]).toBeCloseTo(0.025, 2);
  const was = low({ level: false });
  expect(Math.max(...was) - Math.min(...was)).toBeGreaterThan(0.03);
});

test('what is asked for of a recording has to be in it', () => {
  expect(() => takeClip(walk(), BODY, { from: 2, to: 9 })).toThrow(
    /is 3\.30 s long, and was asked for from 2 to 9/,
  );
  expect(() => takeClip(walk(), BODY, { begins: 'left' })).toThrow(
    /begins on its left foot only where it goes round/,
  );
  const { clip, notes } = takeClip(walk(), BODY, { from: 0.5, to: 1.5, speed: 2, rate: 30 });
  expect(clip.durationSec).toBeCloseTo(0.5, 5);
  expect(notes).toMatchObject({ loops: false, rate: 30 });
  const kept = takeClip(walk(), BODY, { from: 0, to: 2, travel: 'kept' });
  expect(placeIn(kept.clip, 2, 'hips')[2]).toBeCloseTo(SPEED * 2, 1);
});

test('A FIRST PICTURE THAT IS THE POSE IT WAS BUILT IN GOES, and what trembles is calmed while what moves is not', () => {
  const own = walk();
  const begun: AnimationClip = {
    ...own,
    tracks: own.tracks.map((track) => {
      if (track.path !== 'rotation' || track.times.length < 2) return track;
      const values = track.values.slice();
      values.set([0.6, 0, 0, 0.8], 0);
      return { ...track, values };
    }),
  };
  expect(withoutBuilt(own).isWithout).toBe(false);
  const { clip, isWithout } = withoutBuilt(begun);
  expect(isWithout).toBe(true);
  expect(clip.durationSec).toBeCloseTo(own.durationSec - 1 / RATE, 5);
  const track = own.tracks.find(
    ({ joint, path }) => joint === of('leftThigh') && path === 'rotation',
  )!;
  const shaken = {
    ...track,
    values: track.values.map(
      (x, i) => x + (i % 4 === 0 ? 0.01 * (Math.floor(i / 4) % 2 === 0 ? 1 : -1) : 0),
    ),
  };
  const [calm, still] = [shaken, track].map(
    (one) => calmed({ ...own, tracks: [one] }).tracks[0]!.values,
  ) as [Float32Array, Float32Array];
  const off = (a: ArrayLike<number>, b: ArrayLike<number>): number =>
    Math.max(
      ...Array.from({ length: track.times.length - 20 }, (_, k) =>
        Math.abs(a[(k + 10) * 4]! - b[(k + 10) * 4]!),
      ),
    );
  expect(off(shaken.values, track.values)).toBeGreaterThan(0.009);
  expect(off(calm, still)).toBeLessThan(0.003);
});
