/**
 * The folder a project's tools leave things in, `.driftengine`: pictures looked at once, what was found last time.
 *
 * It keeps itself out of a project's history with an ignore file of its own, so nobody has to know of it, and a tool that only
 * looks leaves nothing to be committed.
 */
import { existsSync, writeFileSync } from 'node:fs';
import path from 'node:path';

export const OWN_FOLDER = '.driftengine';

/** Says to git that nothing in it is the project's. Does nothing where there is no such folder, or where it says something already. */
export function keepOutOfGit(root) {
  const folder = path.join(root, OWN_FOLDER);
  const said = path.join(folder, '.gitignore');
  if (existsSync(folder) && !existsSync(said)) writeFileSync(said, '*\n');
}
