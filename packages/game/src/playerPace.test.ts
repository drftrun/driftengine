import { expect, it } from 'vitest';
import { GamePlayer } from './player.ts';

/*
 * What a frame is given of the time that went by. A player needs a page to be made, so this is its frame alone, over as much
 * of one as a frame touches.
 */

interface Given {
  drawn: number;
  written: number;
  judged: number;
}

function frame(
  now: {
    pace?: number;
    over?: 'won' | null;
    paused?: boolean;
    started?: boolean;
    room?: boolean;
    again?: boolean;
  },
  dt = 0.02,
): Given {
  const given: Given = { drawn: Number.NaN, written: Number.NaN, judged: Number.NaN };
  const player = Object.assign(Object.create(GamePlayer.prototype) as object, {
    play: { pace: now.pace ?? 1, over: now.over ?? null, screens: { held: null } },
    view: {
      draw: (_play: unknown, _alpha: number, by: number) => (given.drawn = by),
      project: () => null,
      replay: {
        showing: now.again === true,
        during: (_play: unknown, draw: () => void) => draw(),
        pass: () => {},
      },
    },
    overlay: { update: (_play: unknown, _place: unknown, by: number) => (given.written = by) },
    density: { observe: (by: number) => (given.judged = by) },
    levels: null,
    measuring: null,
    controls: { poll: () => {}, take: () => ({ pressed: new Set() }) },
    waiting: [],
    sinceReplay: 0,
    sound: { update: () => {} },
    looks: () => false,
    menu: false,
    started: now.started ?? true,
    paused: now.paused ?? false,
    table: now.room === true ? {} : null,
    online: now.room === true ? { way: 'host' } : null,
  });
  (player as unknown as { render(alpha: number, dt: number): void }).render(0.5, dt);
  return given;
}

it('WHAT IS DRAWN GOES AS FAST AS THE GAME DOES, and what is written over it and judged by the clock', () => {
  expect(frame({})).toEqual({ drawn: 0.02, written: 0.02, judged: 0.02 });
  expect(frame({ pace: 0.25 })).toEqual({ drawn: 0.005, written: 0.02, judged: 0.02 });
  /* A menu stops both, as it did. */
  expect(frame({ pace: 0.25, paused: true })).toEqual({ drawn: 0, written: 0, judged: 0.02 });
});

it('is not left slow by a game that ended in a slow moment, since nothing counts that down any more', () => {
  expect(frame({ pace: 0.25, over: 'won' }).drawn).toBe(0.02);
});

it('keeps the clock where another computer runs the game, whose steps do', () => {
  expect(frame({ pace: 0.25, room: true }).drawn).toBe(0.02);
});

it('shows the last seconds again by the clock, though they were asked for in a slow moment', () => {
  expect(frame({ pace: 0.25, again: true }).drawn).toBe(0.02);
});
