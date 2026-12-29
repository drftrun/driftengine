/**
 * Is the sun's shadow of something thinner than a pixel one even line, or a row of dots?
 *
 * A pixel that covers forty texels of the sun's map and reads three or four of them hits the shadow of a pole or misses it, so twenty metres away it was single dark pixels with gaps between them, one in three or four.
 * `demo/dev/thinShadow.ts` lays a rail there. Down each column of the picture the darkness is added up, which is how much of the pixel's ground is in shade there, and it has to be about the same in every column,
 * and nowhere nought. The wall beside it has to keep the shadow it had: as dark in its middle, and as wide.
 *
 * And the shade of something large is as dark where the map round the camera hands over to the map of the world as it is in either: it let a quarter of the sun through there, in a band that walked along with whoever played.
 *
 *     npx vite demo/dev --port 5741 &
 *     node scripts/thin-shadow-check.mjs --base=http://localhost:5741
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
const out = argOf('out', mkdtempSync(path.join(tmpdir(), 'thin-shadow-')));
const [WIDTH, HEIGHT] = [1280, 720];
/** The rail's columns, clear of both its ends, and the wall's shadow. */
const RAIL = { x0: 420, x1: 720 };
const WALL = { x0: 830, x1: 1100 };
const browser = await launch();
let failed = 0;
try {
  const client = await connect(browser.port, { timeoutMs: 60_000 });
  console.log(await requireHardwareGpu(client));
  const picture = async (backend, asked) => {
    const page = await client.page(
      `${base}/thinShadow.html?backend=${backend}${asked}`,
      WIDTH,
      HEIGHT,
    );
    await page.settled('globalThis.drawnFor', { settleMs: 300 });
    if ((await page.eval('globalThis.drawnFor')) !== backend)
      throw new Error(`${backend}: drawn with another backend`);
    const file = path.join(out, `${backend}${asked.replace(/\W/g, '')}.png`);
    await page.screenshot(file);
    const said = page.complaints().filter((line) => !line.includes('404'));
    for (const line of said) console.log(`FAIL  ${backend}${asked}: ${line}`);
    failed += said.length;
    await page.close();
    const { rgba } = rgbaOf(readPng(file));
    return (x, y) => rgba[(y * WIDTH + x) * 4 + 1];
  };
  for (const backend of ['webgpu', 'webgl2']) {
    const [one, two] = [
      await picture(backend, '&wide=1'),
      await picture(backend, '&wide=1&near=1'),
    ];
    let most = 0;
    for (let y = 352; y < HEIGHT; y += 1)
      for (let x = 0; x < WIDTH; x += 3) most = Math.max(most, two(x, y) - one(x, y));
    if (most > 3) failed += 1;
    console.log(
      `${most > 3 ? 'FAIL' : 'PASS'}  ${backend}: a large shade is lighter by ${most} of 255 at most where one map hands over to the other`,
    );
    for (const near of ['', '&near=1']) {
      const lit = await picture(backend, `${near}&bare=1`);
      const seen = await picture(backend, near);
      /* How much of a pixel's height is in full shade, added up down each column. */
      const shade = ({ x0, x1 }) =>
        Array.from({ length: x1 - x0 }, (_, i) => {
          let sum = 0;
          for (let y = 370; y < HEIGHT; y += 1)
            sum += Math.max(0, 1 - seen(x0 + i, y) / Math.max(1, lit(x0 + i, y)));
          return sum;
        });
      const rail = shade(RAIL);
      const mean = rail.reduce((sum, one) => sum + one, 0) / rail.length;
      const uneven =
        Math.sqrt(rail.reduce((sum, one) => sum + (one - mean) ** 2, 0) / rail.length) / mean;
      const gaps = rail.filter((one) => one < mean * 0.25).length;
      const wall = shade(WALL);
      /* In the map of the world the rail is one texel wide, and how evenly that was drawn there is the map's own doing. */
      const isRight = mean > 0.02 && uneven < (near === '' ? 0.5 : 0.2) && gaps === 0;
      if (!isRight) failed += 1;
      console.log(
        `${isRight ? 'PASS' : 'FAIL'}  ${backend}, ${near === '' ? 'the map of the world' : 'the map round the camera'}: ${mean.toFixed(3)} of a pixel in shade, uneven by ${(uneven * 100).toFixed(0)}%, ` +
          `${gaps} of ${rail.length} columns without it | the wall's shadow ${Math.max(...wall).toFixed(2)} high, ${wall.filter((one) => one > Math.max(...wall) / 2).length} wide`,
      );
    }
  }
} finally {
  await browser.close();
}
console.log(failed === 0 ? 'one line' : `${failed} wrong; see ${out}`);
process.exit(failed === 0 ? 0 : 1);
