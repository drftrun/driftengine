/*! DriftEngine | Copyright 2026 Drift Technologies | Apache-2.0 | https://github.com/drftrun/driftengine */
/**
 * `@driftengine/game` — a game as files, and the player that runs them.
 *
 * A folder of JSON, DriftScript and assets is a game: scenes of entities, components from one table, rules in place of
 * code, timelines, prefabs and scripts. `GameDocument` edits it, every change undoable. `Play` and `tryOut` run it
 * with no page at all, for a test or a server. An editor, an agent and a person in their own editor all work on the
 * same files.
 *
 * What draws is `@driftengine/game/player`, apart because it brings a renderer and its workers with it, and a server
 * that only reads a game wants neither.
 */
export * from './project/types.ts';
export { COMPONENTS, componentKind, isScripted } from './project/componentTable.ts';
export type { ComponentKind } from './project/componentTable.ts';
export { HUD, hudKind } from './project/hudTable.ts';
export { DOS, IFS, WHENS, doKind, ifKind, whenKind } from './project/rulesTable.ts';
export type { StepKind } from './project/rulesTable.ts';
export { PICTURE_FIELDS, PICTURE_GROUPS } from './project/pictureTable.ts';
export type { PictureGroup } from './project/pictureTable.ts';
export { SETTINGS, WORLD, WORLD_GROUPS } from './project/worldTable.ts';
export type { WorldGroup } from './project/worldTable.ts';
export { applies, defaultsOf, filled } from './project/fields.ts';
export type { AssetKind } from './project/types.ts';
export type { Field, FieldKind, FieldOption, Kind } from './project/fields.ts';
export {
  branchOf,
  createGame,
  createProject,
  createScene,
  defaultInput,
  idFrom,
} from './project/create.ts';
export { assetKind, fromFiles, toFiles } from './project/files.ts';
export type { FileProblem } from './project/files.ts';
export { formatGuide, scriptGuide } from './project/guide.ts';
export type { GuideOptions, ScriptFunction } from './project/guide.ts';
export { actionsUsed, mapReferences, referencesIn } from './project/references.ts';
export type { Reference } from './project/references.ts';
export { shaped } from './project/shape.ts';
export { sayDo, sayIf, sayRule, sayWhen } from './project/say.ts';
export type { Names } from './project/say.ts';
export {
  checkData,
  checkEntity,
  checkMoves,
  checkRule,
  refusal,
  validate,
} from './project/validate.ts';
export type { Problem } from './project/validate.ts';
export { MOVE, NEXT } from './project/movesTable.ts';
export { USUAL_INPUTS, inputsOf } from './project/inputs.ts';
export { PATTERNS } from './project/patternNames.ts';
export type { PatternName } from './project/patternNames.ts';

export { GameDocument, touches } from './edit/document.ts';
export type { Change, ChangeListener } from './edit/document.ts';
export { applyEdits, pathOf } from './edit/edits.ts';
export type { Applied, Edit, EditPath } from './edit/edits.ts';
export {
  addComponent,
  addEntity,
  addScene,
  copyBranches,
  duplicateEntities,
  entitiesAt,
  makePrefab,
  removeComponent,
  removeEntities,
  reparent,
  setEntity,
  setField,
  worldPosition,
} from './edit/operations.ts';
export type { Added, Place } from './edit/operations.ts';

export { Play, STEP } from './runtime/play.ts';
export type { PlayOptions } from './runtime/play.ts';
export { Thing } from './runtime/thing.ts';
export { NO_INPUT } from './runtime/input.ts';
export type { InputFrame } from './runtime/input.ts';
export type { Cue } from './runtime/cues.ts';
export { GAME_MODULES, compileScripts, linkScripts, resolveScript } from './runtime/compile.ts';
export type {
  CompiledScript,
  CompiledScripts,
  LinkedScript,
  ScriptComponent,
  ScriptDiagnostic,
  ScriptField,
} from './runtime/compile.ts';
export { DriftScripts, HOST_COMPONENTS } from './runtime/scriptHost.ts';
export { towards, tryOut } from './runtime/tryOut.ts';
export type { TryInput, TryOptions, TryResult } from './runtime/tryOut.ts';
export { applyTo, valueAt } from './runtime/timeline.ts';
export { degreesFrom, linearColor, quaternionFrom } from './runtime/math.ts';
export { activeCamera } from './runtime/aim.ts';
export { BASIC_MOVES } from './fight/basic.ts';
export { momentOf, movesOf } from './fight/fighter.ts';
export { roadOf } from './road/roads.ts';
export type { RoadLine } from './road/line.ts';
export type { Move } from './fight/fighter.ts';
export { readCommand } from './fight/commands.ts';
export { MOTIONS, motionNamed } from './people/motions.ts';
export { understand } from './people/retarget.ts';
export type { Human } from './people/retarget.ts';
export type { ModelFacts } from './runtime/outline.ts';
export { compareVersions, isVersion, nextVersion } from './project/version.ts';
