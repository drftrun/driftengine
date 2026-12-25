/** A movement that hangs and is off all at once, said and put right: the same poses, and only when each of them comes is another. */
import { describe, expect, it } from 'vitest';

import { checkMovement } from './check.ts';
import { evenTime } from './evenTime.ts';
import { somebody } from './fixture.ts';
import { makeMovement } from './make.ts';
import type { Movement } from './movement.ts';
import { hipsAt, placesOf, turnAt } from './movement.ts';
import { trunkPace } from './pace.ts';
import type { PersonPose } from './pose.ts';
import { DEG, apart, between, lerp, long, minus } from './turns.ts';

const rig = somebody();
type Poses = readonly { readonly at: number; readonly pose: PersonPose }[];
const made = (poses: Poses, loop = false): Movement =>
  makeMovement({ rig, poses, loop, falls: true }).movement;
/* Thirty frames for a hand's breadth, and six for all the rest of the way down to the floor. */
const BENT: PersonPose = { hips: [0, 0.62, -0.25], pelvis: [0, 45, 0], chest: [30, 95, 0] };
const hangs: Poses = [
  { at: 0, pose: {} },
  { at: 30, pose: { hips: [0, 0.86, 0.02], chest: [0, 4, 0] } },
  { at: 36, pose: BENT },
  { at: 70, pose: { ...BENT, chest: [34, 98, 0] } },
];
const snaps = (m: Movement, more = {}): number[] =>
  checkMovement(m, { falls: true, ...more })
    .filter(({ wrong }) => wrong === 'snaps')
    .map(({ frame }) => frame);
/** How far a frame of one is from another moment of the other, in degrees and in millimetres. */
const off = (m: Movement, f: number, of: Movement, at: number): number => {
  const i = Math.min(Math.floor(at), of.frames - 2);
  const u = at - i;
  let most = long(minus(hipsAt(m, f), lerp(hipsAt(of, i), hipsAt(of, i + 1), u))) * 1000;
  for (const j of [rig.part.hips, rig.part.chest, rig.part.head, rig.part['foot.L']])
    most = Math.max(
      most,
      apart(turnAt(m, f, j), between(turnAt(of, i, j), turnAt(of, i + 1, j), u)) * DEG,
    );
  return most;
};

describe('a body that is off all at once', () => {
  it('IS SAID, WITH THE FRAME, and one that gathers speed is not', () => {
    const [frame, ...more] = snaps(made(hangs));
    expect(frame).toBeGreaterThan(27);
    expect(frame).toBeLessThan(38);
    expect(more).toEqual([]);
    expect(snaps(made([hangs[0] as Poses[number], { at: 50, pose: BENT }]))).toEqual([]);
  });

  it('and not where something comes that would have it off: a blow of theirs, or one they take', () => {
    const blow = made(hangs);
    const at = snaps(blow)[0] as number;
    const landing = { limb: 'hand', side: 'L', frame: at + 1 } as const;
    expect(snaps(blow, { landing })).toEqual([]);
    const taken = made([
      { at: 0, pose: {} },
      { at: 5, pose: BENT },
      { at: 40, pose: BENT },
    ]);
    expect(snaps(taken, { struck: true })).toEqual([]);
  });
});

describe('even time', () => {
  it('HAS THE SAME POSES IN THE SAME ORDER AND NOTHING SUDDEN BETWEEN THEM, as long as it was', () => {
    const was = made(hangs);
    const { movement, shows } = evenTime(was);
    expect(snaps(was)).not.toEqual([]);
    expect(snaps(movement)).toEqual([]);
    expect(movement.frames).toBe(was.frames);
    expect(shows[0]).toBe(0);
    expect(shows.at(-1)).toBe(was.frames - 1);
    for (let f = 0; f < was.frames; f += 1) {
      const at = shows[f] as number;
      expect(off(movement, f, was, at), `frame ${f}`).toBeLessThan(0.2);
      expect(Math.abs(at - f)).toBeLessThan(9.01);
      if (f > 0) expect(at).toBeGreaterThan(shows[f - 1] as number);
    }
  });

  it('LEAVES WHAT IS PINNED WHEN IT IS, to the frame', () => {
    const was = made(hangs);
    const { shows } = evenTime(was, { pinned: [33] });
    expect(shows[33]).toBeCloseTo(33, 2);
    const { shows: struck } = evenTime(was, {
      landing: { limb: 'hand', side: 'L', frame: 36 },
    });
    expect(struck[36]).toBeCloseTo(36, 6);
    expect(evenTime(was, { stops: [36] }).shows[36]).toBeCloseTo(36, 6);
  });

  it('leaves one that is even already as it is, down to the object', () => {
    const was = made([hangs[0] as Poses[number], { at: 50, pose: BENT }]);
    expect(evenTime(was).movement).toBe(was);
  });

  it('A LOOP COMES ROUND TO WHERE IT BEGAN, at the pace it goes on from there', () => {
    const was = made(
      [
        { at: 0, pose: { chest: [0, 8, 0] } },
        { at: 24, pose: { hips: [0, 0.86, 0.02], chest: [0, 12, 0] } },
        { at: 30, pose: BENT },
        { at: 54, pose: BENT },
        { at: 60, pose: {} },
      ],
      true,
    );
    const { movement, shows } = evenTime(was, { loop: true });
    expect(shows[0]).toBeCloseTo(0, 6);
    expect(shows.at(-1)).toBeCloseTo(was.frames - 1, 6);
    expect(off(movement, 0, movement, movement.frames - 1)).toBeLessThan(0.5);
    const pace = trunkPace(movement, placesOf(movement));
    expect(Math.abs((pace[0] as number) - (pace.at(-1) as number))).toBeLessThan(3.3);
    expect(snaps(movement)).toEqual([]);
  });
});
