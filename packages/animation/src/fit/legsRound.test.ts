import { expect, it } from 'vitest';

import { JOINTS, PARTS, at, far, of, standing } from '../alive/fixture.ts';
import type { V } from '../alive/fixture.ts';
import { createPose } from '../pose.ts';
import { framesOf } from '../take/frames.ts';
import { REST, bent, body, clipOf } from './fixture.ts';
import { legsRound } from './legsRound.ts';
import { PairLegs } from './pairLegs.ts';
import type { Holding } from './pairWays.ts';

const [X, Y, Z]: V[] = [
  [1, 0, 0],
  [0, 1, 0],
  [0, 0, 1],
];
const RATE = 30;
const KNEE = of('rightShin');
const smooth = (t: number): number => {
  const u = Math.max(0, Math.min(1, t));
  return u * u * (3 - 2 * u);
};

/** Where the right knee of the first is in each picture, who hooks that leg behind a leg of whom they stand before: as it was, and with their legs brought round each other. */
const knees = (holds: readonly Holding[] = []): { was: V[]; is: V[] } => {
  const hooks = clipOf(1.6, (t) => {
    const pose = standing();
    const much = smooth((t - 0.2) / 0.4) * (1 - smooth((t - 1) / 0.4));
    bent(pose, 'rightThigh', Y as V, 25 * much);
    bent(pose, 'rightThigh', X as V, -50 * much);
    bent(pose, 'rightThigh', Z as V, -15 * much);
    bent(pose, 'rightShin', X as V, 60 * much);
    return pose;
  });
  const both = [hooks, clipOf(1.6, () => standing())].map((clip, i) => ({
    ...body({}),
    person: PARTS,
    frames: framesOf(clip, REST, { rate: RATE }),
    pose: createPose(JOINTS.length),
    at: Float32Array.from(i === 0 ? at(0, 0, 0) : at(0, 0.4, Math.PI)),
  }));
  const [one, two] = both as [(typeof both)[0], (typeof both)[0]];
  const { count } = one.frames;
  const poseBoth = (f: number): void => {
    for (const { pose, frames, skeleton } of both) {
      const n = JOINTS.length;
      pose.rotation.set(frames.turns.subarray(f * n * 4, (f + 1) * n * 4));
      pose.translation.set(frames.moves.subarray(f * n * 3, (f + 1) * n * 3));
      pose.scale.set(REST.scale);
      skeleton.applyPose(pose);
    }
  };
  const all = (): V[] =>
    Array.from({ length: count }, (_, f) => {
      poseBoth(f);
      return [...one.skeleton.world.subarray(KNEE * 16 + 12, KNEE * 16 + 15)] as V;
    });
  const was = all();
  const stands = { left: new Uint8Array(count).fill(1), right: new Uint8Array(count).fill(1) };
  const near = holds.map((hold) => ({
    ...hold,
    toward: (now: number) => {
      const from = hold.toward(now);
      const knee = one.skeleton.world.subarray(KNEE * 16 + 12, KNEE * 16 + 15);
      return from === null ? null : (from.map((x, c) => (knee[c] as number) - x) as V);
    },
  }));
  legsRound([one, two], new PairLegs([one, two]), [stands, stands], count, 6, poseBoth, RATE, near);
  return { was, is: all() };
};

it('A LEG THAT SOMEBODY HAS HOLD OF DOES NOT GO OUT OF THAT HAND, which one that nobody holds does as it goes round', () => {
  const free = knees();
  const f = free.is.reduce(
    (a, p, i) => (far(p, free.was[i]!) > far(free.is[a]!, free.was[a]!) ? i : a),
    0,
  );
  const [from, to] = [free.was[f]!, free.is[f]!];
  const goes = far(from, to);
  expect(goes).toBeGreaterThan(0.03);
  /* A shoulder forty centimetres behind that knee, on the side it goes away from, with an arm that is just as long. */
  const shoulder = from.map((x, c) => x - ((to[c]! - x) / goes) * 0.4) as V;
  const held = knees([
    { by: 1, arm: 0.4 / 0.98, toward: (now) => (Math.abs(now * RATE - f) < 6 ? shoulder : null) },
  ]);
  expect(far(free.is[f]!, shoulder)).toBeGreaterThan(0.43);
  expect(far(held.is[f]!, shoulder)).toBeLessThan(0.415);
});
