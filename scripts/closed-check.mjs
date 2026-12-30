/**
 * Does a lamp with no shadow map stay out of the places a material says are closed, by as much as it should, and is it let in again once it has one?
 *
 * `demo/dev/closedPlaces.ts` lays eight bands of occlusion `o` under one lamp at a slant. Against the last band, in linear light, each has to be `o` times `min(1, o² + slant / 2)` without a map, and `o` with one.
 * The numbers are worked out here and not taken from the shader.
 *
 *     npx vite demo/dev --port 5741 &
 *     node scripts/closed-check.mjs --base=http://localhost:5741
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
const out = argOf('out', mkdtempSync(path.join(tmpdir(), 'closed-')));
const [WIDTH, HEIGHT] = [960, 540];
const linear = (byte) => {
  const v = byte / 255;
  return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
};
/** What the last band has to be at the least, or nothing was lit and every share would be one. */
const LIT = 0.1;
const browser = await launch();
let failed = 0;
try {
  const client = await connect(browser.port, { timeoutMs: 60_000 });
  console.log(await requireHardwareGpu(client));
  for (const backend of ['webgpu', 'webgl2'])
    for (const slant of [0.5, 0.9])
      for (const shadow of [0, 1]) {
        const page = await client.page(
          `${base}/closedPlaces.html?backend=${backend}&slant=${slant}&shadow=${shadow}`,
          WIDTH,
          HEIGHT,
        );
        await page.settled('globalThis.drawnFor', { settleMs: 300 });
        const file = path.join(out, `${backend}-${slant}-${shadow}.png`);
        await page.screenshot(file);
        for (const line of page.complaints().filter((one) => !one.includes('404'))) {
          console.log(`FAIL  ${line}`);
          failed += 1;
        }
        await page.close();
        const { rgba } = rgbaOf(readPng(file));
        /* Four metres of board, seen from five metres under 25 degrees. */
        const perMetre = HEIGHT / (2 * 5 * Math.tan((12.5 * Math.PI) / 180));
        const seen = Array.from({ length: 8 }, (_, i) => {
          const x = Math.round(WIDTH / 2 + (-1.75 + i * 0.5) * perMetre);
          return linear(rgba[((HEIGHT / 2) * WIDTH + x) * 4 + 1]);
        });
        const wanted = seen.map((_, i) => {
          const o = 0.3 + i * 0.1;
          return shadow === 1 ? o : o * Math.min(1, o * o + slant / 2);
        });
        const shares = seen.map((one) => one / seen[7]);
        const off = Math.max(...shares.map((one, i) => Math.abs(one - wanted[i])));
        const isRight = off < 0.03 && seen[7] > LIT;
        if (!isRight) failed += 1;
        console.log(
          `${isRight ? 'PASS' : 'FAIL'}  ${backend} at ${slant}${shadow === 1 ? ' with a map' : ''}: ${shares.map((one) => one.toFixed(2)).join(' ')} (${wanted.map((one) => one.toFixed(2)).join(' ')}), the last ${seen[7].toFixed(2)}`,
        );
      }
  client.close();
} finally {
  browser.close?.();
}
console.log(`pictures in ${out}`);
process.exit(failed === 0 ? 0 : 1);
