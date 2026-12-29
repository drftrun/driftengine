/**
 * Does WebGL2 draw the same picture where it cannot turn its depth round?
 *
 * A context without `EXT_clip_control` (many phones, and Firefox on Linux) keeps its depth as OpenGL has it, and everything that
 * reads the depth has to read it that way. So each page is drawn twice, as it is and with the extension taken away before the
 * page begins, and the two have to be one picture:
 *
 * - **a beam of light**, which ended before it began: `volume.html`
 * - **occlusion**, at both sizes, which left corners bare and blackened thin posts: `waterline.html?scene=corner`
 * - **reflections, decals, soft particles, skin, haze and a temporal resolve**, each on the page it has.
 *
 * And the pages have to be drawn at all, since two pictures of nothing agree.
 *
 * It needs a dev server and a real GPU, so it is run by hand:
 *
 *     npx vite demo/dev --port 5741 &
 *     node scripts/conventional-depth-check.mjs --base=http://localhost:5741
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
const TAKEN = `{
  const get = WebGL2RenderingContext.prototype.getExtension;
  WebGL2RenderingContext.prototype.getExtension = function (name) {
    if (name !== 'EXT_clip_control') return get.call(this, name);
    globalThis.askedForClipControl = true;
    return null;
  };
}`;
const HELD = 'waterline.html?backend=webgl2&ticks=8&warm=8';
const PAGES = [
  ['a beam of light', 'volume.html?backend=webgl2'],
  ['occlusion', `${HELD}&scene=corner&q={"ambientOcclusion":1,"bloom":0}`],
  [
    'occlusion at half size',
    `${HELD}&scene=corner&q={"ambientOcclusion":1,"ambientOcclusionHalfResolution":true,"bloom":0}`,
  ],
  ['reflections', 'ssr.html?backend=webgl2'],
  ['decals', 'decals.html?backend=webgl2'],
  ['soft particles', 'particles.html?backend=webgl2'],
  ['skin', 'skinSpread.html?backend=webgl2'],
  ['haze', `${HELD}&scene=pond&world={"fog":0.8}`],
  ['a temporal resolve', `${HELD}&scene=beach&q={"temporalAa":true,"sceneSamples":1}`],
];
const dir = mkdtempSync(path.join(tmpdir(), 'conventional-depth-'));
const browser = await launch();
let failed = 0;
try {
  const client = await connect(browser.port, { timeoutMs: 60_000 });
  console.log(await requireHardwareGpu(client));
  const picture = async (name, url, taken) => {
    const page = await client.page(`${base}/${url}`, 960, 540, taken ? { beforeLoad: TAKEN } : {});
    const isHeld = url.startsWith('waterline');
    await page.settled(isHeld ? 'globalThis.held' : 'document.querySelector("canvas") !== null', {
      settleMs: isHeld ? 300 : 7000,
    });
    if (taken && (await page.eval('globalThis.askedForClipControl')) !== true)
      throw new Error(`${name}: nobody asked for the extension, so nothing was taken away`);
    const file = path.join(dir, `${name.replaceAll(' ', '-')}-${taken}.png`);
    await page.screenshot(file);
    await page.close();
    return readPng(file);
  };
  const judge = async ([name, url]) => {
    const [has, lacks] = await Promise.all([picture(name, url, false), picture(name, url, true)]);
    const count = has.width * has.height;
    const seen = new Set();
    let apart = 0;
    for (let i = 0; i < count; i += 1) {
      const [a, b] = [i * has.channels, i * lacks.channels];
      let most = 0;
      for (let c = 0; c < 3; c += 1)
        most = Math.max(most, Math.abs(has.pixels[a + c] - lacks.pixels[b + c]));
      if (most > 8) apart += 1;
      if (i % 7 === 0)
        seen.add((has.pixels[a] << 16) | (has.pixels[a + 1] << 8) | has.pixels[a + 2]);
    }
    /* A pixel in five hundred is where two surfaces meet and which is nearer is a matter of rounding. */
    const ok = apart < count / 500 && seen.size > 50;
    if (!ok) failed += 1;
    console.log(
      `${ok ? 'PASS' : 'FAIL'}  ${name}: ${apart} of ${count} pixels differ, in a picture of ${seen.size} colours`,
    );
  };
  for (let i = 0; i < PAGES.length; i += 3) await Promise.all(PAGES.slice(i, i + 3).map(judge));
} finally {
  await browser.close();
  rmSync(dir, { recursive: true, force: true });
}
process.exit(failed === 0 ? 0 : 1);
