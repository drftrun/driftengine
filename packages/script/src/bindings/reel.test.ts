import { createPose } from '@driftengine/animation';
import type { Pose } from '@driftengine/animation';
import { expect, test } from 'vitest';

import { animationImplementation } from './animation.ts';

type Call = (...given: unknown[]) => unknown;

test('A SCRIPT KEEPS A POSE A STEP AND SHOWS ANY MOMENT OF THEM AGAIN, and is told where there is none', () => {
  const calls = animationImplementation() as Record<string, Call>;
  const reel = calls['reel']?.(10, 1);
  const pose: Pose = createPose(1);
  const shown: Pose = createPose(1);
  shown.translation[0] = 7;
  expect(calls['showAgain']?.(reel, 0, shown)).toBe(false);
  expect(shown.translation[0]).toBe(7);
  for (let at = 0; at < 30; at += 1) {
    pose.translation[0] = at * 2;
    calls['record']?.(reel, at, pose);
  }
  expect([calls['reelFrom']?.(reel), calls['reelTo']?.(reel)]).toEqual([20, 29]);
  expect(calls['showAgain']?.(reel, 24.5, shown)).toBe(true);
  expect(shown.translation[0]).toBe(49);
});
