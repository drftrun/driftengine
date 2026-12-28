/**
 * What a blended draw into the scene does to its alpha, which holds how much of each pixel is still
 * the opaque surface — the share ambient occlusion is allowed to darken.
 *
 * **Occlusion is applied in the composite, from the depth the opaque world left**, after every
 * translucent draw has landed, and a particle or a pane writes no depth: so a puff of smoke in front
 * of a wall was darkened by the corner behind it. Reported from a game as walls and two figures
 * standing behind a cloud showing through it as outlines, and nothing at all with occlusion off.
 *
 * So the scene's alpha is a running share. The frame clears it to 1 and an opaque draw writes 1,
 * which is the whole of the surface; then each draw blended in front of it says which of three
 * things it is, and the composite darkens `share` of the pixel and leaves the rest:
 *
 * - **It covers**: glass, smoke, water, a line, text in the world, a panel. The share falls by what
 *   the draw lets through, `share * (1 - a)`.
 * - **It transmits**: the medium, the order-independent composite. Its alpha already *is* what gets
 *   through, `share * a`.
 * - **It keeps**: light added to the surface or a layer of the surface itself — caustics, a light
 *   volume, a bolt, a wet film, a decal, a reflection. The share is unchanged.
 *
 * **What it gives up** is added light in front of an occluded corner: a glow or a spark adds to the
 * pixel and keeps the share, so the composite darkens what it added along with the surface — which
 * is how every blended draw behaved before this, and one multiply cannot tell the two apart. **What
 * would make it wrong** is an opaque pass writing an alpha below 1: its surface would then take less
 * occlusion than it should, which is the safe direction, and is the lit shader's own case at a
 * cutout's edge or under a per-vertex alpha lane.
 *
 * **It survives the temporal passes.** A temporal resolve passes the frame's alpha through, since
 * it is a fact about this frame and takes no history; a reconstruction reads it from the scene it
 * rebuilt into the picture it shows, and the blended draws that land after it cover that picture.
 *
 * **One pipeline does not take part**: the GPU-driven pass blends its own surfaces into a target
 * whose alpha is the mask its blit reads to tell a drawn pixel from an undrawn one, and that blit
 * writes the share back to 1. Its panes still take the occlusion of what they cover. What would
 * close it is a channel for that mask other than alpha.
 *
 * **An opaque surface that knows its own shade writes 0**, and the occlusion leaves it alone (`SCENE_OPAQUE_OWN_SHADE`): hair, drawn
 * hair by hair (`packages/hair`) or as cards (`hairModel`). To an estimate that reads depth it is noise, thousands of edges a pixel or a card wide, and what
 * came of it was dark flecks along combed hair and dirty smears where cards lie over each other. Both say how deep each part of them lies by
 * themselves (`withHairDepth` for cards). What it gives up is the shade between cards that do not, and that of something over the hair, such as the brim of a hat.
 *
 * A contributed pass drawing something blended into the scene states the same thing for its own
 * pipeline with `SCENE_ALPHA_COVERS`, `SCENE_ALPHA_TRANSMITS` or `SCENE_ALPHA_KEEPS`.
 */

/** A blended draw that covers the surface by its alpha: `share * (1 - a)`. */
export const SCENE_ALPHA_COVERS: GPUBlendComponent = {
  srcFactor: 'zero',
  dstFactor: 'one-minus-src-alpha',
  operation: 'add',
};

/** A draw whose alpha is what gets through it, a transmittance or a revealage: `share * a`. */
export const SCENE_ALPHA_TRANSMITS: GPUBlendComponent = {
  srcFactor: 'zero',
  dstFactor: 'src-alpha',
  operation: 'add',
};

/** Light added to the surface, or a layer of it: the share unchanged. */
export const SCENE_ALPHA_KEEPS: GPUBlendComponent = {
  srcFactor: 'zero',
  dstFactor: 'one',
  operation: 'add',
};

/**
 * An opaque target for a surface that knows its own shade: the colour written as it is, and none of it left to the occlusion.
 *
 * What cards of hair are drawn with. Said by the blend and not by the shader's alpha, because that is what makes a dithered edge out
 * of a pixel's samples (`cutoutDither.ts`), before any blending.
 */
export const SCENE_OPAQUE_OWN_SHADE: GPUBlendState = {
  color: { srcFactor: 'one', dstFactor: 'zero', operation: 'add' },
  alpha: { srcFactor: 'zero', dstFactor: 'zero', operation: 'add' },
};

/** `SCENE_OPAQUE_OWN_SHADE` on WebGL2, put back by `endBlend`. */
export function blendOwnShade(gl: WebGL2RenderingContext): void {
  gl.enable(gl.BLEND);
  gl.blendFuncSeparate(gl.ONE, gl.ZERO, gl.ZERO, gl.ZERO);
}

/**
 * The same three on WebGL2, as the alpha half of `blendFuncSeparate` beside the colour half a
 * caller already had. `src` and `dst` are the colour factors.
 */
export function blendCovering(gl: WebGL2RenderingContext, src: number, dst: number): void {
  /* On a canvas the browser reads, the alpha is the cover itself: `CANVAS_ALPHA_COVERS`. */
  const scene = scenes.get(gl);
  const source = scene === undefined || (scene.overPage && scene.presented) ? gl.ONE : gl.ZERO;
  gl.blendFuncSeparate(src, dst, source, gl.ONE_MINUS_SRC_ALPHA);
}

/** `SCENE_ALPHA_TRANSMITS` on WebGL2, beside the colour factors `src` and `dst`. */
export function blendTransmitting(gl: WebGL2RenderingContext, src: number, dst: number): void {
  gl.blendFuncSeparate(src, dst, gl.ZERO, gl.SRC_ALPHA);
}

/** `SCENE_ALPHA_KEEPS` on WebGL2, beside the colour factors `src` and `dst`. */
export function blendKeeping(gl: WebGL2RenderingContext, src: number, dst: number): void {
  gl.blendFuncSeparate(src, dst, gl.ZERO, gl.ONE);
}

/*
 * **Over a page (`RenderQualityOptions.transparentCanvas`) the same alpha is how much of the page still
 * shows**, and every rule above already says it: the clear is 1 because nothing is drawn, what covers
 * takes its share, light added keeps it. One thing changes, which is that an opaque draw has to write 0
 * where it wrote 1, so an opaque target carries a blend of its own there. The composite then hands the
 * browser a colour and the share that is not page.
 *
 * What it gives up is the other reading: with no share of the surface left to read, the composite
 * darkens a puff of smoke by the corner behind it again, in this mode alone.
 */

/** An opaque target over a page: the colour written as it is, and none of the page behind it. */
export const SCENE_OPAQUE_OVER_PAGE: GPUBlendState = {
  color: { srcFactor: 'one', dstFactor: 'zero', operation: 'add' },
  alpha: { srcFactor: 'zero', dstFactor: 'zero', operation: 'add' },
};

/**
 * Whether a profile draws over a page, said once where it asks to and cannot: the composite is what
 * makes a colour and a coverage of the frame, so a frame drawn straight to the canvas has neither.
 */
export function drawsOverPage(
  quality: { readonly transparentCanvas: boolean; readonly screenEffects: boolean },
  backend: string,
): boolean {
  if (!quality.transparentCanvas) return false;
  if (quality.screenEffects) return true;
  console.warn(
    `${backend}: transparentCanvas needs screenEffects, whose composite is what knows how much of ` +
      'the page shows; the canvas stays opaque.',
  );
  return false;
}

/**
 * A blended draw onto the canvas once the frame is presented over a page: an interface after
 * `endFrame`. The composite has turned the share of the page into the cover the browser blends by, so
 * what covers adds to it.
 */
export const CANVAS_ALPHA_COVERS: GPUBlendComponent = {
  srcFactor: 'one',
  dstFactor: 'one-minus-src-alpha',
  operation: 'add',
};

/**
 * The contexts a renderer draws a scene in, whether over a page, and whether the frame has been presented: held by context
 * because the passes that blend are handed no more than that.
 *
 * **One that is not here holds no scene**, and what is drawn in it is read by the browser at once: a game's interface on a
 * second canvas of its own, drawn with this engine's passes and none of its renderers.
 */
const scenes = new WeakMap<
  WebGL2RenderingContext,
  { readonly overPage: boolean; presented: boolean }
>();

/** Say that a renderer draws its scenes in a context, and whether over a page, for the life of the context. */
export function holdsScene(gl: WebGL2RenderingContext, overPage: boolean): void {
  scenes.set(gl, { overPage, presented: false });
}

/** Say whether what is drawn next lands in the scene or on the canvas after it. */
export function drawsOnCanvas(gl: WebGL2RenderingContext, presented: boolean): void {
  const held = scenes.get(gl);
  if (held !== undefined) held.presented = presented;
}

/**
 * The state an opaque draw into the scene expects, which a blended one puts back when it is done:
 * blending off, or over a page the blend that writes `SCENE_OPAQUE_OVER_PAGE`.
 */
export function endBlend(gl: WebGL2RenderingContext): void {
  const scene = scenes.get(gl);
  if (scene === undefined || !scene.overPage || scene.presented) {
    gl.disable(gl.BLEND);
    return;
  }
  gl.enable(gl.BLEND);
  gl.blendFuncSeparate(gl.ONE, gl.ZERO, gl.ZERO, gl.ZERO);
}
