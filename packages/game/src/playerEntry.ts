/*! DriftEngine | Copyright 2026 Drift Technologies | Apache-2.0 | https://github.com/drftrun/driftengine */
/**
 * `@driftengine/game/player`: a game played on a page.
 *
 * `GamePlayer` is the whole of it: give it a canvas, a game and where its files are. `GameView` is the half that draws,
 * for an editor that runs its own frames. Reading, editing and checking a game are `@driftengine/game`.
 */
export { GameView } from './view/gameView.ts';
export type { Overlay, ViewOptions } from './view/gameView.ts';
export type { AssetSource } from './view/images.ts';
export type { AboutModel } from './view/models.ts';
export { GamePlayer, modelsIn, siblingsOf } from './player.ts';
export type { GamePlayerOptions, LogLine } from './player.ts';
export {
  EVERYTHING,
  LEFT_OUT,
  bounces,
  contentsOf,
  gradeFor,
  onBackend,
  qualityFor,
} from './quality.ts';
export type { Contents, Grade } from './quality.ts';
export { keyName } from './hud/overlay.ts';
