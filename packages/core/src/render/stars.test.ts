import { expect, it } from 'vitest';
import { STAR_FLOATS, STAR_PERIOD, resolveStars } from './stars.ts';

const told = (stars?: Parameters<typeof resolveStars>[0]): number[] => [
  ...resolveStars(stars, new Float32Array(STAR_FLOATS)),
];

it('A SKY THAT SAYS NOTHING OF ITS STARS HAS THEM AS AN EYE SEES THEM, standing still, and none of what has to be asked for', () => {
  const [amount, brightness, size, twinkle, clock, band, , , x, y, z, w] = told() as [
    number,
    number,
    number,
    number,
    number,
    number,
    number,
    number,
    number,
    number,
    number,
    number,
  ];
  expect([amount, brightness, size]).toEqual([1, 1, 1]);
  expect(twinkle).toBeGreaterThan(0);
  expect([clock, band]).toEqual([0, 0]);
  expect([x, y, z, w]).toEqual([0, 0, 0, 1]);
});

it('ITS CLOCK MAY RUN FOR DAYS: it goes round where every star is where it began, and never where a shader loses its seconds', () => {
  const at = (clock: number): number => told({ clock })[4]!;
  expect(at(12.5)).toBe(12.5);
  expect(at(STAR_PERIOD * 300 + 12.5)).toBeCloseTo(12.5, 3);
  expect(at(-1)).toBeCloseTo(STAR_PERIOD - 1, 3);
});

it('THE SKY TURNS ABOUT ITS POLE, which stays where it is', () => {
  const turned = (
    v: readonly [number, number, number],
    stars: Parameters<typeof resolveStars>[0],
  ): number[] => {
    const [x, y, z, w] = told(stars).slice(8) as [number, number, number, number];
    /* v + 2w(q × v) + 2 q × (q × v), as the shader has it. */
    const cross = (a: readonly number[], b: readonly number[]): number[] =>
      [0, 1, 2].map((i) => a[(i + 1) % 3]! * b[(i + 2) % 3]! - a[(i + 2) % 3]! * b[(i + 1) % 3]!);
    const q = [x, y, z];
    const t = cross(q, v).map((c) => c * 2);
    const u = cross(q, t);
    return v.map((c, i) => c + w * t[i]! + u[i]!);
  };
  const pole = [0, 1, 0] as const;
  turned(pole, { turn: 1.1, pole }).forEach((c, i) => expect(c).toBeCloseTo(pole[i]!, 6));
  /* A quarter of a turn about straight up: whoever looks along x sees what was along z or its other end. */
  const [x, y, z] = turned([1, 0, 0], { turn: Math.PI / 2, pole }) as [number, number, number];
  expect(x).toBeCloseTo(0, 6);
  expect(y).toBeCloseTo(0, 6);
  expect(Math.abs(z)).toBeCloseTo(1, 6);
  /* A pole that is not one long is one all the same, and one of no length is the sky's own. */
  turned([0, 5, 0], { turn: 2, pole: [0, 5, 0] }).forEach((c, i) =>
    expect(c).toBeCloseTo([0, 5, 0][i]!, 5),
  );
  expect(told({ turn: 1, pole: [0, 0, 0] }).some(Number.isNaN)).toBe(false);
});

it('WHAT IS BEYOND ANY SKY IS BROUGHT BACK TO ONE: fewer than none, or a twinkle of more than all of it', () => {
  const [amount, brightness, size, twinkle] = told({
    amount: -2,
    brightness: -1,
    size: 0,
    twinkle: 3,
  }) as [number, number, number, number];
  expect([amount, brightness, twinkle]).toEqual([0, 0, 1]);
  expect(size).toBeGreaterThan(0);
});
