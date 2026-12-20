/**
 * A pose as a `Reel` in `@driftengine/core` keeps it: every joint's place and size as numbers and its turn as
 * a turn, so that the moment between two pictures bends a limb round its joint and does not shorten it.
 */
import type { ReelLane } from '@driftengine/core';

import type { Pose } from './pose.ts';

/** How many numbers a pose of so many joints is. */
export const poseWidth = (joints: number): number => joints * 10;

/** The lanes `packPose` writes, for `Reel.track`. */
export const poseLanes = (joints: number): ReelLane[] => [
  { kind: 'value', count: joints * 3 },
  { kind: 'turn', count: joints },
  { kind: 'value', count: joints * 3 },
];

/** `pose` into `out` from `at` on, and where the next thing goes. */
export function packPose(pose: Pose, out: Float32Array, at = 0): number {
  out.set(pose.translation, at);
  out.set(pose.rotation, at + pose.translation.length);
  out.set(pose.scale, at + pose.translation.length + pose.rotation.length);
  return at + pose.translation.length + pose.rotation.length + pose.scale.length;
}

/** The pose `packPose` wrote at `at`, into `out`, and where the next thing begins. */
export function unpackPose(from: Float32Array, out: Pose, at = 0): number {
  let next = at;
  for (const part of [out.translation, out.rotation, out.scale]) {
    for (let i = 0; i < part.length; i++) part[i] = from[next + i] as number;
    next += part.length;
  }
  return next;
}
