/**
 * What the simulation asks of the picture, the sound and the screen.
 *
 * One way only. A step says "a coin was heard here" and never learns whether anything could be heard, so a game
 * with no speakers and no screen, in a test or on a server, plays the same.
 */
import type { FieldValue } from '../project/types.ts';

/** The number of the one player it is for, where it is not for everybody. */
interface ForOne {
  readonly to?: number;
}

/**
 * Something the run wants heard or seen. The run draws and plays nothing: whoever shows it takes these each step.
 */
export type Cue =
  | {
      readonly kind: 'sound';
      readonly file: string | null;
      readonly built: string;
      readonly volume: number;
      /** Against how it was made: 2 is an octave up and twice as fast. */
      readonly pitch?: number;
      /** Whose voice it is, where they have one: it cuts off the last sound of the same. */
      readonly voice?: string;
      readonly at: readonly [number, number, number] | null;
    }
  | {
      readonly kind: 'burst';
      readonly look: string;
      readonly amount: number;
      /** Multiplied into it. White, or nothing, leaves it alone. */
      readonly color?: string;
      readonly at: readonly [number, number, number];
      /** Which way it goes, where it goes one way: a metre long. */
      readonly way?: readonly [number, number, number];
      /** Whose hand it comes out of, by id. Where that is, is for whoever draws them to know. */
      readonly hand?: string;
    }
  | ({ readonly kind: 'shake'; readonly strength: number; readonly seconds: number } & ForOne)
  | ({
      readonly kind: 'rumble';
      readonly strong: number;
      readonly weak: number;
      readonly seconds: number;
    } & ForOne)
  /** The last seconds shown again. The run waits for it, and nothing in it is different afterwards. */
  | ({
      readonly kind: 'replay';
      readonly seconds: number;
      /** Against how fast it went: 0.5 takes twice as long. */
      readonly speed: number;
      readonly way: 'forwards' | 'backwards' | 'both';
      /** Seen through a camera, by its id, or as it was seen. */
      readonly camera: string | null;
    } & ForOne)
  | ({
      readonly kind: 'say';
      readonly text: string;
      readonly who: string;
      readonly seconds: number;
    } & ForOne)
  | ({ readonly kind: 'screen'; readonly item: string; readonly shown: boolean } & ForOne)
  /** The view of a camera, by its id, or of the usual one again. */
  | ({ readonly kind: 'camera'; readonly camera: string | null } & ForOne)
  | {
      readonly kind: 'over';
      readonly won: boolean;
      readonly text: string;
      readonly next: string | null;
      /** What is heard of it. Whoever lost what another won hears the engine's own of that. */
      readonly sound: string;
      /** The number of the player who won it, or lost it, where it was one of several. */
      readonly whose?: number;
    }
  | { readonly kind: 'scene'; readonly scene: string | null; readonly reset: boolean }
  /** Ask which stage to go to. */
  | { readonly kind: 'stages' }
  | ({ readonly kind: 'save' } & ForOne)
  | {
      readonly kind: 'log';
      readonly level: 'info' | 'warning' | 'error';
      readonly text: string;
      readonly thing: string | null;
      readonly value?: FieldValue;
    };
