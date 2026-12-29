import { expect, it } from 'vitest';

import { LEAN_SWITCHES_GLSL } from './lean.ts';
import { modelsGlsl } from './models.ts';
import { SURFACE_PARTS } from './switches.ts';

/*
 * A lean program is cut without these whatever shades the surface, which holds for as long as no shading model reads one: a
 * model that did would be drawn by the whole program for its first half second and differently ever after.
 */
it('NO SHADING MODEL READS WHAT A LEAN PROGRAM IS CUT WITHOUT', () => {
  const models = modelsGlsl(true);
  expect(models).toContain('MODEL_SKIN');
  expect(SURFACE_PARTS.filter((name) => new RegExp(`\\b${name}\\b`).test(models))).toEqual([]);
  /* Nor the uniforms the first three stand in front of, by which a model could read one all the same. */
  const extras = [
    'uClipPlane',
    'uWriteMode',
    'uCutout',
    'uSeeThrough',
    'uGlassTint',
    'uRelief',
    'uTextureRelief',
  ];
  expect(extras.filter((name) => new RegExp(`\\b${name}\\b`).test(models))).toEqual([]);
  expect(LEAN_SWITCHES_GLSL).toContain('const bool SURFACE_EXTRAS = true;');
});
