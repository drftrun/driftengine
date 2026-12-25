/**
 * A person's limits held against people who were recorded, and against what the engine makes them do: neither may be told that they
 * cannot do what they did.
 */
import { readFileSync } from 'node:fs';
import { createPose } from '@driftengine/animation';
import { Crowd, openRecordings, ownTurns, still } from '@driftengine/animator';
import { bodyLimits, noTurns, ordinaryRig, turnsAt } from '@driftengine/game';
import type { AnimationData } from '@driftengine/game';
import { beforeAll, describe, expect, it } from 'vitest';

import { person } from './animator.ts';

describe('what a starter plays', () => {
  it('IS WITHIN THEM IN EVERY MOVEMENT, on every frame of it', () => {
    const made = JSON.parse(
      readFileSync(new URL('../templates/dusk/motions.json', import.meta.url), 'utf8'),
    ) as Record<string, AnimationData>;
    const body = bodyLimits(ordinaryRig(), 'report');
    const names = body.joints.map(({ name }) => name);
    const pose = createPose(names.length);
    const turns = noTurns(names.length);
    const worst = new Map<string, number>();
    for (const [id, data] of Object.entries(made))
      for (let t = 0; t <= data.length; t += 1 / 60) {
        turnsAt(data, t, names, turns, [0, 0, 0]);
        turns.forEach((q, j) => pose.rotation.set(q, j * 4));
        body.apply(pose);
        names.forEach((name, j) => {
          const past = body.past[j] as number;
          if (past > (worst.get(`${id} ${name}`) ?? 0)) worst.set(`${id} ${name}`, past);
        });
      }
    const past = [...worst]
      .filter(([, far]) => far > 8)
      .map(([what, far]) => `${what} ${far.toFixed(0)}`);
    expect(past).toEqual([]);
  });
});

describe('people who were recorded', () => {
  /** How often each joint of them is past its limit by more than five degrees, in frames of a thousand. */
  const often = new Map<string, number>();
  beforeAll(async () => {
    const bytes = readFileSync(
      new URL('../../../../packages/animator/recordings/karate.people', import.meta.url),
    );
    const rig = person();
    const crowd = new Crowd(
      await openRecordings(
        bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer,
      ),
      rig,
    );
    const body = bodyLimits(ordinaryRig(), 'report');
    const pose = createPose(body.joints.length);
    const one = still(rig, 1);
    let frames = 0;
    for (let i = 0; i < crowd.frames; i += 23) {
      crowd.bodyInto(i, one);
      pose.rotation.set(ownTurns(one));
      body.apply(pose);
      frames += 1;
      body.joints.forEach(({ name }, j) => {
        if ((body.past[j] as number) > 5) often.set(name, (often.get(name) ?? 0) + 1);
      });
    }
    for (const [name, n] of often) often.set(name, (n / frames) * 1000);
  }, 60_000);

  it('ARE NOT TOLD THAT THEY CANNOT DO WHAT THEY DID', () => {
    const most = (parts: RegExp): number =>
      Math.max(0, ...[...often].flatMap(([name, n]) => (parts.test(name) ? [n] : [])));
    expect(most(/^(spine|chest|neck|head)$|Shoulder$|UpperArm$|LowerArm$|UpperLeg$/)).toBeLessThan(
      1,
    );
    expect(most(/Hand$/)).toBeLessThan(15);
    expect(most(/Foot$/)).toBeLessThan(30);
    /* A marker on a kneecap reads a straight leg as bent the wrong way, and a knee is not told otherwise for it. */
    expect(most(/LowerLeg$/)).toBeLessThan(50);
  });
});
