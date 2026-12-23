import { describe, expect, it } from 'vitest';

import { HairCards } from './cards.ts';
import { hanging } from './fixture.ts';
import { outOf } from './locks.ts';
import type { HairLocks } from './locks.ts';
import { HairMotion } from './motion.ts';

/** A corner a centimetre before the lock at its middle and at its tip, and one that is of nothing. */
function card(): { positions: Float32Array; normals: Float32Array } {
  return {
    positions: new Float32Array([0, -0.15, 0.01, 0, -0.3, 0.01, 0.2, 0.2, 0.2]),
    normals: new Float32Array([0, 0, 1, 0, 0, 1, 0, 0, 1]),
  };
}
/** A lock laid out level, straight ahead and away from the head, in place of hanging. */
function level(motion: HairMotion, locks: HairLocks): void {
  for (let s = 0; s < 7; s += 1) motion.line.set([0, 0, s * 0.05], s * 3);
  outOf(locks, motion.line, motion.out);
}

describe('cards that swing', () => {
  it('GO AND TURN WITH THE LOCK THEY ARE ON, their lighting as well, and what is not hair stays', () => {
    const locks = hanging(1);
    const mesh = card();
    const cards = new HairCards(locks, mesh);
    expect([...cards.tied]).toEqual([3, 6, -1]);
    const motion = new HairMotion(locks);
    level(motion, locks);
    motion.hasMoved = true;
    expect(cards.move(motion, mesh)).toBe(true);
    /* From hanging to pointing ahead is a quarter about the x: what was before the lock is above it now. */
    const round = (from: Float32Array): number[] =>
      [...from].map((v) => Math.round(v * 1e5) / 1e5 + 0);
    expect(round(mesh.positions)).toEqual([0, 0.01, 0.15, 0, 0.01, 0.3, 0.2, 0.2, 0.2]);
    expect(round(mesh.normals).slice(0, 6)).toEqual([0, 1, 0, 0, 1, 0]);
    /* Along the lock, and each with the sign it had. */
  });

  it('are as they were modelled where the hair is, however often they are moved', () => {
    const locks = hanging(1);
    const mesh = card();
    const cards = new HairCards(locks, mesh);
    const motion = new HairMotion(locks);
    for (let i = 0; i < 5; i += 1) {
      level(motion, locks);
      motion.hasMoved = true;
      cards.move(motion, mesh);
      motion.line.set(locks.line);
      motion.out.set(locks.out);
      cards.move(motion, mesh);
    }
    mesh.positions.forEach((v, i) => expect(v).toBeCloseTo(card().positions[i] as number, 6));
    motion.hasMoved = false;
    expect(cards.move(motion, mesh)).toBe(false);
  });
});
