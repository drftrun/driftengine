import { expect, it } from 'vitest';

import { leanGlsl } from './lean.ts';
import { modelsGlsl } from './models.ts';
import { MATERIAL_SWITCHES, SURFACE_EXTRAS } from './switches.ts';

/*
 * A lean program is cut without these whatever shades the surface, which holds for as long as no shading model reads one: a
 * model that did would be drawn by the whole program for its first half second and differently ever after.
 */
it('NO SHADING MODEL READS WHAT A LEAN PROGRAM IS CUT WITHOUT', () => {
  const models = modelsGlsl(true);
  expect(models).toContain('MODEL_SKIN');
  const cut = [SURFACE_EXTRAS, ...MATERIAL_SWITCHES];
  expect(cut.filter((name) => new RegExp(`\\b${name}\\b`).test(models))).toEqual([]);
  /* Nor the uniforms the first of them stands in front of, by which a model could read one all the same. */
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
  expect(leanGlsl(true, true, true)).toContain(`const bool ${SURFACE_EXTRAS} = true;`);
});
