/**
 * Does a material's own gain turn what it gives off, however it is drawn?
 *
 * `emissiveGain.html` draws one panel over and over in a room with no light, so every pixel is a glow and is held here to a product
 * done by hand: the panel's colour, times the environment's gain and its night factor, times the material's gain. By itself, in a
 * batch, see-through, with a map, under a shading model, from a static list, after `setEmissiveGain`, and one turned every frame;
 * with the short lit programs and without; on the side away from the sun; and in the pipeline that draws from the device.
 *
 * It needs a dev server and a real GPU, so it is run by hand:
 *
 *     npx vite demo/dev --port 5751 &
 *     node scripts/emissive-gain-check.mjs --base=http://localhost:5751
 */
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { launch, requireHardwareGpu } from '../packages/core/scripts/browser.mjs';
import { connect } from '../packages/core/scripts/cdp.mjs';
import { readPng } from '../packages/core/scripts/png.mjs';

const base = (
  process.argv.find((one) => one.startsWith('--base='))?.slice(7) ?? 'http://localhost:5751'
).replace(/\/$/, '');

/* The panel's colour, and what the environment multiplies every glow by: a gain of 0.8 and a night factor of 0.5. */
const COLOUR = [0.5, 0.25, 1];
const WORLD = 0.8 * 0.5;
const MAP = [128, 64, 255].map((v) => v / 255);
/* The gain each panel ends up with. A list's two, and the one that flickers, were left where they are read. */
const FORWARD = {
  plain: 1,
  one: 1,
  half: 0.5,
  out: 0,
  twice: 2,
  'below nothing': 0,
  batch: 0.5,
  'batch out': 0,
  map: 0.5,
  model: 0.5,
  'see-through': 0.5,
  setter: 0.5,
  listed: 0.25,
  'listed out': 0,
  flickers: 0.5,
};
/* The third has a glow in its vertices and as much again in its material, and the gain is of both. */
const DEVICE = {
  'device plain': 1,
  'device half': 0.5,
  'device both': 2 * 0.5,
  'device moved': 0.25,
  'device blended': 0.5,
};

/** What a panel shows, of 255: `night` is what it gives off on the side away from the sun whatever the hour. */
function shown(name, gain, night) {
  /* The setter halves the pass's gain, which the far side does not have. */
  const world = name === 'setter' ? WORLD / 2 : WORLD;
  return COLOUR.map((v, c) => {
    const drawn = name === 'map' ? v * MAP[c] * [2, 1, 0.5][c] : v;
    const over = name === 'see-through' ? 0.5 : 1;
    return 255 * Math.min(1, drawn * gain * (world + night)) * over;
  });
}

const PAGES = [
  ['short programs', '', FORWARD, 0],
  ['the whole program', '&lean=0', FORWARD, 0],
  ['no order', '&oit=1', FORWARD, 0],
  ['the side away from the sun', '&nightem=1', FORWARD, 0.2],
  ['drawn from the device', '&pipeline=gpu-driven', DEVICE, 0],
];
const dir = mkdtempSync(path.join(tmpdir(), 'emissive-gain-'));
const browser = await launch();
let failed = 0;
let read = 0;
try {
  const client = await connect(browser.port, { timeoutMs: 60_000 });
  console.log(await requireHardwareGpu(client));
  const judge = async (backend, [what, query, panels, night]) => {
    const page = await client.page(
      `${base}/emissiveGain.html?transform=none${query}&backend=${backend}`,
      1280,
      720,
    );
    await page.settled('globalThis.drawnFor', { settleMs: 300 });
    if ((await page.eval('globalThis.drawnFor')) !== backend)
      throw new Error(`${backend}: drawn with another backend`);
    const cells = JSON.parse(await page.eval('JSON.stringify(globalThis.cells)'));
    const file = path.join(dir, `${backend}-${what}.png`.replaceAll(' ', '-'));
    await page.screenshot(file);
    const wrong = page
      .complaints()
      .filter((line) => !line.includes('404'))
      .slice(0, 2);
    await page.close();
    const { width, height, channels, pixels } = readPng(file);
    for (const [name, gain] of Object.entries(panels)) {
      const [x, y] = cells[name];
      const from = (Math.floor(y * height) * width + Math.floor(x * width)) * channels;
      const got = [...pixels.slice(from, from + 3)];
      const want = shown(name, gain, night);
      read += 1;
      if (got.some((value, c) => Math.abs(value - want[c]) > 1.01))
        wrong.push(`${name} ${got.join(',')} not ${want.map((v) => v.toFixed(1)).join(',')}`);
    }
    if (wrong.length > 0) failed += 1;
    console.log(`${wrong.length === 0 ? 'PASS' : 'FAIL'}  ${backend}, ${what}`);
    for (const line of wrong) console.log(`      ${line}`);
  };
  for (const backend of ['webgpu', 'webgl2'])
    await Promise.all(
      PAGES.filter(([, query]) => backend === 'webgpu' || !query.includes('gpu-driven')).map(
        (page) => judge(backend, page),
      ),
    );
} finally {
  await browser.close();
  rmSync(dir, { recursive: true, force: true });
}
console.log(`${read} panels read; ${failed === 0 ? 'all as they should be' : `${failed} wrong`}`);
process.exit(failed === 0 && read > 0 ? 0 : 1);
