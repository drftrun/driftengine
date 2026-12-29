/**
 * Does ambient occlusion at half size lie on the things it is of?
 *
 * The deep corner of a white room behind posts a centimetre thick, held still, in three pictures: without occlusion, with it at
 * the frame's size and with it at half. What each of the last two keeps of the first is the occlusion by itself. On both backends:
 *
 * - **It darkens**: a picture nothing happened to agrees with everything.
 * - **Half size is as dark as the whole where it matters**: hardly a pixel is a tenth apart, and none a fifth. Brought up by a
 *   plain bilinear read, which is what half size was once, twenty times as many are a tenth apart and the posts have the
 *   corner's shade down their sides.
 * - **And nothing is refused**: the console of every page is quiet.
 *
 * It needs a dev server and a real GPU, so it is run by hand:
 *
 *     npx vite demo/dev --port 5741 &
 *     node scripts/occlusion-half-check.mjs --base=http://localhost:5741
 */
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { launch, requireHardwareGpu } from '../packages/core/scripts/browser.mjs';
import { connect } from '../packages/core/scripts/cdp.mjs';
import { readPng } from '../packages/core/scripts/png.mjs';

const base = (
  process.argv.find((one) => one.startsWith('--base='))?.slice(7) ?? 'http://localhost:5741'
).replace(/\/$/, '');
const SIZES = {
  none: '"ambientOcclusion":0',
  whole: '"ambientOcclusion":1',
  half: '"ambientOcclusion":1,"ambientOcclusionHalfResolution":true',
};
const dir = mkdtempSync(path.join(tmpdir(), 'occlusion-half-'));
const browser = await launch();
let failed = 0;
function check(name, ok, detail) {
  if (!ok) failed += 1;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}: ${detail}`);
}
try {
  const client = await connect(browser.port, { timeoutMs: 60_000 });
  console.log(await requireHardwareGpu(client));
  const said = [];
  const picture = async (backend, name) => {
    const url = `${base}/waterline.html?scene=corner&backend=${backend}&ticks=8&warm=8&q={${SIZES[name]},"bloom":0,"sceneSamples":1}`;
    const page = await client.page(url, 1280, 720);
    await page.settled('globalThis.held', { settleMs: 300 });
    if ((await page.eval('held')) !== backend) throw new Error(`the page did not get ${backend}`);
    const file = path.join(dir, `${backend}-${name}.png`);
    await page.screenshot(file);
    said.push(...page.complaints());
    await page.close();
    return readPng(file);
  };
  await Promise.all(
    ['webgpu', 'webgl2'].map(async (backend) => {
      const [none, whole, half] = await Promise.all(
        Object.keys(SIZES).map((name) => picture(backend, name)),
      );
      const count = none.width * none.height;
      /* Two on each side, so that a pixel that is nearly black does not count its last level as half of it. */
      const light = ({ pixels, channels }, i) =>
        (pixels[i * channels] + pixels[i * channels + 1] + pixels[i * channels + 2]) / 3 + 2;
      let [dark, tenth, most] = [0, 0, 0];
      for (let i = 0; i < count; i += 1) {
        const kept = Math.min(1, light(whole, i) / light(none, i));
        const apart = Math.abs(kept - Math.min(1, light(half, i) / light(none, i)));
        if (kept < 0.9) dark += 1;
        if (apart > 0.1) tenth += 1;
        most = Math.max(most, apart);
      }
      check(
        `${backend}: the corner is darkened`,
        dark > count * 0.02,
        `${dark} pixels by a tenth or more`,
      );
      check(
        `${backend}: half size lies where the whole does`,
        tenth < count * 1e-4 && most < 0.2,
        `${tenth} of ${count} pixels a tenth apart, and ${most.toFixed(2)} at the most`,
      );
    }),
  );
  check('and nothing is refused', said.length === 0, said.slice(0, 3).join(' | ') || 'quiet');
} finally {
  await browser.close();
  rmSync(dir, { recursive: true, force: true });
}
process.exit(failed === 0 ? 0 : 1);
