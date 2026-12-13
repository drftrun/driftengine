/**
 * Does a coated or a sheened surface send the eye the light its arithmetic says?
 *
 * `demo/dev/finish.ts` draws tiles whose every pixel has one answer: a known tilt, one light, an even
 * sky. Each is read off the canvas and compared with `finishLobes.ts`, whose own tests hold it to the
 * integral. Both backends, by the sun and by a lamp far enough off to be one, since the lit stage asks a
 * model for each in a different place. The first row has neither coat nor sheen and is the control.
 *
 * Not a `*.test.mjs`: it needs a dev server and a real GPU, like every device check here.
 *
 *     npx vite demo/dev --port 5202 &
 *     node scripts/finish-check.mjs --base=http://localhost:5202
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
const out = mkdtempSync(path.join(tmpdir(), 'finish-'));
/** Of 255, unencoded: the canvas's own rounding, and what a steep lobe moves across one tile. */
const MOST = 2;
const COLUMNS = 8;
const ROWS = [
  'no finish',
  'a rough coat',
  'half a coat',
  'a sheen, smooth',
  'a sheen, rough',
  'a coat over a sheen',
];

const browser = await launch();
let failed = 0;
try {
  const client = await connect(browser.port);
  console.log(await requireHardwareGpu(client));
  for (const backend of ['webgpu', 'webgl2']) {
    for (const lamp of [0, 1]) {
      const page = await client.page(
        `${base}/finish.html?backend=${backend}&lamp=${lamp}`,
        1280,
        720,
      );
      await page.settled("document.getElementById('stats').textContent.includes('finish')");
      await page.frames(6);
      const file = path.join(out, `${backend}-${lamp === 1 ? 'lamp' : 'sun'}.png`);
      await page.screenshot(file);
      const tiles = await page.eval('globalThis.tiles');
      const said = await page.eval("document.getElementById('stats').textContent");
      const loud = page.logs.filter(
        (line) => /error|warn/i.test(line) && !line.includes('forced by'),
      );
      await page.close();
      const { width, height, channels, pixels } = readPng(file);
      const worst = ROWS.map(() => ({ off: 0, where: '' }));
      tiles.forEach(({ light, x, y }, i) => {
        const at = (Math.round(y * height) * width + Math.round(x * width)) * channels;
        const wanted = light.map((v) => 255 * Math.min(Math.max(v, 0), 1));
        const row = worst[Math.floor(i / COLUMNS)];
        for (let k = 0; k < 3; k++) {
          const off = Math.abs(pixels[at + k] - wanted[k]);
          if (off <= row.off) continue;
          row.off = off;
          row.where = `tilt ${i % COLUMNS} is ${[...pixels.slice(at, at + 3)]}, not ${wanted.map(Math.round)}`;
        }
      });
      for (const [i, { off, where }] of worst.entries()) {
        const ok = off <= MOST && said.startsWith(backend) && loud.length === 0;
        if (!ok) failed++;
        console.log(
          `${ok ? 'ok    ' : 'FAILED'} ${backend} ${lamp === 1 ? 'lamp' : 'sun '} ` +
            `${ROWS[i].padEnd(20)} ${off.toFixed(1)} of 255 at most${ok ? '' : `: ${where}`}`,
        );
      }
      for (const line of loud.slice(0, 4)) console.log(`       ${line.slice(0, 300)}`);
    }
  }
  client.close();
} finally {
  await browser.close();
}
console.log(failed === 0 ? 'every finish is what its arithmetic says' : `${failed} failed: ${out}`);
process.exitCode = failed === 0 ? 0 : 1;
