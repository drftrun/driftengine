/**
 * Is the light in the first picture after a cut what it is a second later?
 *
 * Without the call somebody stands for a quarter of a second, some fifteen pictures, without the shadow of the lamps beside them, which then comes in.
 * `demo/dev/cameraCut.ts` cuts from one place to another. Its first picture has to be its sixtieth where `cameraCut()` was said, on both backends, and must not be where it was not, or the
 * comparison sees nothing.
 *
 *     npx vite demo/dev --port 5741 &
 *     node scripts/camera-cut-check.mjs --base=http://localhost:5741
 */
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { launch, requireHardwareGpu } from '../packages/core/scripts/browser.mjs';
import { connect } from '../packages/core/scripts/cdp.mjs';
import { compare } from '../packages/core/scripts/frames.mjs';
import { readPng } from '../packages/core/scripts/png.mjs';

const argOf = (name, fallback) =>
  process.argv.find((one) => one.startsWith(`--${name}=`))?.slice(name.length + 3) ?? fallback;
const base = argOf('base', 'http://localhost:5741').replace(/\/$/, '');
const out = argOf('out', mkdtempSync(path.join(tmpdir(), 'camera-cut-')));
const [WIDTH, HEIGHT] = [960, 540];
const browser = await launch();
let failed = 0;
try {
  const client = await connect(browser.port, { timeoutMs: 60_000 });
  console.log(await requireHardwareGpu(client));
  const picture = async (backend, name, asked) => {
    const address = `${base}/cameraCut.html?backend=${backend}&${asked}`;
    const page = await client.page(address, WIDTH, HEIGHT);
    await page.settled('globalThis.drawnFor', { settleMs: 200 });
    if ((await page.eval('globalThis.drawnFor')) !== backend)
      throw new Error(`${backend}: drawn with another backend`);
    const file = path.join(out, `${backend}-${name}.png`);
    await page.screenshot(file);
    const said = page.complaints().filter((line) => !line.includes('404'));
    if (said.length > 0) failed += 1;
    for (const line of said) console.log(`FAIL  ${backend}, ${name}: ${line}`);
    await page.close();
    return readPng(file);
  };
  for (const backend of ['webgpu', 'webgl2']) {
    const [first, later, unsaid] = [
      await picture(backend, 'first', 'frames=1'),
      await picture(backend, 'later', 'frames=60'),
      await picture(backend, 'unsaid', 'frames=1&cut=0'),
    ];
    const region = { x0: 0, y0: 0, x1: WIDTH, y1: HEIGHT };
    const off = (one) => compare(one, later, { region, tolerance: 3 }).changed;
    const [said, not] = [off(first), off(unsaid)];
    const isRight = said < 50 && not > 2_000;
    if (!isRight) failed += 1;
    console.log(
      `${isRight ? 'PASS' : 'FAIL'}  ${backend}: the first picture differs from the sixtieth in ${said} pixels, and in ${not} where the cut was not said`,
    );
  }
} finally {
  await browser.close();
}
console.log(failed === 0 ? 'the light is there at once' : `${failed} wrong; see ${out}`);
process.exit(failed === 0 ? 0 : 1);
