#!/usr/bin/env node
/**
 * Is a lamp lit the same on a GPU that offers a small uniform grid as on one that offers a large one?
 *
 * **WebGL2 builds the lit shader at eight lamps where a part offers 256 fragment uniform vectors**, a
 * phone's usual answer, and tells a game so through `shadedLights`, which the manual says to size a
 * `PointLightBuffer` by. A game that did was lit by no lamp at all: every array of a buffer of eight
 * was shorter than the sixteen the engine declares elsewhere, so each was taken for one that was never
 * bound and replaced by lamps of no colour at the origin.
 *
 * The limit is a number the page asks for, so this answers it with 256 and leaves the rest of the
 * machine alone: one lamp behind a banner, drawn by both builds of the shader, is the same picture.
 * The page with no lamp is the control, which that picture must differ from.
 *
 * It is not a `*.test.mjs`: it needs a dev server and a real GPU.
 *
 *     (setsid npx vite demo/dev --port 5199 > /tmp/vite.log 2>&1 < /dev/null &) ; sleep 9
 *     node scripts/small-light-budget-check.mjs --base=http://localhost:5199
 */
import { launch, requireHardwareGpu } from '../packages/core/scripts/browser.mjs';
import { connect } from '../packages/core/scripts/cdp.mjs';
import { compare } from '../packages/core/scripts/frames.mjs';
import { decodePng } from '../packages/core/scripts/png.mjs';

const base = (
  process.argv.find((a) => a.startsWith('--base='))?.slice(7) ?? 'http://localhost:5199'
).replace(/\/$/, '');
const WIDTH = 1280;
const HEIGHT = 720;
/* Above the stats line, which names the lamp. */
const REGION = { x0: 0, y0: 0, x1: WIDTH, y1: HEIGHT - 40 };

const SMALL = `(() => {
  const ask = WebGL2RenderingContext.prototype.getParameter;
  WebGL2RenderingContext.prototype.getParameter = function (name) {
    return name === this.MAX_FRAGMENT_UNIFORM_VECTORS ? 256 : ask.call(this, name);
  };
})()`;

let failed = 0;
function check(name, ok, detail) {
  console.log(`${ok ? 'ok  ' : 'FAIL'}  ${name}  ${detail}`);
  if (!ok) failed += 1;
}

const browser = await launch();
const client = await connect(browser.port);
async function shoot(light, beforeLoad) {
  const url = `${base}/thinLight.html?backend=webgl2&through=0.8&light=${light}&shadows=1`;
  const page = await client.page(url, WIDTH, HEIGHT, { beforeLoad });
  try {
    await page.settled('globalThis.__drawn', { settleMs: 500 });
    const shot = await page.call('Page.captureScreenshot', { format: 'png' });
    return { image: decodePng(Buffer.from(shot.data, 'base64')), said: page.logs };
  } finally {
    await page.close();
  }
}
try {
  console.log(`renderer: ${await requireHardwareGpu(client)}`);
  const full = await shoot('lamp');
  const small = await shoot('lamp', SMALL);
  const dark = await shoot('none', SMALL);
  const fitted = small.said.filter((line) => line.includes('fragment uniform vectors'));
  check('the small build was made', fitted.length === 1, fitted[0] ?? 'nothing said so');
  const lit = compare(small.image, dark.image, { region: REGION, tolerance: 2 });
  check('the lamp lights it', lit.changed > 10_000, `${lit.changed} px from no lamp at all`);
  const same = compare(full.image, small.image, { region: REGION, tolerance: 2 });
  check('as it does in the full build', same.changed === 0, `${same.changed} px differ`);
  const short = small.said.filter((line) => line.includes('bindPointLights'));
  check('and no array is called short', short.length === 0, short[0] ?? '');
} finally {
  client.close();
  await browser.close();
}
console.log(failed === 0 ? '\nall checks passed' : `\n${failed} check(s) failed`);
process.exit(failed === 0 ? 0 : 1);
