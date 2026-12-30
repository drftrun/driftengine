/**
 * Does a room baked by `@driftengine/light` look as it does with its lamp live?
 *
 * `demo/dev/litLevel.ts` bakes the lamp alone, in the page, and draws the room with it; and draws the same room lit live. Floor, walls
 * and the crate's front have to be as bright within a twentieth. Shadows are left out of the comparison: the live lamp throws none
 * there. A third picture, with the sky through the door and what surfaces give back, is for looking at.
 *
 *     npx vite demo/dev --port 5741 &
 *     node scripts/lit-level-check.mjs --base=http://localhost:5741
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
const out = argOf('out', mkdtempSync(path.join(tmpdir(), 'lit-level-')));
const [WIDTH, HEIGHT] = [960, 640];
const LINEAR = Float64Array.from({ length: 256 }, (_, i) =>
  i / 255 <= 0.04045 ? i / 255 / 12.92 : ((i / 255 + 0.055) / 1.055) ** 2.4,
);
/** Where nothing stands between the lamp and what is seen. */
const PLACES = {
  floor: [250, 520, 420, 600],
  back: [120, 250, 260, 360],
  red: [20, 250, 80, 400],
  green: [770, 200, 850, 300],
  roof: [250, 30, 420, 90],
};
const browser = await launch();
let failed = 0;
try {
  const client = await connect(browser.port, { timeoutMs: 90_000 });
  console.log(await requireHardwareGpu(client));
  const bright = async (backend, baked) => {
    const page = await client.page(
      `${base}/litLevel.html?backend=${backend}&baked=${baked}`,
      WIDTH,
      HEIGHT,
    );
    await page.settled('globalThis.drawnFor', { settleMs: 200, timeoutMs: 60_000 });
    if ((await page.eval('globalThis.drawnFor')) !== backend)
      throw new Error(`${backend}: drawn with another backend`);
    const file = path.join(out, `${backend}-${baked}.png`);
    await page.screenshot(file);
    const took = await page.eval('globalThis.took');
    for (const line of page.complaints().filter((one) => !one.includes('404'))) {
      failed += 1;
      console.log(`FAIL  ${backend} ${baked}: ${line}`);
    }
    await page.close();
    const { rgba } = rgbaOf(readPng(file));
    return {
      took,
      ...Object.fromEntries(
        Object.entries(PLACES).map(([name, [x0, y0, x1, y1]]) => {
          let sum = 0;
          for (let y = y0; y < y1; y += 1)
            for (let x = x0; x < x1; x += 1)
              for (let c = 0; c < 3; c += 1) sum += LINEAR[rgba[(y * WIDTH + x) * 4 + c]];
          return [name, sum / ((y1 - y0) * (x1 - x0) * 3)];
        }),
      ),
    };
  };
  for (const backend of ['webgpu', 'webgl2']) {
    const live = await bright(backend, 0);
    const baked = await bright(backend, 1);
    const all = await bright(backend, 2);
    for (const name of Object.keys(PLACES)) {
      const ratio = baked[name] / live[name];
      const isFine = live[name] > 0.005 && Math.abs(ratio - 1) < 0.05;
      if (!isFine) failed += 1;
      console.log(
        `${isFine ? 'PASS' : 'FAIL'}  ${backend} ${name}: baked ${(ratio * 100).toFixed(1)}% of live (${live[name].toFixed(4)})`,
      );
    }
    console.log(`      baked in the page in ${baked.took} ms, and all of it in ${all.took} ms`);
  }
} finally {
  browser.close();
}
console.log(`pictures in ${out}`);
process.exit(failed === 0 ? 0 : 1);
