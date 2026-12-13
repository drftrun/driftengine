/**
 * Are the clouds where they were asked, as much of the sky as was asked, and the same on both backends?
 *
 * `demo/dev/clouds.ts` draws them, and this reads the canvas:
 *
 * - from straight above, how much of the ground they hide, against the cover they were given;
 * - one view on each backend, pixel by pixel above the horizon;
 * - a post standing before a cloud, which must look as it does under a clear sky;
 * - the ground under a closed sky, which the sun no longer reaches, and the same with `shadows` off.
 *
 * Not a `*.test.mjs`: it needs a dev server and a real GPU, like every device check here.
 *
 *     npx vite demo/dev --port 5202 &
 *     node scripts/clouds-check.mjs --base=http://localhost:5202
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
const out = mkdtempSync(path.join(tmpdir(), 'clouds-'));
/** How far the cover drawn may be from the cover asked. */
const COVER_OFF = 0.05;
const ABOVE = 'up=40000&look=-89.5&fov=70&sun=80&shade=0&res=1&visibility=1e9&scale=0.3';

const browser = await launch();
let failed = 0;
const say = (ok, line) => {
  if (!ok) failed++;
  console.log(`${ok ? 'ok    ' : 'FAILED'} ${line}`);
};
try {
  const client = await connect(browser.port);
  console.log(await requireHardwareGpu(client));
  const photograph = async (backend, asked, width, height) => {
    const page = await client.page(
      `${base}/clouds.html?backend=${backend}&${asked}`,
      width,
      height,
    );
    await page.settled('globalThis.__drawn');
    await page.eval("document.getElementById('stats').style.display = 'none'");
    await page.frames(8);
    const file = path.join(out, `${backend}-${asked}.png`);
    await page.screenshot(file);
    const loud = page.logs.filter(
      (line) => /error|warn/i.test(line) && !line.includes('forced by'),
    );
    if (loud.length > 0) say(false, `${backend} ${asked}: ${loud[0].slice(0, 300)}`);
    await page.close();
    return readPng(file);
  };
  const pictures = {};
  for (const backend of ['webgpu', 'webgl2']) {
    const bare = await photograph(backend, `${ABOVE}&none=1`, 600, 600);
    for (const [kind, cover] of [
      ['cover', 0.1],
      ['cover', 0.35],
      ['cover', 0.65],
      ['cover', 1],
      ['sheet', 0.3],
      ['sheet', 0.8],
    ]) {
      const { pixels, channels } = await photograph(backend, `${ABOVE}&${kind}=${cover}`, 600, 600);
      let hidden = 0;
      for (let i = 0; i < pixels.length; i += channels) {
        if (pixels[i] - bare.pixels[i] > 25) hidden++;
      }
      const drawn = hidden / (pixels.length / channels);
      say(
        Math.abs(drawn - cover) <= COVER_OFF,
        `${backend} ${kind === 'sheet' ? 'a sheet' : 'heaps'} asked to cover ${cover} cover ${drawn.toFixed(2)}`,
      );
    }
    const at = ({ pixels, width, channels }, x, y) => [
      ...pixels.slice((y * width + x) * channels, (y * width + x) * channels + 3),
    ];
    const view = 'posts=1&look=20&scale=0.25&shade=0';
    const clear = await photograph(backend, `${view}&none=1`, 1000, 500);
    const clouded = await photograph(backend, `${view}&cover=0.5`, 1000, 500);
    pictures[backend] = clouded;
    /* The nearest post is the first red thing along a row, and nothing of the sky stands before it. */
    let x = 0;
    while (x < clear.width && at(clear, x, 250)[0] < at(clear, x, 250)[2] + 20) x++;
    const [wanted, drawn] = [at(clear, x + 6, 250), at(clouded, x + 6, 250)];
    say(
      wanted[0] > wanted[2] + 20 && wanted.every((v, c) => Math.abs(v - drawn[c]) <= 1),
      `${backend} a post before them is ${drawn}, and ${wanted} with none`,
    );
    const ground = 'scale=0.25&look=-30&up=300&sun=45&cover=1';
    const [lit, shaded] = [
      at(await photograph(backend, `${ground}&shade=0`, 600, 400), 300, 200),
      at(await photograph(backend, `${ground}&shade=1`, 600, 400), 300, 200),
    ];
    say(
      shaded[1] < lit[1] * 0.75 && shaded[1] > lit[1] * 0.2,
      `${backend} the ground under a closed sky is ${shaded}, and ${lit} with no shadow`,
    );
  }
  const { webgpu, webgl2 } = pictures;
  let apart = 0;
  const rows = 380;
  for (let i = 0; i < rows * webgpu.width * webgpu.channels; i += webgpu.channels) {
    if (Math.abs(webgpu.pixels[i] - webgl2.pixels[i]) > 8) apart++;
  }
  /* The posts' own edges, which each backend multisamples in its own places, are most of what there is. */
  const share = apart / (rows * webgpu.width);
  say(share < 0.01, `the two backends differ on ${(share * 100).toFixed(2)}% of the sky`);
  client.close();
} finally {
  await browser.close();
}
console.log(failed === 0 ? 'the clouds are what was asked' : `${failed} failed: ${out}`);
process.exitCode = failed === 0 ? 0 : 1;
