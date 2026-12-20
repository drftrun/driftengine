import { describe, expect, it } from 'vitest';
import { startLoop } from './loop.ts';
import type { FrameSource } from './loop.ts';

/**
 * Time that goes slower than the clock, stops, and comes back.
 *
 * What is measured is the time the picture shows: the steps before the last one, plus `alpha` of the last. The simulation
 * still takes whole steps, so that one number holds the whole contract: at any refresh rate it goes on as fast as was asked,
 * never back, and never by more than a frame's share.
 */

/** The displays there are. */
const RATES = [60, 120, 144] as const;
const STEP = 1 / 60;

/** Frames that come when the test says so, at the time it says. */
function manual(): FrameSource & { fire(timeMs: number): void } {
  let next: (timeMs: number) => void = () => {};
  return {
    requestAnimationFrame: (callback) => {
      next = callback;
      return 1;
    },
    cancelAnimationFrame: () => {},
    fire: (timeMs) => next(timeMs),
  };
}

interface Drawn {
  /** The time on screen, in steps. */
  readonly shown: number;
  /** What was asked for as the frame was drawn. */
  readonly scale: number;
}

/** A loop on a display of its own, whose `scale` is turned as the test says. */
function display(hz: number): {
  scale: number;
  readonly drawn: Drawn[];
  readonly steps: { dt: number; tick: number }[];
  onStep: (tick: number) => void;
  run(seconds: number): void;
} {
  const source = manual();
  let frames = 0;
  const it = {
    scale: 1,
    drawn: [] as Drawn[],
    steps: [] as { dt: number; tick: number }[],
    onStep: (_tick: number): void => {},
    run(seconds: number): void {
      for (let i = 0; i < Math.round(seconds * hz); i += 1) {
        frames += 1;
        source.fire((frames * 1000) / hz);
      }
    },
  };
  startLoop(
    {
      simulate: (dt, tick) => {
        it.steps.push({ dt, tick });
        it.onStep(tick);
      },
      render: (alpha) => it.drawn.push({ shown: it.steps.length - 1 + alpha, scale: it.scale }),
      timeScale: () => it.scale,
    },
    { frameSource: source },
  );
  return it;
}

const moves = (drawn: readonly Drawn[]): number[] =>
  drawn.slice(1).map((one, i) => one.shown - (drawn[i] as Drawn).shown);

describe('a loop whose time goes slower than the clock', () => {
  for (const hz of RATES)
    it(`DRAWS EVERY FRAME OF ${hz} HZ A LITTLE FURTHER ON, at half speed and at full`, () => {
      const loop = display(hz);
      loop.run(1);
      const whole = loop.drawn.length;
      loop.scale = 0.5;
      loop.run(2);
      const share = 60 / hz;
      for (const by of moves(loop.drawn.slice(0, whole))) expect(by).toBeCloseTo(share, 6);
      /* Half a frame's share each, between the steps as well as on them: a sixtieth drawn twice is what this is against. */
      for (const by of moves(loop.drawn.slice(whole))) expect(by).toBeCloseTo(share / 2, 6);
      expect(loop.steps.length).toBeGreaterThanOrEqual(118);
      expect(loop.steps.length).toBeLessThanOrEqual(120);
    });

  for (const hz of RATES)
    it(`NEVER GOES BACK OR LEAPS ON ${hz} HZ, into a stop, out of it, and up to full speed again`, () => {
      const loop = display(hz);
      for (const [scale, seconds] of [
        [1, 0.31],
        [0.3, 0.47],
        [0, 0.2],
        [0.05, 0.4],
        [0.71, 0.13],
        [1, 0.5],
      ] as const) {
        loop.scale = scale;
        loop.run(seconds);
      }
      const share = 60 / hz;
      for (const by of moves(loop.drawn)) {
        expect(by).toBeGreaterThanOrEqual(-1e-9);
        expect(by).toBeLessThanOrEqual(share + 1e-9);
      }
      const stopped = loop.drawn.filter((one) => one.scale === 0).map((one) => one.shown);
      expect(Math.max(...stopped) - Math.min(...stopped)).toBe(0);
    });

  it('TAKES THE SAME STEPS, whatever it was asked: only when they are taken is different', () => {
    const [slowed, plain] = [display(144), display(144)];
    for (const scale of [0.2, 0.9, 0, 0.37, 1]) {
      slowed.scale = scale;
      slowed.run(1);
    }
    plain.run(5);
    expect(slowed.steps.length).toBeGreaterThan(100);
    expect(slowed.steps).toEqual(plain.steps.slice(0, slowed.steps.length));
    expect(slowed.steps.every((one, i) => one.tick === i && one.dt === STEP)).toBe(true);
  });

  it('HEARS OF IT AT THE STEP THAT SAYS SO, so a stop is one step long on a slow display too', () => {
    for (const hz of [15, 30, 60, 144]) {
      const loop = display(hz);
      loop.onStep = (tick) => {
        if (tick === 9) loop.scale = 0;
      };
      loop.run(1);
      expect(loop.steps.length, `${hz} Hz`).toBe(10);
      /* And what was left of that frame's time goes by at the new speed, so the picture stops at the same place everywhere. */
      expect(loop.drawn.at(-1)?.shown, `${hz} Hz`).toBe(9);
    }
  });

  it('is a loop at full speed where nothing is asked, and where 1 is, to the last bit', () => {
    const shown = (timeScale?: () => number): number[] => {
      const alphas: number[] = [];
      const source = manual();
      startLoop(
        { simulate: () => {}, render: (alpha) => alphas.push(alpha), timeScale },
        { frameSource: source },
      );
      for (let i = 0; i < 400; i += 1) source.fire(i * 7.3 + (i % 5) * 1.9);
      return alphas;
    };
    expect(shown(() => 1)).toEqual(shown());
  });

  it('takes anything that is not a speed for a stop, and goes on afterwards', () => {
    for (const nonsense of [Number.NaN, -2, Infinity]) {
      const loop = display(60);
      loop.scale = nonsense;
      loop.run(0.5);
      expect(loop.steps.length).toBe(0);
      loop.scale = 1;
      loop.run(0.5);
      expect(loop.steps.length).toBeGreaterThan(25);
    }
  });
});
