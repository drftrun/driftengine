/**
 * What a running game and the studio that holds its page say to one another, each in a message with `driftLive: 1`.
 *
 * The page answers only whoever holds it in a frame, and only where that is the studio: see `liveProbe.ts`.
 */

/** A value that can be shown and changed: a number, a switch, a word, or up to four numbers. */
export type LiveValue = number | boolean | string | readonly number[];

/** One kind of thing a frame draws, by the mesh or the batch it is drawn from. */
export interface LiveDraw {
  /** The call and what was drawn, the same from frame to frame. */
  readonly key: string;
  /** `drawMesh`, `drawInstanced`: the renderer's own name for it. */
  readonly call: string;
  readonly label: string;
  /** Times in the frame. */
  readonly count: number;
  readonly triangles: number | null;
  readonly hidden: boolean;
}

/** Where a picture is seen from. Angles in radians, as a `Camera` holds them. */
export interface LiveEye {
  readonly position: readonly [number, number, number];
  readonly yaw: number;
  readonly pitch: number;
  readonly roll: number;
  readonly fovYDeg: number;
  /** Metres to what is in the middle of the picture, where anything is. Only told, and never asked. */
  readonly ahead?: number | null;
}

/** Values the game itself gave a name, with `tunable` of `@driftengine/tools`. */
export interface LiveGroup {
  readonly name: string;
  readonly values: Readonly<Record<string, LiveValue>>;
  readonly about: Readonly<Record<string, LiveAbout>>;
  /** The JSON file of the project they are from, where they can be written back. */
  readonly file: string | null;
}

/** How a value is best changed. */
export interface LiveAbout {
  readonly min?: number;
  readonly max?: number;
  readonly step?: number;
  readonly help?: string;
}

/** What the page says. */
export type LiveSaid =
  | {
      readonly say: 'hello';
      readonly backend: string;
      readonly gpu: string;
      readonly title: string;
    }
  | {
      readonly say: 'frame';
      readonly perSecond: number;
      /** Milliseconds of the processor for a frame, over the last second. */
      readonly making: number;
      readonly draws: readonly LiveDraw[];
      readonly eye: LiveEye | null;
      /** Every light, colour and haze the last frame was drawn with. */
      readonly air: Readonly<Record<string, LiveValue>>;
      /** What the game last asked of the picture, by the renderer's own name for it. */
      readonly dials: Readonly<Record<string, readonly number[]>>;
      readonly groups: readonly LiveGroup[];
      readonly rate: number;
    }
  | { readonly say: 'log'; readonly level: 'info' | 'warning' | 'error'; readonly text: string }
  | { readonly say: 'picked'; readonly key: string | null }
  | { readonly say: 'picture'; readonly id: number; readonly picture: Blob | null };

/** What the studio asks. */
export type LiveAsk =
  /** Somebody is there, and wants to be told. */
  | { readonly ask: 'hello' }
  /** A field of the environment, or null for the game's own again. */
  | { readonly ask: 'air'; readonly field: string; readonly value: LiveValue | null }
  | { readonly ask: 'dial'; readonly name: string; readonly values: readonly number[] | null }
  /** Look from here instead, or through the game's camera again. */
  | { readonly ask: 'eye'; readonly eye: LiveEye | null }
  | { readonly ask: 'hide'; readonly key: string; readonly hidden: boolean }
  /** Draw this and nothing else, or everything again. */
  | { readonly ask: 'only'; readonly key: string | null }
  | {
      readonly ask: 'move';
      readonly key: string;
      readonly by: readonly [number, number, number] | null;
    }
  /** How fast time goes: 0 holds it still, and everything is drawn all the same. */
  | { readonly ask: 'rate'; readonly rate: number }
  /** One frame of a held game, so many milliseconds on. */
  | { readonly ask: 'step'; readonly ms: number }
  | {
      readonly ask: 'value';
      readonly group: string;
      readonly name: string;
      readonly value: LiveValue;
    }
  /** What is at a place of the canvas, from 0 to 1. */
  | { readonly ask: 'pick'; readonly x: number; readonly y: number }
  | { readonly ask: 'picture'; readonly id: number }
  | { readonly ask: 'reload' };
