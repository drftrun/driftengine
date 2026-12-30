/**
 * The editor on a page of its own: no account and no server of ours, everything in this browser or on this computer.
 * Started by its command (`driftengine-editor <folder>`), it works in that folder.
 */
import { finishSignIn } from './agent/providers.ts';
import { servedAccess, servedFolder } from './store/served.ts';
import { openStudio } from './studio.ts';

const root = document.querySelector<HTMLElement>('#studio');
if (root === null) throw new Error('The page has no place for the editor.');
/* In a function rather than at the top of the module: a build waits on a module that awaits where it is read. */
const start = async (place: HTMLElement): Promise<void> => {
  const served = await servedFolder();
  if (served?.model !== undefined) {
    const { openModelAlone } = await import('./modelling/alone.ts');
    return openModelAlone(place, served, served.model);
  }
  await openStudio(place, served === null ? {} : { folder: servedAccess(served) });
};
if (!finishSignIn()) void start(root);
