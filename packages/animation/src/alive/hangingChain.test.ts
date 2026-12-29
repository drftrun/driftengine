import type { Joint } from '@driftengine/drft';
import { describe, expect, it } from 'vitest';

import type { Pose } from '../pose.ts';
import { createPose } from '../pose.ts';
import { DEG, at } from './fixture.ts';
import type { V } from './fixture.ts';
import { HangingChain } from './hangingChain.ts';
import type { HangOptions } from './hangingChain.ts';
import { places, standIn } from './standing.ts';

/* A head at a metre and a half with a tail of four joints behind it, ten centimetres each, and a trunk under it. */
const JOINTS: readonly Joint[] = [
  { name: 'hips', parent: -1 },
  { name: 'chest', parent: 0 },
  { name: 'head', parent: 1 },
  { name: 'tail1', parent: 2 },
  { name: 'tail2', parent: 3 },
  { name: 'tail3', parent: 4 },
  { name: 'tail4', parent: 5 },
];
const OFFSETS: readonly V[] = [
  [0, 0.9, 0],
  [0, 0.45, 0],
  [0, 0.25, 0],
  [0, 0, -0.12],
  [0, -0.1, 0],
  [0, -0.1, 0],
  [0, -0.1, 0],
];
const TAIL = ['tail1', 'tail2', 'tail3', 'tail4'];
const standing = (): Pose => {
  const pose = createPose(JOINTS.length);
  OFFSETS.forEach((o, j) => pose.translation.set(o, j * 3));
  return pose;
};
const chain = (options: Partial<HangOptions> = {}): HangingChain =>
  new HangingChain(JOINTS, { joints: TAIL, ...options });
/** Where each joint of the tail is and its end, from the body. */
function tail(pose: Pose): V[] {
  standIn(JOINTS, pose);
  return [3, 4, 5, 6].map((j) => [...places.slice(j * 3, j * 3 + 3)] as V);
}
const far = (a: V, b: V): number => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
/** Pictures of somebody who goes ahead from standing for `goes` seconds and then stands: what `look` is told of each. */
function run(
  one: HangingChain,
  rate: number,
  seconds: number,
  look: (pose: Pose, sec: number) => void,
  speed = 3,
  goes = 1,
): void {
  for (let k = 0; k <= seconds * rate; k += 1) {
    const sec = k / rate;
    const pose = standing();
    one.step(pose, at(0, speed * Math.min(sec, goes), 0), 1 / rate);
    look(pose, sec);
  }
}

describe('a tail that hangs from somebody', () => {
  it('HANGS AS IT WAS COMBED WHILE NOBODY MOVES', () => {
    run(
      chain(),
      60,
      1,
      (pose) => {
        tail(pose).forEach((p, i) => expect(far(p, tail(standing())[i]!)).toBeLessThan(0.002));
      },
      0,
    );
  });

  it('IS LEFT BEHIND, COMES AFTER, SWINGS AND IS STILL AGAIN, no longer and no shorter for it', () => {
    let behind = 0;
    let ahead = 0;
    let last = 1;
    run(chain(), 60, 4, (pose, sec) => {
      const now = tail(pose);
      for (let i = 1; i < 4; i += 1) expect(far(now[i]!, now[i - 1]!)).toBeCloseTo(0.1, 4);
      const z = now[3]![2] + 0.12;
      if (sec < 1) behind = Math.min(behind, z);
      else ahead = Math.max(ahead, z);
      last = z;
    });
    expect(behind).toBeLessThan(-0.05);
    expect(ahead).toBeGreaterThan(0.02);
    expect(Math.abs(last)).toBeLessThan(0.005);
  });

  it('SWINGS THE SAME ON A SLOW MACHINE AND ON A FAST ONE', () => {
    const seen = [30, 60, 144].map((rate) => {
      const at: V[] = [];
      run(chain(), rate, 1.5, (pose, sec) => {
        if (Math.abs((sec * 6) % 1) < 1e-6 || Math.abs(((sec * 6) % 1) - 1) < 1e-6)
          at.push(tail(pose)[3]!);
      });
      return at;
    });
    for (const other of [seen[0]!, seen[2]!])
      seen[1]!.forEach((p, i) => expect(far(p, other[i]!), `${i}`).toBeLessThan(0.02));
  });

  it('LIES ON A BACK AND NOT IN IT, though they bend back over it', () => {
    const bars = [
      { from: 'hips', to: 'chest', thick: 0.11 },
      { from: 'chest', to: 'head', thick: 0.05 },
    ];
    const one = chain({ bars, thick: 0.02 });
    let most = 0;
    for (let k = 0; k <= 120; k += 1) {
      const pose = standing();
      const by = -0.7 * Math.min(1, k / 60);
      /* The head goes back and what hangs from it with it. */
      pose.rotation.set([Math.sin(by / 2), 0, 0, Math.cos(by / 2)], 2 * 4);
      one.step(pose, at(0, 0, 0), 1 / 60);
      for (const [x, y, z] of tail(pose).slice(1))
        for (const [low, high, thick] of [
          [0.9, 1.35, 0.13],
          [1.35, 1.6, 0.07],
        ] as const)
          most = Math.max(most, thick - Math.hypot(x, y - Math.max(low, Math.min(high, y)), z));
    }
    /* A centimetre while it comes, which is how fast it slides. */
    expect(most).toBeLessThan(0.012);
  });

  it('IS NEVER FARTHER OFF FROM HOW IT WAS COMBED THAN IT IS LET, however they are thrown about', () => {
    const one = chain({ swings: [20, 50] });
    for (let k = 0; k < 240; k += 1) {
      const pose = standing();
      one.step(pose, at(0.5 * Math.sin(k / 4), 0.5 * Math.cos(k / 5), k / 9), 1 / 60);
      const now = tail(pose);
      const off = [1, 2, 3].map(
        (i) => Math.acos(Math.min(1, (now[i - 1]![1] - now[i]![1]) / 0.1)) * DEG,
      );
      expect(off[0], `${k}`).toBeLessThan(20.5);
      for (const each of off) expect(each).toBeLessThan(50.5);
    }
  });

  it('HANGS AS IT WAS COMBED WHERE THEY WERE PUT SOMEWHERE ELSE, and is not drawn there from where they were', () => {
    const one = chain();
    run(one, 60, 0.5, () => undefined);
    const pose = standing();
    one.step(pose, at(40, 0, 2), 1 / 60);
    tail(pose).forEach((p, i) => expect(far(p, tail(standing())[i]!)).toBeLessThan(0.001));
  });

  it("HANGS ALREADY AS THEY ARE FIRST SEEN, bent over as they may be, and does not come down before one's eyes", () => {
    const one = chain();
    const shown: V[] = [];
    for (let k = 0; k < 90; k += 1) {
      /* A cut to somebody who bends over. */
      if (k === 30) one.forget();
      const pose = standing();
      if (k >= 30) pose.rotation.set([Math.sin(0.5), 0, 0, Math.cos(0.5)], 2 * 4);
      one.step(pose, at(k < 30 ? 0 : 4, 0, 0), 1 / 60);
      shown.push(tail(pose)[3]!);
    }
    for (let k = 30; k < 90; k += 1) expect(far(shown[k]!, shown[89]!), `${k}`).toBeLessThan(0.003);
  });

  it('GOES WITH THE WIND, and lies on the ground it comes to', () => {
    const one = chain();
    let pose = standing();
    for (let k = 0; k < 180; k += 1)
      one.step((pose = standing()), at(0, 0, 0), 1 / 60, { wind: [6, 0, 0] });
    expect(tail(pose)[3]![0]).toBeGreaterThan(0.05);
    const low = chain({ thick: 0.02 });
    for (let k = 0; k < 120; k += 1)
      low.step((pose = standing()), at(0, 0, 0), 1 / 60, { floor: 1.4 });
    for (const [, y] of tail(pose)) expect(y).toBeGreaterThan(1.4 + 0.015);
  });

  it('refuses joints that do not hang from each other', () => {
    expect(() => chain({ joints: ['tail1', 'tail3'] })).toThrow(/tail3/);
  });
});
