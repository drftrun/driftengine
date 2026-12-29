/**
 * Does a WebGL2 device that reads surface pictures wrong get them some way it reads right?
 *
 * No such device is here, so each kind of fault is made between the engine and a healthy one, and two things are asked:
 *
 * - **that the fault is found and gone round, by the way that costs least**, and that a healthy device changes nothing:
 *   `imageCheck.html`, which asks what every WebGL2 renderer asks before it is made
 * - **that a scene is then the picture it is on a healthy device**: `textureArray.html`, whose pictures arrive at 0.7 of
 *   themselves. Drawn a third time with the question taken away it has to be wrong, or the page could show no fault at all.
 *
 * It needs a dev server and a real GPU, so it is run by hand:
 *
 *     npx vite demo/dev --port 5741 &
 *     node scripts/image-ways-check.mjs --base=http://localhost:5741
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
const DARK = `{
  const proto = WebGL2RenderingContext.prototype;
  for (const name of ['texSubImage3D', 'texImage3D']) {
    const sent = proto[name];
    proto[name] = function (...all) {
      const last = all.at(-1);
      if (last instanceof ImageBitmap || last instanceof HTMLCanvasElement || last instanceof OffscreenCanvas) {
        const pen = new OffscreenCanvas(last.width, last.height).getContext('2d');
        pen.drawImage(last, 0, 0);
        const { data } = pen.getImageData(0, 0, last.width, last.height);
        all[all.length - 1] = Uint8Array.from(data, (v, i) => (i % 4 === 3 ? v : Math.round(v * 0.7)));
      }
      return sent.apply(this, all);
    };
  }
}`;
const UNASKED = 'globalThis.createImageBitmap = undefined;';
const USUAL = { bytes: false, anisotropy: true, chain: true, smooth: true };
const FAULTS = [
  ['none', USUAL],
  ['upload', { ...USUAL, bytes: true }],
  ['filter', { ...USUAL, anisotropy: false }],
  ['chain', { ...USUAL, anisotropy: false, chain: false }],
  ['smooth', { bytes: false, anisotropy: false, chain: false, smooth: false }],
];
const dir = mkdtempSync(path.join(tmpdir(), 'image-ways-'));
const browser = await launch();
let failed = 0;
const say = (ok, what) => {
  if (!ok) failed += 1;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${what}`);
};
try {
  const client = await connect(browser.port, { timeoutMs: 60_000 });
  console.log(await requireHardwareGpu(client));
  for (const [fault, want] of FAULTS) {
    const page = await client.page(`${base}/imageCheck.html?fault=${fault}`, 700, 300);
    await page.settled('globalThis.imageCheck !== undefined', { settleMs: 50 });
    const { way, fault: said } = await page.eval('globalThis.imageCheck');
    await page.close();
    const ok = JSON.stringify(way) === JSON.stringify(want) && (said === '') === (fault === 'none');
    say(ok, `${fault}: ${said === '' ? 'nothing wrong, nothing changed' : said}`);
  }
  const picture = async (name, beforeLoad) => {
    const page = await client.page(`${base}/textureArray.html?backend=webgl2`, 960, 540, {
      beforeLoad,
    });
    await page.settled('document.querySelector("canvas") !== null', { settleMs: 6000 });
    const file = path.join(dir, `${name}.png`);
    await page.screenshot(file);
    await page.close();
    return readPng(file);
  };
  const [well, round, wrong] = await Promise.all([
    picture('well', ''),
    picture('round', DARK),
    picture('wrong', DARK + UNASKED),
  ]);
  const share = (other) => {
    const count = well.width * well.height;
    let apart = 0;
    for (let i = 0; i < count; i += 1) {
      const [a, b] = [i * well.channels, i * other.channels];
      let most = 0;
      for (let c = 0; c < 3; c += 1)
        most = Math.max(most, Math.abs(well.pixels[a + c] - other.pixels[b + c]));
      if (most > 8) apart += 1;
    }
    return (apart / count) * 100;
  };
  say(share(round) < 0.2, `a scene on such a device: ${share(round).toFixed(2)} % of it differs`);
  say(share(wrong) > 5, `and unasked it is wrong: ${share(wrong).toFixed(2)} % of it differs`);
} finally {
  await browser.close();
  rmSync(dir, { recursive: true, force: true });
}
process.exit(failed === 0 ? 0 : 1);
