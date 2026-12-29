import { describe, expect, it } from 'vitest';

import { drawsFor, firstOfEach, LandedLeans } from './standIns.ts';
import { leanDraw, OFFSET_MAPS, PART, type FrameLamps } from './switches.ts';

const { SURFACE_CUTS: CUTS, LAYERED, SURFACE_GLASS: GLASS } = PART;

describe('a lean program in place of another', () => {
  it('DRAWS WHAT IT WAS NOT MADE FOR WHERE IT HAS ALL OF THAT AND MORE, and never where it lacks a thing', () => {
    const plain = leanDraw(0, 'none');
    expect(drawsFor(leanDraw(CUTS, 'all'), plain)).toBe(true);
    expect(drawsFor(leanDraw(CUTS | LAYERED, 'bare'), leanDraw(LAYERED, 'bare'))).toBe(true);
    expect(drawsFor(plain, leanDraw(CUTS, 'none')), 'no holes').toBe(false);
    expect(drawsFor(leanDraw(0, 'bare'), leanDraw(0, 'all')), 'no shadows of lamps').toBe(false);
    expect(drawsFor(leanDraw(0, 'all', true), leanDraw(0, 'all')), 'no colour').toBe(false);
    expect(drawsFor(leanDraw(0, 'all'), leanDraw(0, 'all', true))).toBe(true);
    expect(drawsFor(leanDraw(OFFSET_MAPS, 'all'), plain), 'handed other things').toBe(false);
  });

  it('IS ONE A SURFACE AT THE START, with every part that surface was drawn with, but glass, which is long', () => {
    const met = [
      { of: 'wall', lean: leanDraw(0, 'none') },
      { of: 'wall', lean: leanDraw(CUTS, 'none') },
      { of: 'wall', lean: leanDraw(LAYERED, 'bare') },
      { of: 'wall', lean: leanDraw(GLASS, 'none') },
      { of: 'crowd', lean: leanDraw(0, 'none', true) },
    ];
    const firsts = (shown: readonly FrameLamps[]) =>
      firstOfEach(met, ({ of }) => of, new Set(shown)).map(({ one, lean }) => one.of + lean.key);
    expect(firsts(['none', 'all'])).toEqual(['wall|cuts+layered', 'wall|glass', 'crowd|plain']);
    /* The most any was drawn under, where nobody said. */
    expect(firsts([])).toEqual(['wall|cuts+layered|bare', 'wall|glass|bare', 'crowd|plain|bare']);
  });

  it('IS THE LEAST THAT WILL DO, and is gone when it is forgotten', () => {
    const landed = new LandedLeans<string>();
    landed.set('a', 'wall', leanDraw(CUTS | LAYERED, 'all'), 'both, all lamps');
    landed.set('b', 'wall', leanDraw(CUTS, 'all'), 'holes, all lamps');
    landed.set('c', 'wall', leanDraw(CUTS | LAYERED, 'none'), 'both, no lamp');
    expect(landed.standIn('wall', leanDraw(0, 'none'))).toBe('both, no lamp');
    expect(landed.standIn('wall', leanDraw(0, 'bare'))).toBe('holes, all lamps');
    expect(landed.standIn('floor', leanDraw(0, 'none'))).toBeUndefined();
    landed.delete('b');
    expect(landed.standIn('wall', leanDraw(0, 'bare'))).toBe('both, all lamps');
    landed.clear();
    expect(landed.standIn('wall', leanDraw(0, 'none'))).toBeUndefined();
    expect(landed.has('a')).toBe(false);
  });
});
