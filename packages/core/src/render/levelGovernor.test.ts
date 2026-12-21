import { describe, expect, it } from 'vitest';
import { LevelGovernor } from './levelGovernor.ts';

/** A governor over four levels from the top, recording where it was moved. */
function governed(start = 3): { governor: LevelGovernor; moves: number[] } {
  const moves: number[] = [];
  const governor = new LevelGovernor({ levels: 4, start, apply: (level) => moves.push(level) });
  return { governor, moves };
}

/** A window of frames at `frameMs`, a GPU sample every eighth at `gpuMs`, or none. */
function run(governor: LevelGovernor, frames: number, frameMs: number, gpuMs: number | null): void {
  for (let i = 0; i < frames; i++) governor.observe(frameMs / 1000, i % 8 === 0 ? gpuMs : null);
}

describe('LevelGovernor', () => {
  it('DROPS A LEVEL WHEN FRAMES RUN LONG FOR TWO WINDOWS, and not for one', () => {
    const { governor, moves } = governed();
    run(governor, 60, 30, 25);
    expect(moves, 'one long window is a model arriving, not a machine').toEqual([]);
    run(governor, 60, 30, 25);
    expect(moves).toEqual([2]);
    expect(governor.level).toBe(2);
  });

  it('DROPS A LEVEL FOR FRAMES THAT FLIP BETWEEN FAST AND SLOW, which never makes two bad windows in a row', () => {
    /* A phone's GPU stepping its clocks down and up again: sixty a second for a window, then eighteen, then sixty. */
    const { governor, moves } = governed();
    run(governor, 60, 16.7, null);
    run(governor, 60, 55, null);
    run(governor, 60, 16.7, null);
    expect(moves, 'one slow window among fast ones is still a hitch').toEqual([]);
    run(governor, 60, 55, null);
    expect(moves).toEqual([2]);
  });

  it('KEEPS ITS LEVEL THROUGH A HITCH NOW AND THEN, a slow window with two fast ones between', () => {
    const { governor, moves } = governed();
    for (let i = 0; i < 3; i++) {
      run(governor, 60, 55, null);
      run(governor, 60, 16.7, null);
      run(governor, 60, 16.7, null);
    }
    expect(moves).toEqual([]);
  });

  it('CLIMBS ONLY WHEN THE GPU SAYS THERE IS ROOM, since frames held to the display show none', () => {
    const { governor, moves } = governed(1);
    /* Every frame at the display's interval and no GPU reading: nothing says whether there is room. */
    run(governor, 600, 16.7, null);
    expect(moves).toEqual([]);
    /* The same frames, the GPU busy for a third of each. */
    run(governor, 600, 16.7, 6);
    expect(moves[0]).toBe(2);
  });

  it('NEVER CLIMBS BACK TO A LEVEL THIS MACHINE COULD NOT HOLD', () => {
    const { governor, moves } = governed();
    run(governor, 120, 30, 25);
    expect(moves).toEqual([2]);
    run(governor, 1200, 16.7, 4);
    expect(governor.level, 'room on the GPU, and still not back to the level it fell from').toBe(2);
    expect(moves).toEqual([2]);
  });

  it('HEARS NOTHING FROM A FRAME THE PLAYER COULD NOT SEE', () => {
    const { governor, moves } = governed();
    for (let i = 0; i < 600; i++) governor.observe(0.5, 20, true);
    expect(moves).toEqual([]);
  });
});
