/**
 * Does the page show through a transparent canvas exactly where it should?
 *
 * `demo/dev/transparent.ts` draws a solid box, a pane at half opacity and lights added over nothing,
 * over four bands of page, and this reads each against arithmetic rather than against a picture: the
 * page's own colours are known, and so is what a browser does with a premultiplied canvas.
 *
 * Run over every pass that has to carry the frame's alpha to the composite, on both backends. Not a
 * `*.test.mjs`: it needs a dev server and a real GPU.
 *
 *     npx vite demo/dev --port 5202 &
 *     node scripts/transparent-check.mjs --base=http://localhost:5202
 */
import { mkdirSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { launch, requireHardwareGpu } from '../packages/core/scripts/browser.mjs';
import { connect } from '../packages/core/scripts/cdp.mjs';
import { readPng } from '../packages/core/scripts/png.mjs';

const argOf = (name, fallback) =>
  process.argv.find((entry) => entry.startsWith(`--${name}=`))?.slice(name.length + 3) ?? fallback;
const base = argOf('base', 'http://localhost:5202').replace(/\/$/, '');
const out = argOf('out', mkdtempSync(path.join(tmpdir(), 'transparent-')));
mkdirSync(out, { recursive: true });

/** The page's four bands, top to bottom, as `transparent.html` paints them. */
const BANDS = [
  [0xff, 0xff, 0xff],
  [0x2f, 0x6f, 0xe0],
  [0xe0, 0xa3, 0x2f],
  [0x10, 0x14, 0x18],
];
/** Where each thing is, in shares of the frame, inside a band and clear of every edge. */
const X = { box: 0.18, pane: 0.39, light: 0.608, empty: 0.95 };
const Y = [0.17, 0.38, 0.62, 0.87];

const VARIANTS = {
  'as it ships': '',
  'one sample': '&samples=1',
  'no high range': '&hdr=0',
  'temporal antialiasing': '&taa=1',
  bloom: '&bloom=0.4&bloomthreshold=4',
  'ambient occlusion': '&ao=0.8',
  'an ACES curve': '&transform=aces',
};

let failed = 0;
const browser = await launch();
try {
  const client = await connect(browser.port);
  console.log(await requireHardwareGpu(client));
  const shoot = async (query, name) => {
    const page = await client.page(`${base}/transparent.html?${query}`, 960, 600);
    const said = `document.getElementById('stats').textContent`;
    await page.settled(`/frame ([6-9]\\d|\\d{3})|^failed/.test(${said})`, { settleMs: 300 });
    const state = await page.eval(said);
    if (state.startsWith('failed')) throw new Error(`${query}: ${state}`);
    await page.eval(`document.getElementById('stats').style.display = 'none'`);
    await page.frames(2);
    const file = path.join(out, `${name}.png`);
    await page.screenshot(file);
    const trouble = page.complaints().filter((line) => !line.includes('forced by'));
    await page.close();
    return { picture: readPng(file), trouble };
  };
  const texel = ({ width, channels, pixels }, x, y) => {
    const at = (y * width + x) * channels;
    return [pixels[at], pixels[at + 1], pixels[at + 2]];
  };
  const apart = (a, b) => Math.max(...a.map((v, k) => Math.abs(v - b[k])));

  for (const backend of ['webgpu', 'webgl2']) {
    for (const [name, extra] of Object.entries(VARIANTS)) {
      const tag = `${backend}-${name.replaceAll(' ', '-')}`;
      const { picture, trouble } = await shoot(`backend=${backend}${extra}`, tag);
      const { width, height } = picture;
      const at = (x, band) =>
        texel(picture, Math.round(x * width), Math.round((Y[band] ?? 0) * height));
      const wrong = [...trouble];
      const box = at(X.box, 1);
      /* What the pane is by itself, worked back from the black band, where it has least to hide. */
      const pane = at(X.pane, 3).map((v, k) => v - BANDS[3][k] * 0.5);
      for (let band = 0; band < 4; band++) {
        const page = BANDS[band];
        /* One, because that is what the browser's own gradient is off its stops by. */
        if (apart(at(X.empty, band), page) > 1)
          wrong.push(
            `band ${band} of the empty column reads ${at(X.empty, band)}, the page ${page}`,
          );
        if (apart(at(X.box, band), box) > 1)
          wrong.push(`the box reads ${at(X.box, band)} over band ${band} and ${box} over another`);
        const through = pane.map((v, k) => v + page[k] * 0.5);
        if (apart(at(X.pane, band), through) > 2)
          wrong.push(`the pane reads ${at(X.pane, band)} over band ${band}, not ${through}`);
        const lit = at(X.light, band);
        if (lit.some((v, k) => v < page[k])) wrong.push(`light darkened band ${band} to ${lit}`);
      }
      if (apart(at(X.light, 3), BANDS[3]) < 20)
        wrong.push('the light over the dark band is missing');
      /* The box's left edge, row by row: a fringe is a pixel darker than the box and the page both. */
      let fringe = 0;
      for (let y = Math.round(0.28 * height); y < Math.round(0.72 * height); y++) {
        const page = texel(picture, 4, y);
        for (let x = Math.round(0.08 * width); x < Math.round(0.14 * width); x++) {
          const [r, g, b] = texel(picture, x, y);
          if ([r, g, b].some((v, k) => v < Math.min(page[k], box[k]) - 3)) fringe++;
        }
      }
      if (fringe > 0) wrong.push(`${fringe} pixels of the box's edge are darker than box and page`);
      if (wrong.length > 0) failed++;
      console.log(`${wrong.length === 0 ? 'PASS' : 'FAIL'}  ${backend}, ${name}`);
      for (const line of wrong) console.log(`        ${line}`);
    }
  }
} finally {
  await browser.close();
}
console.log(failed === 0 ? 'the page shows where it should' : `${failed} failed; see ${out}`);
process.exit(failed === 0 ? 0 : 1);
