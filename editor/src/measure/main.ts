/**
 * One of the games the studio starts people with, played on its own and measured: for whoever makes the player faster.
 *
 *   /measure.html?game=dusk&detail=high&backend=webgpu
 *
 * Nothing is drawn over it. What was measured is `measured()` on `window.game`, the player, and `measureAgain()` starts
 * it over once the scene has settled. `detail` is a grade, low to extra, as the player's own Detail; without it the player
 * chooses, as it does for somebody who never asked. A page of the checkout: the editor's build does not take it.
 */
import { MemoryStore } from '@driftengine/core';
import { openGame } from '@driftengine/game/player';
import { TEMPLATES } from '../studio/templates/index.ts';

const asked = new URLSearchParams(location.search);
const chosen = TEMPLATES.find((one) => one.id === asked.get('game')) ?? TEMPLATES[0];
if (chosen === undefined) throw new Error('There are no starter games.');
const canvas = document.querySelector('canvas');
if (canvas === null) throw new Error('The page has no canvas.');
const store = new MemoryStore();
const detail = asked.get('detail');
if (detail !== null) store.write('driftgame:detail', detail);
const opened = await openGame({
  canvas,
  project: chosen.make(),
  assets: { read: () => Promise.resolve(null) },
  store,
  immediate: true,
  measure: true,
});
(globalThis as { game?: unknown }).game = opened.player ?? opened;
document.title = `${chosen.name}: measured`;
