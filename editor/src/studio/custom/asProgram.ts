/**
 * A game that stops being files the editor can show, and becomes a program of its own; and the way back.
 *
 * Nobody gets there by accident: it is asked each time, in the middle of the window, and says what is lost. Both ways are one
 * change, so Undo takes either back.
 */
import { PAGE_CODE, createGame, createProject, mainOf } from '@driftengine/game';
import type { GameData, ProjectData } from '@driftengine/game';
import type { Session } from '../session.ts';
import { confirmFirst, tell } from '../ui/popover.ts';

type Edit = Parameters<Session['change']>[0]['edits'][number];

/**
 * Whether there is something to play. Read and not run, since code from somewhere else may not have been let run: so what
 * is looked for is the word `run`, or that the first file hands on what another file or a library made. What that one has in
 * it is not followed, and where it has no run after all, playing it is what says so.
 */
export const hasRun = (project: ProjectData): boolean => {
  const main = mainOf(project.code);
  if (main === null) return false;
  const text = project.code[main] ?? '';
  if (/\brun\s*[:(]|\brun\s*,|\brun\s*}/.test(text)) return true;
  if (/\bexport\s*\{[^}]*\bdefault\b[^}]*\}\s*from\b/.test(text)) return true;
  const handed = /\bexport\s+default\s+([\w$]+)\s*(?:;|$)/m.exec(text)?.[1];
  if (handed === undefined) return false;
  const brought = [...text.matchAll(/\bimport\s+([^'"]+?)\s+from\s*['"]/g)];
  return brought.some(([, names]) => names?.split(/[^\w$]+/).includes(handed) === true);
};

/** What changes in a project that becomes one. Its scenes stay as files, for its code to read or for somebody to delete. */
export function toProgram(project: ProjectData): Edit[] {
  const { game } = project;
  const kept: GameData = {
    ...createGame(),
    id: game.id,
    name: game.name,
    version: game.version,
    description: game.description,
    author: game.author,
    start: game.start,
    variables: {},
    saved: [],
    input: {},
    settings: game.settings,
    custom: true,
  };
  return [
    { set: ['game'], to: kept },
    ...(mainOf(project.code) === null
      ? [{ set: ['code', 'code/main.ts'], to: PAGE_CODE } satisfies Edit]
      : []),
  ];
}

/** And in one that is shown by the editor again: it has a scene to start in, whatever became of those it had. */
export function toScenes(project: ProjectData): Edit[] {
  const { custom: _, ...game } = project.game;
  const fresh = createProject(game.name);
  const [first] = Object.keys(project.scenes);
  const start = project.scenes[game.start] === undefined ? (first ?? fresh.game.start) : game.start;
  return [
    {
      set: ['game'],
      to: {
        ...game,
        start,
        input: Object.keys(game.input).length === 0 ? fresh.game.input : game.input,
      },
    },
    ...(first === undefined
      ? [{ set: ['scenes', start], to: fresh.scenes[fresh.game.start] } satisfies Edit]
      : []),
  ];
}

/** Ask, and do it. `why` is what they did that led here. */
export async function makeProgram(session: Session, why: string): Promise<boolean> {
  const yes = await confirmFirst(
    'Make it a custom game?',
    `${why} Without it, the game is a program of your own that runs from code/main.ts. The editor can show its files and play it, and no more: scenes, objects, rules and what is set on them do nothing unless your code reads them. It is still published and downloaded like any other. Undo brings the editor back, and so does a button in the view.`,
    'Make it a custom game',
  );
  if (!yes) return false;
  session.change({ label: 'Make it a custom game', edits: toProgram(session.project) });
  if (!hasRun(session.project))
    tell(
      `${mainOf(session.project.code) ?? 'code/main.ts'} has no run yet. Until it has, there is nothing to play.`,
      'bad',
    );
  return true;
}

export const makeEditable = (session: Session): boolean =>
  session.change({ label: 'Bring the editor back', edits: toScenes(session.project) });
