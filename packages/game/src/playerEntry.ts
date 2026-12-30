/*! DriftEngine | Copyright 2026 Drift Technologies | Apache-2.0 | https://github.com/drftrun/driftengine */
/**
 * `@driftengine/game/player`: a game played on a page.
 *
 * `GamePlayer` is the whole of it: give it a canvas, a game and where its files are. `GameView` is the half that draws,
 * for an editor that runs its own frames. Reading, editing and checking a game are `@driftengine/game`.
 */
export { GameView } from './view/gameView.ts';
export type { LightAge, Overlay, ViewOptions } from './view/gameView.ts';
/* A scene's light in its file, for whoever bakes it. */
export { packSceneLight, readSceneLight } from './light/sceneLight.ts';
export type { LitPiece, SceneLight } from './light/sceneLight.ts';
export type { Gathered, GatheredMesh, ModelMeshes } from './light/gather.ts';
export type { LightShown } from './view/baked.ts';
export type { Interface } from './interface/layer.ts';
export { Doing } from './view/doing.ts';
export type { During } from './view/doing.ts';
export type { AssetSource } from './view/images.ts';
export type { AboutModel } from './view/models.ts';
export { GamePlayer, modelsIn, siblingsOf } from './player.ts';
/* A model converted to the engine's own format as the player does, and given a person's skeleton where it has none. */
export { convertModel, marksFor } from './view/convert.ts';
export type { Mark } from './people/autoRig.ts';
export { openGame } from './code/page.ts';
export type { OpenedGame } from './code/page.ts';
export type { GamePlayerOptions, LogLine } from './player.ts';
export type { Measured } from './measure.ts';
export {
  EVERYTHING,
  LEFT_OUT,
  bounces,
  cloudsFor,
  mirrorsFor,
  finenessFor,
  contentsOf,
  gradeFor,
  onBackend,
  qualityFor,
} from './quality.ts';
export type { CloudCare, Contents, Grade } from './quality.ts';
export { keyName } from './project/inputs.ts';
export { RoomsHere } from '@driftengine/network';
export type { BadLine } from '@driftengine/network';
export { OUR_ROOMS, roomsFor, thisPage } from './online/rooms.ts';
export type { PageAddress } from './online/rooms.ts';
export { savesFor, savesHolder } from './saves/following.ts';
export type { SavesHolder, SavesOptions } from './saves/following.ts';
export { MOST_SAVED, savesFit } from './saves/values.ts';
export type { SavedValues, SavesAsk, SavesTold } from './saves/values.ts';
export { Sound } from './hud/sound.ts';
