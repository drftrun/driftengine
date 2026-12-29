/**
 * What a draw leaves out of the lit stage: switches a program is compiled with, chosen by the draw rather than
 * by the scene. A surface has the parts it has (`SURFACE_PARTS`) and the lamps its frame has, and no more.
 *
 * **A phone pays for what a surface might have done.** A shader that can throw a pixel away cannot let
 * the GPU reject hidden pixels early, whether or not it ever does, and code behind a uniform branch keeps
 * its registers, so fewer pixels are in flight at once. Measured on an Adreno 740 in a sunlit atrium, in
 * GPU cycles a frame: 22.5 million as it was, 10.8 with the parts below left out where nothing used them,
 * and 7.7 with no shading at all.
 *
 * **Each part by itself, for until 4.30.2 a surface with any of them had all of them.** On RADV, in a scene with
 * detail, layers, an overlay and weather on, under lamps that cast: the whole stage is 12,256 instructions and 120
 * registers, a plain wall 8,723 and 96, a leaf 8,946 and 96, a pane 9,445 and 108. What that gives up is a program
 * for each set of parts a scene's surfaces have, where there was one for all that were not plain. Relief, a
 * highlight box and an order-independent weight are 150 of those together, so they share a switch.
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
import { LAMP_KINDS, LAMPS, leanSwitch, SURFACE_PARTS, type LeanDraw } from './switches.ts';

export const LEAN_SWITCHES_GLSL = /* glsl */ `
/* A clip plane, a fade, a dithered opacity or a cutout: everything that throws a pixel away. */
const bool SURFACE_CUTS = true;  // wgsl:override
/* Glass, what is seen bent through it, and an opaque surface that lets light through. */
const bool SURFACE_GLASS = true;  // wgsl:override
/* Relief, a highlight box and an order-independent weight, together because together they are a fiftieth of the stage.
   Grain is not one: most built stone has it, and its branch cost the phone nothing that could be measured. */
const bool SURFACE_EXTRAS = true;  // wgsl:override
/* Whether any lamp or area light is in reach of this frame. */
const bool LAMPS = true;  // wgsl:override
/* Whether any of them is more than a bare point: a cone, a shadow, a profile, a cookie, a rectangle. */
const bool LAMP_KINDS = true;  // wgsl:override
`;

/** The lit fragment source cut to a lean draw, for the backend whose switches are written in. */
export function leanBound(source: string, lean: LeanDraw): string {
  let cut = source;
  for (const name of [LAMPS, LAMP_KINDS, ...SURFACE_PARTS])
    if (leanSwitch(lean, name) === false)
      cut = cut.replace(`const bool ${name} = true;`, `const bool ${name} = false;`);
  return cut;
}
