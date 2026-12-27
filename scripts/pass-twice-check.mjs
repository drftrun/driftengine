/**
 * Does a pass drawn several times in a frame show what was in it each time?
 *
 * **`demo/dev/passTwice.html` draws one interface pass and one sprite pass three times each**, refilled and moved between,
 * twice in the frame and once over it, and reads back the colour at each draw's own place. WebGL2 runs a pass where it is
 * asked for and WebGPU keeps it for later, so the two are each other's control; and the colours are written out here
 * rather than taken from either.
 *
 * Until 2026-12-27 WebGPU drew the last filling of a frame twice and the first not at all, with nothing in the console.
 *
 * It wants a dev server and a real GPU, so `npm run test:scripts` does not run it:
 *
 *     npx vite demo/dev --port 5217 &
 *     node scripts/pass-twice-check.mjs --base=http://localhost:5217
 */
import { launch, requireHardwareGpu } from '../packages/core/scripts/browser.mjs';
import { connect } from '../packages/core/scripts/cdp.mjs';

const EXPECTED = 'red,green,blue';
/** Six squares of 80 by 80 and nothing else in the picture. */
const LIT = 6 * 80 * 80;

const base = (
  process.argv.find((one) => one.startsWith('--base='))?.slice(7) ?? 'http://localhost:5217'
).replace(/\/$/, '');
const isNoise = (line) =>
  line.includes('404') || line.includes('A valid external Instance reference no longer exists');

let failed = 0;
const check = (name, ok, detail) => {
  if (!ok) failed += 1;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}: ${detail}`);
};

const browser = await launch();
try {
  const client = await connect(browser.port);
  console.log(await requireHardwareGpu(client));
  for (const [name, query] of [
    ['webgl2', 'backend=webgl2'],
    ['webgpu', 'backend=webgpu'],
    ['webgpu at four samples', 'backend=webgpu&samples=4'],
    ['webgpu without the graph', 'backend=webgpu&graph=0'],
  ]) {
    const page = await client.page(`${base}/passTwice.html?${query}`, 1280, 720);
    await page.settled('globalThis.__drawn', { settleMs: 500 });
    const found = await page.eval('globalThis.__found');
    const drawnBy = String(await page.eval('globalThis.__backend'));
    const complaints = page.complaints().filter((line) => !isNoise(line));
    check(`${name}: drawn by the backend asked for`, name.startsWith(drawnBy), drawnBy);
    check(`${name}: the interface, each time`, found.boxes.join() === EXPECTED, found.boxes.join());
    check(
      `${name}: the sprites, each time`,
      found.sprites.join() === EXPECTED,
      found.sprites.join(),
    );
    check(`${name}: and nothing anywhere else`, Math.abs(found.lit - LIT) < 200, `${found.lit}`);
    const side = Number(await page.eval('globalThis.__side'));
    check(`${name}: the page of letters grew between two draws`, side > 512, `${side} texels`);
    check(`${name}: without a complaint`, complaints.length === 0, complaints[0] ?? 'clean');
    await page.close?.();
  }
} finally {
  await browser.close?.();
}
process.exit(failed === 0 ? 0 : 1);
