/** Where cloth is drawn between its steps, against the body it hangs on, which is drawn where its newest pose has it. */
import { describe, expect, it } from 'vitest';
import { SkinnedCloth } from './skinnedCloth.ts';
import type { SkinnedClothSetup } from './skinnedClothSetup.ts';
import { clothFloor } from './skinnedClothSetup.ts';

const IDENTITY = Float32Array.from([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
const at = (x: number, y = 0): Float32Array => {
  const m = IDENTITY.slice();
  m[12] = x;
  m[13] = y;
  return m;
};
const loose = (positions: number[], extra: Partial<SkinnedClothSetup> = {}): SkinnedClothSetup => ({
  positions: Float32Array.from(positions),
  inverseMass: new Float32Array(positions.length / 3).fill(1),
  distance: {
    pairs: new Uint32Array(0),
    rest: new Float32Array(0),
    compliance: new Float32Array(0),
  },
  parameters: { gravity: [0, 0, 0], teleportDistance: 9 },
  ...extra,
});
/** A second of frames of a body that goes along `path`, and each particle as it is drawn in each. */
function frames(
  setup: SkinnedClothSetup,
  rate: number,
  path: (seconds: number) => Float32Array,
): { drawn: Float32Array[]; body: Float32Array[] } {
  const cloth = new SkinnedCloth(setup);
  cloth.setPose(IDENTITY, path(0));
  const drawn: Float32Array[] = [];
  const body: Float32Array[] = [];
  for (let f = 1; f <= rate; f += 1) {
    const model = path(f / rate);
    cloth.setPose(IDENTITY, model);
    cloth.advance(1 / rate);
    const out = new Float32Array(setup.positions.length);
    cloth.interpolate(cloth.alpha, out);
    drawn.push(out);
    body.push(model);
  }
  return { drawn, body };
}

describe('cloth as it is drawn', () => {
  it('IS WHERE ITS BODY IS WHERE IT IS HELD, at any rate of pictures and any length of step', () => {
    for (const rate of [30, 60, 75, 144, 240])
      for (const step of [1 / 60, 1 / 120, 1 / 240]) {
        const setup = loose([0, 0, 0], { inverseMass: Float32Array.of(0) });
        const { drawn, body } = frames(
          { ...setup, parameters: { ...setup.parameters, step } },
          rate,
          /* Off with a start, and round a bend. */
          (t) => at(3 * t * t, Math.sin(4 * t)),
        );
        drawn.forEach((out, f) => {
          expect(out[0], `${rate} Hz, 1/${1 / step}`).toBeCloseTo(body[f]?.[12] as number, 5);
          expect(out[1]).toBeCloseTo(body[f]?.[13] as number, 5);
        });
      }
  });

  it('is no farther from its body than it may be, where it is kept near: a shirt does not come through a coat', () => {
    /* A centimetre and a half of play, on a trunk that goes 3 m a second; it was drawn 5 cm behind. */
    const setup = loose([0, 0, 0], { limits: { maxDistance: Float32Array.of(0.015) } });
    for (const rate of [50, 60, 75, 100, 144, 165, 240]) {
      const { drawn, body } = frames(setup, rate, (t) => at(3 * t));
      const behind = drawn.map((out, f) => (body[f]?.[12] as number) - (out[0] as number));
      expect(Math.max(...behind.map(Math.abs)), `${rate} Hz`).toBeLessThan(0.0151);
    }
  });

  it('goes on with its body where nothing says how near it is kept, as what is tied to a held point does', () => {
    /* Tied so close to a held point that it goes where that goes, on a body that has been going for a while. */
    const setup = loose([0, 0, 0, 0.01, 0, 0], {
      inverseMass: Float32Array.of(0, 1),
      distance: {
        pairs: Uint32Array.of(0, 1),
        rest: Float32Array.of(0.01),
        compliance: new Float32Array(1),
      },
    });
    for (const rate of [60, 144]) {
      const { drawn, body } = frames(setup, rate, (t) => at(3 * t));
      const behind = drawn.map((out, f) => (body[f]?.[12] as number) + 0.01 - (out[3] as number));
      const going = behind.slice(Math.round(rate / 4)).map(Math.abs);
      expect(Math.max(...going), `${rate} Hz`).toBeLessThan(0.021);
    }
  });

  it('STAYS WHERE IT LIES while whoever wears it goes on: a hem on the floor does not go through it', () => {
    /* It goes down 3 m a second and is on the floor after a quarter of the way, and they go on: a hem that may be that far
       from them, and one that may not and is held up by the floor all the same, which has the last word. */
    for (const reach of [4, 0.5])
      for (const rate of [60, 100, 144]) {
        const setup = loose([0, 0, 0], {
          parameters: { teleportDistance: 9 },
          limits: { maxDistance: Float32Array.of(reach) },
          colliders: [clothFloor(-0.75)],
        });
        const { drawn } = frames(setup, rate, (t) => at(0, -3 * t));
        const said = `${rate} Hz, ${reach} m`;
        for (const out of drawn.slice(Math.round(rate / 2)))
          expect(out[1], said).toBeCloseTo(-0.75, 3);
        /* In the step in which it lands it may be drawn as if it fell on, and no farther than that step is long. */
        expect(Math.min(...drawn.map((out) => out[1] as number)), said).toBeGreaterThan(
          -0.75 - 3 / 60,
        );
        expect(drawn.filter((out) => (out[1] as number) < -0.755).length, said).toBeLessThan(6);
      }
  });

  it('is between the ends of the last step for who steps it in a loop of their own, where the body is too', () => {
    const cloth = new SkinnedCloth(loose([0, 0, 0], { inverseMass: Float32Array.of(0) }));
    cloth.setPose(IDENTITY, at(0));
    /* And for who gave it a picture's time before. */
    cloth.advance(1 / 60);
    for (const x of [1, 2]) {
      cloth.setPose(IDENTITY, at(x));
      cloth.step();
    }
    const out = new Float32Array(3);
    cloth.interpolate(0.25, out);
    expect(out[0]).toBeCloseTo(1.25, 6);
  });
});
