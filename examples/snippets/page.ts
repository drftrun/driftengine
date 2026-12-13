/**
 * The engine inside a page that is mostly something else: fetched alongside the code that uses it, and
 * drawn with the page showing behind it.
 *
 * A snippet, typechecked with the examples and quoted by the manual's chapter on shipping to the web.
 */
import { createRenderer, preloadBackend } from '@driftengine/core';

// #region preload
/**
 * The page's own small script. The viewer is a module of its own, fetched when it nears the screen,
 * and the half of the engine this page draws with is fetched beside it rather than after it.
 */
export function startWhenSeen(
  stage: HTMLElement,
  loadViewer: () => Promise<{ mount(stage: HTMLElement): void }>,
): void {
  const seen = new IntersectionObserver(
    (entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      seen.disconnect();
      void preloadBackend();
      void loadViewer().then((viewer) => viewer.mount(stage));
    },
    { rootMargin: '100% 0px' },
  );
  seen.observe(stage);
}
// #endregion

// #region transparent
/** A model standing on the page itself: nothing is drawn where the model is not. */
export function viewerRenderer(canvas: HTMLCanvasElement) {
  return createRenderer(
    canvas,
    { transparentCanvas: true, sceneSamples: 4, hdrScene: true, outputTransform: 'aces' },
    { splash: false },
  );
}
// #endregion
