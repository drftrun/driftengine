import { describe, expect, it } from 'vitest';

import type { PersonJoints } from '../alive/standing.ts';
import { bindPose } from '../bindPose.ts';
import { personHands } from './personHands.ts';

/** Somebody with a collarbone each side and two fingers a hand, built with their arms this far out from hanging, in degrees. */
function built(out: number, turned = 0) {
  const [c, s] = [Math.cos((out * Math.PI) / 180), Math.sin((out * Math.PI) / 180)];
  const arm = (far: number, ahead = 0): number[] => [0.18 + s * far, 1.4 - c * far, ahead];
  const all: [name: string, parent: string, at: number[]][] = [
    ['hips', '', [0, 1, 0]],
    ['chest', 'hips', [0, 1.3, 0]],
    ['neck', 'chest', [0, 1.5, 0]],
    ['head', 'neck', [0, 1.6, 0]],
  ];
  for (const [side, sign] of [
    ['L', 1],
    ['R', -1],
  ] as const)
    for (const [name, parent, at] of [
      ['collar', 'chest', [0.05, 1.42, 0]],
      ['arm', 'collar', arm(0)],
      ['forearm', 'arm', arm(0.28)],
      ['hand', 'forearm', arm(0.54)],
      ['index1', 'hand', arm(0.63, 0.03)],
      ['index2', 'index1', arm(0.67, 0.03)],
      ['little1', 'hand', arm(0.62, -0.03)],
      ['thigh', 'hips', [0.1, 0.95, 0]],
      ['shin', 'thigh', [0.1, 0.5, 0]],
      ['foot', 'shin', [0.1, 0.08, 0]],
      ['toe', 'foot', [0.1, 0.02, 0.14]],
    ] as const)
      all.push([
        name + side,
        parent === 'chest' || parent === 'hips' ? parent : parent + side,
        [sign * (at[0] as number), at[1] as number, at[2] as number],
      ]);
  const joints = all.map(([name, parent]) => ({
    name,
    parent: all.findIndex(([n]) => n === parent),
  }));
  /* The whole of them turned about the vertical, and every joint with a turn of its own, as a rig from anywhere has. */
  const [q, r] = [Math.cos(turned), Math.sin(turned)];
  const bind = new Float32Array(all.length * 16);
  all.forEach(([, , at], j) => {
    const [x, y, z] = at as [number, number, number];
    const [px, pz] = [q * x + r * z, -r * x + q * z];
    bind.set([0, 0, 1, 0, 1, 0, 0, 0, 0, 1, 0, 0, -y, -pz, -px, 1], j * 16);
  });
  return { joints, rest: bindPose(joints, bind), name: (j: number) => all[j]?.[0] };
}
const side = (s: string) => ({
  upperArm: `arm${s}`,
  forearm: `forearm${s}`,
  hand: `hand${s}`,
  thigh: `thigh${s}`,
  shin: `shin${s}`,
  foot: `foot${s}`,
  toe: `toe${s}`,
});
const PARTS: PersonJoints = { neck: 'neck', head: 'head', left: side('L'), right: side('R') };

describe("a person's hands, from their joints", () => {
  it.each([
    ['hanging', 0, [-1, 0, 0]],
    ['half out', 45, [-Math.SQRT1_2, -Math.SQRT1_2, 0]],
    ['held out', 90, [0, -1, 0]],
  ] as const)(
    'FINDS WHICH WAY A PALM LOOKS WITH THE ARMS %s, and the right one is the left one the other way',
    (_, out, palm) => {
      const { joints, rest } = built(out);
      const { left, right } = personHands(joints, rest, PARTS);
      (left.palm as number[]).forEach((x, k) => expect(x).toBeCloseTo(palm[k] as number, 4));
      (right.palm as number[]).forEach((x, k) =>
        expect(x).toBeCloseTo((k === 0 ? -1 : 1) * (palm[k] as number), 4),
      );
      (left.pole as number[]).forEach((x, k) => expect(x).toBeCloseTo([0, 0, -1][k] as number, 4));
    },
  );

  it('whichever way they were built to look', () => {
    const { joints, rest } = built(0, Math.PI / 2);
    const { left } = personHands(joints, rest, PARTS);
    (left.palm as number[]).forEach((x, k) => expect(x).toBeCloseTo([0, 0, 1][k] as number, 4));
  });

  it('begins an arm at its collarbone, and finds what fingers it has', () => {
    const { joints, rest, name } = built(0);
    const { left, right } = personHands(joints, rest, PARTS);
    expect([left.root, left.mid, left.tip, left.own].map((j) => name(j as number))).toEqual([
      'armL',
      'forearmL',
      'handL',
      'collarL',
    ]);
    expect(right.fingers?.map((finger) => finger.map((j) => name(j as number)))).toEqual([
      ['index1R', 'index2R'],
      ['little1R'],
    ]);
  });
});
