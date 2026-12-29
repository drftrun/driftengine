import { describe, expect, it } from 'vitest';

import type { Pose } from '../pose.ts';
import { AwakeHead } from './awakeHead.ts';
import { DEG, FRAME, JOINTS, PARTS, about, at, copy, of, standing, turned } from './fixture.ts';
import type { V } from './fixture.ts';
import { places, standIn, turnInto, turns } from './standing.ts';

const HERE = at(0, 0, 0);
/** Somebody who minds a thing for a while: which way their face is, where their eyes are, and which way the crown of their head is, in every picture. */
function minds(to: (f: number) => V, frames = 90, pose: () => Pose = standing, minds_ = 1) {
  const head = new AwakeHead(JOINTS, PARTS);
  const seen: { face: V; eyes: V; crown: V; off: number; neck: number }[] = [];
  for (let f = 0; f < frames; f += 1) {
    const now = copy(pose());
    const place = to(f);
    head.step(now, HERE, FRAME, { awake: 0, follows: 1, to: place, minds: minds_ });
    standIn(JOINTS, now);
    const h = of('head');
    const way = (j: number, x: number, y: number, z: number): V => {
      const out = new Float64Array(3);
      turnInto(out, 0, turns, j * 4, x, y, z);
      return [...out] as V;
    };
    const lift = way(h, 0, 0.09, 0.08);
    const eyes = [0, 1, 2].map((c) => places[h * 3 + c]! + lift[c]!) as V;
    const face = way(h, 0, 0, 1);
    const d = place.map((x, c) => x - eyes[c]!);
    const long = Math.hypot(...d);
    const angle = (a: V, b: readonly number[]): number =>
      Math.acos(
        Math.min(
          1,
          a.reduce((sum, x, c) => sum + x * b[c]!, 0),
        ),
      ) * DEG;
    seen.push({
      face,
      eyes,
      crown: way(h, 0, 1, 0),
      off: angle(
        face,
        d.map((x) => x / long),
      ),
      neck: angle(face, way(of('chest'), 0, 0, 1)),
    });
  }
  return seen;
}
const last = <T>(all: readonly T[]): T => all[all.length - 1] as T;

describe('a head that is on something, and not only glancing at it', () => {
  it('LOOKS DOWN AT WHAT IS IN ITS HANDS, and leaves the last fifteen degrees to the eyes', () => {
    const { face, off, crown } = last(minds(() => [0, 1.02, 0.4]));
    expect(face[1]).toBeLessThan(-0.45);
    expect(off).toBeGreaterThan(8);
    expect(off).toBeLessThan(19);
    /* Straight down: neither round nor over to a side. */
    expect(Math.abs(face[0])).toBeLessThan(0.01);
    expect(Math.abs(crown[0])).toBeLessThan(0.01);
  });

  it('IS NOT TWISTED BY WHAT IS NEARLY UNDER IT, on whichever side of the middle that lies', () => {
    const [left, right] = [0.03, -0.03].map((x) => last(minds(() => [x, 0.3, 0.12]))) as [
      ReturnType<typeof minds>[number],
      ReturnType<typeof minds>[number],
    ];
    for (const { face, crown } of [left, right]) {
      expect(face[1]).toBeLessThan(-0.5);
      expect(Math.abs(face[0])).toBeLessThan(0.08);
      expect(Math.abs(crown[0])).toBeLessThan(0.08);
    }
  });

  it('GOES NO FARTHER ROUND THAN A NECK DOES, measured against the chest it is on', () => {
    for (const to of [
      [2, 1.5, -1],
      [-1.5, 0.2, -0.5],
      [0, 0, 0.05],
    ] as V[]) {
      expect(last(minds(() => to)).neck).toBeLessThan(59);
    }
    /* On a chest that is bent over, what is on the ground is before it, and it is looked at. */
    const bowed = (): Pose => turned(standing(), 'chest', about([1, 0, 0], 1));
    expect(last(minds(() => [0, 0.1, 0.75], 90, bowed)).off).toBeLessThan(19);
  });

  it('GOES THERE AS A MOVEMENT AND COMES HOME, and a glance is a glance as it was', () => {
    const all = minds((f) => (f < 40 ? [0, 1, 0.4] : [0.4, 1.7, 1.2]), 100);
    for (let f = 2; f < all.length; f += 1) {
      const jolt = Math.hypot(
        ...[0, 1, 2].map((c) => all[f]!.face[c]! - 2 * all[f - 1]!.face[c]! + all[f - 2]!.face[c]!),
      );
      expect(jolt).toBeLessThan(0.03);
    }
    expect(last(minds(() => [0, 1.02, 0.4], 90, standing, 0)).face[1]).toBeGreaterThan(-0.3);
    const head = new AwakeHead(JOINTS, PARTS);
    const now = standing();
    for (let f = 0; f < 60; f += 1) {
      const pose = copy(now);
      head.step(pose, HERE, FRAME, { awake: 0, follows: 1, to: [0, 1, 0.4], minds: 1 });
    }
    let isLeft = true;
    for (let f = 0; f < 200 && isLeft; f += 1) {
      const pose = copy(now);
      isLeft = head.step(pose, HERE, FRAME, { awake: 0, follows: 0, to: null });
      if (!isLeft) expect(pose.rotation).toEqual(now.rotation);
    }
    expect(isLeft).toBe(false);
  });
});
