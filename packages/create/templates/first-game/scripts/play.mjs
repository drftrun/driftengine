/**
 * `npm run play`: somebody who plays this game by a script, on both backends and with a thumb, in pictures and in words.
 *
 * What plays is the engine's, in `@driftengine/core/scripts/play.mjs`. This file is what it does, and it is this game's: change it with the
 * game, until it wins a round and loses one. It steers by `globalThis.game`, which `main.ts` fills while the game is developed and a built game
 * does not have.
 *
 * Pictures go to `.driftengine/play/`. Exits 1 if something was not as it should be, and 2 if it could not play at all.
 */
import { play } from '@driftengine/core/scripts/play.mjs';
import { createServer } from 'vite';

/** Which way the nearest orb on the ground is, as far as somebody would push a stick. */
const NEAREST = `(() => {
  const { player, orbs } = globalThis.game;
  const left = orbs.filter((orb) => !orb.taken && orb.y < 2);
  const far = (orb) => Math.hypot(orb.x - player.x, orb.z - player.z);
  const orb = left.sort((a, b) => far(a) - far(b))[0];
  return orb === undefined ? null : { x: (orb.x - player.x) / far(orb), z: (orb.z - player.z) / far(orb) };
})()`;
const gathered = (game) => game.read('globalThis.game.round.gathered');

async function round(game) {
  if (game.isPhone) {
    /* A thumb on the left is a stick: pushed up, they walk away from the camera. */
    const before = await game.read('globalThis.game.player.z');
    await game.touch({ x: 100, y: 650 });
    await game.touch({ x: 100, y: 580 });
    await game.wait(1);
    await game.shoot('walking');
    await game.touch();
    const after = await game.read('globalThis.game.player.z');
    game.check('a thumb walks them', after < before - 1, `${(before - after).toFixed(1)} m`);
    return;
  }

  await game.shoot('1-start');
  /* Toward one orb after another, looking again some twenty times a second, and over what is in the way. */
  const until = Date.now() + 15_000;
  while (Date.now() < until && (await gathered(game)) < 3) {
    const to = await game.read(NEAREST);
    if (to === null) break;
    const held = [];
    if (to.x > 0.38) held.push('KeyD');
    if (to.x < -0.38) held.push('KeyA');
    if (to.z > 0.38) held.push('KeyS');
    if (to.z < -0.38) held.push('KeyW');
    if (Math.floor(Date.now() / 700) % 2 === 0) held.push('Space');
    await game.keys(...held);
    await game.wait(0.05);
  }
  await game.keys();
  await game.shoot('2-gathering');
  const count = await gathered(game);
  game.check('orbs can be reached and are counted', count >= 3, `${count} in fifteen seconds`);

  await game.tap('KeyP');
  const stopped = await game.read('globalThis.game.round.remaining');
  await game.wait(0.5);
  const later = await game.read('globalThis.game.round.remaining');
  game.check(
    'a pause stops the clock',
    stopped === later,
    `${stopped.toFixed(2)} and ${later.toFixed(2)}`,
  );
  await game.tap('KeyP');

  /* A shader that is made while somebody plays can hold a picture. What a game has drawn once behind its loading screen has them all by then. */
  const late = await game.read(
    'globalThis.game.renderer.compiledSinceReady().map(({ shader, frame }) => `${shader} at picture ${frame}`)',
  );
  game.check('no shader is made while it is played', late.length === 0, late.join(', '));
}

const server = await createServer({ logLevel: 'error', server: { host: '127.0.0.1', port: 0 } });
await server.listen();
try {
  const url = server.resolvedUrls?.local[0];
  const headless = !process.argv.includes('--headed');
  const ok = await play({ url, headless, phone: true, ready: 'globalThis.game?.ready()' }, round);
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
