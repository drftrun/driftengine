import { describe, expect, it } from 'vitest';
import { startLoop } from './loop.ts';
import type { FrameSource } from './loop.ts';

/**
 * A picture drawn no more often than a game asks, on any display: a steady thirty rather than sixty that a phone's GPU
 * cannot hold and drops to twenty a second or two later, its clocks stepping down and up again.
 */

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

/** One second of a display at `hz`, with the cap the game asks for: how many pictures, their time, and the steps taken. */
function second(hz: number, cap: number): { drawn: number; frameTime: number; steps: number } {
  const source = manual();
  let drawn = 0;
  let frameTime = 0;
  let steps = 0;
  const stop = startLoop(
    {
      simulate: () => {
        steps += 1;
      },
      render: (_alpha, frameDt) => {
        drawn += 1;
        frameTime += frameDt;
      },
      maxFrameRate: () => cap,
    },
    { frameSource: source },
  );
  for (let i = 0; i <= hz; i++) source.fire((i * 1000) / hz);
  stop();
  return { drawn, frameTime, steps };
}

describe('a frame-rate cap', () => {
  it('DRAWS THIRTY A SECOND AT A CAP OF THIRTY ON ANY DISPLAY, and loses no time or step for what it did not draw', () => {
    for (const hz of [60, 120, 144]) {
      const { drawn, frameTime, steps } = second(hz, 30);
      /* The first frame starts the clock and is drawn; thirty more follow it in the second, whatever the display's rate. */
      expect([hz, drawn]).toEqual([hz, 31]);
      /* What was not drawn is handed to the next picture drawn, so the pictures still add up to the second. */
      expect(frameTime).toBeCloseTo(1, 1);
      /* Every step the same display takes uncapped, since the simulation does not wait for a picture. */
      expect([hz, steps]).toEqual([hz, second(hz, 0).steps]);
    }
  });

  it('DRAWS EVERY FRAME WITH NO CAP, or one of 0', () => {
    expect(second(60, 0).drawn).toBe(61);
    expect(second(144, 0).drawn).toBe(145);
  });
});
