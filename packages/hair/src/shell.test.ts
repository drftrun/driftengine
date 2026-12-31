import { describe, expect, it } from 'vitest';

import { boundsOfPositions, createBounds } from '@driftengine/core';
import { hanging } from './fixture.ts';
import { hairShell, moveShell } from './shell.ts';

describe('what stands in for hair in a shadow map', () => {
  it('IS A RIBBON A LOCK, as wide as the lock and lying against the head', () => {
    const locks = hanging(2, 0.3, 4);
    const mesh = hairShell(locks);
    /* Two locks of three pieces, two triangles each. */
    expect(mesh.indices.length / 3).toBe(12);
    const x = (i: number): number => mesh.positions[i * 3] as number;
    /* A centimetre at the root and four millimetres at the tip, about each lock's own line. */
    expect(Math.abs(x(1) - x(0))).toBeCloseTo(0.01, 6);
    expect(Math.abs(x(7) - x(6))).toBeCloseTo(0.004, 6);
    expect((x(8) + x(9)) / 2).toBeCloseTo(0.01, 6);
    for (let i = 0; i < 16; i += 1) expect(mesh.positions[i * 3 + 2]).toBeCloseTo(0, 6);
    expect(Math.max(...mesh.indices)).toBe(15);
  });

  it('goes where its hair has gone, in the same arrays', () => {
    const locks = hanging(1, 0.3, 4);
    const mesh = hairShell(locks);
    const kept = mesh.positions;
    const line = locks.line.slice();
    for (let s = 0; s < 4; s += 1) line[s * 3 + 2] = s * 0.05;
    moveShell(mesh, locks, { line, out: locks.out });
    expect(mesh.positions).toBe(kept);
    expect(mesh.positions[7 * 3 + 2]).toBeCloseTo(0.15, 6);
  });

  it('SAYS THE BOX IT IS IN AS IT GOES, with all of it in there and little beside it', () => {
    const locks = hanging(16, 0.3, 4);
    const mesh = hairShell(locks);
    const line = locks.line.map((x, i) => x + Math.sin(i * 1.7) * 0.05);
    const [said, is] = [createBounds(), createBounds()];
    moveShell(mesh, locks, { line, out: locks.out }, undefined, said);
    boundsOfPositions(mesh.positions, is);
    for (let c = 0; c < 3; c += 1) {
      expect(said.min[c]).toBeLessThanOrEqual((is.min[c] as number) + 1e-7);
      expect(said.max[c]).toBeGreaterThanOrEqual((is.max[c] as number) - 1e-7);
      /* By no more than half of the widest lock. */
      expect((is.min[c] as number) - (said.min[c] as number)).toBeLessThan(0.0051);
      expect((said.max[c] as number) - (is.max[c] as number)).toBeLessThan(0.0051);
    }
    expect(said.radius).toBeGreaterThanOrEqual(is.radius);
  });

  it('IS OF A FEW OF THEM WHERE THERE ARE THOUSANDS, each wider for those it stands for', () => {
    const locks = hanging(16, 0.3, 4);
    const [all, few] = [hairShell(locks), hairShell(locks, [0, 0, 0], [2, 9, 10, 15])];
    expect(few.indices.length).toBe(all.indices.length / 4);
    const corner = (mesh: typeof all, i: number): number[] => [
      ...mesh.positions.subarray(i * 3, i * 3 + 3),
    ];
    /* The second of them is the tenth of the locks: round the same line, and as wide as two, for the four it stands for lie over one another. */
    const [a, b] = [corner(few, 8), corner(few, 9)] as [number[], number[]];
    const [c, d] = [corner(all, 9 * 8), corner(all, 9 * 8 + 1)] as [number[], number[]];
    expect(((a[0] as number) + (b[0] as number)) / 2).toBeCloseTo(0.09, 6);
    expect((b[0] as number) - (a[0] as number)).toBeCloseTo(
      2 * ((d[0] as number) - (c[0] as number)),
      6,
    );
    const line = locks.line.slice();
    for (let s = 0; s < 4; s += 1) line[(9 * 4 + s) * 3 + 2] = 0.2;
    moveShell(few, locks, { line, out: locks.out }, [2, 9, 10, 15]);
    expect(corner(few, 8)[2]).toBeCloseTo(0.2, 6);
    expect(corner(few, 0)[2]).toBeCloseTo(0, 6);
  });
});
