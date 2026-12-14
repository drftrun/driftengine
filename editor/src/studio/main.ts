/** The studio on a page of its own: no account, no server, everything in this browser. */
import { finishSignIn } from './agent/providers.ts';
import { openStudio } from './studio.ts';

const root = document.querySelector<HTMLElement>('#studio');
if (root === null) throw new Error('The page has no place for the studio.');
if (!finishSignIn()) void openStudio(root);
