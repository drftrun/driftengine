/**
 * What the simulation asks of the picture, the sound and the screen.
 *
 * One way only. A step says "a coin was heard here" and never learns whether anything could be heard, so a game
 * with no speakers and no screen, in a test or on a server, plays the same.
 */
import type { FieldValue } from '../project/types.ts';

/**
 * Something the run wants heard or seen. The run draws and plays nothing: whoever shows it takes these each step.
 */
export type Cue =
  | {
      readonly kind: 'sound';
      readonly file: string | null;
      readonly built: string;
      readonly volume: number;
      readonly at: readonly [number, number, number] | null;
    }
  | {
      readonly kind: 'burst';
      readonly look: string;
      readonly amount: number;
      readonly at: readonly [number, number, number];
    }
  | { readonly kind: 'shake'; readonly strength: number; readonly seconds: number }
  | { readonly kind: 'say'; readonly text: string; readonly who: string; readonly seconds: number }
  | { readonly kind: 'screen'; readonly item: string; readonly shown: boolean }
  | {
      readonly kind: 'over';
      readonly won: boolean;
      readonly text: string;
      readonly next: string | null;
    }
  | { readonly kind: 'scene'; readonly scene: string | null; readonly reset: boolean }
  | { readonly kind: 'save' }
  | {
      readonly kind: 'log';
      readonly level: 'info' | 'warning' | 'error';
      readonly text: string;
      readonly thing: string | null;
      readonly value?: FieldValue;
    };
