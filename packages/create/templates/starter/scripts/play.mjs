/**
 * `npm run play`: somebody who plays this game by a script, on both backends, in pictures and in words.
 *
 * What plays is the engine's, in `@driftengine/core/scripts/play.mjs`. This file is what it does, and it is this game's. There is nothing to win in
 * a cube that turns, so here it only presses a key: write into `round` what a player does, until it wins a round and loses one.
 *
 * Keys held for a time you guessed win nothing but the simplest game. Put what a player goes by on `globalThis` while the game is
 * developed, `if (import.meta.env.DEV) Object.assign(globalThis, { game: { round, player } })`, and steer by it with `game.read`.
 *
 * Pictures go to `.driftengine/play/`. Exits 1 if something was not as it should be, and 2 if it could not play at all.
 */
import { play } from '@driftengine/core/scripts/play.mjs';
import { createServer } from 'vite';

async function round(game) {
  await game.shoot('1-start');
  await game.keys('KeyW');
  await game.wait(0.5);
  await game.keys();
  await game.shoot('2-later');
  /* `game.until('globalThis.game.round.isWon', 60)`, `game.tap('KeyR')`, `game.click(640, 360)`, and with `phone: true` below `game.touch({ x: 100, y: 650 })`. */
  game.check('it is still there', await game.read("document.querySelector('canvas') !== null"));
}

const server = await createServer({ logLevel: 'error', server: { host: '127.0.0.1', port: 0 } });
await server.listen();
try {
  const url = server.resolvedUrls?.local[0];
  const headless = !process.argv.includes('--headed');
  const ok = await play({ url, headless, phone: false }, round);
  console.log(
    ok ? 'ok: open the pictures in .driftengine/play too' : 'not everything was as it should be',
  );
  process.exitCode = ok ? 0 : 1;
} catch (error) {
  console.error(`could not play: ${error instanceof Error ? error.message : String(error)}`);
  process.exitCode = 2;
} finally {
  await server.close();
}
