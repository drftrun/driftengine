/** Everything that runs along with a scene, as the one host the run asks for. */
import type { LinkedScript } from '../runtime/compile.ts';
import { DriftScripts } from '../runtime/scriptHost.ts';
import type { ScriptHost } from '../runtime/scripts.ts';
import type { GameCode } from './contract.ts';
import { OwnCode, together } from './host.ts';
import { sayError } from './trace.ts';

/** What a scene is run with, beside its files. */
export interface Running {
  readonly scripts: readonly LinkedScript[];
  readonly code: GameCode | null;
  /** Told once about each part that failed, in words that say where. */
  readonly say: (text: string) => void;
  /** Puts an error of the code in words. `sayError` with the bundle knows its files. */
  readonly explain?: (error: unknown) => string;
}

/** The scripts and the code of a game, for one scene. Each scene needs its own. Null where it has neither. */
export function hostFor({ scripts, code, say, explain }: Running): ScriptHost | null {
  const inWords = explain ?? ((error: unknown): string => sayError(null, error));
  return together(
    scripts.length === 0
      ? null
      : new DriftScripts(scripts, (path, message) =>
          say(path === '' ? message : `${path}: ${message}`),
        ),
    code === null ? null : new OwnCode(code, (part, error) => say(`${part} ${inWords(error)}`)),
  );
}
