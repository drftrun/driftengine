import { Reel } from '@driftengine/core';
import { expect, test } from 'vitest';

import { createPose } from './pose.ts';
import { packPose, poseLanes, poseWidth, unpackPose } from './poseLanes.ts';

test('A LIMB SHOWN BETWEEN TWO PICTURES IS BENT BETWEEN THEM AND AS LONG AS IT WAS', () => {
  const joints = 2;
  const pose = createPose(joints);
  const reel = new Reel({ pictures: 4 });
  const track = reel.track(poseLanes(joints));
  expect(track.width).toBe(poseWidth(joints));
  const picture = new Float32Array(track.width);
  for (const [at, degrees] of [
    [0, 0],
    [1, 120],
  ] as const) {
    const angle = (degrees * Math.PI) / 360;
    pose.rotation.set([0, 0, Math.sin(angle), Math.cos(angle)], 4);
    pose.translation.set([0, 0.4 + at, 0], 3);
    expect(packPose(pose, picture)).toBe(track.width);
    reel.begin(at);
    track.put(picture);
  }
  const shown = createPose(joints);
  reel.seek(0.25);
  track.read(picture);
  expect(unpackPose(picture, shown)).toBe(track.width);
  expect(
    (2 * Math.atan2(shown.rotation[6] as number, shown.rotation[7] as number) * 180) / Math.PI,
  ).toBeCloseTo(30, 3);
  expect(shown.translation[4]).toBeCloseTo(0.65, 6);
  expect([...shown.scale]).toEqual([1, 1, 1, 1, 1, 1]);
});
