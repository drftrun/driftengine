/**
 * Does the sky of real air draw what its table says?
 *
 * `demo/dev/airSky.ts?view=check` draws the sky alone, ungraded, and works out beside it what a grid of its
 * pixels should be with `skyRadiance`, which reads the same table with the same mixing on the processor. Each is
 * read off the canvas and compared, on both backends, for a high sun, a low one, one that has set and a moon.
 *
 * The table itself is held to a path tracer's answers by `airTable.test.ts`; this is the half that draws it.
 * Not a `*.test.mjs`: it needs a dev server and a real GPU, like every device check here.
 *
 *     npx vite demo/dev --port 5202 &
 *     node scripts/air-sky-check.mjs --base=http://localhost:5202
 */
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { launch, requireHardwareGpu } from '../packages/core/scripts/browser.mjs';
import { connect } from '../packages/core/scripts/cdp.mjs';
import { readPng } from '../packages/core/scripts/png.mjs';

const base = (
  process.argv.find((entry) => entry.startsWith('--base='))?.slice(7) ?? 'http://localhost:5202'
).replace(/\/$/, '');
const out = mkdtempSync(path.join(tmpdir(), 'air-sky-'));
/** Of 255, unencoded: the canvas's rounding, and a half float's beside a double. */
const MOST = 1.5;
/** Each scaled so that what there is fills the canvas's range, since a dusk is a ten-thousandth of a noon. */
const SKIES = [
  ['a high sun', 'sun=55&scale=0.6'],
  ['a low sun', 'sun=6&scale=1.5'],
  ['a low sun, behind', 'sun=6&turn=180&scale=2'],
  ['a low sun, the ground', 'sun=6&look=-30&scale=2'],
  ['a sun just set', 'sun=-3&scale=30'],
  ['thick haze', 'sun=20&haze=6&scale=1'],
  ['a moon', 'sun=-30&moon=40&scale=60'],
  ['from three kilometres', 'sun=15&look=0&altitude=3000&scale=1'],
];

const browser = await launch();
let failed = 0;
try {
  const client = await connect(browser.port);
  console.log(await requireHardwareGpu(client));
  for (const backend of ['webgpu', 'webgl2']) {
    for (const [name, asked] of SKIES) {
      const page = await client.page(
        `${base}/airSky.html?view=check&backend=${backend}&${asked}`,
        960,
        540,
      );
      await page.settled('globalThis.__drawn');
      await page.frames(4);
      const file = path.join(out, `${backend}-${asked}.png`);
      await page.screenshot(file);
      const { places, by } = await page.eval('({ places: globalThis.places, by: globalThis.by })');
      const loud = page.logs.filter(
        (line) => /error|warn/i.test(line) && !line.includes('forced by'),
      );
      await page.close();
      const { width, channels, pixels } = readPng(file);
      let worst = { off: 0, said: '' };
      let lit = 0;
      for (const { x, y, rgb } of places) {
        const at = (y * width + x) * channels;
        for (let c = 0; c < 3; c++) {
          const wanted = 255 * Math.min(rgb[c], 1);
          if (wanted > 10 && wanted < 250) lit++;
          const off = Math.abs(pixels[at + c] - wanted);
          if (off > worst.off) {
            worst = {
              off,
              said: `${x},${y} is ${[...pixels.slice(at, at + 3)]}, not ${rgb.map((v) => Math.round(255 * v))}`,
            };
          }
        }
      }
      /* A sky that is black or white everywhere agrees with anything. */
      const ok = worst.off <= MOST && lit > places.length && loud.length === 0 && by === backend;
      if (!ok) failed++;
      console.log(
        `${ok ? 'ok    ' : 'FAILED'} ${backend} ${name.padEnd(24)} ${worst.off.toFixed(2)} of 255 at most, ` +
          `${lit} of ${places.length * 3} in range${ok ? '' : `: ${worst.said}`}`,
      );
      for (const line of loud.slice(0, 4)) console.log(`       ${line.slice(0, 300)}`);
    }
  }
  client.close();
} finally {
  await browser.close();
}
console.log(failed === 0 ? 'every sky is what its table says' : `${failed} failed: ${out}`);
process.exitCode = failed === 0 ? 0 : 1;
