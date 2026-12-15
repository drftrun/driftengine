/** A game's own code as it is now: what it was made into, whether it runs here, and what is wrong with it. */
import { loadCode, mainOf, placeOf, sayError } from '@driftengine/game';
import type { CodeBundle, CodeProblem, GameCode, ProjectData } from '@driftengine/game';
import { ENGINE } from './engine.ts';

export interface CodeNow {
  /** The last one that could be made. */
  readonly bundle: CodeBundle | null;
  /** What it exports. The last one that ran, while somebody is in the middle of a word. */
  readonly game: GameCode | null;
  readonly problems: readonly CodeProblem[];
  /** It came from somewhere else and nobody has said that it may run. */
  readonly waiting: boolean;
}

export const NO_CODE: CodeNow = { bundle: null, game: null, problems: [], waiting: false };

/** Run a bundle for what it exports. One that cannot be run leaves what ran before, and says why. */
export async function runCode(bundle: CodeBundle, before: CodeNow): Promise<CodeNow> {
  try {
    return { bundle, game: await loadCode(bundle, ENGINE), problems: [], waiting: false };
  } catch (error) {
    const place = placeOf(bundle, error) ?? { path: 'code/main.ts', line: 1, column: 1 };
    const said = error instanceof Error ? error.message : sayError(bundle, error);
    return {
      ...before,
      waiting: false,
      problems: [
        {
          ...place,
          from: 0,
          to: 1,
          severity: 'error',
          message: `It could not be started: ${said}`,
          code: 'run',
        },
      ],
    };
  }
}

/** The file that makes a component, or the one the code starts in. */
export function codeOf(project: ProjectData, type: string): string {
  const made = new RegExp(`\\bcomponent\\(\\s*['"\`]${type}['"\`]`);
  const found = Object.entries(project.code).find(([, text]) => made.test(text));
  return found?.[0] ?? mainOf(project.code) ?? 'code/main.ts';
}

/** The name of every component that anything in the project has. */
export function componentsUsed(project: ProjectData): Set<string> {
  const used = new Set<string>();
  for (const one of [...Object.values(project.scenes), ...Object.values(project.prefabs)])
    for (const thing of Object.values(one.entities))
      for (const type of Object.keys(thing.components ?? {})) used.add(type);
  return used;
}
