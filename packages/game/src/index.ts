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
export {
  COMPONENTS,
  componentKind,
  isScripted,
  ownKinds,
  useOwnKinds,
} from './project/componentTable.ts';
export type { ComponentKind } from './project/componentTable.ts';
export { HUD, hudKind } from './project/hudTable.ts';
export {
  NODES,
  SCREEN,
  THEME,
  createScreen,
  dataOfNode,
  dataOfScreen,
  fieldsOfNode,
  nodeAt,
  nodeKind,
  nodePath,
  nodesOf,
  themeOf,
} from './project/screenTable.ts';
export type { NodeKind } from './project/screenTable.ts';
export { DOS, IFS, WHENS, doKind, ifKind, whenKind } from './project/rulesTable.ts';
export type { StepKind } from './project/rulesTable.ts';
export { PICTURE_FIELDS, PICTURE_GROUPS } from './project/pictureTable.ts';
export type { PictureGroup } from './project/pictureTable.ts';
export { SETTINGS, WORLD, WORLD_GROUPS } from './project/worldTable.ts';
export { MATERIAL, materialOf, partsOf, sayParts } from './project/surfaceTable.ts';
export type { WorldGroup } from './project/worldTable.ts';
export { screenWayOf } from './project/screenWay.ts';
export type { ScreenWay } from './project/screenWay.ts';
export { applies, defaultsOf, filled } from './project/fields.ts';
export { EFFECTS, SOUNDS, TUNES, isMusic, isSound } from './project/soundNames.ts';
export { LOOKS, LOOK_FIELDS, isLook, lookOf, worldOf } from './project/looks.ts';
export type { Look, LookName } from './project/looks.ts';
export { stagesIn } from './project/stages.ts';
export type { StageChoice } from './project/stages.ts';
export { burst, noise, sounds } from './runtime/noises.ts';
export type { AssetKind } from './project/types.ts';
export type { Field, FieldKind, FieldOption, Kind } from './project/fields.ts';
export {
  branchOf,
  completeProject,
  createGame,
  createProject,
  createScene,
  defaultInput,
  idFrom,
} from './project/create.ts';
export { assetKind, fromFiles, toFiles } from './project/files.ts';
export type { FileProblem } from './project/files.ts';
export { formatGuide, outlineGuide, partGuide, scriptGuide } from './project/guide.ts';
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
  checkScreen,
  refusal,
  validate,
} from './project/validate.ts';
export type { Problem } from './project/validate.ts';
export { MOVE, NEXT } from './project/movesTable.ts';
export { MOST_PLAYERS, ONLINE, onlineOf } from './project/onlineTable.ts';
export type { Online } from './project/onlineTable.ts';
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
  renamePart,
  renameShader,
  reparent,
  setEntity,
  setField,
  worldPosition,
} from './edit/operations.ts';
export type { Added, Part, Place } from './edit/operations.ts';
export { groupEntities, ungroupEntities } from './edit/groups.ts';
export { addPart, canHold, duplicatePart, movePart, removePart } from './edit/screenParts.ts';
export type { PartChange, PartPlace } from './edit/screenParts.ts';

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
export { readFlows } from './flow/read.ts';
export { GLSL as SHADER_FLOWS } from './flow/glsl/language.ts';
export { shaderOffers } from './flow/glsl/offers.ts';
export type { ReadOptions as FlowOptions } from './flow/read.ts';
export {
  NotDrawn,
  begin as beginFlow,
  flowOf,
  join as joinNodes,
  lay as layLoose,
  part as partNodes,
  put as putSteps,
  remove as removeNodes,
  wireInto,
  write as writePin,
  readDrawn,
} from './flow/change.ts';
export type {
  ChangeOptions as FlowChange,
  Drawn,
  FlowLanguage,
  Place as FlowPlace,
} from './flow/change.ts';
export { fits as offerFits, offers as flowOffers, sought as soughtOffers } from './flow/palette.ts';
export type { Offer as FlowOffer } from './flow/palette.ts';
export {
  carried as carriedSpots,
  matched as matchedNodes,
  pinAt,
  shapeOf as nodeShape,
  sizeOf as nodeSize,
  spotsOf,
  isEnd as isEndPin,
} from './flow/place.ts';
export {
  BEHAVIOUR,
  NotLetIn,
  behaviourFrom,
  behaviourOf,
  behaviourText,
  lettingIn,
} from './flow/behaviour.ts';
export type { Behaviour } from './flow/behaviour.ts';
export { emptyOf as emptyPin, joins as pinsJoin } from './flow/pins.ts';
export { watch as flowWatch, watchedScript } from './flow/watch.ts';
export type { Seen as FlowSeen, Watched as WatchedScript } from './flow/watch.ts';
export type {
  Callable,
  Drawing as FlowDrawing,
  Flow,
  FlowComponent,
  FlowNode,
  Loose,
  NamesOf,
  NodeLook,
  Pin as FlowPin,
  PinType,
  Wire,
} from './flow/types.ts';
export { component, field } from './code/component.ts';
export type { OwnField } from './code/component.ts';
export { defineCode } from './code/contract.ts';
export { DRAWN_CODE, FIRST_CODE, PAGE_CODE, SCREEN_CODE, codeGuide } from './code/guide.ts';
export type { GameCode, SceneCode, Stage, ViewCode } from './code/contract.ts';
export { bundleCode, mainOf, resolveCode } from './code/bundle.ts';
export type { BundleOptions } from './code/bundle.ts';
export { scriptWithoutComments, scriptsForPlayers } from './code/forPlayers.ts';
export {
  askedOfWebgl2,
  compileShader,
  compileShaders,
  kindsOfShaders,
  shaderKinds,
} from './shading/compile.ts';
export type { CompiledShader, CompiledShaders, Translate } from './shading/compile.ts';
export { isShader, readShader, typeOf as shaderType } from './shading/read.ts';
export type { Setting, ShaderFile, ShaderKind, ShaderProblem } from './shading/read.ts';
export { loadShaders, loadTranslator } from './shading/load.ts';
export { SHADER_SAMPLES, shaderGuide } from './shading/guide.ts';
export type { Bundled, CodeCompiler, CodeProblem, Translated } from './code/bundle.ts';
export { gameCodeOf, loadCode } from './code/link.ts';
export type { EngineModules } from './code/link.ts';
export type { CodeBundle } from './code/made.ts';
export { hostFor } from './code/hosts.ts';
export type { Running } from './code/hosts.ts';
export { OwnCode, together } from './code/host.ts';
export type { CodeReport } from './code/host.ts';
export { placeIn, placeOf, sayError } from './code/trace.ts';
export type { CodePlace } from './code/trace.ts';
export type { ScriptHost } from './runtime/scripts.ts';
export type { GameEvent } from './runtime/rules.ts';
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
export { playMotion } from './people/playMotion.ts';
export { playGait, steepnessOf } from './people/gait.ts';
export type { Gait } from './people/gait.ts';
/*
 * A person made out of nothing, as a game's `person` is: their mesh, held by the joints below, and what they are as something solid.
 */
export { figureOf } from './people/figure.ts';
export type { Figure } from './people/figure.ts';
export { personLook } from './people/look.ts';
export type { Look as PersonLook } from './people/look.ts';
export { solidOf } from './people/solid.ts';
/*
 * Animations made by hand: read at a moment, a person posed by them, and a limb or a head moved by a drag, as an editor does.
 */
export {
  animationOfClip,
  animationOfMotion,
  momentIn,
  morphAt,
  motionTurns,
  noTurns,
  turnsAt,
} from './people/handMade.ts';
export { applyTurns, createPlaced } from './people/posture.ts';
export type { Placed } from './people/posture.ts';
export { LIMBS, lookAt, mirroredTurns, reach } from './people/reach.ts';
export { JOINTS, PARENT, SKELETON_JOINTS, ordinaryRig } from './people/rig.ts';
export { PERSON_PARTS, bodyLimits, keepBut, limitsOfRig, restOfRig } from './people/limits.ts';
export { checkAnimation } from './project/validate.ts';
export { understand } from './people/retarget.ts';
export type { Human } from './people/retarget.ts';
export type { ModelFacts } from './runtime/outline.ts';
export { compareVersions, isVersion, nextVersion } from './project/version.ts';

export { Memento } from './runtime/memento.ts';
export { PLAYER, seatFor } from './runtime/seats.ts';
export type { Role, Seat } from './runtime/seats.ts';
export { sumOf } from './online/instep.ts';
export { hairSurface, personModel } from './people/personModel.ts';
export type { PersonModelOptions } from './people/personModel.ts';
export { FEATURES } from './people/real/named.ts';
export type { Feature, Features } from './people/real/named.ts';
export { FACE_SHAPES } from './people/real/does.ts';
export { goesRound, motionClips } from './people/motionClips.ts';
