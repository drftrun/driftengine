/** What a scene asks of whoever runs its scripts. `scriptHost.ts` is the one that runs DriftScript. */
import type { Play } from './play.ts';
import type { GameEvent } from './rules.ts';
import type { Thing } from './thing.ts';

/** Whoever runs along with a scene: its scripts, its own code, or somebody who plays it from elsewhere. */
export interface ScriptHost {
  /** The scene is made and nothing has moved yet. */
  begin(play: Play): void;
  enter(thing: Thing): void;
  leave(thing: Thing): void;
  hear(event: GameEvent): void;
  /** Before anything else of a step. */
  before?(play: Play): void;
  step(play: Play): void;
  /** What moves the player at this computer, where the game does that by itself. */
  own?(play: Play): void;
  /** Once everything has moved and bumped, and before the rules. */
  after?(play: Play): void;
  end(): void;
  /** What it keeps to itself, to be given back to `restore`. Null where it cannot say. */
  keep?(): { readonly of: unknown } | null;
  restore?(kept: unknown): void;
}
