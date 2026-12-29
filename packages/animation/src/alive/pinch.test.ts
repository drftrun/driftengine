import { describe, expect, it } from 'vitest';

import { createPose } from '../pose.ts';
import type { Pose } from '../pose.ts';
import { DEG } from './fixture.ts';
import type { V } from './fixture.ts';
import { fleshOf, pinchOn } from './pinch.ts';
import { places, standIn, turnInto, turns } from './standing.ts';

/* The two hands of somebody, each pointing down with its palm to their thigh: four fingers and a thumb of three joints each. */
const FINGERS = [
  ['index', 0.03],
  ['middle', 0.01],
  ['ring', -0.01],
  ['pinky', -0.03],
] as const;
const handOf = (s: 1 | -1) => {
  const built: readonly (readonly [string, string | null, V])[] = [
    ['hand', null, [0.3 * s, 0.9, 0]],
    ...FINGERS.flatMap(([name, z]): [string, string, V][] => [
      [`${name}1`, 'hand', [0, -0.09, z]],
      [`${name}2`, `${name}1`, [0, -0.045, 0]],
      [`${name}3`, `${name}2`, [0, -0.028, 0]],
    ]),
    /* A thumb out before the palm, as a hand has it that does nothing. */
    ['thumb1', 'hand', [-0.003 * s, -0.034, 0.018]],
    ['thumb2', 'thumb1', [-0.018 * s, -0.036, 0.035]],
    ['thumb3', 'thumb2', [-0.006 * s, -0.028, 0.019]],
  ];
  const names = built.map(([name]) => name);
  const joints = built.map(([name, up]) => ({
    name,
    parent: up === null ? -1 : names.indexOf(up),
  }));
  const rest = createPose(joints.length);
  built.forEach(([, , at], j) => rest.translation.set(at, j * 3));
  const told = {
    hand: 'hand',
    palm: [-s, 0, 0],
    fingers: ['index', 'middle', 'ring', 'pinky', 'thumb'].map((name) =>
      [1, 2, 3].map((k) => `${name}${k}`),
    ),
  };
  return { joints, rest, told, of: (name: string) => names.indexOf(name) };
};
const FLESH = 0.008;

describe('a thin thing between a thumb and the first fingers', () => {
  for (const s of [1, -1] as const)
    for (const thick of [0.0007, 0.009])
      it(`HAS THE THUMB ON ONE SIDE OF IT AND THE FIRST FINGERS FLAT ON THE OTHER, across from each other: a ${s > 0 ? 'left' : 'right'} hand, ${thick * 1000} mm`, () => {
        const { joints, rest, told, of } = handOf(s);
        const pinch = pinchOn(joints, rest, told, { thick });
        const pose: Pose = {
          translation: rest.translation.slice(),
          rotation: rest.rotation.slice(),
          scale: rest.scale.slice(),
        };
        pinch.grip.apply(pose, 1);
        standIn(joints, pose);
        const hand = places.slice(0, 3);
        /** How far the pad of a finger is from the thing's middle, along its front, and where it is on it. */
        const pad = (name: string, looks: V) => {
          const b = of(`${name}3`);
          const r = places.slice(b * 3, b * 3 + 3);
          /* A last bone is as long as the one before it but for its nail, and goes where its own joint turns it. */
          const bone = rest.translation.slice(b * 3, b * 3 + 3);
          const along = new Float64Array(3);
          turnInto(along, 0, turns, b * 4, bone[0]! * 0.8, bone[1]! * 0.8, bone[2]! * 0.8);
          const out = new Float64Array(3);
          turnInto(out, 0, turns, b * 4, ...looks);
          const at = r.map(
            (x, c) => x + along[c]! * 0.62 + out[c]! * FLESH - hand[c]! - pinch.at[c]!,
          );
          const far = at.reduce((sum, x, c) => sum + x * pinch.front[c]!, 0);
          return { far, on: at.map((x, c) => x - far * pinch.front[c]!), out };
        };
        /* Which way a thumb's pad looks as it was built: across the palm, square to its last bone. */
        const bone: V = [-0.006 * s, -0.028, 0.019];
        const t: V = [-0.55 * s, 0, -1];
        const by =
          bone.reduce((sum, x, c) => sum + x * t[c]!, 0) / bone.reduce((sum, x) => sum + x * x, 0);
        const flat = t.map((x, c) => x - by * bone[c]!) as V;
        const long = Math.hypot(...flat);
        const thumb = pad('thumb', flat.map((x) => x / long) as V);
        const [index, middle] = ['index', 'middle'].map((name) => pad(name, [-s, 0, 0])) as [
          ReturnType<typeof pad>,
          ReturnType<typeof pad>,
        ];
        /* On it to a tenth or two of a millimetre, a little pressed in. */
        expect(Math.abs(thumb.far - thick / 2 + 0.0003)).toBeLessThan(0.0008);
        for (const finger of [index, middle])
          expect(Math.abs(-finger.far - thick / 2 + 0.0003)).toBeLessThan(0.0008);
        /* Flat: each looks into it. */
        const looksInto = (out: Float64Array, side: 1 | -1): number =>
          Math.acos(-side * out.reduce((sum, x, c) => sum + x * pinch.front[c]!, 0)) * DEG;
        expect(looksInto(thumb.out, 1)).toBeLessThan(35);
        expect(looksInto(index.out, -1)).toBeLessThan(25);
        /* And the thumb is over the two, between them, and nearer to the palm than their pads are: the card lies along the fingers. */
        const from = thumb.on.map((x, c) => x - index.on[c]! * 0.68 - middle.on[c]! * 0.32);
        const back = -from.reduce((sum, x, c) => sum + x * pinch.up[c]!, 0);
        expect(back).toBeGreaterThan(0.008);
        expect(back).toBeLessThan(0.05);
        expect(Math.sqrt(Math.max(0, Math.hypot(...from) ** 2 - back ** 2))).toBeLessThan(0.028);
        /* Which has it stand on from the hand and not square to it: curled until their tips meet the thumb it is 0.31. */
        expect(Math.abs(pinch.front[0]!)).toBeGreaterThan(0.5);
        /* No finger goes through it, the little one either: every end is on its own side. */
        for (const name of ['index', 'middle', 'ring', 'pinky'])
          expect(pad(name, [-s, 0, 0]).far).toBeLessThan(-thick / 2 + 0.0008);
        /* No joint is bent the wrong way, or farther than one goes. */
        for (const name of ['index', 'middle', 'ring', 'pinky'])
          for (const k of [1, 2, 3]) {
            const o = of(`${name}${k}`) * 4;
            const bent = 2 * Math.acos(Math.min(1, Math.abs(pose.rotation[o + 3]!))) * DEG;
            expect(bent).toBeLessThan(86);
          }
      });

  it('TURNS IN THE PINCH AS IT IS TOLD, about where it is held, its front staying where the thumb is', () => {
    const { joints, rest, told } = handOf(1);
    const pinch = pinchOn(joints, rest, told);
    const [a, b, z] = [new Float64Array(4), new Float64Array(4), new Float64Array(3)];
    pinch.turn(0, a);
    pinch.turn(Math.PI / 3, b);
    for (const q of [a, b]) {
      turnInto(z, 0, q, 0, 0, 0, 1);
      z.forEach((x, c) => expect(x).toBeCloseTo(pinch.front[c]!, 6));
    }
    const y = new Float64Array(3);
    turnInto(y, 0, a, 0, 0, 1, 0);
    y.forEach((x, c) => expect(x).toBeCloseTo(pinch.up[c]!, 6));
    const same = a.reduce((sum, x, c) => sum + x * b[c]!, 0);
    expect(2 * Math.acos(Math.abs(same)) * DEG).toBeCloseTo(60, 3);
  });

  it('MEASURES HOW THICK A FINGERTIP IS ON WHAT IS DRAWN, on the side of its pad and not of its nail', () => {
    const { joints, rest, told, of } = handOf(1);
    standIn(joints, rest);
    /* A tip each: a ring about the last bone, eleven millimetres to the palm and six to the nail. */
    const positions: number[] = [];
    const held: number[] = [];
    const weights: number[] = [];
    for (const name of ['index', 'middle', 'ring', 'pinky', 'thumb']) {
      const j = of(`${name}3`);
      const at = places.slice(j * 3, j * 3 + 3);
      const bone = rest.translation.slice(j * 3, j * 3 + 3);
      for (let k = 0; k <= 10; k += 1)
        for (let a = 0; a < 12; a += 1) {
          const round = (a / 12) * 2 * Math.PI;
          const out = Math.cos(round) < 0 ? 0.011 : 0.006;
          positions.push(
            at[0]! + bone[0]! * 0.08 * k + Math.cos(round) * out,
            at[1]! + bone[1]! * 0.08 * k,
            at[2]! + bone[2]! * 0.08 * k + Math.sin(round) * 0.007,
          );
          held.push(j, 0, 0, 0);
          weights.push(1, 0, 0, 0);
        }
    }
    const flesh = fleshOf([{ positions, joints: held, weights }], joints, rest, told);
    expect(flesh).toHaveLength(5);
    for (const one of flesh.slice(0, 4)) expect(one).toBeCloseTo(0.0105, 2.5);
  });

  it('SAYS SO WHERE A HAND CANNOT: a mitten holds no card', () => {
    const joints = [
      { name: 'hand', parent: -1 },
      { name: 'all', parent: 0 },
    ];
    const rest = createPose(2);
    rest.translation.set([0, -0.09, 0], 3);
    expect(() => pinchOn(joints, rest, { hand: 0, palm: [-1, 0, 0], fingers: [[1]] })).toThrow(
      /a thumb and two fingers/,
    );
  });
});
