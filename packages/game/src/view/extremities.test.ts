/** Hands that close, eyes that blink and hair that hangs: what a real person does beyond what they are told. */
import { Skeleton, createPose } from '@driftengine/animation';
import { beforeAll, describe, expect, it } from 'vitest';

import { ORDINARY } from '../people/look.ts';
import { CHANNELS, applyRow, createPlaced, rowOf } from '../people/posture.ts';
import { JOINTS, SKELETON_JOINTS } from '../people/rig.ts';
import { personBytes } from '../people/real/bytes.ts';
import { realFigureOf } from '../people/real/figure.ts';
import { readPerson } from '../people/real/file.ts';
import type { Figure } from '../people/figure.ts';
import { Extremities } from './extremities.ts';

let figure: Figure & { real: NonNullable<Figure['real']> };
beforeAll(async () => {
  const look = { ...ORDINARY, body: 'real', hair: 'ponytail' } as const;
  figure = realFigureOf(readPerson(await personBytes()), look, 1) as typeof figure;
});

const here = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
const posed = (said: Parameters<typeof rowOf>[0]) => {
  const placed = createPlaced(createPose(JOINTS.length));
  const row = new Float32Array(CHANNELS);
  row.set(rowOf(said));
  applyRow(figure.rig, row, placed);
  const skeleton = new Skeleton(SKELETON_JOINTS, figure.rig.inverseBind);
  skeleton.applyPose(placed.pose);
  return { pose: placed.pose, palette: skeleton.palette };
};
const ends = (seed = 1): Extremities =>
  new Extremities(figure.real.names, figure.real.inverseBind, seed, true);
/** Where a joint is now, from where it was built and the matrix it is drawn by. */
const place = (palette: Float32Array, name: string, by = name): number[] => {
  const { names, inverseBind } = figure.real;
  const p = [0, 1, 2].map((k) => -(inverseBind[names.indexOf(name) * 16 + 12 + k] as number));
  const m = names.indexOf(by) * 16;
  return [0, 1, 2].map(
    (r) =>
      (palette[m + r] as number) * (p[0] as number) +
      (palette[m + 4 + r] as number) * (p[1] as number) +
      (palette[m + 8 + r] as number) * (p[2] as number) +
      (palette[m + 12 + r] as number),
  );
};
const apart = (a: number[], b: number[]): number =>
  Math.hypot(...a.map((one, k) => one - (b[k] as number)));

describe('what a real person has more of', () => {
  it('A FIST IS SHUT: every finger’s last joint comes back to the palm, on both hands alike, and an open hand’s does not', () => {
    const reach = (fist: number): number[] => {
      const { pose, palette } = posed({ lFist: fist, rFist: fist });
      const body = ends();
      body.update(palette, pose, here, 1 / 60);
      return ['left', 'right'].flatMap((side) =>
        ['Index', 'Middle', 'Ring', 'Pinky'].map((finger) =>
          apart(place(body.palette, `${side}${finger}3`), place(body.palette, `${side}Hand`)),
        ),
      );
    };
    const [open, shut] = [reach(0), reach(1)];
    shut.forEach((far, i) => expect(far).toBeLessThan((open[i] as number) * 0.72));
    for (let i = 0; i < 4; i += 1) expect(shut[i]).toBeCloseTo(shut[i + 4] as number, 2);
  });

  it('BLINKS NOW AND THEN, for a moment, and two people at moments of their own', () => {
    const { pose, palette } = posed({});
    const moments = (seed: number): number[] => {
      const body = ends(seed);
      const shut: number[] = [];
      const lid = figure.real.names.indexOf('leftLid') * 16;
      const head = figure.real.names.indexOf('head') * 16;
      for (let i = 0; i < 60 * 20; i += 1) {
        body.update(palette, pose, here, 1 / 60);
        /* How far the lid's own ahead has gone down from the head's. */
        const along = (m: number): number =>
          [8, 9, 10].reduce(
            (sum, k) => sum + (body.palette[lid + k] as number) * (body.palette[m + k] as number),
            0,
          );
        if (along(head) < 0.85) shut.push(i);
      }
      return shut;
    };
    const [one, other] = [moments(1), moments(2)];
    for (const shut of [one, other]) {
      expect(shut.length).toBeGreaterThan(8);
      expect(shut.length).toBeLessThan(60 * 20 * 0.12);
    }
    expect(one).not.toEqual(other);
    expect(moments(1)).toEqual(one);
  });

  it('LOOKS AT WHAT IT IS TOLD TO, wherever the body stands and faces, and ahead where that is behind it', () => {
    const { pose, palette } = posed({});
    const [s, c] = [Math.sin(2), Math.cos(2)];
    const world = new Float32Array([c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 5, 1, 7, 1]);
    /** How far round to its left an eye looks for something so far to the left of whoever it is, two metres ahead. */
    const looks = (left: number, ahead = 2): number => {
      const one = ends();
      const sees = [5 + c * left + s * ahead, 2.6, 7 - s * left + c * ahead];
      for (let k = 0; k < 30; k += 1) one.update(palette, pose, world, 1 / 60, sees);
      const j = figure.real.names.indexOf('leftEye') * 16;
      return Math.atan2(one.palette[j + 8] as number, one.palette[j + 10] as number);
    };
    expect(looks(0.9)).toBeGreaterThan(0.3);
    expect(looks(-0.9)).toBeLessThan(-0.3);
    expect(Math.abs(looks(0, -2))).toBeLessThan(0.1);
  });

  it('HAIR IS LEFT BEHIND BY A BODY THAT SETS OFF, AND COMES HOME', () => {
    const { pose, palette } = posed({});
    const body = ends();
    const world = here.slice();
    const tail = (): number[] => {
      /* A place a hand's length under where it grows. */
      const m = figure.real.names.indexOf('hair') * 16;
      return [0, 1, 2].map((r) => -(body.palette[m + 4 + r] as number));
    };
    for (let i = 0; i < 120; i += 1) body.update(palette, pose, world, 1 / 60);
    const still = tail();
    let most = 0;
    for (let i = 0; i < 30; i += 1) {
      world[14] = (world[14] as number) + 0.07;
      body.update(palette, pose, world, 1 / 60);
      most = Math.max(most, (still[2] as number) - (tail()[2] as number));
    }
    expect(most).toBeGreaterThan(0.25);
    for (let i = 0; i < 240; i += 1) body.update(palette, pose, world, 1 / 60);
    expect(apart(tail(), still)).toBeLessThan(0.03);
  });
});
