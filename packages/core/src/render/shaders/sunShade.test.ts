import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import * as caustics from './caustics.ts';
import * as particle from './particle.ts';
import * as scatter from './scatter.ts';
import * as water from './water.ts';
import * as waterWet from './waterWet.ts';

/**
 * Light that goes through walls is found by looking at a tunnel, and nobody looks at every pass in one. So it is asked
 * of the source: whoever takes the sun asks what stands before it.
 */

/** The passes that take the sun and stand under nothing, each with why. */
const UNDER_OPEN_SKY: Readonly<Record<string, string>> = {
  'clouds.ts': 'clouds are above whatever casts, and shade themselves by their own march',
  'sky.ts': 'the sun itself is drawn here, and depth decides who is before it',
};

/** What reading the sun looks like in a shader, and what asking for its shadow does. */
const TAKES_THE_SUN = /uniform vec3 (uDirectionalColor|uSunColor)\b/;
const ASKS_FOR_ITS_SHADOW = /SUN_SHADE_GLSL|WATER_LAMPS_GLSL|uSunShadows/;

describe('THE SUN DOES NOT GO THROUGH WALLS, WHATEVER TAKES IT', () => {
  const here = new URL('./', import.meta.url);
  const sources = readdirSync(here)
    .filter((name) => name.endsWith('.ts') && !name.endsWith('.test.ts'))
    .map((name) => ({ name, text: readFileSync(new URL(name, here), 'utf8') }));
  const lit = sources.filter(({ text }) => TAKES_THE_SUN.test(text));

  it('finds the passes that take the sun at all', () => {
    expect(lit.map(({ name }) => name)).toEqual(
      expect.arrayContaining(['water.ts', 'waterWet.ts', 'scatter.ts', 'particle.ts']),
    );
  });

  it('every one of them asks for its shadow, or says why it need not', () => {
    const silent = lit
      .filter(({ name, text }) => !ASKS_FOR_ITS_SHADOW.test(text) && !(name in UNDER_OPEN_SKY))
      .map(({ name }) => name);
    expect(silent).toEqual([]);
  });

  it('and uses the answer where the sun is added', () => {
    /* A lookup that is included and never called is the same light through the same wall. */
    const called = (source: string): number => source.split(/\bsunShade\(/).length - 1;
    expect(called(water.WATER_FRAG)).toBeGreaterThan(1);
    expect(called(waterWet.WATER_WET_FRAG)).toBeGreaterThan(1);
    expect(called(scatter.SCATTER_VERT)).toBeGreaterThan(1);
    expect(called(particle.PARTICLE_VERT)).toBeGreaterThan(1);
    expect(called(caustics.CAUSTICS_FRAG)).toBeGreaterThan(1);
  });
});
