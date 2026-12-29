/**
 * Does a pass read the frame right, on every kind of context there is?
 *
 * - **How far away things are** (`sceneDistance.html`): the manual's own sample over six walls, at 1, 2, 3, 5, 7 and 9 metres of the 10 that are white. Each has to be the grey its distance is, worked out by hand, and the rest white. Then without
 *   `screenEffects`, where there is no depth to read and everything has to be "not known", which is white too.
 * - **Which pixels hold no colour** (`badPixels.html`): bands of not a number, without end and below nought have to be magenta, and two that are colours what they are.
 *
 * Each on WebGPU, on WebGL2, and on WebGL2 with `EXT_clip_control` taken away, as many phones and Firefox on Linux are without it.
 *
 * It needs a dev server and a real GPU, so it is run by hand:
 *
 *     npx vite demo/dev --port 5741 &
 *     node scripts/pass-reads-check.mjs --base=http://localhost:5741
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
const CONTEXTS = [
  ['WebGPU', 'webgpu', false],
  ['WebGL2', 'webgl2', false],
  ['WebGL2 without clip control', 'webgl2', true],
];
const grey = (value) => [value, value, value];
const WHITE = grey(255);
const MAGENTA = [255, 0, 255];
/* Where in the picture, and what is there. A tenth of 255 a metre. */
const WALLS = [25.5, 51, 76.5, 127.5, 178.5, 229.5].map((value, k) => [
  [0.1 + (0.8 * (k + 0.5)) / 6, 0.5],
  grey(value),
]);
const ROUND = [
  [[0.5, 0.08], WHITE],
  [[0.03, 0.5], WHITE],
  [[0.97, 0.5], WHITE],
];
const PAGES = [
  ['distances', 'sceneDistance.html?transform=none', [...WALLS, ...ROUND]],
  [
    'no depth to read',
    'sceneDistance.html?transform=none&plain=1',
    [...WALLS.map(([at]) => [at, WHITE]), ...ROUND],
  ],
  [
    'bad pixels',
    'badPixels.html?transform=none&hdr=1',
    [MAGENTA, MAGENTA, MAGENTA, grey(0), WHITE].map((is, k) => [[(k + 0.5) / 5, 0.5], is]),
  ],
];
const dir = mkdtempSync(path.join(tmpdir(), 'pass-reads-'));
const browser = await launch();
let failed = 0;
try {
  const client = await connect(browser.port, { timeoutMs: 60_000 });
  console.log(await requireHardwareGpu(client));
  const judge = async ([name, backend, isTaken], [what, url, places]) => {
    const page = await client.page(
      `${base}/${url}&backend=${backend}`,
      960,
      540,
      isTaken ? { beforeLoad: TAKEN } : {},
    );
    await page.settled('globalThis.drawnFor', { settleMs: 300 });
    if (isTaken && (await page.eval('globalThis.askedForClipControl')) !== true)
      throw new Error(`${name}: nobody asked for the extension, so nothing was taken away`);
    if ((await page.eval('globalThis.drawnFor')) !== backend)
      throw new Error(`${name}: drawn with another backend`);
    const file = path.join(dir, `${what} ${name}.png`.replaceAll(' ', '-'));
    await page.screenshot(file);
    /* The favicon, which every page here answers with a 404, and where the extension was taken away the engine saying so. */
    const complaints = page
      .complaints()
      .filter((line) => !line.includes('404') && !(isTaken && line.includes('EXT_clip_control')));
    await page.close();
    const { width, height, channels, pixels } = readPng(file);
    const read = places.map(([[x, y]]) => {
      const from = (Math.round(y * height) * width + Math.round(x * width)) * channels;
      return [...pixels.slice(from, from + 3)];
    });
    const isRight =
      complaints.length === 0 &&
      read.every((rgb, k) => rgb.every((value, c) => Math.abs(value - places[k][1][c]) <= 1));
    if (!isRight) failed += 1;
    console.log(
      `${isRight ? 'PASS' : 'FAIL'}  ${what}, ${name}: ${read.map((rgb) => (rgb[0] === rgb[1] && rgb[1] === rgb[2] ? rgb[0] : rgb.join(','))).join(' ')}${complaints.length > 0 ? ` | ${complaints.slice(0, 2).join(' | ')}` : ''}`,
    );
  };
  for (const context of CONTEXTS) await Promise.all(PAGES.map((page) => judge(context, page)));
} finally {
  await browser.close();
  rmSync(dir, { recursive: true, force: true });
}
console.log(failed === 0 ? 'all as they should be' : `${failed} wrong`);
process.exit(failed === 0 ? 0 : 1);
