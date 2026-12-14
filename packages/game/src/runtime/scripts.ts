/** What a scene asks of whoever runs its scripts. `scriptHost.ts` is the one that runs DriftScript. */
import type { Play } from './play.ts';
import type { GameEvent } from './rules.ts';
import type { Thing } from './thing.ts';

export interface ScriptHost {
  /** The scene is made and nothing has moved yet. */
  begin(play: Play): void;
  enter(thing: Thing): void;
  leave(thing: Thing): void;
  hear(event: GameEvent): void;
  step(play: Play): void;
  end(): void;
}
