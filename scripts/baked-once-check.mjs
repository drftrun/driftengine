/**
 * Is a wall lit from its page as bright as the same wall lit live, with nothing counted twice?
 *
 * `demo/dev/bakedOnce.ts` draws a floor and a wall lit by a lamp, a rectangle, the sun or the sky, live and from a page that holds the same light, and a crate beside them that has no page. The floor and the wall have to be
 * as bright either way, within a twentieth; the crate has to be the same, since the lamp still lights it; and a page that does not say what it holds has to come out about twice as bright, which shows that the pictures are
 * able to tell.
 *
 *     npx vite demo/dev --port 5741 &
 *     node scripts/baked-once-check.mjs --base=http://localhost:5741
 */
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { launch, requireHardwareGpu } from '../packages/core/scripts/browser.mjs';
import { connect } from '../packages/core/scripts/cdp.mjs';
import { readPng, rgbaOf } from '../packages/core/scripts/png.mjs';

const argOf = (name, fallback) =>
  process.argv.find((one) => one.startsWith(`--${name}=`))?.slice(name.length + 3) ?? fallback;
const base = argOf('base', 'http://localhost:5741').replace(/\/$/, '');
const out = argOf('out', mkdtempSync(path.join(tmpdir(), 'baked-once-')));
const [WIDTH, HEIGHT] = [960, 640];
/** What the screen shows as light again. */
const LINEAR = Float64Array.from({ length: 256 }, (_, i) => {
  const s = i / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
});
const PLACES = {
  floor: [200, 500, 420, 560],
  wall: [250, 120, 700, 280],
  crate: [684, 376, 728, 392],
};
const browser = await launch();
let failed = 0;
try {
  const client = await connect(browser.port, { timeoutMs: 60_000 });
  console.log(await requireHardwareGpu(client));
  const bright = async (backend, of, baked) => {
    const page = await client.page(
      `${base}/bakedOnce.html?backend=${backend}&of=${of}&baked=${baked}`,
      WIDTH,
      HEIGHT,
    );
    await page.settled('globalThis.drawnFor', { settleMs: 200 });
    if ((await page.eval('globalThis.drawnFor')) !== backend)
      throw new Error(`${backend}: drawn with another backend`);
    const file = path.join(out, `${backend}-${of}-${baked}.png`);
    await page.screenshot(file);
    for (const line of page.complaints().filter((one) => !one.includes('404'))) {
      failed += 1;
      console.log(`FAIL  ${backend} ${of}: ${line}`);
    }
    await page.close();
    const { rgba } = rgbaOf(readPng(file));
    return Object.fromEntries(
      Object.entries(PLACES).map(([name, [x0, y0, x1, y1]]) => {
        let sum = 0;
        for (let y = y0; y < y1; y += 1)
          for (let x = x0; x < x1; x += 1)
            for (let c = 0; c < 3; c += 1) sum += LINEAR[rgba[(y * WIDTH + x) * 4 + c]];
        return [name, sum / ((x1 - x0) * (y1 - y0) * 3)];
      }),
    );
  };
  for (const backend of ['webgpu', 'webgl2'])
    for (const of of ['lamp', 'area', 'sun', 'sky']) {
      const [live, baked, twice] = [
        await bright(backend, of, 0),
        await bright(backend, of, 1),
        await bright(backend, of, 2),
      ];
      const share = (name, one) => one[name] / live[name];
      const near = ['floor', 'wall'].every((name) => Math.abs(share(name, baked) - 1) < 0.05);
      const same = Math.abs(share('crate', baked) - 1) < 0.01;
      const told = share('floor', twice) > 1.8 && live.floor > 0.01;
      if (!near || !same || !told) failed += 1;
      const say = (name, one) => `${(share(name, one) * 100).toFixed(1)}%`;
      console.log(
        `${near && same && told ? 'PASS' : 'FAIL'}  ${backend} ${of}: from the page the floor is ${say('floor', baked)} and the wall ${say('wall', baked)} as bright as live, what has no page ${say('crate', baked)}; a page that does not say what it holds ${say('floor', twice)}`,
      );
    }
} finally {
  await browser.close();
}
console.log(`pictures in ${out}`);
process.exit(failed === 0 ? 0 : 1);
