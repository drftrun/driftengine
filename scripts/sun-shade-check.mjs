/**
 * Does the sun stop at a wall for water, for the net of light on its bed, for grass and for smoke?
 *
 * **`demo/dev/sunShade.html` stands a wall over one half of a strip of each**, and `?shade=mesh` draws what they drew until
 * 4.30.0: the ground in shade and none of the four. So a picture and its control differ in the thing asked about and in
 * nothing else, the shaded end has to have darkened, and the other end may not have moved by one step of a channel.
 *
 * And both backends, each the other's control, with the console read: a pass a driver refused is no darker than its control.
 *
 * It wants a dev server and a real GPU, so `npm run test:scripts` does not run it:
 *
 *     npx vite demo/dev --port 5217 &
 *     node scripts/sun-shade-check.mjs --base=http://localhost:5217
 */
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { launch, requireHardwareGpu } from '../packages/core/scripts/browser.mjs';
import { connect } from '../packages/core/scripts/cdp.mjs';
import { readPng } from '../packages/core/scripts/png.mjs';

/** Where each of the four stands in shade and where in the sun, on the page's own 1280 by 720. */
const PLACES = {
  grass: { shaded: [300, 320, 90, 50], sunlit: [700, 560, 120, 60] },
  water: { shaded: [480, 270, 90, 50], sunlit: [1040, 500, 120, 40] },
  caustics: { shaded: [480, 280, 90, 50], sunlit: [840, 430, 90, 30] },
  smoke: { shaded: [596, 192, 24, 24], sunlit: [960, 312, 24, 24] },
};

const base = (
  process.argv.find((one) => one.startsWith('--base='))?.slice(7) ?? 'http://localhost:5217'
).replace(/\/$/, '');

let failed = 0;
const check = (name, ok, detail) => {
  if (!ok) failed += 1;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}: ${detail}`);
};

/** The mean of the three channels over a box. */
const mean = (image, [left, top, wide, high]) => {
  let sum = 0;
  for (let y = top; y < top + high; y++) {
    for (let x = left; x < left + wide; x++) {
      const at = (y * image.width + x) * image.channels;
      sum += image.pixels[at] + image.pixels[at + 1] + image.pixels[at + 2];
    }
  }
  return sum / (wide * high * 3);
};

const folder = mkdtempSync(path.join(tmpdir(), 'sun-shade-'));
const browser = await launch();
try {
  const client = await connect(browser.port);
  console.log(await requireHardwareGpu(client));
  const picture = async (query) => {
    const page = await client.page(`${base}/sunShade.html?${query}`, 1280, 720);
    await page.settled('globalThis.__drawn', { timeoutMs: 15000, settleMs: 400 });
    const file = path.join(folder, `${query.replace(/\W+/g, '-')}.png`);
    await page.screenshot(file);
    const said = page.complaints().filter((line) => !line.includes('404'));
    await page.close();
    return { image: readPng(file), said };
  };
  for (const [thing, at] of Object.entries(PLACES)) {
    for (const backend of ['webgpu', 'webgl2']) {
      const [now, before] = await Promise.all([
        picture(`backend=${backend}&only=${thing}`),
        picture(`backend=${backend}&only=${thing}&shade=mesh`),
      ]);
      const [dark, bright] = [mean(now.image, at.shaded), mean(before.image, at.shaded)];
      check(
        `${thing} behind the wall is in its shade, ${backend}`,
        dark < bright - 4,
        `${dark.toFixed(1)} against ${bright.toFixed(1)} with the sun through it`,
      );
      const [sun, same] = [mean(now.image, at.sunlit), mean(before.image, at.sunlit)];
      check(
        `${thing} beside it is as it was, ${backend}`,
        Math.abs(sun - same) < 0.5,
        `${sun.toFixed(2)} and ${same.toFixed(2)}`,
      );
      const said = [...now.said, ...before.said];
      check(`${thing} without a complaint, ${backend}`, said.length === 0, said[0] ?? 'clean');
    }
  }
} finally {
  await browser.close();
  rmSync(folder, { recursive: true, force: true });
}
process.exit(failed === 0 ? 0 : 1);
