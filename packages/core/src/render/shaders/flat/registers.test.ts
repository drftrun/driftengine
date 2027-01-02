import { expect, it } from 'vitest';

import type { ModelKey } from '../../surfaceCode.ts';
import { hasRoomForFours, isLong } from './registers.ts';
import { leanDraw, PART, type FrameLamps, type LitSwitch, type SurfacePart } from './switches.ts';

/*
 * Each is a program that Mesa's own compiler made for an Iris Xe (RPL-U), and how many registers it kept in memory:
 * `scripts/intel-registers.ts` makes them. One that keeps some and is not waited for is a scatter of bright pixels over whatever is
 * drawn next, and nothing was waited for in 4.30.2 where skin and hair stand under a lamp that casts, or glass under none.
 */
const COMPILED: readonly [LitSwitch[], ModelKey | null, SurfacePart[], FrameLamps, number][] = [
  [[], null, [], 'all', 0],
  [[], null, ['SURFACE_CUTS'], 'all', 0],
  [[], null, ['SURFACE_DETAIL'], 'all', 0],
  [['MOVING_SUN'], null, [], 'all', 0],
  [['MOVING_SUN'], null, ['SURFACE_DETAIL'], 'all', 0],
  [[], 'eye', [], 'all', 1],
  [[], 'lightmap', [], 'all', 2],
  [['WEATHER'], null, [], 'none', 0],
  [[], null, ['SURFACE_OVERLAY'], 'none', 0],
  [[], 'skin', [], 'bare', 0],
  [[], 'hair', [], 'none', 0],
  [[], null, ['SURFACE_GLASS'], 'all', 34],
  [[], null, ['SURFACE_GLASS'], 'bare', 17],
  [[], null, ['SURFACE_GLASS'], 'none', 20],
  [[], null, ['SURFACE_RELIEF'], 'none', 64],
  [['WEATHER'], null, [], 'all', 6],
  [['BASE_DECALS'], null, [], 'all', 3],
  [['LIGHT_FIXTURES'], null, [], 'all', 15],
  [['GLASS_SHADOWS'], null, [], 'all', 19],
  [['CLUSTERED_LIGHTS'], null, [], 'bare', 14],
  [[], 'skin', [], 'all', 21],
  [[], 'hair', [], 'all', 21],
  [[], 'finish', [], 'none', 5],
  [['MOVING_SUN', 'WEATHER'], 'skin', [], 'none', 5],
  [['MOVING_SUN', 'WEATHER'], null, ['LAYERED'], 'all', 8],
  [['MOVING_SUN', 'WEATHER'], null, ['WORLD_UVS'], 'all', 9],
];

it('A PROGRAM THAT KEEPS REGISTERS IN MEMORY ON AN INTEL CARD IS WAITED FOR, and one that does not is not', () => {
  for (const [scene, model, parts, lamps, kept] of COMPILED) {
    const lean = leanDraw(
      parts.reduce((bits, part) => bits | PART[part], 0),
      lamps,
    );
    /* A scene has on whatever any surface in it asked for; this one's program is cut without what it has not. */
    const has = (name: LitSwitch): boolean => scene.includes(name) || name === 'IRIDESCENT_OVERLAY';
    const name = [...scene, model ?? 'standard', ...parts, lamps].join(' ');
    expect(isLong(lean, model, has), `${name}: ${kept}`).toBe(kept > 0);
  }
});

it('and the whole one always is, and one shaded by what a game wrote itself, which nobody here has seen', () => {
  expect(isLong(null, null, () => false)).toBe(true);
  expect(isLong(leanDraw(0, 'none'), 'custom:theirs', () => false)).toBe(true);
});

/* What each of these kept with the shadow of the sun read four texels at a time, and that of what moves one at a time. Every one of them keeps none with both read so. */
const IN_FOURS: readonly [LitSwitch[], ModelKey | null, SurfacePart[], FrameLamps, number][] = [
  [[], null, [], 'none', 0],
  [[], null, [], 'bare', 0],
  [[], 'eye', [], 'bare', 0],
  [['BASE_DECALS'], null, [], 'none', 0],
  [['MOVING_SUN'], null, [], 'none', 0],
  [['MOVING_SUN'], null, [], 'bare', 0],
  [[], null, ['WORLD_UVS'], 'none', 1],
  [[], null, ['SURFACE_EFFECTS'], 'none', 4],
  [[], null, ['LAYERED'], 'none', 2],
  [[], null, ['SURFACE_OVERLAY'], 'none', 18],
  [['WEATHER'], null, [], 'none', 10],
  [[], 'skin', [], 'none', 2],
  [[], 'hair', [], 'none', 9],
];

it('THE SUN IS READ FOUR TEXELS AT A TIME THERE WHERE THAT KEEPS NOTHING IN MEMORY, and one at a time where it would', () => {
  for (const [scene, model, parts, lamps, kept] of IN_FOURS) {
    const lean = leanDraw(
      parts.reduce((bits, part) => bits | PART[part], 0),
      lamps,
    );
    const name = [...scene, model ?? 'standard', ...parts, lamps].join(' ');
    expect(
      hasRoomForFours(lean, model, (each) => scene.includes(each)),
      `${name}: ${kept}`,
    ).toBe(kept === 0);
  }
  expect(hasRoomForFours(null, null, () => false)).toBe(false);
});
