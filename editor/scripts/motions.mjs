// The movements of a starter, worked out from its poses with DriftAnimator and the recordings, into the file it plays.
//
//   node editor/scripts/motions.mjs [id …]     all of them, or those and the rest as they are
//
// Says what a body could not do of each. Committed, since it takes a minute and a half and a game is opened in a second.
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { build } from 'esbuild';

const root = new URL('../../', import.meta.url).pathname;
const folder = `${root}editor/src/studio/templates/dusk/`;
const out = mkdtempSync(path.join(tmpdir(), 'motions-'));
try {
  await build({
    stdin: {
      contents: `export { Crowd, openRecordings } from '@driftengine/animator';
        export { makeMotion, person } from '${root}editor/src/studio/animating/animator.ts';
        export { MOVEMENTS } from '${folder}poses.ts';`,
      resolveDir: `${root}editor`,
    },
    bundle: true,
    platform: 'node',
    format: 'esm',
    conditions: ['drift-source'],
    outfile: `${out}/made.mjs`,
    logLevel: 'error',
    banner: {
      js: "import { createRequire } from 'node:module'; const require = createRequire(import.meta.url);",
    },
  });
  const { Crowd, openRecordings, makeMotion, person, MOVEMENTS } = await import(
    pathToFileURL(`${out}/made.mjs`)
  );
  const bytes = readFileSync(`${root}packages/animator/recordings/karate.people`);
  const crowd = new Crowd(
    await openRecordings(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength)),
    person(),
  );
  const file = `${folder}motions.json`;
  const kept = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {};
  const asked = process.argv.slice(2);
  const made = {};
  let wrong = 0;
  for (const [id, one] of Object.entries(MOVEMENTS)) {
    if (asked.length > 0 && !asked.includes(id) && kept[id] !== undefined) {
      made[id] = kept[id];
      continue;
    }
    const name = id.replace(/-/g, ' ').replace(/^./, (a) => a.toUpperCase());
    const { data, frames, findings } = makeMotion({ name, looks: [0, 1.45, 1.6], ...one }, crowd);
    made[id] = data;
    wrong += findings.length;
    console.log(
      `${id}: ${frames} frames${findings.map((found) => `\n    ${found.says}`).join('')}`,
    );
  }
  writeFileSync(file, `${JSON.stringify(made)}\n`);
  console.log(
    `${Object.keys(made).length} movements, ${Math.round(JSON.stringify(made).length / 1024)} KB, ${wrong} things wrong`,
  );
} finally {
  rmSync(out, { recursive: true, force: true });
}
