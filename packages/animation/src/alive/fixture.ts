/** Somebody for the tests of a body that is alive: their joints, how they stand as they were built, and where a joint of them is seen. */
import type { Joint } from '@driftengine/drft';

import type { Pose } from '../pose.ts';
import { createPose } from '../pose.ts';
import { places, standIn } from './standing.ts';
import type { PersonJoints } from './standing.ts';

export type V = [number, number, number];
export type Q = [number, number, number, number];

/* Somebody of a metre and seventy, standing as they were built: their legs a hair bent, so that a knee has a way to go. */
const BUILT: readonly (readonly [string, string | null, V])[] = [
  ['hips', null, [0, 0.9, 0]],
  ['spine', 'hips', [0, 1.05, 0]],
  ['chest', 'spine', [0, 1.2, 0]],
  ['neck', 'chest', [0, 1.4, 0]],
  ['head', 'neck', [0, 1.5, 0.01]],
  ...(
    [
      ['left', 1],
      ['right', -1],
    ] as const
  ).flatMap(([side, s]): [string, string, V][] => [
    [`${side}Collar`, 'chest', [0.04 * s, 1.36, 0]],
    [`${side}UpperArm`, `${side}Collar`, [0.18 * s, 1.35, 0]],
    [`${side}Forearm`, `${side}UpperArm`, [0.26 * s, 1.12, 0]],
    [`${side}Hand`, `${side}Forearm`, [0.3 * s, 0.88, 0.05]],
    [`${side}Fingers`, `${side}Hand`, [0.3 * s, 0.8, 0.07]],
    [`${side}Thigh`, 'hips', [0.1 * s, 0.86, 0]],
    [`${side}Shin`, `${side}Thigh`, [0.11 * s, 0.47, 0.05]],
    [`${side}Foot`, `${side}Shin`, [0.11 * s, 0.08, 0]],
    [`${side}Toe`, `${side}Foot`, [0.11 * s, 0.025, 0.13]],
  ]),
];
const NAMES = BUILT.map(([name]) => name);
export const JOINTS: readonly Joint[] = BUILT.map(([name, up]) => ({
  name,
  parent: up === null ? -1 : NAMES.indexOf(up),
}));
const side = (name: 'left' | 'right') => ({
  upperArm: `${name}UpperArm`,
  forearm: `${name}Forearm`,
  hand: `${name}Hand`,
  thigh: `${name}Thigh`,
  shin: `${name}Shin`,
  foot: `${name}Foot`,
  toe: `${name}Toe`,
});
export const PARTS: PersonJoints = {
  neck: 'neck',
  head: 'head',
  left: side('left'),
  right: side('right'),
};
export const of = (name: string): number => NAMES.indexOf(name);

export function standing(): Pose {
  const pose = createPose(JOINTS.length);
  BUILT.forEach(([, up, at], j) => {
    const from = up === null ? [0, 0, 0] : (BUILT[of(up)] as (typeof BUILT)[number])[2];
    for (let c = 0; c < 3; c += 1)
      pose.translation[j * 3 + c] = (at[c] as number) - (from[c] as number);
  });
  return pose;
}
export const about = ([x, y, z]: V, by: number): Q => {
  const s = Math.sin(by / 2);
  return [x * s, y * s, z * s, Math.cos(by / 2)];
};
export const turned = (pose: Pose, name: string, q: Q): Pose => (
  pose.rotation.set(q, of(name) * 4),
  pose
);
/** Where a body is: turned to its left by so much, at a place over the ground. */
export const at = (x: number, z: number, yaw: number, y = 0): number[] => {
  const [c, s] = [Math.cos(yaw), Math.sin(yaw)];
  return [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, x, y, z, 1];
};
export const seenAt = (pose: Pose, m: readonly number[], name: string): V => {
  standIn(JOINTS, pose);
  const p = [0, 1, 2].map((c) => places[of(name) * 3 + c] as number) as V;
  return [0, 1, 2].map(
    (r) =>
      (m[r] as number) * p[0] +
      (m[4 + r] as number) * p[1] +
      (m[8 + r] as number) * p[2] +
      (m[12 + r] as number),
  ) as V;
};
export const far = (a: V, b: V): number => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
export const over = (a: V, b: V): number => Math.hypot(a[0] - b[0], a[2] - b[2]);
export const copy = (pose: Pose): Pose => ({
  translation: pose.translation.slice(),
  rotation: pose.rotation.slice(),
  scale: pose.scale.slice(),
});
export const FRAME = 1 / 60;

export const DEG = 180 / Math.PI;
/** How a joint is turned in the one above it, and how far apart two turns are, in degrees. */
export const turnOf = (pose: Pose, name: string): Q =>
  Array.from(pose.rotation.subarray(of(name) * 4, of(name) * 4 + 4)) as Q;
export const apart = (a: Q, b: Q): number =>
  2 * Math.acos(Math.min(1, Math.abs(a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3]))) * DEG;
/**
 * The largest turn between any two pictures of each half second, the middle one of all of them, in degrees, of something seen sixty times a
 * second. It is how the people were measured who say how far a body goes.
 */
export function inHalfASecond(all: readonly Q[]): number {
  const found: number[] = [];
  for (let f = 0; f + 30 < all.length; f += 30) {
    let most = 0;
    for (let a = f; a <= f + 30; a += 3)
      for (let b = a + 3; b <= f + 30; b += 3)
        most = Math.max(most, apart(all[a] as Q, all[b] as Q));
    found.push(most);
  }
  return found.sort((a, b) => a - b)[found.length >> 1] as number;
}
