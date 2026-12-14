/**
 * A game that is a folder and nothing else.
 *
 * `game/` holds it: what it is, its one scene, and one script. This file reads that folder and hands it to the player,
 * which makes the canvas, the buttons, the sound and the screen at the end. Light the three lamps by walking up to
 * them. Change a number in `game/scenes/main.json` and reload: there is nothing to build.
 */
import { fromFiles, shaped, validate } from '@driftengine/game';
import { GamePlayer } from '@driftengine/game/player';

// #region read
/* Each is named in full, so that a bundler carries it along when the page is built. */
const addresses = {
  'game.json': new URL('./game/game.json', import.meta.url),
  'scenes/main.json': new URL('./game/scenes/main.json', import.meta.url),
  'scripts/turning.drs': new URL('./game/scripts/turning.drs', import.meta.url),
};
const files = new Map<string, string>();
for (const [path, address] of Object.entries(addresses))
  files.set(path, await (await fetch(address)).text());

const { project, problems } = fromFiles(
  files.keys(),
  (path) => files.get(path),
  (path) => files.get(path)?.length ?? 0,
);
// #endregion

// #region check
const made = shaped(project);
if ('why' in made) throw new Error(made.why);
for (const one of problems) console.error(`${one.path}: ${one.message}`);
for (const one of validate(made.project, new Set(['Turning'])))
  console.warn(`${one.path.join('/')}: ${one.message}`);
// #endregion

// #region play
const canvas = document.querySelector('canvas');
if (canvas === null) throw new Error('The page has no canvas.');
const player = await GamePlayer.create({
  canvas,
  project: made.project,
  assets: { read: () => Promise.resolve(null) },
  log: (line) => console[line.level === 'error' ? 'error' : 'log'](line.text),
});
// #endregion

const backend = document.querySelector('#backend');
if (backend !== null) backend.textContent = player.view.renderer.backend;
