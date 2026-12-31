/**
 * A picture that comes back when the graphics card takes everything away. One responsibility: to build it again, by the function that built it.
 *
 * A phone takes the card from a page that is not looked at, a driver is reset, a laptop changes from one card to the other. **What was on it is gone then**, every texture, mesh and shader,
 * and no engine can put back what only the game has. What an engine can do is ask for the same again at the right moment, on both backends, and that is all this is: a game that builds its
 * picture in one function hands that function over instead of calling it.
 *
 * ```ts
 * await keepRenderer(canvas, { sceneSamples: 4 }, async ({ renderer }) => {
 *   const level = await showLevel(renderer);        // everything that is on the card
 *   const stop = startLoop({ simulate, render: (alpha) => level.draw(alpha) });
 *   return stop;                                    // what ends this picture, before the next is built
 * });
 * ```
 *
 * What the game knows stays outside of that function: where everybody is, what was found, the clock. What it gives up is the second or two in which nothing is drawn, and the memory of a file
 * that is kept to be shown again. What would make it wrong is a card that is lost again and again, by the game's own doing: so after three times in a minute it is let go of, and `onGone` is told.
 */
import { createRenderer } from './backend/createRenderer.ts';
import type {
  CreateRendererOptions,
  CreatedRenderer,
  QualityForBackend,
} from './backend/createRenderer.ts';

/** What ends a picture that was built, or nothing where there is nothing to end. */
export type EndsPicture = (() => void) | void;

/** What `createRenderer` takes, and what is said when the card is lost. */
export interface KeepRendererOptions extends CreateRendererOptions {
  /** The card was taken away. Nothing is drawn until the picture is built again: a moment to pause, or to say so. */
  readonly onLost?: () => void;
  /** It will not come back, and why. Without this it is an error in the console. */
  readonly onGone?: (why: string) => void;
}

/** So often in so many milliseconds a card may be lost before it is taken to be no accident. */
const MOST = 3;
const WITHIN = 60_000;

/**
 * Make a renderer, build a picture with it, and do both again each time the card was lost. `build` is told how often that was. Resolves once `build` was through for the first time, with what ends all of
 * it; what `createRenderer` or the first `build` throws is thrown.
 */
export async function keepRenderer(
  canvas: HTMLCanvasElement,
  quality: QualityForBackend,
  build: (made: CreatedRenderer, times: number) => EndsPicture | Promise<EndsPicture>,
  options: KeepRendererOptions = {},
  /** `createRenderer`, and another one for a test. */
  create: typeof createRenderer = createRenderer,
): Promise<() => void> {
  const { onLost, onGone, ...creating } = options;
  let isOver = false;
  let times = 0;
  let last: CreatedRenderer | null = null;
  let ends: EndsPicture;
  const lostAt: number[] = [];
  const gone = (why: string): void => {
    isOver = true;
    if (onGone === undefined) console.error(`[driftengine] the picture does not come back: ${why}`);
    else onGone(why);
  };
  const letGo = (): void => {
    ends?.();
    ends = undefined;
    last?.renderer.dispose();
    last = null;
  };

  const once = async (): Promise<void> => {
    /* The badge is for a game that starts, and this is one that goes on. */
    const made = await create(
      canvas,
      quality,
      times === 0 ? creating : { ...creating, splash: false },
    );
    if (isOver) {
      made.renderer.dispose();
      return;
    }
    last = made;
    let isLost = false;
    let isBack = false;
    let isBuilt = false;
    made.renderer.onContextLost(() => {
      isLost = true;
      if (isOver || last !== made) return;
      /* What draws with it is ended at once, since it would go on asking for a card that is not there. */
      ends?.();
      ends = undefined;
      onLost?.();
    });
    made.renderer.onContextRestored(() => {
      isBack = true;
      if (!isOver && last === made && isBuilt) void again();
    });
    try {
      const ending = await build(made, times);
      if (isLost || isOver) ending?.();
      else ends = ending;
    } catch (error) {
      /* What could not be built because the card went in the middle of it is built once it is back. */
      if (!isLost) throw error;
    }
    isBuilt = true;
    if (isBack && !isOver) await again();
  };

  const again = async (): Promise<void> => {
    if (isOver) return;
    // platform: browser default — how long ago it was is asked of the page's own clock, and nothing of a game goes by it
    const now = performance.now();
    lostAt.push(now);
    while (now - (lostAt[0] as number) > WITHIN) lostAt.shift();
    letGo();
    if (lostAt.length > MOST) {
      gone(`the graphics card was lost ${lostAt.length} times within a minute`);
      return;
    }
    times += 1;
    try {
      await once();
    } catch (error) {
      letGo();
      gone(error instanceof Error ? error.message : String(error));
    }
  };

  try {
    await once();
  } catch (error) {
    isOver = true;
    letGo();
    throw error;
  }
  return () => {
    isOver = true;
    letGo();
  };
}
