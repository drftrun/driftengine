/**
 * What a project needs before a frame can show all of it: its people made and its patterns drawn (the view's
 * `prepareProject`), and the models it uses read, of those it has.
 *
 * The view makes these off the main thread and fills them in when they arrive, which a drawn scene hides by drawing
 * again. A picture drawn in one go cannot wait for a later frame, so it waits here first: without it the agent's look
 * showed an empty boat where the keeper rows, and a sea with no islands after a game was loaded. What it costs is the
 * first look after a change waiting for those, which is the time the scene would have taken to fill in anyway.
 */
import type { ProjectData } from '@driftengine/game';
import { modelsIn } from '@driftengine/game/player';

/** The part of the game view this needs. */
export interface Readies {
  prepareProject(project: ProjectData): Promise<void>;
  prepare(paths: Iterable<string>): Promise<void>;
}

/** Resolves when `view` can draw `project` whole; `has` says which model files the project actually holds. */
export async function readyToDraw(
  view: Readies,
  project: ProjectData,
  has: (path: string) => boolean,
): Promise<void> {
  await Promise.all([
    view.prepareProject(project),
    view.prepare([...modelsIn(project)].filter(has)),
  ]);
}
