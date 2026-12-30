/**
 * Does a marker far away, drawn over the world as a view model, keep its own order? `demo/dev/farMarker.ts` has a red plate half a metre
 * before a green one at 400 metres. Told how near it begins, the middle has to be red; not told, it is whatever was drawn first, which
 * is the control: the page is able to show the fault.
 *
 *     npx vite demo/dev --port 5741 &
 *     node scripts/far-marker-check.mjs --base=http://localhost:5741
 */
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { launch, requireHardwareGpu } from '../packages/core/scripts/browser.mjs';
import { connect } from '../packages/core/scripts/cdp.mjs';
import { readPng, rgbaOf } from '../packages/core/scripts/png.mjs';

const base = (
  process.argv.find((one) => one.startsWith('--base='))?.slice(7) ?? 'http://localhost:5741'
).replace(/\/$/, '');
const out = mkdtempSync(path.join(tmpdir(), 'far-marker-'));
const browser = await launch();
let failed = 0;
try {
  const client = await connect(browser.port, { timeoutMs: 60_000 });
  console.log(await requireHardwareGpu(client));
  for (const backend of ['webgpu', 'webgl2'])
    for (const nearest of [0, 300]) {
      const page = await client.page(
        `${base}/farMarker.html?backend=${backend}&nearest=${nearest}`,
        400,
        400,
      );
      await page.settled('globalThis.drawnFor', { settleMs: 100 });
      const file = path.join(out, `${backend}-${nearest}.png`);
      await page.screenshot(file);
      for (const line of page.complaints().filter((one) => !one.includes('404'))) {
        failed += 1;
        console.log(`FAIL  ${backend}: ${line}`);
      }
      await page.close();
      const { rgba } = rgbaOf(readPng(file));
      const at = (x, y) => [...rgba.subarray((y * 400 + x) * 4, (y * 400 + x) * 4 + 3)];
      const [middle, rim] = [at(215, 185), at(200, 130)];
      const isRed = middle[0] > 150 && middle[1] < 80;
      const isGreen = rim[1] > 150 && rim[0] < 80;
      const ok = nearest === 0 ? !isRed : isRed && isGreen;
      if (!ok) failed += 1;
      console.log(
        `${ok ? 'PASS' : 'FAIL'}  ${backend} nearest ${nearest}: the middle is ${middle.join()}, its rim ${rim.join()}`,
      );
    }
} finally {
  browser.close();
}
console.log(`pictures in ${out}`);
process.exit(failed === 0 ? 0 : 1);
