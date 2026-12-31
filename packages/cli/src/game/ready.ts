/**
 * When a game on its page is ready to be looked at.
 *
 * A game that has told the tools about itself says so (`forTools({ ready })`). Of one that has not, nothing is known but that a canvas
 * was drawn on; and the first canvas is often a loading screen's, drawn long before the game gets as far as telling anything. So a
 * project whose code tells the tools is waited for until its page does, and one that never does is looked at as soon as it draws.
 */
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { ownFiles } from '../adopt/adopt.ts';

/**
 * How long a page that is to tell the tools and has not may have asked for nothing more before it is taken as it is, in milliseconds. A
 * loading screen stands while files arrive; a page of the project that never tells the tools has all of its own in a moment.
 */
export const TELLS_WITHIN = 5000;

/**
 * Said to a page that was found never to tell the tools, before it is loaded again: its clock then stands from its very beginning. What it did
 * while it was waited for would be in every picture otherwise, and it is never the same twice. A window's name is what outlives a reload.
 */
export const NEVER_TELLS = "void (globalThis.name = 'driftengine-never-tells')";
export const IS_KNOWN_NOT_TO = "globalThis.name === 'driftengine-never-tells'";

/** Before the page's own scripts: a page keeps count of no more than 250 files otherwise, and a dev server hands out a game in more. */
export const COUNTS_FILES = 'performance.setResourceTimingBufferSize?.(100000);';

/** Whether any of a project's own code tells the tools about the game. */
export function tellsTools(root: string): boolean {
  return ownFiles(root).some((file) => {
    try {
      return /\bforTools\s*\(|__driftengineGame\s*=/.test(
        readFileSync(path.join(root, file), 'utf8'),
      );
    } catch {
      return false;
    }
  });
}

/** An expression for the page, true once the game is ready. `within`: for how long nothing more may have arrived before it is taken as it is. */
export function readyWhen(within: number): string {
  const drawn =
    "document.querySelector('canvas') !== null && globalThis.__driftengineSeen !== undefined && document.readyState === 'complete'";
  const still = `((last) => { const files = performance.getEntriesByType('resource').length; if (files !== last.files) Object.assign(last, { files, at: performance.now() }); return performance.now() - last.at >= ${within}; })(globalThis.__driftengineArrived ??= { files: -1, at: 0 })`;
  return `(globalThis.__driftengineGame !== undefined ? globalThis.__driftengineGame.ready() : ${drawn}${within > 0 ? ` && (${IS_KNOWN_NOT_TO} || ${still})` : ''})`;
}
