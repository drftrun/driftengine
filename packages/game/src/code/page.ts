/**
 * Open a game on a page: the player that runs its files, or, where its code says so, the code alone.
 *
 * A game whose code has `run` is a program. Nothing of ours is made for it: no renderer, no loop, no screens. It is given a
 * canvas nobody has touched, a place over it, its files and somewhere to keep things, and what it does with them is its own.
 * It is still a game of the studio: it is tried, published and delivered as any other.
 */
import { completeProject } from '../project/create.ts';
import { GamePlayer, placeOf } from '../player.ts';
import type { GamePlayerOptions } from '../player.ts';
import { sayError } from './trace.ts';
import type { RunningPage } from './contract.ts';

/** A game that is open, whichever of the two it is. */
export interface OpenedGame {
  /** The player that runs it, or null where the game runs itself. */
  readonly player: GamePlayer | null;
  /** Why a game that is a program could not begin, or null. The page it was given is still there, with whatever it drew. */
  readonly wrong: string | null;
  setPaused(paused: boolean): void;
  dispose(): void;
}

/** Open a game. One that cannot be opened says why in `log`, and the page stays. */
export async function openGame(given: GamePlayerOptions): Promise<OpenedGame> {
  const options = { ...given, project: completeProject(given.project) };
  const run = options.code?.run;
  if (run === undefined) {
    const player = await GamePlayer.create(options);
    return {
      player,
      wrong: null,
      setPaused: (paused) => player.setPaused(paused),
      dispose: () => player.dispose(),
    };
  }
  const { canvas: ours, project, assets, store = null, saves = store } = options;
  const explain = options.explain ?? ((error: unknown) => sayError(null, error));
  const log = (text: string, level: 'info' | 'warning' | 'error' = 'info'): void =>
    options.log?.({ level, text, thing: null });
  /* The page the canvas is on, whichever that is. */
  const { ownerDocument } = ours;
  const place = ownerDocument.createElement('div');
  place.className = 'game-own';
  place.style.cssText = 'position:absolute;inset:0;overflow:hidden;background:#000';
  const canvas = ownerDocument.createElement('canvas');
  canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block';
  canvas.tabIndex = 0;
  const page = ownerDocument.createElement('div');
  page.style.cssText = 'position:absolute;inset:0;overflow:hidden;pointer-events:none';
  place.append(canvas, page);
  ours.after(place);
  ours.hidden = true;

  let running: RunningPage | null = null;
  let gone = false;
  let wrong: string | null = null;
  const failed = (error: unknown): void => log(`run ${explain(error)}`, 'error');
  try {
    const online = placeOf(options);
    const made = await run({ canvas, page, project, assets, store, saves, log, online });
    running = typeof made === 'function' ? { dispose: made } : (made ?? null);
    /* Stopped while it was still beginning. */
    if (gone) running?.dispose?.();
  } catch (error) {
    failed(error);
    wrong = explain(error);
  }
  canvas.focus({ preventScroll: true });
  return {
    player: null,
    wrong,
    setPaused: (paused) => {
      try {
        running?.pause?.(paused);
      } catch (error) {
        failed(error);
      }
    },
    dispose: () => {
      gone = true;
      try {
        running?.dispose?.();
      } catch (error) {
        failed(error);
      }
      running = null;
      place.remove();
      ours.hidden = false;
    },
  };
}
