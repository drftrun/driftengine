import { forgetDepthCompare } from './depthCompare.ts';
import { forgetViewport } from './glViewport.ts';
import { forgetHeld } from './heldMemory.ts';

/**
 * Notice a lost drawing context, notice it coming back, and ask the browser for it.
 *
 * The engine owns the GL context, so it owns noticing both halves. A game reaching for
 * `renderer.canvas.addEventListener('webglcontextlost')` would be the game reaching into
 * the engine's internals.
 *
 * `preventDefault` is not politeness: it is the browser's signal that the page intends to
 * restore rather than to die. Without it the context is gone for good and the player is
 * looking at a black canvas that nothing will ever repaint.
 *
 * **The restore is a separate sink, and that is the point.** Routing it to `onLost` would
 * report a fault at the moment the fault ended, which reads in a bug report as a device
 * that lost its context twice. `NFD6QQ` is the report that proved the restore half was
 * missing altogether: the promise `preventDefault` makes was made 29 s into a session on
 * an Adreno 619, and nothing in either repository had ever been listening to keep it.
 *
 * Restoring is *not* the same as redrawing. **What comes back is an empty context**: not one
 * texture, program or buffer that was on it is there, and the objects a renderer holds for them
 * belong to nothing. Until 4.35.0 the renderer took the event for its own recovery and drew on
 * with them, one flat colour for good and a console full of refusals. It stays lost now, and
 * whoever wants pixels again builds a new renderer on the same canvas, which `keepRenderer`
 * does. This function only makes the moment observable.
 */
/**
 * Returns a detach function, which a renderer that can be torn down has to call.
 *
 * The listeners used to be anonymous and therefore unremovable. That is invisible in a
 * game whose renderer lives as long as its page, and a leak in one that does not: a game
 * embedded in a website is mounted and unmounted every time the player enters and leaves
 * it, and each mount left a pair of listeners holding the previous renderer alive through
 * their closures.
 */
export function attachContextLoss(
  canvas: HTMLCanvasElement,
  onLost: () => void,
  onRestored: () => void,
): () => void {
  const lost = (event: Event): void => {
    event.preventDefault();
    onLost();
  };
  const restored = (): void => {
    onRestored();
  };
  canvas.addEventListener('webglcontextlost', lost);
  canvas.addEventListener('webglcontextrestored', restored);
  return () => {
    canvas.removeEventListener('webglcontextlost', lost);
    canvas.removeEventListener('webglcontextrestored', restored);
  };
}

/** What is deleted by name, each with the question whether a thing is one of this context's. */
const THINGS = [
  'Buffer',
  'Framebuffer',
  'Program',
  'Query',
  'Renderbuffer',
  'Sampler',
  'Shader',
  'Texture',
  'TransformFeedback',
  'VertexArray',
] as const;
const ASKS = new WeakSet<WebGL2RenderingContext>();

/**
 * Everything that is remembered of a context beside the renderer, once the context has gone: a new renderer on the same canvas is given the same object, with nothing of what was set on it.
 *
 * **And from then on what is deleted is asked first whether it is there.** Whoever builds a picture again lets the old one go, mesh by mesh, and each of those would be told that it belongs to
 * no context: a console full of refusals about things that are in order. The question waits for the card, so nothing is asked on a context that was never lost.
 */
export function forgetContext(gl: WebGL2RenderingContext): void {
  forgetViewport(gl);
  forgetDepthCompare(gl);
  forgetHeld(gl);
  if (ASKS.has(gl)) return;
  ASKS.add(gl);
  const calls = gl as unknown as Record<string, ((thing: unknown) => unknown) | undefined>;
  for (const name of THINGS) {
    const [gone, is] = [calls[`delete${name}`], calls[`is${name}`]];
    if (gone === undefined || is === undefined) continue;
    calls[`delete${name}`] = (thing) => {
      if (thing !== null && is.call(gl, thing) === true) gone.call(gl, thing);
    };
  }
}
