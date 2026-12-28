/**
 * A game's own code: TypeScript in its `code/` folder, with the whole engine in its hands.
 *
 * The components there are say what their author thought of. What they do not say is written here: components of the
 * game's own, which the editor shows and checks like any other, what happens to them each step, and what is drawn. It
 * runs wherever the game does: in the editor, in a run with no picture, on the hub and in a build.
 *
 * **What it gives up is being safe to run for anybody.** Files are data and a script in DriftScript can reach nothing it
 * was not given, but this is a program. An editor asks before it runs somebody else's, and a page that hosts games of
 * strangers has to give each an origin of its own.
 */
import type { OnlinePlace } from '@driftengine/network';
import type { Camera, KeyValueStore, RendererApi, ShadowCasterSink } from '@driftengine/core';
import type { StageChoice } from '../project/stages.ts';
import type { ProjectData } from '../project/types.ts';
import type { ComponentKind } from '../project/componentTable.ts';
import type { Play } from '../runtime/play.ts';
import type { GameEvent } from '../runtime/rules.ts';
import type { Thing } from '../runtime/thing.ts';
import type { GameView } from '../view/gameView.ts';
import type { AssetSource } from '../view/images.ts';

/** What a scene's code does while it is played. Every part can be left out. */
export interface SceneCode {
  /** Something came into the scene after it began, or went. */
  enter?(thing: Thing): void;
  leave?(thing: Thing): void;
  /** What rules hear as well: touches, messages, things that are gone. */
  hear?(event: GameEvent): void;
  /** Before anything else of a step. `dt` is always a sixtieth of a second. */
  before?(dt: number): void;
  /** With the rest of what moves things, and before the physics. Most code belongs here. */
  step?(dt: number): void;
  /**
   * For each thing the player at this computer plays, where the game moves it by itself. In a game played online every player's
   * computer moves what is theirs, so that nothing they press waits for another: all the rest of `scene` runs on one.
   */
  own?(thing: Thing, dt: number): void;
  /** Once everything has moved and bumped, and before the rules. */
  after?(dt: number): void;
  end?(): void;
  /**
   * What this code keeps in variables of its own, and how to take it back. A game played in step over a network goes on from
   * a guess of what the others press, and goes back where it was wrong: with both of these it can in a game with code too.
   * What is kept in the things themselves, their components and the game's variables is brought back without being asked.
   */
  save?(): unknown;
  load?(kept: unknown): void;
}

/** Where a game is drawn, for code that draws. */
export interface Stage {
  /** Everything the game draws with: meshes, passes, textures, shaders. */
  readonly renderer: RendererApi;
  /** The picture of the files' own things: its camera, its light, its people and models. */
  readonly view: GameView;
  readonly canvas: HTMLCanvasElement;
  /** The game's files: `assets.read('assets/map.bin')` is what is in one. */
  readonly assets: AssetSource;
  /** A place over the picture for an interface of the game's own. Nothing in it takes a press until it says so. */
  readonly page: HTMLElement;
  /** In the editor with nothing playing: the scene stands still, and what is drawn is for whoever builds it. */
  readonly editing: boolean;
}

/** What a game's code draws. Every part can be left out, and what it makes of the renderer is its own to dispose. */
export interface ViewCode {
  /**
   * Once a frame, before anything is drawn, and after the camera was aimed: what is written to `view.camera` here is what
   * is seen. `alpha` is how far it is between the last two steps. While editing, the camera stays with whoever edits.
   */
  update?(play: Play, alpha: number, dt: number): void;
  /** Into the sun's shadows. */
  cast?(sink: ShadowCasterSink): void;
  /** With everything that cannot be seen through, for the camera and for its mirror in water. */
  draw?(eye: Camera): void;
  /** With what can be seen through, after the water. */
  blended?(eye: Camera): void;
  /** Over the finished picture. */
  over?(eye: Camera): void;
  dispose?(): void;
}

/** How many people of this game there are: who looks for a match, who plays, and everybody, whoever is told among them. */
export interface ScreenCrowd {
  readonly waiting: number;
  readonly playing: number;
  readonly here: number;
}

/** A screen over the game, for code that draws it instead of us. */
export interface ScreenAsked {
  /**
   * `start` is the first, `door` the first of a game for several, `waiting` and `room` are on the way into one, `stages` asks
   * which to play, `pause` and `menu` stand over a game that goes on or does not, and `won` and `lost` are the end.
   */
  readonly screen:
    | 'start'
    | 'door'
    | 'waiting'
    | 'room'
    | 'stages'
    | 'pause'
    | 'menu'
    | 'won'
    | 'lost'
    | 'trouble';
  readonly title: string;
  readonly note: string;
  /** What can be done from here, in the order ours has them. Each closes the screen where that is what it does. */
  readonly choices: readonly { readonly label: string; readonly act: () => void }[];
  /** The stages there are, on the screen that asks. */
  readonly stages?: readonly StageChoice[];
  readonly choose?: (stage: string) => void;
  /** Making a room and going into one, by a name and a code, on the screens that are about that. */
  readonly rooms?: {
    readonly make: (name: string) => void;
    readonly join: (name: string, code: string) => void;
    readonly leave: () => void;
    readonly copy: (code: string) => void;
    /** Finding somebody to play with: one for each kind of match there is here. */
    readonly find: {
      readonly quick?: (name: string) => void;
      readonly ranked?: (name: string) => void;
    };
  };
  /** How many look for a match, how many play and how many are there, while somebody is looked for. */
  readonly crowd?: ScreenCrowd;
  /**
   * On a `door` where somebody can be found: give it a function, which is told the same now and whenever it changes, or null
   * while it is not known. The player is one of those who are there. A screen that is asked for again has to give it again.
   */
  readonly counts?: (heard: (crowd: ScreenCrowd | null) => void) => void;
  /** The code of the room somebody was invited to, or is in. */
  readonly code?: string | null;
  readonly people?: readonly { readonly id: number; readonly name: string; readonly me: boolean }[];
}

/** A page with nothing on it, for a game that is a program of its own. */
export interface Page {
  /** Nobody has asked it for a context. */
  readonly canvas: HTMLCanvasElement;
  /** A place over it. Nothing in it takes a press until it says so. */
  readonly page: HTMLElement;
  /** The files as data, for as much of them as the code wants: its scenes, its settings, or nothing. */
  readonly project: ProjectData;
  readonly assets: AssetSource;
  /** Where things are kept on this device between one time and the next, or null where nothing is: how it is drawn, how loud. */
  readonly store: KeyValueStore | null;
  /**
   * The same for what follows whoever plays: how far they came, what they learned. On DriftEngine Studio somebody signed in
   * finds it on every device, and it is there before `run` is called. Anywhere else it is `store`, under the same keys, so
   * a game says which of its keys follow them by where it writes them, and nothing else. 64 KB in all.
   */
  readonly saves: KeyValueStore | null;
  /** To the editor's console, or the browser's. */
  readonly log: (text: string, level?: 'info' | 'warning' | 'error') => void;
  /**
   * Where this game is played with others, or null for a game for one: what `Room`, `findMatch` and `board` of
   * `@driftengine/network` are given. `code` is the room somebody was invited to, and `link` makes an invitation.
   */
  readonly online: OnlinePlace | null;
}

/** A program that is running: how to hold it, and how to end it. */
export interface RunningPage {
  pause?(paused: boolean): void;
  /** Everything it made goes: its loop, its listeners, its renderer. The page outlives it. */
  dispose?(): void;
}

/** What `code/main.ts` exports by default. */
export interface GameCode {
  readonly components?: readonly ComponentKind[];
  /** A scene begins. Everything in it is there and nothing has moved. */
  readonly scene?: (play: Play) => SceneCode | void;
  /** There is something to draw on. Called once for each picture there is, and not for each scene. */
  readonly view?: (stage: Stage) => ViewCode | void;
  /** Draw a screen yourself: answer an element and it stands over the game in place of ours, or nothing and ours does. */
  readonly screen?: (asked: ScreenAsked) => HTMLElement | null | void;
  /**
   * The whole page is yours, and nothing else of this is used: no player, no scene, no screens. For a game that is like
   * nothing the files can say.
   */
  readonly run?: (
    page: Page,
  ) => RunningPage | (() => void) | void | Promise<RunningPage | (() => void) | void>;
}

/** Says what a game's code is, so that an editor can complete it. It answers what it was given. */
export const defineCode = (code: GameCode): GameCode => code;
