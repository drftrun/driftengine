/** The ring's own movements: each is there for the move that names it, lands when that can hit, and is one a body can do. */
import { describe, expect, it } from 'vitest';
import { JOINTS, MOVE, filled, noTurns, turnsAt, validate } from '@driftengine/game';
import type { AnimationData } from '@driftengine/game';
import { findingsOf } from '../../animating/animator.ts';
import type { Lands } from '../../animating/animator.ts';
import { dusk } from '../dusk.ts';
import { MOVEMENTS } from './poses.ts';

const project = dusk();

describe('the movements of Dusk Ring', () => {
  it('EVERY MOVE OF BOTH SETS HAS ITS OWN, as long as the move and landing on the frame it can hit', () => {
    for (const [set, { moves }] of Object.entries(project.moves))
      for (const [id, one] of Object.entries(moves)) {
        const row = filled(MOVE, one.data);
        const motion = project.animations[String(row['motion'])];
        expect(motion, `${set}/${id}`).toBeDefined();
        const [startup, active, recovery] = ['startup', 'active', 'recovery'].map((key) =>
          Number(row[key]),
        ) as [number, number, number];
        expect((motion?.lands ?? 0) * 60, `${set}/${id} lands`).toBeCloseTo(startup, 0);
        expect(
          Math.abs((motion?.length ?? 0) * 60 - startup - active - recovery),
          `${set}/${id} lasts`,
        ).toBeLessThan(3);
      }
  });

  it('is made from the poses beside it, and none is left over', () => {
    expect(Object.keys(project.animations).sort()).toEqual(Object.keys(MOVEMENTS).sort());
  });

  it('A BODY CAN DO ALL OF THEM, read back as the game plays them', () => {
    const wrong = Object.entries(project.animations).flatMap(([id, one]) => {
      const told = MOVEMENTS[id];
      /* What the fight carries somebody by is taken off what is kept, so there a standing foot goes back under them. */
      const slides = told?.carried === undefined ? [] : ['slides'];
      return findingsOf(one, told?.lands as Lands)
        .filter((found) => !slides.includes(found.wrong))
        .map((found) => `${id}: ${found.says}`);
    });
    expect(wrong).toEqual([]);
  }, 30_000);

  it('WHOEVER HAS WON STANDS THERE AS LONG AS THEY LIKE, and does not start out of it as it ends', () => {
    /* How far a joint goes in a frame, in degrees, by what it is turned from one to the next. */
    const goes = (one: AnimationData, from: number, to: number): number => {
      const [was, now] = [noTurns(JOINTS.length), noTurns(JOINTS.length)];
      let most = 0;
      for (let f = from; f < to; f += 1) {
        turnsAt(one, f / 60, JOINTS, was, [0, 0, 0]);
        turnsAt(one, (f + 1) / 60, JOINTS, now, [0, 0, 0]);
        now.forEach((q, j) => {
          const dot = Math.abs(q.reduce((sum, x, c) => sum + x * (was[j]?.[c] ?? 0), 0));
          most = Math.max(most, (Math.acos(Math.min(1, dot)) * 360) / Math.PI);
        });
      }
      return most;
    };
    for (const [id, one] of Object.entries(project.animations)) {
      if (!id.startsWith('wins-')) continue;
      const frames = Math.round(one.length * 60);
      /* Breathing, a joint goes a third of a degree a frame. */
      expect(goes(one, frames - 12, frames), id).toBeLessThan(0.7);
    }
  });

  it('and nothing about the game is wrong', () => {
    expect(validate(project).filter((one) => one.severity === 'error')).toEqual([]);
  });
});
