/**
 * What a plain surface under no lamp leaves out of the lit stage: two switches a program is compiled
 * with, chosen by the draw rather than by the scene.
 *
 * **A phone pays for what a surface might have done.** A shader that can throw a pixel away cannot let
 * the GPU reject hidden pixels early, whether or not it ever does, and code behind a uniform branch keeps
 * its registers, so fewer pixels are in flight at once. Measured on an Adreno 740 in a sunlit atrium, in
 * GPU cycles a frame: 22.5 million as it was, 10.8 with the parts below left out where nothing used them,
 * and 7.7 with no shading at all.
 *
 * **Beside the whole program and never instead of it.** A draw that qualifies takes the whole program
 * until its lean one has compiled off the main thread, and again the moment a lamp comes near, so nothing
 * waits and nothing pops. What it gives up is the compile, done twice for a surface drawn both ways. What
 * would make it wrong is the two drawing a pixel differently: they are one source, cut.
 *
 * **Whatever shades it and however it is posed.** No shading model reads what is cut (`models.ts` names none of
 * it), and each part is cut for the draw having been asked, not for the surface being simple. Until 4.30.0 a
 * surface with a model, and on WebGL2 any mesh with a skeleton, was drawn by the whole program, which is to say
 * every person was. A model that comes to read a switch of `SURFACE_EXTRAS` or `MATERIAL_SWITCHES` is what would
 * make this wrong, and `lean.test.ts` reads the models for one.
 */
import { LAMP_KINDS, LAMPS, MATERIAL_SWITCHES, SURFACE_EXTRAS, type LeanDraw } from './switches.ts';

export function leanGlsl(extras: boolean, lamps: boolean, kinds: boolean): string {
  return /* glsl */ `
/* A clip plane, a fade, a cutout, glass, relief, a highlight box or an order-independent weight. Grain is
   not one: most built stone has it, and its branch cost the phone nothing that could be measured. */
const bool SURFACE_EXTRAS = ${extras ? 'true' : 'false'};  // wgsl:override
/* Whether any lamp or area light is in reach of this frame. */
const bool LAMPS = ${lamps ? 'true' : 'false'};  // wgsl:override
/* Whether any of them is more than a bare point: a cone, a shadow, a profile, a cookie, a rectangle. */
const bool LAMP_KINDS = ${kinds ? 'true' : 'false'};  // wgsl:override
`;
}

/** The lit fragment source cut to a lean draw, for the backend whose switches are written in. */
export function leanBound(source: string, lean: LeanDraw): string {
  const off: string[] = [];
  if (lean.plain) off.push(SURFACE_EXTRAS, ...MATERIAL_SWITCHES);
  if (lean.lamps === 'none') off.push(LAMPS);
  if (lean.lamps !== 'all') off.push(LAMP_KINDS);
  let cut = source;
  for (const name of off)
    cut = cut.replace(`const bool ${name} = true;`, `const bool ${name} = false;`);
  return cut;
}
