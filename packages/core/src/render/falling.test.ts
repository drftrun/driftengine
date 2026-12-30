import { describe, expect, it, vi } from 'vitest';

import { BoxSurface } from '../physics/boxSurface.ts';
import { Camera } from './camera.ts';
import { COVER_SIDE, CoverGrid, NO_COVER } from './coverGrid.ts';
import {
  PRECIPITATION,
  Precipitation,
  createFallingNumbers,
  createShelter,
  type PrecipitationKind,
} from './falling.ts';
import type { RendererApi } from './backend/api.ts';
import { RainField } from './rainField.ts';

const camera = new Camera();
camera.fovYDeg = 60;
camera.updateMatrices(16 / 9);

/** What a renderer is told, for a picture 720 pixels high with nothing sheltered. */
const told = (what: Precipitation) =>
  what.resolve(camera, 720, createShelter(), createFallingNumbers());

const box = (minX: number, maxX: number, topY: number) => ({
  minX,
  maxX,
  minZ: -50,
  maxZ: 50,
  topY,
  distanceM: 0,
  tangentX: 1,
  tangentZ: 0,
});

describe('what a field of rain is told', () => {
  /*
   * Four classes, each with its own way. At 9 metres a second and factors of 0.82, 0.95, 1.06 and 1.18 half a second is
   * 3.69, 4.275, 4.77 and 5.31 metres; and a wind of 2 along x carries every one of them a metre.
   */
  it('ADDS UP HOW FAR EACH SIZE HAS FALLEN AND BEEN BLOWN, so what is in the air never jumps', () => {
    const rain = new Precipitation({ speedMps: 9 });
    for (let k = 0; k < 30; k++) rain.update(1 / 60, 0, 0, 0, 2, 0);
    const gone = told(rain).falls['uGone'] as Float32Array;
    const fallen = [1, 5, 9, 13].map((at) => gone[at] as number);
    for (const [k, metres] of [3.69, 4.275, 4.77, 5.31].entries())
      expect(fallen[k]).toBeCloseTo(metres, 3);
    expect([0, 4, 8, 12].map((at) => Math.round((gone[at] as number) * 1000) / 1000)).toEqual([
      1, 1, 1, 1,
    ]);
    /* Faster from here on, and from where they are. */
    rain.set({ speedMps: 18 });
    rain.update(1 / 60, 0, 0, 0, 2, 0);
    expect((told(rain).falls['uGone'] as Float32Array)[1]).toBeCloseTo(3.69 + (18 * 0.82) / 60, 3);
  });

  it('is the same rain for the same seconds, however they came', () => {
    const one = new Precipitation();
    const other = new Precipitation();
    for (let k = 0; k < 120; k++) one.update(1 / 60, 3, 1, 2, 1, 0.5);
    for (let k = 0; k < 60; k++) other.update(1 / 30, 3, 1, 2, 1, 0.5);
    const a = told(one).falls['uGone'] as Float32Array;
    const b = told(other).falls['uGone'] as Float32Array;
    for (let k = 0; k < a.length; k++) expect(a[k]).toBeCloseTo(b[k] as number, 3);
  });

  it('A KIND BRINGS ITS OWN NUMBERS AND KEEPS WHAT WAS ASKED FOR', () => {
    const what = new Precipitation({ amount: 0.5, sizeM: 0.02 });
    what.set({ kind: 'snow' });
    expect(what.kind).toBe('snow');
    expect(what.look.sizeM, 'asked for').toBe(0.02);
    expect(what.look.amount).toBe(0.5);
    expect(what.look.speedMps, 'and nobody asked for this').toBe(PRECIPITATION.snow.speedMps);
    expect(told(what).pieces).toBe(Math.ceil(PRECIPITATION.snow.count / 2));
  });

  it('NO AMOUNT IS NO RAIN, and a number past the whole is the whole', () => {
    const what = new Precipitation({ groundY: 0 });
    what.setAmount(0);
    expect([told(what).pieces, told(what).splashes]).toEqual([0, 0]);
    what.setAmount(7);
    expect(told(what).pieces).toBe(PRECIPITATION.rain.count);
  });

  it('splashes only where it is known what it lands on, and snow never', () => {
    expect(told(new Precipitation()).splashes).toBe(0);
    expect(told(new Precipitation({ groundY: 0 })).splashes).toBeGreaterThan(0);
    expect(
      told(new Precipitation({ ground: new BoxSurface([box(-5, 5, 0)]) })).splashes,
    ).toBeGreaterThan(0);
    expect(told(new Precipitation({ kind: 'snow', groundY: 0 })).splashes).toBe(0);
  });

  /* A camera put somewhere else is not one that got there: every drop would be a line across the picture. */
  it('LEAVES A STREAK FOR AN EYE THAT MOVES AND NONE FOR ONE THAT WAS PUT ELSEWHERE', () => {
    const what = new Precipitation();
    what.update(1 / 60, 0, 0, 0);
    what.update(1 / 60, 0.1, 0, 0);
    expect((told(what).falls['uEyeMoves'] as Float32Array)[0]).toBeCloseTo(6, 4);
    what.update(1 / 60, 500, 0, 0);
    expect([...(told(what).falls['uEyeMoves'] as Float32Array)]).toEqual([0, 0, 0]);
  });

  it('every kind falls, by numbers of its own', () => {
    for (const kind of ['rain', 'snow', 'hail'] as PrecipitationKind[]) {
      const what = new Precipitation({ kind });
      what.update(1 / 60, 0, 0, 0);
      expect(told(what).pieces, kind).toBe(PRECIPITATION[kind].count);
      for (const value of Object.values(told(what).falls))
        for (const one of value) expect(Number.isFinite(one), kind).toBe(true);
    }
  });
});

describe('what keeps it off', () => {
  const fake = () => {
    const passes: [Float32Array, string][] = [];
    const renderer = {
      shadowEpoch: 0,
      shadowMapSize: 1024,
      beginShadowPass: (matrix: Float32Array, layer: string) => {
        passes.push([Float32Array.from(matrix), layer]);
        return true;
      },
      drawShadowCasters: vi.fn(),
      endShadowPass: vi.fn(),
    };
    return { passes, renderer: renderer as unknown as RendererApi & { shadowEpoch: number } };
  };

  it('IS DRAWN WHEN IT IS DUE AND NOT EVERY FRAME: at first, after two seconds, and when the viewer goes on', () => {
    const { passes, renderer } = fake();
    const what = new Precipitation({ radiusM: 20 });
    const frame = (x: number): boolean => {
      what.update(1 / 60, x, 0, 0);
      return what.shelter(renderer, () => {});
    };
    expect(frame(0)).toBe(true);
    let drawn = 0;
    for (let k = 0; k < 110; k++) if (frame(0)) drawn += 1;
    expect(drawn, 'within two seconds').toBe(0);
    for (let k = 0; k < 20; k++) if (frame(0)) drawn += 1;
    expect(drawn, 'and after them').toBe(1);
    expect(frame(5), 'a quarter of the way to its edge').toBe(true);
    expect(frame(5.1)).toBe(false);
    /* The maps were made anew, and what they held is gone. */
    renderer.shadowEpoch += 1;
    expect(frame(5.1)).toBe(true);
    expect(passes.map(([, layer]) => layer)).toEqual(passes.map(() => 'shelter'));
  });

  it('snow in a gale still comes from above: what is under a roof stays under it', () => {
    const { passes, renderer } = fake();
    const what = new Precipitation({ kind: 'snow' });
    what.update(1 / 60, 0, 0, 0, 20, 0);
    what.shelter(renderer, () => {});
    const [m] = passes[0] as [Float32Array, string];
    /* The way it falls is the way the map's depth grows. */
    const across = Math.hypot(m[2] as number, m[10] as number);
    expect(across / Math.abs(m[6] as number)).toBeCloseTo(0.32, 4);
    expect(m[6], 'downwards').toBeLessThan(0);
  });
});

describe("a game's own ground, as a card reads it", () => {
  it('HOLDS THE FIRST THING IN EVERY COLUMN: a roof, the ground beside it, and nothing where there is nothing', () => {
    const ground = new BoxSurface([box(-20, 20, 0), box(2, 6, 3)]);
    const cover = new CoverGrid(ground, 15, 10);
    cover.update(0, 1, 0);
    expect(cover.at(4, 0)).toBe(3);
    expect(cover.at(-4, 0)).toBe(0);
    const beyond = new CoverGrid(ground, 40, 10);
    beyond.update(0, 1, 0);
    expect(beyond.at(30, 0)).toBe(NO_COVER);
  });

  /* A field of 2,200 drops asked its ground 4,400 times a frame. */
  it('ASKS FOR WHAT A STEP BRINGS AND NOT FOR ALL OF IT AGAIN', () => {
    let asked = 0;
    const sampleBand = (x: number, _z: number, hit: { y: number }): boolean => {
      asked += 1;
      hit.y = Math.floor(x);
      return true;
    };
    const cover = new CoverGrid({ sampleBand } as never, 31, 10);
    expect(cover.cellM, 'a metre a cell').toBe(1);
    cover.update(0.5, 0, 0.5);
    expect(asked).toBe(COVER_SIDE * COVER_SIDE);
    asked = 0;
    cover.update(0.5, 0, 0.5);
    expect(asked, 'standing still').toBe(32);
    asked = 0;
    cover.update(1.5, 0, 0.5);
    expect(asked, 'one line of columns, and the few that are asked again').toBe(COVER_SIDE + 32);
    for (let x = -29; x <= 31; x++) expect(cover.at(x + 0.5, 0.5), `column ${x}`).toBe(x);
  });
});

describe('a field of rain handed over as lines', () => {
  it('COSTS A GAME THAT ONLY DRAWS IT NONE OF ITS DROPS, and is as many as it says', () => {
    const sample = vi.fn(() => false);
    const ground = { sample, sampleBand: () => false } as never;
    const field = new RainField({ count: 1000, radiusM: 10, heightM: 10, ground });
    for (let k = 0; k < 60; k++) field.update(1 / 60, 0, 1, 0);
    const falls = field.segments.falls?.take([0.5, 0.5, 0.5], 0.006, 0.7);
    expect(sample, 'no drop was moved').not.toHaveBeenCalled();
    expect(falls?.look.amount).toBe(1);
    expect(falls?.look.opacity).toBeCloseTo(PRECIPITATION.rain.opacity, 6);
    expect(falls?.look.sizeM).toBeCloseTo(PRECIPITATION.rain.sizeM, 6);
    /* How every game makes it rain less. */
    field.segments.count = Math.floor(field.segments.count * 0.25);
    expect(field.segments.falls?.take([1, 1, 1], 0.006, 0.7).look.amount).toBeCloseTo(0.25, 2);
    field.update(1 / 60, 0, 1, 0);
    expect(field.segments.falls?.take([1, 1, 1], 0.006, 0.7).look.amount, 'until the next').toBe(1);
  });

  it("takes a line's hue and not its brightness, since what falls is lit", () => {
    const field = new RainField({ count: 10, radiusM: 10, heightM: 10 });
    field.update(1 / 60, 0, 0, 0);
    const colour = field.segments.falls?.take([0.1, 0.2, 0.4], 0.012, 0.35).look.colour;
    expect(colour?.map((c) => Math.round(c * 100) / 100)).toEqual([0.25, 0.5, 1]);
  });
});

it('A BLOW PUSHES OUT AT ONCE AND LETS IT FALL BACK, and four at a time are kept', () => {
  const rain = new Precipitation({ groundY: 0 });
  const camera = new Camera();
  camera.updateMatrices(1);
  const out = createFallingNumbers();
  const push = (): number[] => [
    ...rain.resolve(camera, 720, createShelter(), out).falls.uBlowPush!,
  ];
  rain.update(1 / 60, 0, 1.7, 0);
  expect(push()).toEqual([0, 0, 0, 0]);
  rain.blow([3, 1, -2], { radiusM: 4, pushM: 1, seconds: 1 });
  const seen: number[] = [];
  for (let k = 0; k < 70; k++) {
    rain.update(1 / 60, 0, 1.7, 0);
    seen.push(push()[0]!);
  }
  const most = Math.max(...seen);
  /* All of a metre, a fifth of the way through, and nothing of it after a second. */
  expect(most).toBeGreaterThan(0.99);
  expect(most).toBeLessThanOrEqual(1);
  expect(Math.abs(seen.indexOf(most) + 1 - 12)).toBeLessThanOrEqual(1);
  expect(seen.slice(60).every((x) => x === 0)).toBe(true);
  expect([...out.falls.uBlows!].slice(0, 4)).toEqual([3, 1, -2, 4]);
  for (let k = 0; k < 5; k++) rain.blow([k, 0, 0]);
  rain.update(1 / 60, 0, 1.7, 0);
  expect(push().every((x) => x > 0)).toBe(true);
  /* The first of them gave way: 1 is where the second was. */
  expect([0, 4, 8, 12].map((k) => out.falls.uBlows![k]).sort()).toEqual([1, 2, 3, 4]);
});
