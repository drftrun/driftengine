import { startLoop } from '@driftengine/core';
import { describe, expect, it } from 'vitest';
import { FilmFrames } from './filmFrames.ts';

/*
 * A game's own loop, drawn picture after picture for a film. What is measured is the time each picture shows, in steps:
 * the steps before the last one and `alpha` of the last, which has to be the picture's own place in the film whatever the
 * rate is and however long the picture before it took.
 */

interface Filmed {
  readonly shown: number[];
  readonly dts: number[];
  readonly steps: number;
}

function film(fps: number, pictures: number, speed = (): number => 1): Filmed {
  const frames = new FilmFrames(fps);
  const shown: number[] = [];
  const dts: number[] = [];
  let steps = 0;
  const stop = startLoop(
    {
      simulate: () => {
        steps += 1;
      },
      render: (alpha, dt) => {
        shown.push(steps + alpha);
        dts.push(dt);
      },
      timeScale: speed,
    },
    { frameSource: frames },
  );
  for (let i = 0; i < pictures; i += 1) expect(frames.next()).toBe(i);
  stop();
  return { shown, dts, steps };
}

describe('the pictures of a film', () => {
  for (const fps of [120, 60, 30, 25, 24, 144])
    it(`ARE EACH AT THEIR OWN PLACE, at ${fps} a second of a game that steps 60 times`, () => {
      const { shown, dts } = film(fps, fps * 4);
      shown.forEach((at, i) => expect(at).toBeCloseTo((i * 60) / fps, 6));
      /* The first is where the game begins, and after it a picture's time has passed before each, for what only moves on screen. */
      expect(dts[0]).toBe(0);
      for (const dt of dts.slice(1)) expect(dt).toBeCloseTo(1 / fps, 9);
    });

  it('at 120 a second are every other one half way between two steps', () => {
    expect(film(120, 6).shown.map((at) => Number(at.toFixed(6)))).toEqual([0, 0.5, 1, 1.5, 2, 2.5]);
  });

  it('go on as slowly as the game does', () => {
    const { shown } = film(120, 240, () => 0.25);
    shown.forEach((at, i) => expect(at).toBeCloseTo(i / 8, 6));
  });

  it('are refused where nobody draws them, before a loop is started and after it is stopped', () => {
    const frames = new FilmFrames(30);
    expect(() => frames.next()).toThrow(/startLoop/);
    const stop = startLoop({ simulate: () => {}, render: () => {} }, { frameSource: frames });
    frames.next();
    stop();
    expect(() => frames.next()).toThrow(/startLoop/);
    expect(() => new FilmFrames(0)).toThrow(RangeError);
  });
});
