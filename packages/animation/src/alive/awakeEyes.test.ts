import type { Joint } from '@driftengine/drft';
import { describe, expect, it } from 'vitest';

import type { Pose } from '../pose.ts';
import { createPose } from '../pose.ts';
import { AwakeEyes } from './awakeEyes.ts';
import type { EyesNow } from './awakeEyes.ts';
import { DEG, about, at } from './fixture.ts';
import type { V } from './fixture.ts';
import { places, standIn, turnInto, turns } from './standing.ts';

const JOINTS: readonly Joint[] = [
  { name: 'hips', parent: -1 },
  { name: 'head', parent: 0 },
  { name: 'leftEye', parent: 1 },
  { name: 'rightEye', parent: 1 },
  { name: 'leftLid', parent: 1 },
];
const OFFSETS: readonly V[] = [
  [0, 0.9, 0],
  [0, 0.65, 0],
  [0.032, 0.07, 0.08],
  [-0.032, 0.07, 0.08],
  [0.032, 0.07, 0.08],
];
const standing = (): Pose => {
  const pose = createPose(JOINTS.length);
  OFFSETS.forEach((o, j) => pose.translation.set(o, j * 3));
  return pose;
};
const eyes = (seed = 1): AwakeEyes =>
  new AwakeEyes(
    JOINTS,
    { eyes: [{ eye: 'leftEye', lid: 'leftLid' }, { eye: 'rightEye' }], seed },
    standing(),
  );
/** Which way a joint looks, in the body, and where it is. */
function looks(pose: Pose, name: string): { way: V; from: V } {
  standIn(JOINTS, pose);
  const j = JOINTS.findIndex((one) => one.name === name);
  const out = new Float64Array(3);
  turnInto(out, 0, turns, j * 4, 0, 0, 1);
  return { way: [...out] as V, from: [...places.slice(j * 3, j * 3 + 3)] as V };
}
/** How far off a place an eye looks, in degrees. */
function off(pose: Pose, name: string, place: V): number {
  const { way, from } = looks(pose, name);
  const to = place.map((x, c) => x - from[c]!);
  return Math.acos(to.reduce((s, x, c) => s + x * way[c]!, 0) / Math.hypot(...to)) * DEG;
}
const M = at(0, 0, 0);
function after(one: AwakeEyes, seconds: number, now: EyesNow, pose = standing(), rate = 60): Pose {
  let shown = pose;
  for (let k = 0; k < seconds * rate; k += 1) {
    shown = {
      translation: pose.translation.slice(),
      rotation: pose.rotation.slice(),
      scale: pose.scale.slice(),
    };
    one.step(shown, M, 1 / rate, now);
  }
  return shown;
}

describe('eyes that are awake', () => {
  it('ARE BOTH ON WHAT THEY LOOK AT, each from where it is, and go on being while the head turns', () => {
    const face: V = [0.1, 1.5, 0.5];
    const one = eyes();
    for (const turned of [0, 0.3, -0.2]) {
      const pose = standing();
      pose.rotation.set(about([0, 1, 0], turned), 4);
      const shown = after(one, 0.5, { to: face }, pose);
      expect(off(shown, 'leftEye', face)).toBeLessThan(3.2);
      expect(off(shown, 'rightEye', face)).toBeLessThan(3.2);
      /* They come together for what is near. */
      expect(looks(shown, 'leftEye').way[0]).toBeLessThan(looks(shown, 'rightEye').way[0] - 0.08);
    }
  });

  it('LOOK WHERE THEY ARE TO THOUGH THE HEAD WAS BUILT TILTED: which way they look then is up or down as well', () => {
    for (const tilt of [0.3, -0.25]) {
      /* Built with its head bowed or thrown back, and its eyes and lids with it. */
      const built = (): Pose => {
        const pose = standing();
        pose.rotation.set(about([1, 0, 0], tilt), 4);
        return pose;
      };
      const one = new AwakeEyes(
        JOINTS,
        {
          eyes: [{ eye: 'leftEye', lid: 'leftLid' }, { eye: 'rightEye' }],
          front: [0, -Math.sin(tilt), Math.cos(tilt)],
        },
        built(),
      );
      const face: V = [0.1, 1.62 - Math.sin(tilt) * 0.8, 0.9];
      const shown = after(one, 0.5, { to: face }, built());
      expect(off(shown, 'leftEye', face), `${tilt}`).toBeLessThan(3.2);
      expect(off(shown, 'rightEye', face), `${tilt}`).toBeLessThan(3.2);
    }
  });

  it('TURN NO FARTHER THAN EYES DO, and let what is behind them be', () => {
    const one = eyes();
    for (const to of [
      [3, 1.6, 0.4],
      [0, 4, 0.6],
      [0, 0, 0.3],
      [0.5, 1.6, -2],
      [-0.01, 1.6, -2],
    ] as V[]) {
      const { way } = looks(after(one, 0.6, { to }), 'leftEye');
      expect(Math.abs(Math.atan2(way[0], way[2])) * DEG, `${to}`).toBeLessThan(33);
      expect(Math.asin(way[1]) * DEG).toBeLessThan(21);
      expect(Math.asin(way[1]) * DEG).toBeGreaterThan(-28);
    }
    expect(Math.abs(looks(after(one, 0.6, { to: [0, 1.6, -2] }), 'leftEye').way[0])).toBeLessThan(
      0.08,
    );
  });

  it('GO THERE IN ONE JUMP, and are still between two of them', () => {
    const one = eyes();
    after(one, 1, { to: [0, 1.6, 2] });
    const seen = Array.from(
      { length: 30 },
      () => looks(after(one, 1 / 60, { to: [0.8, 1.6, 2] }), 'rightEye').way[0],
    );
    expect(seen[5]! / seen[29]!).toBeGreaterThan(0.85);
  });

  it('BLINK NOW AND THEN, for a moment, two people at moments of their own, and not while they aim', () => {
    const shut = (seed: number, now: EyesNow): number[] => {
      const one = eyes(seed);
      const at: number[] = [];
      let was = false;
      for (let k = 0; k < 60 * 60; k += 1) {
        one.step(standing(), M, 1 / 60, now);
        if (one.blink > 0.6 && !was) at.push(k / 60);
        was = one.blink > 0.6;
      }
      return at;
    };
    const [ana, bo] = [shut(1, { to: null }), shut(2, { to: null })];
    expect(ana.length).toBeGreaterThan(8);
    expect(ana.length).toBeLessThan(40);
    expect(ana.slice(0, 5)).not.toEqual(bo.slice(0, 5));
    expect(shut(1, { to: null, isSteady: true })).toEqual([]);
  });

  it('HAVE THEIR LIDS GO WITH THEM, down as they look down and over them as they blink', () => {
    const lid = (now: EyesNow): number => {
      const one = eyes();
      const { way } = looks(after(one, 0.4, now), 'leftLid');
      return -Math.asin(way[1]) * DEG;
    };
    const open = lid({ to: [0, 1.62, 2] });
    expect(lid({ to: [0, 1.0, 1.2] })).toBeGreaterThan(open + 8);
    expect(lid({ to: [0, 1.62, 2], shut: 1 })).toBeGreaterThan(open + 30);
    const one = eyes();
    after(one, 0.4, { to: [0, 1.0, 1.2] });
    expect(one.lower).toBeGreaterThan(0.3);
    /* And up with them: a lid that stays over an eye that looks up leaves nothing but its white. */
    expect(lid({ to: [0, 2.2, 1.2] })).toBeLessThan(open - 4);
    const up = eyes();
    after(up, 0.4, { to: [0, 2.2, 1.2] });
    expect(up.raise).toBeGreaterThan(0.1);
    expect(up.lower).toBe(0);
  });

  it('LOOK ABOUT BY THEMSELVES WHERE THERE IS NOTHING TO LOOK AT, a little and mostly ahead', () => {
    const one = eyes();
    let most = 0;
    let sum = 0;
    for (let k = 0; k < 600; k += 1) {
      const { way } = looks(after(one, 1 / 60, { to: null }), 'leftEye');
      const far = Math.abs(Math.atan2(way[0], way[2])) * DEG;
      most = Math.max(most, far);
      sum += far;
    }
    expect(most).toBeGreaterThan(2);
    expect(most).toBeLessThan(18);
    expect(sum / 600).toBeLessThan(8);
  });
});
