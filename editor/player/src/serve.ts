/**
 * `serve.mjs`, which a web build of a game for several carries: `node serve.mjs` in its folder hands the game out and
 * keeps its rooms, with nothing to install.
 */
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { networkInterfaces } from 'node:os';
import { serveGame } from '@driftengine/game/rooms';

const asked = Number(process.argv[2] ?? process.env['PORT'] ?? 8080);
const { port } = await serveGame({
  folder: path.dirname(fileURLToPath(import.meta.url)),
  port: Number.isInteger(asked) ? asked : 8080,
});
console.log(`The game is at http://localhost:${port}/`);
for (const all of Object.values(networkInterfaces()))
  for (const one of all ?? [])
    if (one.family === 'IPv4' && !one.internal)
      console.log(`On another computer near you: http://${one.address}:${port}/`);
