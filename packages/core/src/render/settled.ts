/**
 * Waiting behind a loading screen until a picture really moves.
 *
 * **What is drawn for the first time is compiled then**, on the device's own time and after the frame that asked has returned: on a
 * phone the first three frames of a scene can take a second each. A loading screen lifted when everything is loaded uncovers that. So
 * draw the scene under it, wait for this, and lift it then.
 *
 * What it gives up is certainty: something that first appears later, behind a corner or at night, is compiled when it does. `prepareMesh`
 * is for those. What would make it wrong is a scene that can never be quick on a machine, which is why it ends by itself.
 */

/** How long to wait and for what. */
export interface SettleOptions {
  /** A frame that takes longer than this, in milliseconds, is still paying for something. 60 unless said. */
  readonly quickMs?: number;
  /** How many quick frames running are enough. Three unless said. */
  readonly frames?: number;
  /** After so many milliseconds it is enough whatever happened. 8000 unless said. */
  readonly mostMs?: number;
  /** Told when the next frame is drawn, with its time in milliseconds. The page's own frames unless said. */
  readonly frame?: (call: (now: number) => void) => void;
}

/**
 * Resolves once the device has finished the first frame and the ones after it come quickly: `'settled'`, or `'late'` where that took
 * longer than `mostMs`. Whoever calls it goes on drawing meanwhile.
 */
export function whenSettled(
  renderer: { readonly firstFrameSettled: boolean },
  { quickMs = 60, frames = 3, mostMs = 8000, frame = pageFrame }: SettleOptions = {},
): Promise<'settled' | 'late'> {
  return new Promise((done) => {
    let last = Number.NaN;
    let began = Number.NaN;
    let quick = 0;
    let over = false;
    const end = (how: 'settled' | 'late'): void => {
      if (over) return;
      over = true;
      clearTimeout(timer);
      done(how);
    };
    /* A tab nobody looks at is given no frames, and what waits on this must not wait on somebody coming back. */
    const timer = setTimeout(() => end('late'), mostMs);
    const step = (now: number): void => {
      if (over) return;
      if (Number.isNaN(began)) began = now;
      quick = renderer.firstFrameSettled && now - last < quickMs ? quick + 1 : 0;
      last = now;
      if (quick >= frames) end('settled');
      else if (now - began >= mostMs) end('late');
      else frame(step);
    };
    frame(step);
  });
}

// platform: browser default — the page's own frames, which a caller with another clock replaces
const pageFrame = (call: (now: number) => void): void => void requestAnimationFrame(call);
