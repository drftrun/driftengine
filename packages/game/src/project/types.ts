import type { Loose } from '../flow/types.ts';
/**
 * A game as data: what `game.json`, a scene, a prefab and a timeline hold.
 *
 * **Everything here is plain JSON a person can read and write**, because four things edit it: the
 * editor, a person in their own editor, an agent, and a script. So a colour is `#ff8800`, a rotation is in
 * degrees, and an entity is named by a word. What that gives up is size, and a scene is kilobytes.
 *
 * Nothing in these types knows what game it is. A component is numbers and references, and which numbers
 * is the game's.
 */

/** A colour as `#rrggbb`, the way a person picks one. */
export type HexColor = string;
export type Triple = [number, number, number];
export type FieldValue =
  string | number | boolean | Triple | readonly number[] | readonly Triple[] | null;
export type ComponentData = Record<string, FieldValue>;
export type VariableValue = number | string | boolean;

/** One thing in a scene. Its id is its key in `entities`, unique in the scene and never shown as a name. */
export interface EntityData {
  name: string;
  /** The id of the entity this one hangs from. Absent at the top of the scene. */
  parent?: string;
  position?: Triple;
  /** Degrees, applied about y, then x, then z, so `[0, 90, 0]` is a quarter turn on the spot. */
  rotation?: Triple;
  scale?: Triple;
  /** Not drawn and not solid until a rule or a script shows it. */
  hidden?: boolean;
  /** The editor will not pick or move it. A player ignores this. */
  locked?: boolean;
  tags?: string[];
  components?: Record<string, ComponentData>;
  rules?: Rule[];
}

/** One thing a rule waits for, checks or does: its `type` from `rulesTable.ts`, and that type's fields. */
export interface RuleStep {
  type: string;
  [field: string]: FieldValue;
}

/** When something happens, if everything holds, do these in order. */
export interface Rule {
  /** What the editor shows in place of the sentence the rule makes by itself. */
  name?: string;
  when: RuleStep;
  if?: RuleStep[];
  do: RuleStep[];
  /** Stays in the file and does nothing. */
  off?: boolean;
  /** Runs the first time and never again in the scene. */
  once?: boolean;
}

/** The sky, the sun, the air and the look of a scene. Fields in `worldTable.ts`. */
export type WorldData = ComponentData;

/** One thing drawn over the picture. Fields in `hudTable.ts`. */
export interface HudItem {
  type: string;
  [field: string]: FieldValue;
}

export interface SceneData {
  name: string;
  world: WorldData;
  entities: Record<string, EntityData>;
  hud: Record<string, HudItem>;
  /** Rules that belong to the scene and to no entity. */
  rules: Rule[];
}

/**
 * One part of a screen: its `type` from `screenTable.ts`, that type's fields, and what is in it.
 *
 * **A press is a rule whose `when` is the press**, so it has the rest of one: `if` says whether it can be pressed now and
 * `do` what comes of it. On a part nobody presses, `if` says whether it is shown.
 */
export interface ScreenNode {
  type: string;
  /** What is in it, in the order it is laid out. */
  children?: ScreenNode[];
  if?: RuleStep[];
  do?: RuleStep[];
  [field: string]: FieldValue | ScreenNode[] | RuleStep[] | undefined;
}

/** An interface the engine draws: a menu, what lies over the game, a sign in it. What each field means is in `screenTable.ts`. */
export interface ScreenData {
  name: string;
  /** The game waits while it is up, and the keys and the pointer are its own. */
  holds?: boolean;
  /** Up when a scene begins. */
  shown?: boolean;
  /** Where that is said, only in this scene. */
  scene?: string | null;
  back?: boolean;
  scales?: 'some' | 'all' | 'none';
  under?: boolean;
  /** What differs from the game's own theme, on this screen alone. */
  theme?: ComponentData;
  root: ScreenNode;
}

/** Entities kept to be made again and again. `root` is the one that takes the place it is made at. */
export interface PrefabData {
  name: string;
  root: string;
  entities: Record<string, EntityData>;
}

export type Ease = 'linear' | 'in' | 'out' | 'both' | 'hold';

export interface TimelineKey {
  /** Seconds from the start. */
  at: number;
  value: FieldValue;
  /** How the value travels from this key to the next. */
  ease?: Ease;
}

export interface TimelineTrack {
  /** The entity this track drives, or empty for the scene itself. */
  target: string;
  /** `position`, `rotation`, `scale`, `hidden`, `<component>.<field>`, `world.<field>`, or an event: `sound`, `message`. */
  property: string;
  keys: TimelineKey[];
}

export interface TimelineData {
  name: string;
  /** Seconds. */
  length: number;
  loop?: boolean;
  tracks: TimelineTrack[];
}

/** How a move goes on into another: fields in `movesTable.ts`. */
export type MoveNext = ComponentData;

/** One move of a fighter. Its fields are in `movesTable.ts`, beside its name and what it can go on into. */
export interface MoveData {
  name: string;
  data?: ComponentData;
  next?: MoveNext[];
}

/** What a fighter can do, by id. */
export interface MovesData {
  name: string;
  moves: Record<string, MoveData>;
}

/** What a player does, by name, and the keys and buttons that do it. */
export interface InputAction {
  /** `button` is pressed or not; `stick` is two axes. */
  kind: 'button' | 'stick';
  keys?: string[];
  buttons?: string[];
  stick?: 'left' | 'right';
  /** Which pad it is read from: 0, the first, where it is left out. A second player has 1. */
  pad?: number;
  up?: string[];
  down?: string[];
  left?: string[];
  right?: string[];
  /** What a touch screen shows for it. */
  touch?: 'stick' | 'button' | 'none';
  label?: string;
}

/** `game.json`. */
export interface GameData {
  /** The version of this format. `migrate.ts` brings an older one up. */
  format: 1;
  id: string;
  name: string;
  version: string;
  description: string;
  author: string;
  /** The scene a player starts in. */
  start: string;
  /** Values every scene shares, and what each starts at. */
  variables: Record<string, VariableValue>;
  /** Variables written to the player's device and read back the next time. */
  saved: string[];
  input: Record<string, InputAction>;
  settings: ComponentData;
  /** How its screens look: colours, corners, spacing, letters. Fields in `screenTable.ts`. */
  theme?: ComponentData;
  /** How it is played by several people. Left out, or with one player, it is a game for one. */
  online?: OnlineData;
  /**
   * It is a program of its own: its code has `run`, which is given the page, and nothing else here is used unless that code
   * reads it. An editor has its files to show and no scene.
   */
  custom?: boolean;
}

/** How a game is played over a network. What each field means is in `onlineTable.ts`. */
export interface OnlineData {
  players?: number;
  way?: 'host' | 'together';
  starts?: string;
  late?: boolean;
  names?: boolean;
  colors?: boolean;
  /** Where its rooms are kept, `wss://…`. Left out, they are ours. */
  relay?: string;
  /** Variables there is one of for each player, such as a score. */
  each?: string[];
  /** Whether somebody can be found to play with. Left out, they can. */
  quick?: boolean;
  /** Whether matches count for a rank, for two who play in step. */
  ranked?: boolean;
  /** How many weeks a season of ranks is. 0 is one that does not end. */
  weeks?: number;
  /** Ratings that are not lost again once they were reached, as words: `1600 1800`. */
  floors?: string;
}

/** What a file can be used for. `light` is a lamp maker's measurement of how a lamp shines. */
export type AssetKind = 'model' | 'image' | 'sound' | 'font' | 'light' | 'capture';

/** A file under `assets/`. The bytes live beside the document, never in it. */
export interface AssetData {
  kind: AssetKind | 'other';
  size: number;
  /** Who made it and under what terms, printed in the game's credits where it is not empty. */
  credit?: string;
}

/** A surface with a name, for as many things as should look the same. */
export interface MaterialData {
  name: string;
  /** What a shape says of its own surface: a colour, a pattern or pictures, how rough, how much a metal, how it glows. */
  surface: ComponentData;
}

/** A key of a bone: a turn in degrees about y, then x, then z, from how it was built, or a move in metres from where it rests. */
export interface BoneKey {
  /** Seconds from the start. */
  at: number;
  value: Triple;
  /** How the bone goes on from this key to the next. */
  ease?: Ease;
}

/** One bone's keys: how it turns, and for the bone at the root, how it moves. */
export interface BoneTrack {
  turn?: BoneKey[];
  move?: BoneKey[];
}

/**
 * A motion made in the editor. One made for `person` is done by every person and by every model whose skeleton is a
 * person's; one made for a model's file is done by that model, bone by bone.
 */
/** A hand that rests on whoever has it for part of an animation. */
export interface RestData {
  hand: 'left' | 'right';
  /** The bones whose part of them it may lie on, the one it is meant for first. */
  on: string[];
  /** From when to when it is there, in seconds. It comes and goes over a quarter of a second at either end. */
  from: number;
  to: number;
  /** Which way its fingers point, to their left, up and ahead, turning with the first of `on`. The way they are animated unless said. */
  fingers?: Triple;
}

export interface AnimationData {
  name: string;
  /** Seconds. */
  length: number;
  /** Begins again at its end. */
  loop?: boolean;
  /** Seconds into it when its blow lands, where it has one: a fighter's move is stretched so that this is when it can hit. */
  lands?: number;
  /**
   * Bones that go farther in it than their joints do, on purpose: an arm that is broken. Whoever's joints are kept to how far they go
   * has these let be for as long as it plays.
   */
  free?: string[];
  /**
   * What of whoever does it rests on them, and when: arms that are crossed, a hand on a hip. Said, since how near a hand is does not tell
   * whether it is on something or on its way past. A person's only, for now.
   */
  rests?: RestData[];
  /** `person`, or the path of a model under `assets/`. */
  skeleton: string;
  /** Keys by the name of the bone. */
  bones: Record<string, BoneTrack>;
  /** Poses kept to be used again: turns by bone. */
  poses?: Record<string, Record<string, Triple>>;
  /** How far each of a model's morph targets goes, by its name: keys of 0 to 1. A face's smile, a blink. */
  morphs?: Record<string, { at: number; value: number; ease?: Ease }[]>;
  /** Messages said as it passes a moment, which rules wait for: a step, a blow. Kept in time by the run, not by what is drawn. */
  events?: { at: number; message: string }[];
}

/** What a script drawn as nodes has beside its words. */
export interface DrawingNotes {
  readonly at: Readonly<Record<string, readonly [number, number]>>;
  readonly loose: readonly Loose[];
}

/** A whole project but for the bytes of its assets. Every edit the editor makes is made to this. */
export interface ProjectData {
  game: GameData;
  scenes: Record<string, SceneData>;
  prefabs: Record<string, PrefabData>;
  timelines: Record<string, TimelineData>;
  /** What fighters can do, by the id a `fighter` names. */
  moves: Record<string, MovesData>;
  /** Interfaces the engine draws, by id. */
  screens: Record<string, ScreenData>;
  /** Surfaces that shapes and parts of models wear, by id. */
  materials: Record<string, MaterialData>;
  /** Motions made in the editor, by id, which a person's or a model's `animation` names. */
  animations: Record<string, AnimationData>;
  /** DriftScript source by path, `scripts/door.drs`. */
  scripts: Record<string, string>;
  /** Of a script that is worked on as nodes, where they were put and what lies loose beside it, by the script's path. The script is whole without it. */
  drawings?: Record<string, DrawingNotes>;
  /** The game's own code by path, `code/main.ts`: TypeScript, and what it imports as text, such as a shader. */
  code: Record<string, string>;
  /** The game's own shaders by path, `shaders/force-field.glsl`: each is a component, and says its settings itself. */
  shaders: Record<string, string>;
  /** By path, `assets/coin.glb`. */
  assets: Record<string, AssetData>;
}
