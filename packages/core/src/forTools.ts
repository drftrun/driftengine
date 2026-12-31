/**
 * What a game tells the tools about itself, once, while it is made: where somebody can be put, what they can be told to do, and who is
 * in the picture. `driftengine shoot`, `compare`, `watch`, `measure` and `tryout` need nothing else to work on any game.
 *
 *     if (import.meta.env.DEV)
 *       forTools({
 *         ready: () => level.isLoaded,
 *         places: ['gate', 'hall'],
 *         put: (place) => player.moveTo(SPAWNS[place]),
 *         acts: { walk: { held: ['KeyW'] }, roll: { begin: () => player.roll(), seconds: 1.2 } },
 *         camera: (view) => (toolView = view),
 *       });
 *
 * Every field but `ready` may be left out, and what needs it then says so. It is one assignment on the page and nothing else: a build
 * without the call has none of it.
 */

/** Something the game can be told to do. */
export interface ToolAct {
  /** Keys held for as long as it goes on, by `KeyboardEvent.code`. */
  readonly held?: readonly string[];
  begin?(): void;
  end?(): void;
  /** How long it goes on: 2 where absent. */
  readonly seconds?: number;
  /** The act it is begun out of, for one that is only ever done on the way: a jump out of `run`. */
  readonly from?: string;
}

/** Where a picture is taken from, and of what. */
export interface ToolView {
  readonly eye: readonly [number, number, number];
  readonly at: readonly [number, number, number];
  readonly fovYDeg?: number;
}

/** Somebody in the picture, for `driftengine watch` and for a picture of a hand: what `FigureWatch` takes. */
export interface ToolFigure {
  readonly name: string;
  /** The skeleton's joints, the names of a person's own, and them standing as they were built. */
  readonly joints: readonly { readonly name: string; readonly parent: number }[];
  readonly person: unknown;
  readonly rest: ToolPose;
  /** The pose as it is drawn, after everything that is done to it. */
  pose(): ToolPose;
  /** Where they stand: their model matrix. */
  at(): ArrayLike<number>;
  /** On their feet: not in the air, not lying. Always, where absent. */
  stands?(): boolean;
  /** They hold still now, standing or on a knee, and have come to it: then nothing of them may stir. Never, where absent. */
  isStill?(): boolean;
  /** They were put somewhere else since the last picture. */
  isCut?(): boolean;
  /** The pose before anything was done to it. */
  told?(): ToolPose;
  readonly limits?: unknown;
  readonly touch?: unknown;
  readonly ground?: unknown;
  /**
   * What they aim now, in the world: the end of its barrel, which way that points, what it is aimed at or null, and how many shots went out of it so far. Of the pose as it is drawn, after the last thing that moves a hand. A shot that goes off beside that is told, and a barrel that is held on something and
   * points elsewhere.
   */
  aims?(): readonly ToolAim[];
  /** Joints that nothing is asked of, each with what hangs from it: cloth and hair, which follow what they hang from. */
  readonly leaves?: readonly (string | number)[];
}
/** One thing somebody aims, a gun or a bow, as `aims` of a `ToolFigure` tells it. */
export interface ToolAim {
  readonly name: string;
  readonly from: ArrayLike<number>;
  readonly way: ArrayLike<number>;
  readonly at: ArrayLike<number> | null;
  readonly shots?: number;
}
/** How one joint is, in the terms its clip has. */
export interface ToolPose {
  readonly translation: ArrayLike<number>;
  readonly rotation: ArrayLike<number>;
  readonly scale: ArrayLike<number>;
}

/** A screen of the game's interface, for `driftengine ui-check`: every box on it. */
export interface ToolBox {
  readonly name: string;
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  /** What it says, and how wide that comes out. */
  readonly text?: string;
  readonly textWidth?: number;
  readonly textHeight?: number;
  readonly isPressed?: boolean;
  /** The box it lies in, by name: that one may be covered by it. */
  readonly inside?: string;
}

/** A round played without a picture, for `driftengine tryout`. Everything in it goes by the seed and by what it is told. */
export interface ToolRound<Input = unknown> {
  reset(seed: number): void;
  /** One step of the game's own, with this input. */
  step(input: Input): void;
  /** What whoever plays goes by. */
  state(): unknown;
  /** How it came out, or null while it goes on: `won`, `lost`, whatever the game calls it. */
  outcome(): string | null;
}

/** What a game tells `driftengine shoot`, `watch`, `measure` and the others, so that they work on it. */
export interface GameForTools {
  /** Whether there is something to look at: the level is there and nothing loads. */
  ready(): boolean;
  readonly places?: readonly string[];
  put?(place: string): void | Promise<void>;
  /** Saves a tool may begin from, by name. */
  readonly saves?: readonly string[];
  /** Go on from a save: one of `saves`, or the text of one that was kept as a file. */
  load?(save: string): void | Promise<void>;
  readonly acts?: Readonly<Record<string, ToolAct>>;
  /** Look from here, or let the game's own camera have it again. */
  camera?(view: ToolView | null): void;
  figures?(): readonly ToolFigure[];
  /** Whatever says how the game stands: a tool prints it beside a picture. */
  state?(): unknown;
  readonly screens?: readonly string[];
  show?(screen: string): void | Promise<void>;
  readonly languages?: readonly string[];
  speak?(language: string): void | Promise<void>;
  boxes?(): readonly ToolBox[];
  readonly round?: ToolRound;
  /** Levels of quality `driftengine measure` goes through, by name. */
  readonly qualities?: readonly string[];
  quality?(name: string): void | Promise<void>;
}

/**
 * Whether a tool runs the game for its figures and its rules alone, and looks at no picture of it: `watch --bare`, and `play` with `bare`.
 *
 * **Most of what a check waits for is what it never looks at**: a place that loads, light, hair, shaders. A game that asks this leaves all of that out, and is the same game but for what is drawn: whoever walks, walks on the same ground. It is
 * false in a game nobody checks, and says the same from the first line of a page to the last.
 */
export const isBare = (): boolean =>
  (globalThis as { __driftengineBare?: boolean }).__driftengineBare === true;

/** Tell the tools about the game. The last one told is the one they have. */
export function forTools(game: GameForTools): void {
  (globalThis as { __driftengineGame?: GameForTools }).__driftengineGame = game;
}
