import { goesRound, motionClips, personModel } from '@driftengine/game';
import { writeDrft } from '@driftengine/drft';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterAll, beforeAll, expect, test } from 'vitest';
import type { Body } from './body.ts';
import { bodyIn } from './body.ts';
import { ENGINE, makeClip, recordingIn } from './make.ts';
import type { Wanted } from './make.ts';

const home = mkdtempSync(path.join(tmpdir(), 'motion-'));
let body: Body;
beforeAll(async () => {
  const { notes: _, ...model } = await personModel(
    { body: 'simple', height: 1.62, figure: 0.8 },
    { solid: false, png: () => new Uint8Array() },
  );
  writeFileSync(path.join(home, 'her.drft'), new Uint8Array(writeDrft(model)));
  body = await bodyIn('her.drft', home);
}, 60_000);
afterAll(() => rmSync(home, { recursive: true, force: true }));

test('THE ENGINE’S OWN WALK AND RUN GO ONTO ANYBODY, with their steps and how far they go', async () => {
  const recording = await recordingIn(ENGINE, home);
  const as = (clip: string) =>
    makeClip(
      clip,
      { recording: ENGINE, clip, settles: false, calm: 0, loops: true, lets: { leaps: 400 } },
      recording,
      body,
    );
  const [walk, run] = [as('walk'), as('run')];
  expect(walk.wrong).toEqual([]);
  expect(walk.notes.footfalls.map(({ side }) => side).sort()).toEqual(['left', 'right']);
  expect(walk.notes.speed).toBeGreaterThan(1.1);
  expect(walk.notes.speed).toBeLessThan(1.8);
  expect(run.notes.speed).toBeGreaterThan(2.2);
  expect(run.notes.footfalls).toHaveLength(2);
}, 60_000);

test('A PLAN THAT NAMES ONE OF THE ENGINE’S OWN NEEDS TO SAY NO MORE: it goes round where it is made to, and what was made quick is let by', async () => {
  const recording = await recordingIn(ENGINE, home);
  const as = (how: Omit<Wanted, 'recording'>) =>
    makeClip('x', { recording: ENGINE, ...how }, recording, body);
  const run = as({ clip: 'run' });
  expect([run.wrong, run.notes.loops, run.notes.footfalls.length]).toEqual([[], true, 2]);
  const jump = as({ clip: 'jump' });
  expect([jump.wrong, jump.notes.loops]).toEqual([[], false]);
  /* What is said counts: once and not round, a stretch of it, and less let by of one kind while the others stay. */
  expect(as({ clip: 'run', loops: false, lets: { leaps: 400 } }).notes.loops).toBe(false);
  expect(as({ clip: 'walk', to: 0.4 }).notes.loops).toBe(false);
  expect(as({ clip: 'run', loops: false, lets: { leaps: 1 } }).wrong.join()).toMatch(/leaps/);
}, 60_000);

test('what a recording does not have is said with what it has', async () => {
  const recording = await recordingIn(ENGINE, home);
  expect(() => makeClip('x', { recording: ENGINE }, recording, body)).toThrow(
    /has 5\d movements, and "x" does not say which/,
  );
  expect(() => makeClip('x', { recording: ENGINE, clip: 'swim' }, recording, body)).toThrow(
    /has no movement "swim"/,
  );
  expect(() =>
    makeClip('x', { recording: ENGINE, clip: 'walk', from: 3 }, recording, body),
  ).toThrow(/from 3 s to 1/);
  await expect(recordingIn('gone.bvh', home)).rejects.toThrow(/There is no gone\.bvh/);
  expect(goesRound('walk')).toBe(true);
  expect(motionClips(['jump']).clips[0]?.durationSec).toBe(0.5);
});
